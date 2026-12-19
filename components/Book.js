'use client';
import { useEffect, useRef, useState } from 'react';
import { book, contact } from '../lib/content';

export default function Book({ topic, setTopic }) {
  const [tab, setTab] = useState('rates');
  const [near, setNear] = useState(false);
  const [f, setF] = useState({ name: '', arrive: '', leave: '', guests: '2', note: '' });
  const sec = useRef(null);

  useEffect(() => { if (topic) setTab('ask'); }, [topic]);
  // the widget and the map load once the section is a quarter on screen (their scripts stay off the scroll above)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { threshold: 0.25 });
    io.observe(sec.current);
    return () => io.disconnect();
  }, []);

  const msg = () => [
    'Hello The Alantara Sanur,',
    topic && `About: ${topic}`,
    f.arrive && `Dates: ${f.arrive}${f.leave ? ` to ${f.leave}` : ''}`,
    `Guests: ${f.guests}`,
    f.note,
    f.name && `Name: ${f.name}`,
  ].filter(Boolean).join('\n');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const wa = `https://wa.me/${contact.waNum}?text=${encodeURIComponent(msg())}`;
  const mail = `mailto:${contact.email}?subject=${encodeURIComponent(topic || 'Stay enquiry')}&body=${encodeURIComponent(msg())}`;

  return (
    <section id="book" ref={sec} className="sec book" aria-labelledby="book-h">
      <div className="book-info">
        <h2 id="book-h">{book.title}</h2>
        <p>{book.line}</p>
        <ul className="contact-list">
          <li><span>Address</span>{contact.address}</li>
          <li><span>Phone</span><a href={`tel:${contact.tel}`}>{contact.phone}</a></li>
          <li><span>WhatsApp</span><a href={`https://wa.me/${contact.waNum}`} target="_blank" rel="noopener">{contact.wa}</a></li>
          <li><span>Email</span><a href={`mailto:${contact.email}`}>{contact.email}</a></li>
        </ul>
        <div className="map">
          {near && <iframe src={contact.map} title="Map: The Alantara Sanur, Jl. Tirta Ening No. 12" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />}
        </div>
      </div>
      <div className="book-card">
        <div className="tabs" role="tablist" aria-label="Booking">
          <button role="tab" className="tab" aria-selected={tab === 'rates'} aria-controls="book-rates" onClick={() => setTab('rates')}>Live rates</button>
          <button role="tab" className="tab" aria-selected={tab === 'ask'} aria-controls="book-ask" onClick={() => setTab('ask')}>Send an enquiry</button>
        </div>
        <div className="book-panes">
          <div id="book-rates" role="tabpanel" className="book-pane" data-on={tab === 'rates'} aria-hidden={tab !== 'rates'}>
            {near && <iframe className="widget" src={contact.widget} title="The Alantara Sanur live rates and availability" />}
          </div>
          <form id="book-ask" role="tabpanel" className="book-pane form" data-on={tab === 'ask'} aria-hidden={tab !== 'ask'} onSubmit={(e) => { e.preventDefault(); window.open(wa, '_blank', 'noopener'); }}>
            <label className="full">About
              <textarea rows="2" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="A room, a package or an experience" />
            </label>
            <label>Name<input value={f.name} onChange={set('name')} autoComplete="name" /></label>
            <label>Guests<input type="number" min="1" max="12" value={f.guests} onChange={set('guests')} /></label>
            <label>Arrive<input type="date" value={f.arrive} onChange={set('arrive')} /></label>
            <label>Leave<input type="date" value={f.leave} onChange={set('leave')} /></label>
            <label className="full grow">Message<textarea rows="2" value={f.note} onChange={set('note')} placeholder="Anything we should prepare" /></label>
            <div className="btns full">
              <button type="submit" className="btn btn-maroon">Send by WhatsApp</button>
              <a className="link" href={mail}>Send by email</a>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
