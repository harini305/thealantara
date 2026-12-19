// A tiny raw-WebGL painter shared by the live backgrounds: anti-aliased lines, dots and filled quads, all as
// triangles in CSS pixels. Drawing happens on the GPU, so a background costs the page little more than building
// one vertex array per frame. No library.
const VS = `
attribute vec2 p; attribute vec2 uv; attribute float k; attribute vec4 c;
uniform vec2 res;
varying vec2 vUv; varying float vK; varying vec4 vC;
void main() {
  vUv = uv; vK = k; vC = c;
  vec2 q = p / res * 2.0 - 1.0;
  gl_Position = vec4(q.x, -q.y, 0.0, 1.0);
}`;
const FS = `
precision mediump float;
varying vec2 vUv; varying float vK; varying vec4 vC;
void main() {
  float a = vC.a * clamp((1.0 - length(vUv)) / vK, 0.0, 1.0);
  gl_FragColor = vec4(vC.rgb * a, a);
}`;
const STRIDE = 9; // x y u v k r g b a

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

// a growable vertex list with the three shapes the backgrounds need
export class Verts {
  constructor(n = 4096) { this.a = new Float32Array(n * STRIDE); this.n = 0; }
  reset() { this.n = 0; return this; }
  v(x, y, u, w, k, c) {
    if ((this.n + 1) * STRIDE > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; }
    const i = this.n++ * STRIDE, a = this.a;
    a[i] = x; a[i + 1] = y; a[i + 2] = u; a[i + 3] = w; a[i + 4] = k; a[i + 5] = c[0]; a[i + 6] = c[1]; a[i + 7] = c[2]; a[i + 8] = c[3];
  }
  // c = [r, g, b, a] in 0..1; width in px, with a 1px soft edge either side
  line(x0, y0, x1, y1, width, c) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
    const h = width / 2 + 1, k = 1 / h, nx = (-dy / len) * h, ny = (dx / len) * h;
    this.v(x0 + nx, y0 + ny, 1, 0, k, c); this.v(x0 - nx, y0 - ny, -1, 0, k, c); this.v(x1 + nx, y1 + ny, 1, 0, k, c);
    this.v(x0 - nx, y0 - ny, -1, 0, k, c); this.v(x1 - nx, y1 - ny, -1, 0, k, c); this.v(x1 + nx, y1 + ny, 1, 0, k, c);
  }
  dot(x, y, r, c) {
    const h = r + 1, k = 1 / h;
    this.v(x - h, y - h, -1, -1, k, c); this.v(x + h, y - h, 1, -1, k, c); this.v(x + h, y + h, 1, 1, k, c);
    this.v(x - h, y - h, -1, -1, k, c); this.v(x + h, y + h, 1, 1, k, c); this.v(x - h, y + h, -1, 1, k, c);
  }
  // any convex quad, filled flat
  quad(p1, p2, p3, p4, c) {
    this.v(p1[0], p1[1], 0, 0, 1, c); this.v(p2[0], p2[1], 0, 0, 1, c); this.v(p3[0], p3[1], 0, 0, 1, c);
    this.v(p1[0], p1[1], 0, 0, 1, c); this.v(p3[0], p3[1], 0, 0, 1, c); this.v(p4[0], p4[1], 0, 0, 1, c);
  }
}

export function painter(canvas) {
  const opts = { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power', preserveDrawingBuffer: false };
  const gl = canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
  if (!gl) throw new Error('no webgl');
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, VS));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const res = gl.getUniformLocation(p, 'res');
  const at = ['p', 'uv', 'k', 'c'].map((n) => gl.getAttribLocation(p, n));
  const dyn = gl.createBuffer();
  let W = 1, H = 1;
  gl.useProgram(p);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  at.forEach((l) => gl.enableVertexAttribArray(l));
  const bind = (b) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    const s = STRIDE * 4;
    gl.vertexAttribPointer(at[0], 2, gl.FLOAT, false, s, 0);
    gl.vertexAttribPointer(at[1], 2, gl.FLOAT, false, s, 8);
    gl.vertexAttribPointer(at[2], 1, gl.FLOAT, false, s, 16);
    gl.vertexAttribPointer(at[3], 4, gl.FLOAT, false, s, 20);
  };
  return {
    gl,
    size(w, h, dpr) {
      W = w; H = h;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    clear() {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(res, W, H);
    },
    // a vertex list kept on the GPU (redrawn each frame without re-uploading)
    keep(verts, old) {
      const b = old?.b || gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, verts.a.subarray(0, verts.n * STRIDE), gl.STATIC_DRAW);
      return { b, n: verts.n };
    },
    drawKept(k) { if (!k?.n) return; bind(k.b); gl.drawArrays(gl.TRIANGLES, 0, k.n); },
    draw(verts) {
      if (!verts.n) return;
      bind(dyn);
      gl.bufferData(gl.ARRAY_BUFFER, verts.a.subarray(0, verts.n * STRIDE), gl.STREAM_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, verts.n);
    },
    destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
