'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { canang, spaMenu, spaNote } from '../lib/content';
import { srcset, fit, src } from '../lib/img';
import { lay } from '../lib/lay';
import { reduced, decode } from '../lib/motion';
import Modal from './Modal';
import LiveBackground from './LiveBackground';

// each flower's colour for the gold patra background
const HUE = { red: [214, 64, 72], white: [246, 240, 230], yellow: [236, 190, 60], violet: [164, 112, 204] };
const bg = (detail) => window.dispatchEvent(new CustomEvent('alt:bg', { detail: { bg: 'patra', ...detail } }));

// Tray geometry in the 600 x 600 viewBox
const C = 300;
const A = 158;
const B = 442;
const TRI = {
  top: [[A, A], [B, A], [C, C]],
  right: [[B, A], [B, B], [C, C]],
  bottom: [[B, B], [A, B], [C, C]],
  left: [[A, B], [A, A], [C, C]],
};
const EDGE = {
  top: `M${A + 10} ${A + 8} H${B - 10}`,
  right: `M${B - 8} ${A + 10} V${B - 10}`,
  bottom: `M${B - 10} ${B - 8} H${A + 10}`,
  left: `M${A + 8} ${B - 10} V${A + 10}`,
};
const centroid = (t) => [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3];

// seeded petal positions inside a triangle
function petals(side, n = 24) {
  let s = side.length * 97 + 13;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const t = TRI[side];
  const out = [];
  for (let i = 0; i < n; i++) {
    let u = r(), v = r();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    // keep petals away from the centre point
    const w = 1 - u - v;
    const k = 0.08;
    const x = t[0][0] * (u + w * k) + t[1][0] * (v + w * k) + t[2][0] * w * (1 - 2 * k);
    const y = t[0][1] * (u + w * k) + t[1][1] * (v + w * k) + t[2][1] * w * (1 - 2 * k);
    out.push({ x, y, a: Math.round(r() * 180), rx: 13 + r() * 6, ry: 8 + r() * 3 });
  }
  return out;
}

function Heap({ tex, small }) {
  const pts = [[0, -10, 20], [-14, 2, 70], [14, 4, 120], [-4, 14, 160], [6, -2, 40], [-10, -14, 100], [12, -14, 150]];
  return (
    <svg viewBox="-34 -34 68 68" className={small ? 'heap-svg heap-svg-s' : 'heap-svg'} aria-hidden="true">
      {pts.map(([x, y, a], i) => (
        <ellipse key={i} cx={x} cy={y} rx="13" ry="8" transform={`rotate(${a} ${x} ${y})`} fill={`url(#tex-${tex})`} />
      ))}
    </svg>
  );
}

