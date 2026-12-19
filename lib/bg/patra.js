// "Gold patra": the logo's gold filigree as a carved ornament in 3D, turning slowly under the canang tray.
// Rings sit at different heights in a shallow dome, so the ornament shows its depth as it leans with the pointer.
// The pointer swells the rings it passes, a tap sends a ripple through them, every flower placed on the tray
// blooms a ring in that flower's colour, and the finished tray lights the whole ornament. WebGL via lib/bg/gl.js.
import { painter, Verts } from './gl';

const GOLD = [210, 172, 103];
const TAU = Math.PI * 2;
const backOut = (x) => { const c = 1.7; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function create(canvas, { mobile }) {
  const pt = painter(canvas);
  const V = new Verts(16384);
  let W = 1, H = 1;
  let ax = 0.27, ay = 0.56, axT = ax, ayT = ay;
  let avoid = [];
  let now = 0;
  const SEG = mobile ? 96 : 192;
  // radius (of R), lobes, lobe depth, shape (p rounded petals, s scallops, c plain), height in the dome, spin (rad/s)
  const rings = [
    [0.44, 12, 0.08, 'p', 0.34, 0.05],
    [0.53, 48, 0, 'c', 0.28, -0.03],
    [0.63, 16, 0.05, 's', 0.2, 0.035],
    [0.75, 10, 0.06, 'p', 0.1, -0.025],
    [0.88, 20, 0.035, 's', 0, 0.02],
    [1.02, 14, 0.045, 'p', -0.12, -0.016],
  ].map(([r, n, a, k, z, w], i) => ({ r, n, a, k, z, w, i, bead: k !== 'p', col: GOLD, grow: 1 }));
  const blooms = new Map();
  const waves = [];
  let glow = 0;
  let lit = 0;
  const P = new Float32Array((SEG + 1) * 4);
  const C = [0, 0, 0, 0];

  const dimAt = (x, y) => {
    for (const r of avoid) if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) return 0.28;
    return 1;
  };

  function ring(g, t, inp, cam) {
    const { cx, cy, R, ct, st, cyw, syw } = cam;
    const breathe = g.a * (1 + 0.12 * Math.sin(t * 0.6 + g.i));
    const rr = g.r * g.grow;
    const px = inp.x * W, py = inp.y * H, sig = (R * 0.24) ** 2;
    for (let j = 0; j <= SEG; j++) {
      const phi = (j / SEG) * TAU;
      const th = phi + t * g.w;
      const c = Math.abs(Math.cos((g.n * phi) / 2));
      const lobe = 1 + breathe * (g.k === 'p' ? 2 * c ** 5 - 0.6 : g.k === 's' ? 2 * c - 1 : 0);
      const x = rr * lobe * Math.cos(th), y = rr * lobe * Math.sin(th);
      const z = g.z + 0.012 * Math.sin(2 * phi + t * 0.5);
      const y1 = y * ct - z * st, z1 = y * st + z * ct;
      const x2 = x * cyw + z1 * syw, z2 = -x * syw + z1 * cyw;
      const s = 3.4 / (3.4 - z2);
      let sx = cx + x2 * s * R, sy = cy + y1 * s * R;
      // the pointer swells the rings it passes; ripples run out from taps and flowers
      let b = inp.on * Math.exp(-((sx - px) ** 2 + (sy - py) ** 2) / sig);
      for (const w of waves) {
        const age = t - w.t0;
        const d = Math.hypot(sx - w.x, sy - w.y) - age * R * 1.15;
        b += Math.exp(-((d / (R * 0.14)) ** 2)) * Math.exp(-age * 1.3);
      }
      b = Math.min(1, b);
      sx += (sx - cx) * 0.025 * b;
      sy += (sy - cy) * 0.025 * b;
      P[j * 4] = sx; P[j * 4 + 1] = sy; P[j * 4 + 2] = z2; P[j * 4 + 3] = b;
    }
    const boost = 1 + glow * 0.6 + lit * 0.3;
    const tint = g.col === GOLD ? 1 : 1.3;
    C[0] = g.col[0] / 255; C[1] = g.col[1] / 255; C[2] = g.col[2] / 255;
    for (let j = 1; j <= SEG; j++) {
      const x0 = P[j * 4 - 4], y0 = P[j * 4 - 3], x1 = P[j * 4], y1 = P[j * 4 + 1];
      const near = smooth(-0.3, 0.4, P[j * 4 + 2]), b = P[j * 4 + 3];
      // nearer parts of the ornament are brighter and thicker; the swell lights them further
      C[3] = Math.min(0.85, ((0.22 + 0.24 * near) * boost + b * 0.25) * tint * dimAt((x0 + x1) / 2, (y0 + y1) / 2));
      V.line(x0, y0, x1, y1, 0.7 + 0.7 * near + b * 0.5, C);
    }
    if (g.bead) {
      const step = g.n >= 32 ? SEG / g.n : SEG / g.n / 2;
      for (let j = 0; j < SEG; j += step) {
        const x = P[j * 4], y = P[j * 4 + 1];
        C[3] = Math.min(0.8, 0.45 * boost) * dimAt(x, y);
        V.dot(x, y, 1.2 + Math.max(0, P[j * 4 + 2]) * 1.4 + P[j * 4 + 3] * 1.2, C);
      }
    }
  }

  return {
    maxDpr: 1.5,
    resize(w, h, d) { W = w; H = h; pt.size(w, h, d); },
    layout({ anchor, avoid: av }) {
      if (anchor) { axT = (anchor.x + anchor.w / 2) / W; ayT = (anchor.y + anchor.h / 2) / H; }
      avoid = av.map((r) => ({ x: r.x - 12, y: r.y - 12, w: r.w + 24, h: r.h + 24 }));
    },
    frame(t, inp) {
      now = t;
      ax += (axT - ax) * 0.08; ay += (ayT - ay) * 0.08;
      const R = mobile ? Math.min(W * 0.62, H * 0.42) : Math.min(W * 0.3, H * 0.54);
      const tilt = 0.42 + inp.ly * 0.18, yaw = inp.lx * 0.34;
      const cam = { cx: ax * W, cy: ay * H, R, ct: Math.cos(tilt), st: Math.sin(tilt), cyw: Math.cos(yaw), syw: Math.sin(yaw) };
      while (waves.length && t - waves[0].t0 > 3) waves.shift();
      glow *= 0.985;
      V.reset();
      for (const g of rings) ring(g, t, inp, cam);
      for (const g of blooms.values()) {
        g.grow = backOut(Math.min(1, (t - g.t0) / 1.3));
        ring(g, t, inp, cam);
      }
      pt.clear();
      pt.draw(V);
    },
    tap(x, y) {
      waves.push({ t0: now, x: x * W, y: y * H });
      if (waves.length > 5) waves.shift();
    },
    // k 0..3: that flower was placed; 4: the tray is complete; -1: the tray was cleared
    note(x, y, k, d) {
      if (k === -1) { blooms.clear(); lit = 0; return; }
      this.tap(x, y);
      if (k === 4) { glow = 1; lit = 1; return; }
      blooms.set(k, { r: [0.485, 0.69, 0.815, 0.955][k], n: [8, 12, 16, 20][k], a: 0.045, k: 'p', z: 0.24 - k * 0.09, w: k % 2 ? -0.05 : 0.05, i: 10 + k, bead: false, col: d.color || GOLD, grow: 0, t0: now });
    },
    destroy() { pt.destroy(); },
  };
}
