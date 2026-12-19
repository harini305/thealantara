'use client';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import Modal from './Modal';
import { src } from '../lib/img';
import { reduced } from '../lib/motion';

// Photo viewer: arrow keys, swipe, and Previous / Next text buttons.
export default function Lightbox({ open, onClose, items, start = 0, label }) {
  const [i, setI] = useState(start);
  const img = useRef(null);
  const x0 = useRef(null);
  useEffect(() => { if (open) setI(start); }, [open, start]);
  const go = (d) => setI((v) => (v + d + items.length) % items.length);
  useEffect(() => {
    if (!open) return;
    const k = (e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  });
  useEffect(() => {
    if (img.current && !reduced()) gsap.fromTo(img.current, { opacity: 0, scale: 0.98 }, { opacity: 1, scale: 1, duration: 0.3, ease: 'power3.out' });
  }, [i]);
  const it = items[i];
  return (
    <Modal open={open} onClose={onClose} label={label} className="modal-lb">
      {it && (
        <div
          className="lb"
          onPointerDown={(e) => { x0.current = e.clientX; }}
          onPointerUp={(e) => { if (x0.current == null) return; const d = e.clientX - x0.current; x0.current = null; if (Math.abs(d) > 40) go(d < 0 ? 1 : -1); }}
        >
          <img ref={img} src={src(it.img, 1920)} alt={it.alt || ''} />
          <div className="lb-bar">
            <button className="link" onClick={() => go(-1)}>Previous</button>
            <span>{it.label || label} · {i + 1} of {items.length}</span>
            <button className="link" onClick={() => go(1)}>Next</button>
          </div>
        </div>
      )}
    </Modal>
  );
}
