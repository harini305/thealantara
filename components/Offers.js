'use client';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { offers } from '../lib/content';
import { srcset, src } from '../lib/img';
import { onTouch } from '../lib/touch';
import { reduced } from '../lib/motion';
import Modal from './Modal';
import LiveBackground from './LiveBackground';

const POSE = [
  { rotation: 0, x: 0, y: 0, opacity: 1 },
  { rotation: -3.5, x: -16, y: 10, opacity: 1 },
  { rotation: 3, x: 14, y: 18, opacity: 1 },
];
const HIDDEN = { rotation: 0, x: 0, y: 0, opacity: 1 };

export default function Offers({ ask }) {
  const [on, setOn] = useState(0);
  const [isle, setIsle] = useState(0);
  const [all, setAll] = useState(false);
  const order = useRef(offers.list.map((_, i) => i));
  const cards = useRef([]);
  const first = useRef(true);

  // the chosen postcard: the top card slides out sideways and tucks under, the chosen one comes to the top
  useEffect(() => {
    const ord = order.current;
    const rm = reduced() || first.current;
    const top = ord[0];
    if (top !== on) {
      order.current = [on, ...ord.filter((i) => i !== on)];
    }
    const pose = () => order.current.forEach((ci, d) => {
      const el = cards.current[ci];
      el.style.zIndex = String(10 - d);
      gsap.to(el, { ...(POSE[d] || HIDDEN), duration: rm ? 0 : 0.5, ease: 'power3.out' });
    });
    if (!rm && top !== on) {
      const out = cards.current[top];
      // the terrace answers the shuffle with a wave of bricks from under the stack
      const r = cards.current[on].getBoundingClientRect();
      window.dispatchEvent(new CustomEvent('alt:bg', { detail: { bg: 'courses', cx: r.left + r.width / 2, cy: r.bottom } }));
      gsap.timeline()
        .to(out, { x: '-62%', rotation: -9, duration: 0.3, ease: 'power2.inOut' })
        .add(pose);
    } else pose();
    first.current = false;
  }, [on]);

  // every package (and each island) is rendered in one grid cell, so the list never moves when the panel changes
  const panels = offers.list.flatMap((o, i) => (o.pick ? o.pick.map((x, j) => ({ i, j, key: x.id, pick: o.pick, name: `${x.name} package`, text: x.text, inc: x.inc, tour: x.tour, facts: [o.stay, 'Suite Room'].join(' · ') })) : [{ i, j: 0, key: o.id, name: `${o.name} package`, text: o.text, inc: o.inc, facts: [o.stay, 'Suite Room', o.dates].filter(Boolean).join(' · ') }]));
  const cur = panels.find((x) => x.i === on && x.j === (offers.list[on].pick ? isle : 0));

  return (
    <section id="offers" className="sec offers has-live" aria-labelledby="offers-h">
      <LiveBackground kind="courses" anchor=".offers-stack" avoid=".offers-body" />
      <div className="offers-stack" aria-hidden="true">
        {offers.list.map((o, i) => (
          <figure key={o.id} className="postcard" ref={(el) => { cards.current[i] = el; }}>
            <img src={src(o.img, 1280)} srcSet={srcset(o.img)} sizes="(min-width: 900px) 40vw, 90vw" alt="" loading="lazy" />
          </figure>
        ))}
      </div>
      <div className="offers-body">
        <h2 id="offers-h">{offers.title}</h2>
        <div className="offers-grid">
          <ul className="offers-list" role="tablist" aria-label="Packages" aria-orientation="vertical">
            {offers.list.map((o, i) => (
              <li key={o.id}>
                <button role="tab" aria-selected={on === i} aria-controls="offer-panel" className="offer-tab" onClick={() => setOn(i)} {...onTouch(() => setOn(i))}>
                  <span>{o.name}</span>
                  <small>{o.stay}</small>
                </button>
              </li>
            ))}
          </ul>
          <div className="stack offer-stack" id="offer-panel" role="tabpanel" aria-label={cur.name}>
            {panels.map((x) => {
              const live = x === cur;
              return (
                <div key={x.key} className="stack-item offer-panel" data-on={live} aria-hidden={!live}>
                  {x.pick && (
                    <div className="seg" role="group" aria-label="Choose the island">
                      {x.pick.map((y, k) => (
                        <button key={y.id} tabIndex={live ? 0 : -1} aria-pressed={x.j === k} onClick={() => setIsle(k)}>{y.name}</button>
                      ))}
                    </div>
                  )}
                  <p className="offer-text">{x.text}</p>
                  <ul className="ticks ticks-2">
                    {x.inc.slice(0, 4).map((y) => <li key={y}>{y}</li>)}
                  </ul>
                  <p className="fact">{x.facts}</p>
                  <div className="btns">
                    <button className="btn btn-maroon" tabIndex={live ? 0 : -1} onClick={() => ask(`${x.name}: availability`)}>Book this package</button>
                    <button className="link" tabIndex={live ? 0 : -1} onClick={() => setAll(true)}>All {x.inc.length} inclusions</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <p className="offers-note">{offers.voucher}</p>
      </div>
      <Modal open={all} onClose={() => setAll(false)} label={`${cur.name} inclusions`} className="modal-menu">
        <h3>{cur.name}</h3>
        <p className="fact">{cur.facts}</p>
        <ul className="ticks">{cur.inc.map((x) => <li key={x}>{x}</li>)}</ul>
        {cur.tour && <p className="menu-note">{cur.tour}</p>}
        <button className="btn btn-maroon" onClick={() => { setAll(false); ask(`${cur.name}: availability`); }}>Book this package</button>
      </Modal>
    </section>
  );
}
