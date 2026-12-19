// "Laid in terracotta": a photo is laid over a frame as bricks, course by course from the ground up.
// Each brick is a slice of the photo (a full-frame face offset inside an overflow-hidden brick),
// so only transform and opacity are animated.
import gsap from 'gsap';

const BRICK = '#A44A2C';

function plan(W, H, o) {
  const rows = o.rows;
  const h = H / rows;
  const unit = Math.max(h * (o.aspect || 2.3), 40);
  const out = [];
  for (let r = 0; r < rows; r++) {
    const y = r * h;
    const row = [];
    let x = 0;
    if (o.bond === 'running' && r % 2) x = -unit / 2;
    if (o.bond === 'flemish' && r % 2) x = -unit * 0.25;
    let i = 0;
    while (x < W) {
      let w = unit;
      if (o.bond === 'flemish') w = i % 2 ? unit * 0.5 : unit;
      const x0 = Math.max(0, x);
      const x1 = Math.min(W, x + w);
      if (x1 - x0 > 2) row.push({ x: x0, y, w: x1 - x0, h });
      x += w;
      i++;
    }
    out.push(row);
  }
  return out;
}

function order(row, dir, courseIdx) {
  const n = row.length;
  const idx = row.map((_, i) => i);
  if (dir === 'rtl' || (dir === 'alt' && courseIdx % 2)) return idx.reverse();
  if (dir === 'centre') {
    const c = (n - 1) / 2;
    return idx.sort((a, b) => Math.abs(a - c) - Math.abs(b - c));
  }
  return idx;
}

function build(frame, url, o) {
  const W = frame.clientWidth;
  const H = frame.clientHeight;
  const layer = document.createElement('div');
  layer.className = 'lay';
  layer.setAttribute('aria-hidden', 'true');
  const rows = plan(W, H, o);
  const courses = [];
  rows.forEach((row) => {
    const bricks = row.map((b) => {
      const el = document.createElement('div');
      el.className = 'brick';
      el.style.cssText = `left:${b.x}px;top:${b.y}px;width:${b.w + 0.6}px;height:${b.h + 0.6}px`;
      const face = document.createElement('div');
      face.className = 'brick-face';
      face.style.cssText = `left:${-b.x}px;top:${-b.y}px;width:${W}px;height:${H}px;background-image:url("${url}");background-position:${o.pos || '50% 50%'}`;
      const tint = document.createElement('div');
      tint.className = 'brick-tint';
      tint.style.background = BRICK;
      el.append(face, tint);
      layer.appendChild(el);
      return { el, tint, face };
    });
    courses.push(bricks);
  });
  frame.appendChild(layer);
  return { layer, courses };
}

// timeline that lays the bricks; courses go bottom-up, or outward from `fromRow`
function timeline(courses, o) {
  const tl = gsap.timeline({ paused: true });
  const n = courses.length;
  let seq = courses.map((c, r) => r).reverse();
  if (o.fromRow != null) {
    const f = Math.min(n - 1, Math.max(0, o.fromRow));
    seq = courses.map((c, r) => r).sort((a, b) => Math.abs(a - f) - Math.abs(b - f) || b - a);
  }
  const drop = o.drop ?? 14;
  seq.forEach((r, k) => {
    const row = courses[r];
    const ord = order(row, o.dir, k);
    ord.forEach((i, j) => {
      const b = row[i];
      const t = k * o.courseGap + j * o.stagger;
      tl.fromTo(b.el, { y: -drop, scale: 1.06, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: o.brick, ease: 'power3.out', force3D: true }, t);
      tl.fromTo(b.tint, { opacity: 0.8 }, { opacity: 0, duration: o.brick * 1.1, ease: 'sine.out' }, t + o.brick * 0.25);
    });
  });
  return tl;
}

const BONDS = ['running', 'stack', 'flemish'];
const DIRS = ['ltr', 'alt', 'centre', 'rtl'];

// One change: lay `url` over `frame`, resolve when the last brick has set.
export function lay(frame, url, opts = {}) {
  const o = {
    rows: 7,
    bond: 'running',
    dir: 'ltr',
    courseGap: 0.2,
    stagger: 0.05,
    brick: 0.5,
    ...opts,
  };
  const { layer, courses } = build(frame, url, o);
  const tl = timeline(courses, o);
  return new Promise((resolve) => {
    tl.eventCallback('onComplete', () => resolve(() => layer.remove()));
    tl.play();
  });
}

// variation n of the hero lay: bond, direction and course count turn each change
export function variation(n, narrow) {
  return {
    bond: BONDS[n % BONDS.length],
    dir: DIRS[n % DIRS.length],
    rows: narrow ? 5 + (n % 2) : 6 + (n % 4),
  };
}

// Scroll-driven version for a frame whose own photo is laid as the section arrives.
// Returns a paused timeline; the faces follow whatever photo the frame's <img> shows now.
export function layScrub(frame, img, opts = {}) {
  const o = { rows: 5, bond: 'running', dir: 'alt', courseGap: 0.22, stagger: 0.06, brick: 0.45, drop: 22, ...opts };
  const url = img.currentSrc || img.src;
  const { layer, courses } = build(frame, url, o);
  const faces = courses.flat().map((b) => b.face);
  const tl = timeline(courses, o);
  let shown = true;
  const show = (on) => {
    if (on === shown) return;
    shown = on;
    if (on) {
      const u = img.currentSrc || img.src;
      faces.forEach((f) => { f.style.backgroundImage = `url("${u}")`; });
    }
    layer.style.visibility = on ? 'visible' : 'hidden';
    img.style.opacity = on ? '0' : '';
  };
  img.style.opacity = '0';
  tl.eventCallback('onUpdate', () => show(tl.progress() < 0.999));
  return { tl, kill: () => { tl.kill(); layer.remove(); img.style.opacity = ''; } };
}
