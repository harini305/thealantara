// "Terracotta terrace": a floor of Majapahit brick receding in perspective under the postcard stack.
// One course is always being re-laid, brick by brick, the way the hero lays its photos. The pointer lifts
// the bricks under it, and a tap (or choosing a package) sends a wave of lifting bricks across the floor;
// perspective and the lifted bricks' faces carry the depth. WebGL via lib/bg/gl.js: the flat floor is kept
// on the GPU and only the lifted bricks are rebuilt each frame.
import { painter, Verts } from './gl';

const TONES = [[196, 128, 98], [184, 112, 84], [205, 143, 110], [176, 104, 78], [190, 121, 90], [168, 98, 72]];
const CAM = 1;
const L = 0.4; // brick length
const DEP = 0.16; // course depth
const J = 0.03; // joint

export function create(canvas, { mobile }) {
  const pt = painter(canvas);
  const F = new Verts(8192);
  const V = new Verts(4096);
  let kept = null;
  let W = 1, H = 1;
  let hy = 0, f = 1, cx = 0;
  let anchor = null, avoid = [];
  let bricks = [];
  let rows = 0;
  let dirty = true;
  let now = 0;
  const Z0 = 0.95, Z1 = mobile ? 4.4 : 5.4;
  const waves = [];
  const C = [0, 0, 0, 0];

  const P = (X, Z, h) => [cx + (f * X) / Z, hy + (f * (CAM - h)) / Z];
  const dimAt = (x, y) => {
    let m = 1;
    for (const r of avoid) {
      const dx = Math.max(r.x - x, 0, x - (r.x + r.w)), dy = Math.max(r.y - y, 0, y - (r.y + r.h));
      m = Math.min(m, 0.14 + 0.86 * Math.min(1, Math.hypot(dx, dy) / 90));
    }
    return m;
  };
  const col = (tone, shade, a) => { C[0] = (tone[0] * shade) / 255; C[1] = (tone[1] * shade) / 255; C[2] = (tone[2] * shade) / 255; C[3] = Math.min(0.9, a); return C; };
  const top = (out, b, h, c) => out.quad(P(b.x0, b.za, h), P(b.x1, b.za, h), P(b.x1, b.zb, h), P(b.x0, b.zb, h), c);

  function build() {
    dirty = false;
    hy = mobile && anchor ? anchor.y + anchor.h * 0.42 : H * 0.42;
    cx = anchor ? anchor.x + anchor.w / 2 : W * 0.3;
    f = ((H - hy) * Z0) / CAM;
    bricks = [];
    rows = 0;
    F.reset();
    for (let z = Z0; z < Z1; z += DEP, rows++) {
      const za = z + J / 2, zb = z + DEP - J / 2;
      const span = ((Math.max(cx, W - cx) + 40) * zb) / f;
      const off = (rows % 2) * (L / 2);
      const n0 = Math.ceil(span / L) + 1;
      for (let i = -n0; i <= n0; i++) {
        const x0 = i * L - off + J / 2, x1 = x0 + L - J;
        const [sx, sy] = P((x0 + x1) / 2, (za + zb) / 2, 0);
        if (sx < -40 || sx > W + 40) continue;
        const fade = Math.pow(1 - (z - Z0) / (Z1 - Z0), 0.9);
        const b = { x0, x1, za, zb, row: rows, sx, sy, a: 0.3 * fade * dimAt(sx, sy), tone: TONES[(i * 7 + rows * 13 + 1000) % TONES.length], h: 0 };
        bricks.push(b);
        top(F, b, 0, col(b.tone, 1, b.a));
      }
    }
    kept = pt.keep(F, kept);
  }

  function lifted(b) {
    // the bed it left, the face toward us, then the top
    top(V, b, 0, col([74, 38, 26], 1, b.a * 0.45 * Math.min(1, b.h * 8)));
    V.quad(P(b.x0, b.za, 0), P(b.x1, b.za, 0), P(b.x1, b.za, b.h), P(b.x0, b.za, b.h), col(b.tone, 0.64, b.a * 1.5));
    top(V, b, b.h, col(b.tone, 1.07, b.a * 1.45));
  }

  return {
    maxDpr: 1.5,
    resize(w, h, d) { W = w; H = h; pt.size(w, h, d); dirty = true; },
    layout({ anchor: an, avoid: av }) {
      const moved = !anchor || !an || Math.abs(an.x + an.w / 2 - (anchor.x + anchor.w / 2)) > 8 || (mobile && Math.abs(an.y - anchor.y) > 8);
      anchor = an;
      const next = av.map((r) => ({ ...r }));
      const changed = next.length !== avoid.length || next.some((r, i) => Math.abs(r.x - avoid[i].x) > 8 || Math.abs(r.w - avoid[i].w) > 8);
      avoid = next;
      if (moved || changed) dirty = true;
    },
    frame(t, inp) {
      now = t;
      if (dirty) build();
      // the course being laid: a brick hops into place as the laying point passes along a near row
      const near = Math.max(1, Math.min(rows, 12));
      const phase = t / 3.4;
      const rc = [3, 8, 1, 10, 5, 11, 2, 7][Math.floor(phase) % 8] % near;
      const head = (phase % 1) * 1.3 - 0.15;
      // the pointer, found on the floor
      let Xp = 0, Zp = -1;
      const px = inp.x * W, py = inp.y * H;
      if (inp.on > 0.02 && py > hy + 6) { Zp = (f * CAM) / (py - hy); Xp = ((px - cx) * Zp) / f; }
      while (waves.length && t - waves[0].t0 > 4) waves.shift();

      const up = [];
      for (const b of bricks) {
        let target = 0;
        if (b.row === rc) {
          const d = head - b.sx / W;
          if (d > 0 && d < 0.07) target = 0.3 * (1 - d / 0.07);
        }
        const bx = (b.x0 + b.x1) / 2, bz = (b.za + b.zb) / 2;
        if (Zp > 0) target = Math.max(target, 0.2 * inp.on * (1 + inp.speed * 0.6) * Math.exp(-((bx - Xp) ** 2 + (bz - Zp) ** 2) / 0.16));
        for (const w of waves) {
          const age = t - w.t0;
          const d = Math.hypot(bx - w.x, bz - w.z) - age * 2.3;
          target += 0.26 * Math.exp(-((d / 0.32) ** 2)) * Math.exp(-age * 0.75);
        }
        b.h += (Math.min(0.4, target) - b.h) * 0.22;
        if (b.h > 0.004) up.push(b);
      }
      up.sort((a, b) => b.zb - a.zb);
      V.reset();
      for (const b of up) lifted(b);
      pt.clear();
      pt.drawKept(kept);
      pt.draw(V);
    },
    tap(x, y) {
      let sy = y * H;
      if (sy < hy + 12) sy = hy + 12;
      const z = (f * CAM) / (sy - hy);
      waves.push({ t0: now, x: ((x * W - cx) * z) / f, z });
      if (waves.length > 5) waves.shift();
    },
    // a package was chosen: the wave starts under the stack
    note(x, y) { this.tap(x, Math.max(y, (hy + H) / 2 / H)); },
    destroy() { pt.destroy(); },
  };
}
