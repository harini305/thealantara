'use client';
import { useRef, useState } from 'react';
import gsap from 'gsap';
import { story } from '../lib/content';
import { srcset, fit, src } from '../lib/img';
import { lay } from '../lib/lay';
import { onTouch } from '../lib/touch';
import { reduced, decode } from '../lib/motion';

export default function Story() {
  const [on, setOn] = useState(0);
  const tall = useRef(null);
  const smalls = useRef([]);
  const busy = useRef(false);
  const want = useRef(0);

  async function go(i) {
    want.current = i;
    setOn(i);
    if (busy.current) return;
    busy.current = true;
    while (true) {
      const t = story.tabs[want.current];
      const img = tall.current.querySelector('img');
      if (img.dataset.k === t.imgs[0].img) break;
      const url = await decode(fit(t.imgs[0].img, tall.current.clientWidth));
      const rm = reduced();
      const fades = smalls.current.map(async (box, j) => {
        const im = box.querySelector('img');
        const d = t.imgs[j + 1];
        const u = await decode(fit(d.img, box.clientWidth));
        await gsap.to(im, { opacity: 0, duration: 0.18, ease: 'sine.out' });
        im.removeAttribute('srcset'); im.src = u; im.alt = d.alt;
        await gsap.to(im, { opacity: 1, duration: 0.3, ease: 'sine.out' });
      });
      if (rm) {
        await gsap.to(img, { opacity: 0, duration: 0.18 });
        img.removeAttribute('srcset'); img.src = url;
        await gsap.to(img, { opacity: 1, duration: 0.3 });
      } else {
        const done = await lay(tall.current, url, { rows: 3, bond: 'running', dir: 'alt', courseGap: 0.12, stagger: 0.04, brick: 0.36, drop: 10 });
        img.removeAttribute('srcset'); img.src = url;
        try { await img.decode(); } catch { /* ok */ }
        requestAnimationFrame(done);
      }
      img.alt = t.imgs[0].alt;
      img.dataset.k = t.imgs[0].img;
      await Promise.all(fades);
    }
    busy.current = false;
  }

  const t0 = story.tabs[0];
  return (
    <section id="story" className="sec story" aria-labelledby="story-h">
      <div className="story-text">
        <div className="tabs" role="tablist" aria-label="Our story">
          {story.tabs.map((t, i) => (
            <button
              key={t.id}
              role="tab"
              id={`story-tab-${t.id}`}
              aria-selected={on === i}
              aria-controls="story-panel"
              className="tab"
              onClick={() => go(i)}
              {...onTouch(() => go(i))}
            >{t.label}</button>
          ))}
        </div>
        <h2 id="story-h">{story.title}</h2>
        <div className="stack" id="story-panel" role="tabpanel" aria-labelledby={`story-tab-${story.tabs[on].id}`}>
          {story.tabs.map((t, i) => (
            <div key={t.id} className="stack-item" data-on={on === i} aria-hidden={on !== i}>
              <p>{t.text}</p>
              <p className="fact"><span>{t.fact[0]}</span> {t.fact[1]}</p>
            </div>
          ))}
        </div>
        <a className="btn btn-maroon" href="#rooms">See the rooms</a>
      </div>
      <div className="story-photos">
        <figure className="ph ph-tall" ref={tall} data-lay>
          <img data-k={t0.imgs[0].img} src={src(t0.imgs[0].img, 1280)} srcSet={srcset(t0.imgs[0].img)} sizes="(min-width: 900px) 28vw, 100vw" alt={t0.imgs[0].alt} loading="lazy" />
        </figure>
        {[1, 2].map((j) => (
          <figure key={j} className="ph" ref={(el) => { smalls.current[j - 1] = el; }}>
            <img src={src(t0.imgs[j].img, 640)} srcSet={srcset(t0.imgs[j].img)} sizes="(min-width: 900px) 22vw, 50vw" alt={t0.imgs[j].alt} loading="lazy" />
          </figure>
        ))}
      </div>
    </section>
  );
}
