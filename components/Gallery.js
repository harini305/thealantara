'use client';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { gallery } from '../lib/content';
import { srcset, src } from '../lib/img';
import { onTouch } from '../lib/touch';
import { reduced, finePointer } from '../lib/motion';
import Lightbox from './Lightbox';

export default function Gallery({ play }) {
  const [set, setSet] = useState(0);
  const [shown, setShown] = useState(0);
  const [box, setBox] = useState(null);
  const grid = useRef(null);
  const label = useRef(null);
  const [text, setText] = useState('');
  const busy = useRef(false);

  // chip switch: the old tiles drop away row by row, the new set is laid in from the left
  useEffect(() => {
    if (set === shown || busy.current) return;
    busy.current = true;
    const tiles = grid.current.querySelectorAll('.tile');
    if (reduced()) { setShown(set); busy.current = false; return; }
    gsap.to(tiles, { opacity: 0, y: 10, duration: 0.18, ease: 'sine.out', stagger: 0.015, onComplete: () => setShown(set) });
  }, [set, shown]);
  useEffect(() => {
    if (!busy.current) return;
    const tiles = grid.current.querySelectorAll('.tile');
    gsap.fromTo(tiles, { opacity: 0, y: -12, scale: 1.04 }, { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: 'power3.out', stagger: { each: 0.045, grid: [2, 4], from: 'start' }, onComplete: () => { busy.current = false; } });
  }, [shown]);

  // Follow Text: the place name sits beside the pointer while it is over a tile (mouse and pen only)
  useEffect(() => {
    const g = grid.current;
    const l = label.current;
    if (!finePointer() || reduced()) return;
    const qx = gsap.quickTo(l, 'x', { duration: 0.35, ease: 'power3.out' });
    const qy = gsap.quickTo(l, 'y', { duration: 0.35, ease: 'power3.out' });
    let idle;
    const mv = (e) => {
      if (e.pointerType === 'touch') return;
      const t = e.target.closest('.tile');
      if (!t) { gsap.to(l, { opacity: 0, duration: 0.2 }); return; }
      setText(t.dataset.label);
      const r = g.getBoundingClientRect();
      qx(e.clientX - r.left + 18);
      qy(e.clientY - r.top + 18);
      gsap.to(l, { opacity: 1, duration: 0.2 });
      clearTimeout(idle);
      idle = setTimeout(() => gsap.to(l, { opacity: 0, duration: 0.3 }), 1200);
    };
    const lv = () => { clearTimeout(idle); gsap.to(l, { opacity: 0, duration: 0.2 }); };
    g.addEventListener('pointermove', mv);
    g.addEventListener('pointerleave', lv);
    g.dataset.follow = 'true';
    return () => { g.removeEventListener('pointermove', mv); g.removeEventListener('pointerleave', lv); clearTimeout(idle); delete g.dataset.follow; };
  }, []);

  const tiles = gallery.sets[shown].tiles;
  const photos = tiles.filter((t) => !t.film);
  return (
    <section id="gallery" className="sec gallery" aria-labelledby="gallery-h">
      <div className="gallery-head">
        <h2 id="gallery-h">{gallery.title}</h2>
        <div className="chips" role="tablist" aria-label="Photo sets">
          {gallery.sets.map((s, i) => (
            <button key={s.id} role="tab" aria-selected={set === i} className="chip" onClick={() => setSet(i)} {...onTouch(() => setSet(i))}>{s.label}</button>
          ))}
        </div>
      </div>
      <div className="grid" ref={grid}>
        {tiles.map((t) => (
          <button
            key={gallery.sets[shown].id + t.img + (t.film || '')}
            className={t.film ? 'tile tile-film' : 'tile'}
            data-label={t.label}
            aria-label={t.film ? t.label : `${t.label}: open photo`}
            onClick={() => (t.film ? play(t.film) : setBox(photos.indexOf(t)))}
          >
            <img src={src(t.img, 640)} srcSet={srcset(t.img)} sizes="(min-width: 900px) 25vw, 50vw" alt="" loading="lazy" />
            {t.film && (
              <span className="play" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
              </span>
            )}
            <span className="tile-cap">{t.label}</span>
          </button>
        ))}
        <span className="follow" ref={label} aria-hidden="true">{text}</span>
      </div>
      <Lightbox
        open={box != null}
        start={box ?? 0}
        onClose={() => setBox(null)}
        label="Gallery"
        items={photos.map((t) => ({ img: t.img, alt: t.label, label: t.label }))}
      />
    </section>
  );
}
