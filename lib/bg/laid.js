// Hero "The photo laid in terracotta": the aerial photo is cut into Majapahit brick courses (running bond) in WebGL.
// At rest the bricks lie flush and it is simply the photo. A slow course lifts and settles across it on its own;
// the pointer raises the bricks beneath it so their terracotta sides and joints show; a tap sends a wave of
// lifting bricks across the photo; the whole laid photo leans with the pointer. The copy box stays almost flat.
// It draws over the <img> it copies (same object-fit: cover crop), so a missing texture or WebGL just leaves the photo.
const VS = `
attribute vec2 aC; attribute vec2 aK; attribute float aUp; attribute float aShade; attribute vec2 aL;
uniform vec2 uRes; uniform vec2 uHalf; uniform float uT; uniform vec4 uPtr; uniform vec2 uLean;
uniform vec4 uWave[5]; uniform vec4 uCopy; uniform vec4 uCrop; uniform float uSweep;
varying vec2 vUv; varying float vShade; varying vec2 vL; varying float vH;
float copyMask(vec2 p) {
  vec2 d = max(max(uCopy.xy - p, p - uCopy.zw), 0.0);
  return mix(0.12, 1.0, smoothstep(0.0, 90.0, length(d)));
}
void main() {
  vec2 c = aC;
  // a slow course lifting across the photo, the pointer, and the tap waves
  float a = uT * 0.07;
  vec2 dir = vec2(cos(a), sin(a));
  float s = dot(c - uRes * 0.5, dir);
  float h = 12.0 * exp(-pow((s - uSweep) / 90.0, 2.0));
  float d = length(c - uPtr.xy);
  h += 64.0 * uPtr.z * exp(-d * d / (170.0 * 170.0));
  for (int i = 0; i < 5; i++) {
    float age = uT - uWave[i].z;
    if (age > 0.0 && age < 3.5) {
      float r = length(c - uWave[i].xy) - age * 640.0;
      h += 56.0 * exp(-r * r / (90.0 * 90.0)) * exp(-age * 1.1);
    }
  }
  h *= copyMask(c);
  vec2 rest = c + aK;
  vec2 away = d > 1.0 ? (c - uPtr.xy) / d : vec2(0.0);
  float tip = dot(aK, away) * 0.22 * clamp(h / 40.0, 0.0, 1.0) * uPtr.z;
  vUv = uCrop.xy + rest / uRes * uCrop.zw;
  vShade = aShade; vH = h + tip * aUp;
  h += tip;
  vL = aL;
  // lean the laid photo a little, then look at it in perspective
  vec3 p = vec3(rest - uRes * 0.5, h * aUp);
  float rx = uLean.y * 0.05, ry = -uLean.x * 0.06;
  p = vec3(p.x, p.y * cos(rx) - p.z * sin(rx), p.y * sin(rx) + p.z * cos(rx));
  p = vec3(p.x * cos(ry) + p.z * sin(ry), p.y, -p.x * sin(ry) + p.z * cos(ry));
  float k = 1100.0 / (1100.0 - p.z) * 1.08;
  vec2 q = (p.xy * k + uRes * 0.5) / uRes * 2.0 - 1.0;
  gl_Position = vec4(q.x, -q.y, -p.z / 3000.0, 1.0);
}`;
const FS = `
precision mediump float;
uniform sampler2D uTex; uniform vec2 uHalf;
varying vec2 vUv; varying float vShade; varying vec2 vL; varying float vH;
void main() {
  vec3 col = texture2D(uTex, vUv).rgb;
  if (vShade < 0.99) {
    // the sides are terracotta, with the photo's colour showing through
    col = mix(col, vec3(0.66, 0.3, 0.18), 0.72) * vShade;
  } else {
    float lift = clamp(vH / 6.0, 0.0, 1.0);
    vec2 edge = (1.0 - abs(vL)) * uHalf;
    float joint = 1.0 - smoothstep(0.0, 1.6, min(edge.x, edge.y));
    col *= 1.0 + vH * 0.004;
    col = mix(col, vec3(0.36, 0.17, 0.11), joint * lift * 0.7);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

export function create(canvas, { mobile }) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) throw new Error('no webgl');
  const img = canvas.parentElement.querySelector('img');
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const U = {};
  for (const n of ['uRes', 'uHalf', 'uT', 'uPtr', 'uLean', 'uWave', 'uCopy', 'uCrop', 'uSweep', 'uTex']) U[n] = gl.getUniformLocation(prog, n);
  const A = ['aC', 'aK', 'aUp', 'aShade', 'aL'].map((n) => gl.getAttribLocation(prog, n));
  const vbo = gl.createBuffer(), ibo = gl.createBuffer();
  const ext = gl.getExtension('OES_element_index_uint');
  let count = 0;
  let W = 1, H = 1, dpr = 1;
  let tex = null, iw = 0, ih = 0;
  let copy = [0, 0, 0, 0];
  let now = 0;
  const waves = new Float32Array(20).fill(-100);
  let wi = 0;
  let canvasShown = false;
  let cropped = null;

  // the photo becomes a texture off the main thread when the browser can, at the size the <img> chose
  (async () => {
    try {
      if (!img.complete) await img.decode();
      // reuse the <img> already downloaded: no second request for the photo
      let src = img;
      if (window.createImageBitmap) src = await createImageBitmap(img).catch(() => img);
      iw = src.naturalWidth || src.width; ih = src.naturalHeight || src.height;
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (src !== img) src.close?.();
    } catch { /* the plain photo stays */ }
  })();

  // bricks in running bond covering the frame; each is a top face plus four sides
  function build() {
    const bw = mobile ? Math.max(64, W / 6) : Math.max(88, W / 15);
    const bh = bw / 3;
    const v = [], idx = [];
    const shades = [0.78, 0.52, 0.66, 0.6]; // top-facing, bottom-facing, left, right sides
    let n = 0;
    for (let r = -1, y = -bh; y < H + bh; r++, y += bh) {
      const off = (r & 1) * (bw / 2);
      for (let x = -bw - off; x < W + bw; x += bw) {
        const cx = x + bw / 2, cy = y + bh / 2, hx = bw / 2, hy = bh / 2;
        const quad = (k, up, shade) => {
          for (const [kx, ky, u, lx, ly] of k) v.push(cx, cy, kx, ky, u, shade, lx, ly);
          idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
          n += 4;
        };
        quad([[-hx, -hy, 1, -1, -1], [hx, -hy, 1, 1, -1], [hx, hy, 1, 1, 1], [-hx, hy, 1, -1, 1]], 1, 1);
        quad([[-hx, -hy, 0, 0, 0], [hx, -hy, 0, 0, 0], [hx, -hy, 1, 0, 0], [-hx, -hy, 1, 0, 0]], 0, shades[0]);
        quad([[-hx, hy, 0, 0, 0], [hx, hy, 0, 0, 0], [hx, hy, 1, 0, 0], [-hx, hy, 1, 0, 0]], 0, shades[1]);
        quad([[-hx, -hy, 0, 0, 0], [-hx, hy, 0, 0, 0], [-hx, hy, 1, 0, 0], [-hx, -hy, 1, 0, 0]], 0, shades[2]);
        quad([[hx, -hy, 0, 0, 0], [hx, hy, 0, 0, 0], [hx, hy, 1, 0, 0], [hx, -hy, 1, 0, 0]], 0, shades[3]);
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ext ? new Uint32Array(idx) : new Uint16Array(idx), gl.STATIC_DRAW);
    count = idx.length;
    const s = 32;
    gl.vertexAttribPointer(A[0], 2, gl.FLOAT, false, s, 0);
    gl.vertexAttribPointer(A[1], 2, gl.FLOAT, false, s, 8);
    gl.vertexAttribPointer(A[2], 1, gl.FLOAT, false, s, 16);
    gl.vertexAttribPointer(A[3], 1, gl.FLOAT, false, s, 20);
    gl.vertexAttribPointer(A[4], 2, gl.FLOAT, false, s, 24);
    A.forEach((l) => gl.enableVertexAttribArray(l));
    gl.uniform2f(U.uHalf, bw / 2, bh / 2);
  }

  // the same crop as object-fit: cover with the <img>'s object-position
  function crop() {
    const [px, py] = (getComputedStyle(img).objectPosition || '50% 50%').split(' ').map((v) => parseFloat(v) / 100);
    const s = Math.max(W / iw, H / ih);
    const sw = (W / s) / iw, sh = (H / s) / ih;
    return [(1 - sw) * px, (1 - sh) * py, sw, sh];
  }

  return {
    maxDpr: mobile ? 1.25 : 1.5,
    resize(w, h, d) {
      W = w; H = h; dpr = d;
      canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
      gl.viewport(0, 0, canvas.width, canvas.height);
      build();
    },
    layout({ avoid }) {
      const r = avoid[0];
      if (r) copy = [r.x, r.y, r.x + r.w, r.y + r.h];
      cropped = null;
    },
    frame(t, inp) {
      now = t;
      if (!tex) return;
      if (!canvasShown) { canvasShown = true; canvas.style.opacity = '1'; }
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(U.uRes, W, H);
      gl.uniform1f(U.uT, t);
      gl.uniform4f(U.uPtr, inp.x * W, inp.y * H, inp.on * (1 + inp.speed * 0.4), 0);
      gl.uniform2f(U.uLean, inp.lx, inp.ly);
      gl.uniform4fv(U.uWave, waves);
      gl.uniform4f(U.uCopy, ...copy);
      if (!cropped) cropped = crop();
      gl.uniform4f(U.uCrop, ...cropped);
      // the slow course crosses the frame every ~9s
      const span = Math.hypot(W, H) * 0.6;
      gl.uniform1f(U.uSweep, ((t / 9) % 1) * span * 2 - span);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(U.uTex, 0);
      gl.drawElements(gl.TRIANGLES, count, ext ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0);
    },
    tap(x, y) {
      waves.set([x * W, y * H, now, 1], wi * 4);
      wi = (wi + 1) % 5;
    },
    destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
