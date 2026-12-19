'use client';
import { useState } from 'react';
import { rooms } from '../lib/content';
import { srcset, src } from '../lib/img';
import Lightbox from './Lightbox';

export default function Rooms({ ask }) {
  const [flipped, setFlipped] = useState(null);
  const [box, setBox] = useState(null);
  return (
    <section id="rooms" className="sec rooms" aria-labelledby="rooms-h">
      <div className="rooms-head">
        <h2 id="rooms-h">{rooms.title}</h2>
        <p>{rooms.intro}</p>
      </div>
      <ul className="rooms-row">
        {rooms.list.map((r) => (
          <li key={r.id} className="flip" data-flipped={flipped === r.id}>
            <div className="flip-in">
              <button
                className="flip-front"
                aria-label={`${r.name}: show details`}
                onClick={() => setFlipped(flipped === r.id ? null : r.id)}
              >
                <img src={src(r.img, 640)} srcSet={srcset(r.img)} sizes="(min-width: 900px) 24vw, 80vw" alt="" loading="lazy" />
                <span className="flip-cap">
                  <span className="flip-name">{r.name}</span>
                  <span className="flip-facts">{r.facts}</span>
                </span>
              </button>
              <div className="flip-back">
                <img className="flip-back-img" src={src(r.img2, 640)} alt="" loading="lazy" />
                <div className="flip-back-body">
                  <h3>{r.name}</h3>
                  <p>{r.text}</p>
                  <ul className="ticks">
                    {r.features.map((f) => <li key={f}>{f}</li>)}
                  </ul>
                  <div className="btns">
                    <button className="btn btn-maroon btn-sm" onClick={() => ask(`${r.name}: availability`)}>Check availability</button>
                    <button className="link" onClick={() => setBox(r)}>See photos</button>
                  </div>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <Lightbox
        open={!!box}
        onClose={() => setBox(null)}
        label={box ? `${box.name} photos` : ''}
        items={box ? box.gallery.map((k) => ({ img: k, alt: box.name })) : []}
      />
    </section>
  );
}
