'use client';
import { useEffect, useState } from 'react';
import { contact, nav } from '../lib/content';

// Header: transparent over the hero, solid maroon after it, hidden while the booking section and footer are on screen.
export function Header() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const h = document.documentElement;
    let raf = 0;
    const on = () => {
      raf = 0;
      const book = document.getElementById('book');
      h.dataset.solid = String(scrollY > innerHeight * 0.75);
      h.dataset.end = String(!!book && book.getBoundingClientRect().top < innerHeight * 0.5);
    };
    const q = () => { if (!raf) raf = requestAnimationFrame(on); };
    on();
    addEventListener('scroll', q, { passive: true });
    addEventListener('resize', q);
    return () => { removeEventListener('scroll', q); removeEventListener('resize', q); };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.menu = String(open);
    if (!open) return;
    const k = (e) => e.key === 'Escape' && setOpen(false);
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [open]);
  return (
    <header className="hdr">
      <a className="hdr-logo" href="#top" aria-label="The Alantara Sanur, back to top">
        <img src="/img/logo-bar.png" alt="The Alantara Sanur" width="265" height="60" />
      </a>
      <nav id="menu" className="hdr-nav" aria-label="Main">
        {nav.map(([id, label]) => (
          <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>{label}</a>
        ))}
      </nav>
      <a className="btn btn-gold hdr-cta" href="#book">Check availability</a>
      <button className="hdr-menu" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
        <span /><span />
      </button>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="ftr">
      <a className="ftr-logo" href="#top" aria-label="The Alantara Sanur, back to top">
        <img src="/img/logo-bar.png" alt="The Alantara Sanur" width="265" height="60" loading="lazy" />
      </a>
      <nav className="ftr-nav" aria-label="Footer">
        {nav.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
      </nav>
      <p className="ftr-contact">
        <span>{contact.address}</span>
        <a href={`tel:${contact.tel}`}>{contact.phone}</a>
        <a href={`mailto:${contact.email}`}>{contact.email}</a>
      </p>
      <p className="ftr-end">
        <a href={contact.ig} target="_blank" rel="noopener">Instagram</a>
        <a href={contact.fb} target="_blank" rel="noopener">Facebook</a>
        <span className="ftr-copy">© 2026 The Alantara Sanur</span>
      </p>
    </footer>
  );
}

export function WhatsApp() {
  return (
    <a className="wa" href={`https://wa.me/${contact.waNum}?text=${encodeURIComponent('Hello The Alantara Sanur, I would like to ask about a stay.')}`} target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp">
      <svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.7a10.7 10.7 0 0 1-5.5-1.5l-.4-.2-3.9 1 1-3.8-.2-.4A10.7 10.7 0 1 1 16 26.7zm5.9-8c-.3-.2-1.9-1-2.2-1.1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1a8.8 8.8 0 0 1-4.4-3.8c-.3-.6.3-.5 1-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4a3.7 3.7 0 0 0-1.1 2.7 6.4 6.4 0 0 0 1.3 3.4 14.7 14.7 0 0 0 5.7 5c2.1.9 2.9 1 4 .8.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5l-.6-.4z"/></svg>
    </a>
  );
}