export default function Canang({ ask, play }) {
  const [active, setActive] = useState('pesisi');
  const [placed, setPlaced] = useState([]);
  const [menu, setMenu] = useState(false);
  const [menuTab, setMenuTab] = useState('body');
  const wrap = useRef(null);
  const svg = useRef(null);
  const ghost = useRef(null);
  const big = useRef(null);
  const small = useRef(null);
  const panel = useRef(null);
  const busy = useRef(false);
  const want = useRef('pesisi');
  const drag = useRef(null);
  const P = useMemo(() => Object.fromEntries(Object.keys(TRI).map((s) => [s, petals(s)])), []);
  const byId = (id) => canang.flowers.find((f) => f.id === id);
  const complete = placed.length === 4;

  // photo swap: the large photo is re-laid in three courses, the small one fades
  async function show(id) {
    want.current = id;
    setActive(id);
    if (busy.current) return;
    busy.current = true;
    while (true) {
      const f = byId(want.current);
      const img = big.current.querySelector('img');
      if (img.dataset.k === f.imgs[0].img) break;
      const url = await decode(fit(f.imgs[0].img, big.current.clientWidth));
      const s = small.current.querySelector('img');
      const su = await decode(fit(f.imgs[1].img, small.current.clientWidth));
      const fade = (async () => {
        await gsap.to(s, { opacity: 0, duration: 0.16 });
        s.removeAttribute('srcset'); s.src = su; s.alt = f.imgs[1].alt;
        await gsap.to(s, { opacity: 1, duration: 0.3 });
      })();
      if (reduced()) {
        img.removeAttribute('srcset'); img.src = url;
      } else {
        const done = await lay(big.current, url, { rows: 3, bond: 'flemish', dir: 'centre', courseGap: 0.12, stagger: 0.04, brick: 0.36, drop: 10 });
        img.removeAttribute('srcset'); img.src = url;
        try { await img.decode(); } catch { /* ok */ }
        requestAnimationFrame(done);
      }
      img.alt = f.imgs[0].alt;
      img.dataset.k = f.imgs[0].img;
      await fade;
    }
    busy.current = false;
  }

  // screen point of a tray side's centre
  function target(side) {
    const r = svg.current.getBoundingClientRect();
    const [x, y] = centroid(TRI[side]);
    return [r.left + (x / 600) * r.width, r.top + (y / 600) * r.height];
  }

  async function place(id, from) {
    const f = byId(id);
    if (placed.includes(id)) { show(id); return; }
    const rm = reduced();
    const g = ghost.current;
    if (!rm && from) {
      const [tx, ty] = target(f.side);
      g.dataset.tex = f.tex;
      g.querySelectorAll('ellipse').forEach((e) => e.setAttribute('fill', `url(#tex-${f.tex})`));
      gsap.set(g, { x: from[0], y: from[1], opacity: 1, scale: 1, display: 'block' });
      await gsap.to(g, { x: tx, y: ty, scale: 0.7, duration: 0.55, ease: 'power3.out' });
      gsap.to(g, { opacity: 0, duration: 0.15, onComplete: () => gsap.set(g, { display: 'none' }) });
    }
    setPlaced((p) => (p.includes(id) ? p : [...p, id]));
    show(id);
    if (matchMedia('(max-width: 899px)').matches) panel.current.scrollIntoView({ behavior: rm ? 'auto' : 'smooth', block: 'nearest' });
  }

  // petals settle and the side's gold line draws when a flower is placed
  const prev = useRef([]);
  useEffect(() => {
    const added = placed.filter((p) => !prev.current.includes(p));
    if (!placed.length && prev.current.length) bg({ k: -1, cx: 0, cy: 0 });
    prev.current = placed;
    // the background answers: a ring in the flower's colour blooms from the side it was placed on
    added.forEach((id) => {
      const f = byId(id);
      const [cx, cy] = target(f.side);
      bg({ k: canang.flowers.indexOf(f), cx, cy, color: HUE[f.tex] });
    });
    if (placed.length === 4 && added.length) {
      const r = svg.current.getBoundingClientRect();
      setTimeout(() => bg({ k: 4, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }), 400);
    }
    const rm = reduced();
    added.forEach((id) => {
      const side = byId(id).side;
      const line = svg.current.querySelector(`[data-edge="${side}"]`);
      // the petals themselves settle by a CSS keyframe (.tray-side[data-on] .petal), no per-frame script
      if (rm) { gsap.set(line, { strokeDashoffset: 0 }); return; }
      gsap.fromTo(line, { strokeDashoffset: 300 }, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.out', delay: 0.2 });
    });
    const rim = svg.current.querySelector('.tray-rim-line');
    if (placed.length === 4) gsap.to(rim, { strokeDashoffset: 0, duration: rm ? 0 : 1.1, ease: 'power2.inOut', delay: rm ? 0 : 0.35 });
    else gsap.set(rim, { strokeDashoffset: 1300 });
  }, [placed]); // eslint-disable-line react-hooks/exhaustive-deps

  // drag a flower from its heap onto the tray (a short press counts as a click)
  function down(e, id) {
    if (e.button !== 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    drag.current = { id, x: e.clientX, y: e.clientY, from: [r.left + r.width / 2, r.top + r.height * 0.4], moved: false, el: e.currentTarget };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e) {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
    const g = ghost.current;
    if (!d.moved) {
      d.moved = true;
      const f = byId(d.id);
      g.querySelectorAll('ellipse').forEach((el) => el.setAttribute('fill', `url(#tex-${f.tex})`));
      gsap.set(g, { display: 'block', opacity: 1, scale: 1.05 });
    }
    gsap.set(g, { x: e.clientX, y: e.clientY });
  }
  function up(e) {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (!d.moved) { place(d.id, d.from); return; }
    const r = svg.current.getBoundingClientRect();
    const inTray = e.clientX > r.left + r.width * 0.2 && e.clientX < r.right - r.width * 0.2 && e.clientY > r.top + r.height * 0.2 && e.clientY < r.bottom - r.height * 0.2;
    if (inTray) place(d.id, [e.clientX, e.clientY]);
    else gsap.to(ghost.current, { x: d.from[0], y: d.from[1], opacity: 0, duration: 0.35, ease: 'power3.out', onComplete: () => gsap.set(ghost.current, { display: 'none' }) });
  }
  function keys(e, i) {
    const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    const btns = wrap.current.querySelectorAll('.heap');
    btns[(i + dir + btns.length) % btns.length].focus();
  }

  const f = byId(active);
  const f0 = canang.flowers[0];
  const topics = canang.flowers.filter((x) => placed.includes(x.id)).map((x) => x.topic);

  return (
    <section id="experiences" className="sec canang has-live" aria-labelledby="canang-h">
      <LiveBackground kind="patra" anchor=".tray-wrap" avoid=".canang-head, .canang-panel, .canang-status, .heap" />
      <div className="canang-left">
        <div className="canang-head">
          <h2 id="canang-h">{canang.title}</h2>
          <p>{canang.line}</p>
        </div>
        <div className="tray-wrap" ref={wrap}>
          <svg ref={svg} className="tray" viewBox="0 0 600 600" role="img" aria-label={`Canang tray with ${placed.length} of 4 flowers placed`}>
            <defs>
              {canang.flowers.map((x) => (
                <pattern key={x.tex} id={`tex-${x.tex}`} patternUnits="userSpaceOnUse" width="90" height="40">
                  <image href={`/tex/${x.tex}.webp`} width="90" height="40" preserveAspectRatio="xMidYMid slice" />
                </pattern>
              ))}
              <pattern id="weave" patternUnits="userSpaceOnUse" width="18" height="18" patternTransform="rotate(45)">
                <rect width="18" height="18" fill="#D8C98C" />
                <rect width="9" height="18" fill="#C7B675" />
                <path d="M0 0V18M9 0V18" stroke="#A9975A" strokeWidth="0.8" />
              </pattern>
              <pattern id="leaf" patternUnits="userSpaceOnUse" width="14" height="14" patternTransform="rotate(-45)">
                <rect width="14" height="14" fill="#55602D" />
                <path d="M0 7H14" stroke="#6B7838" strokeWidth="1.2" />
              </pattern>
              {Object.entries(TRI).map(([s, t]) => (
                <clipPath key={s} id={`clip-${s}`}><polygon points={t.map((p) => p.join(',')).join(' ')} /></clipPath>
              ))}
            </defs>
            <rect x="138" y="142" width="340" height="340" rx="8" fill="rgba(20,0,8,.35)" />
            <rect x="130" y="130" width="340" height="340" rx="8" fill="url(#weave)" />
            <rect x={A} y={A} width={B - A} height={B - A} rx="3" fill="url(#leaf)" />
                        {Object.keys(TRI).map((s) => {
              const fl = canang.flowers.find((x) => x.side === s);
              const on = placed.includes(fl.id);
              return (
                <g key={s} data-side={s} data-on={on} clipPath={`url(#clip-${s})`} className="tray-side" onClick={() => on && show(fl.id)}>
                  {P[s].map((p, i) => (
                    <g key={i} className="petal" style={{ animationDelay: `${i * 18}ms` }}>
                      <ellipse cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} transform={`rotate(${p.a} ${p.x} ${p.y})`} fill={`url(#tex-${fl.tex})`} />
                    </g>
                  ))}
                </g>
              );
            })}
            {Object.keys(TRI).map((s) => (
              <path key={s} data-edge={s} d={EDGE[s]} className="tray-edge" />
            ))}
            <path className="tray-guide" d={`M${A} ${A} L${B} ${B} M${B} ${A} L${A} ${B}`} />
            <path className="tray-heart" d={`M${C} ${C - 16} L${C + 16} ${C} L${C} ${C + 16} L${C - 16} ${C} Z`} />
            <rect className="tray-rim-line" x="130" y="130" width="340" height="340" rx="8" />
          </svg>
          {canang.flowers.map((x, i) => (
            <button
              key={x.id}
              className="heap"
              data-side={x.side}
              data-placed={placed.includes(x.id)}
              data-active={active === x.id}
              aria-pressed={placed.includes(x.id)}
              aria-label={`${x.flower} flower: ${x.name}${placed.includes(x.id) ? ', placed' : ''}`}
              onPointerDown={(e) => down(e, x.id)}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={() => { drag.current = null; gsap.set(ghost.current, { display: 'none' }); }}
              onClick={(e) => { if (e.detail === 0) place(x.id, null); }}
              onKeyDown={(e) => keys(e, i)}
            >
              <Heap tex={x.tex} />
              <span className="heap-label">{x.short}</span>
            </button>
          ))}
        </div>
        <div className="canang-status" aria-live="polite">
          {complete ? (
            <>
              <button className="btn btn-gold" onClick={() => ask(`My stay: ${topics.join(', ')}`)}>Plan these into my stay</button>
              <button className="link link-light" onClick={() => setPlaced([])}>Clear the tray</button>
            </>
          ) : (
            <>
              <span>{placed.length} of 4 flowers placed</span>
              {placed.length > 0 && <button className="link link-light" onClick={() => setPlaced([])}>Clear the tray</button>}
            </>
          )}
        </div>
      </div>

      <div className="canang-panel" ref={panel}>
        <div className="canang-photos">
          <figure className="ph ph-big" ref={big}>
            <img data-k={f0.imgs[0].img} src={src(f0.imgs[0].img, 1280)} srcSet={srcset(f0.imgs[0].img)} sizes="(min-width: 900px) 34vw, 100vw" alt={f0.imgs[0].alt} loading="lazy" />
          </figure>
          <figure className="ph ph-small" ref={small}>
            <img src={src(f0.imgs[1].img, 640)} srcSet={srcset(f0.imgs[1].img)} sizes="(min-width: 900px) 18vw, 40vw" alt={f0.imgs[1].alt} loading="lazy" />
          </figure>
        </div>
        <div className="stack" aria-live="polite">
          {canang.flowers.map((x) => (
            <div key={x.id} className="stack-item canang-copy" data-on={active === x.id} aria-hidden={active !== x.id}>
              <h3>{x.name}</h3>
              <p>{x.text}</p>
              <dl className="facts">
                {x.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
              </dl>
              <div className="btns">
                <button
                  className="btn btn-gold"
                  tabIndex={active === x.id ? 0 : -1}
                  onClick={() => (x.action.video ? play(x.action.video) : x.action.menu ? setMenu(true) : ask(x.topic))}
                >{x.action.label}</button>
                {!x.action.topic && <button className="link link-light" tabIndex={active === x.id ? 0 : -1} onClick={() => ask(x.topic)}>Ask about it</button>}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="canang-ghost" ref={ghost} aria-hidden="true"><Heap tex="red" /></div>

      <Modal open={menu} onClose={() => setMenu(false)} label="Pudak Spa treatments and prices" className="modal-menu">
        <h3>Pudak Spa treatments</h3>
        <div className="tabs" role="tablist" aria-label="Treatment groups">
          {spaMenu.map((g) => (
            <button key={g.id} role="tab" className="tab" aria-selected={menuTab === g.id} onClick={() => setMenuTab(g.id)}>{g.label}</button>
          ))}
        </div>
        <ul className="menu-list">
          {spaMenu.find((g) => g.id === menuTab).items.map(([n, d, p, t]) => (
            <li key={n}>
              <div className="menu-top"><strong>{n}</strong><span>{d} · {p}</span></div>
              <p>{t}</p>
            </li>
          ))}
        </ul>
        <p className="menu-note">{spaNote}</p>
        <button className="btn btn-maroon" onClick={() => { setMenu(false); ask('Treatments at Pudak Spa'); }}>Ask about a treatment</button>
      </Modal>
    </section>
  );
}
