'use client';
import { useEffect, useRef } from 'react';

// Native <dialog>: focus is trapped and Escape closes it; the page behind stays still.
export default function Modal({ open, onClose, label, className = '', children }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) { d.showModal(); document.documentElement.dataset.modal = 'true'; }
    if (!open && d.open) d.close();
    if (!open) delete document.documentElement.dataset.modal;
  }, [open]);
  useEffect(() => () => { delete document.documentElement.dataset.modal; }, []);
  return (
    <dialog
      ref={ref}
      className={`modal ${className}`}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
    >
      {open && (
        <div className="modal-in">
          <button className="modal-x" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="1.8" /></svg>
          </button>
          {children}
        </div>
      )}
    </dialog>
  );
}

export function Video({ id, onClose }) {
  return (
    <Modal open={!!id} onClose={onClose} label="Video" className="modal-video">
      {id && (
        <div className="video">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`}
            title="The Alantara Sanur film"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>
      )}
    </Modal>
  );
}
