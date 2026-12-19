'use client';
import { useEffect, useRef, useState } from 'react';

// Live 3D backgrounds. Each effect loads only when its section comes near the screen, draws only while
// visible (and the tab is shown), never under reduced motion, and removes itself if WebGL is unavailable,
// leaving the section's plain colour. The canvas sits behind the content (z-index -1 in an isolated section).
const LOADERS = {
  patra: () => import('../lib/bg/patra'),
  courses: () => import('../lib/bg/courses'),
  laid: () => import('../lib/bg/laid'),
};

// Taps on real controls belong to the controls, not the background.
const CONTROLS = 'a, button, input, select, textarea, label, dialog, [role="tab"], .heap, .tray-side';

export default function LiveBackground({ kind, anchor, avoid, delay = 0 }) {
  const ref = useRef(null);
  const [off, setOff] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setOff(true); return; }
    const host = canvas.closest('section');
    const mobile = window.matchMedia('(max-width: 899px), (pointer: coarse)').matches;
    let fx = null;
    let raf = 0;
    let visible = false;
    let dead = false;
    let quality = 1;
    let frames = 0;
    const t0 = performance.now();
    const inp = { x: 0.5, y: 0.5, on: 0, speed: 0, lx: 0, ly: 0 };
    const target = { x: 0.5, y: 0.5, on: 0, px: 0, py: 0, pt: 0, speed: 0 };
    const slow = { n: 0, sum: 0 };

    // where the anchor (the thing the effect gathers round) and the copy boxes are, in canvas px
    const layout = () => {
      if (!fx?.layout) return;
      const c = host.getBoundingClientRect();
      const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height }; };
      const a = anchor && host.querySelector(anchor);
      fx.layout({ anchor: a ? box(a) : null, avoid: avoid ? [...host.querySelectorAll(avoid)].map(box) : [] });
    };
    const size = () => {
      if (!fx) return;
      // measured from the section: a background may skew its own canvas
      const r = { width: canvas.clientWidth, height: canvas.clientHeight };
      const dpr = Math.min(window.devicePixelRatio || 1, fx.maxDpr ?? 1.5) * quality;
      fx.resize(Math.max(1, r.width), Math.max(1, r.height), dpr);
      layout();
    };

    let lastT = 0;
    const loop = (now) => {
      raf = 0;
      if (!fx || !visible || document.hidden) return;
      const t = (now - t0) / 1000;
      const dt = lastT ? Math.min(0.1, t - lastT) : 0.016;
      lastT = t;
      const k = 1 - Math.exp(-dt * 9);
      inp.x += (target.x - inp.x) * k;
      inp.y += (target.y - inp.y) * k;
      inp.on += (target.on - inp.on) * (1 - Math.exp(-dt * 5));
      target.speed *= Math.exp(-dt * 3);
      inp.speed += (Math.min(1, target.speed) - inp.speed) * k;
      // the lean follows the pointer; without one it sways slowly so the depth still reads on touch screens
      const lxT = target.on ? (target.x - 0.5) * 2 : Math.sin(t * 0.21) * 0.4;
      const lyT = target.on ? (target.y - 0.5) * 2 : Math.cos(t * 0.17) * 0.3;
      inp.lx += (lxT - inp.lx) * (1 - Math.exp(-dt * 2.2));
      inp.ly += (lyT - inp.ly) * (1 - Math.exp(-dt * 2.2));
      if (++frames % 30 === 0) layout();
      fx.frame(t, inp);
      if (quality === 1) {
        slow.n++; slow.sum += dt;
        if (slow.n === 90) {
          if (slow.sum / slow.n > 0.026) { quality = 0.66; size(); }
          slow.n = 0; slow.sum = 0;
        }
      }
      raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!raf && fx && visible && !document.hidden) { lastT = 0; raf = requestAnimationFrame(loop); } };

    const rel = (e) => { const r = host.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, r]; };
    const onMove = (e) => {
      const [x, y, r] = rel(e);
      const now = performance.now();
      if (target.pt && now - target.pt < 120) {
        const dts = Math.max(8, now - target.pt) / 1000;
        target.speed = Math.min(1.5, target.speed + Math.hypot(e.clientX - target.px, e.clientY - target.py) / dts / Math.max(r.width, 600) * 0.12);
      }
      target.px = e.clientX; target.py = e.clientY; target.pt = now;
      target.x = x; target.y = y; target.on = 1;
    };
    const onLeave = () => { target.on = 0; };
    const onDown = (e) => {
      onMove(e);
      if (e.target.closest?.(CONTROLS)) return;
      const [x, y] = rel(e);
      fx?.tap?.(x, y);
    };
    const onUp = (e) => { if (e.pointerType !== 'mouse') onLeave(); };
    // the section's own interaction talks to its background: { bg, cx, cy, k, color }
    const onNote = (e) => {
      const d = e.detail || {};
      if (d.bg !== kind || !fx?.note) return;
      const r = host.getBoundingClientRect();
      fx.note((d.cx - r.left) / r.width, (d.cy - r.top) / r.height, d.k, d);
    };

    const start = async () => {
      try {
        const mod = await LOADERS[kind]();
        if (dead) return;
        fx = mod.create(canvas, { mobile });
      } catch {
        setOff(true);
        return;
      }
      size();
      kick();
    };

    let started = false;
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible && !started) {
        started = true;
        const go = () => (window.requestIdleCallback ? requestIdleCallback(start, { timeout: 800 }) : setTimeout(start, 60));
        // the hero waits for the page to finish loading, so the effect never competes with the first paint
        if (delay) {
          const later = () => setTimeout(go, delay);
          if (document.readyState === 'complete') later(); else window.addEventListener('load', later, { once: true });
        } else go();
      }
      kick();
    }, { rootMargin: '200px 0px' });
    io.observe(host);
    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    const onVis = () => kick();
    document.addEventListener('visibilitychange', onVis);
    host.addEventListener('pointermove', onMove, { passive: true });
    host.addEventListener('pointerdown', onDown, { passive: true });
    host.addEventListener('pointerup', onUp, { passive: true });
    host.addEventListener('pointerleave', onLeave, { passive: true });
    host.addEventListener('pointercancel', onLeave, { passive: true });
    window.addEventListener('alt:bg', onNote);
    const onLost = (e) => { e.preventDefault(); setOff(true); };
    canvas.addEventListener('webglcontextlost', onLost);

    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerdown', onDown);
      host.removeEventListener('pointerup', onUp);
      host.removeEventListener('pointerleave', onLeave);
      host.removeEventListener('pointercancel', onLeave);
      window.removeEventListener('alt:bg', onNote);
      canvas.removeEventListener('webglcontextlost', onLost);
      fx?.destroy();
    };
  }, [kind, anchor, avoid, delay]);

  if (off) return null;
  return <canvas ref={ref} className={`bg-live bg-${kind}`} aria-hidden="true" />;
}
