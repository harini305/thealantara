'use client';
import { useCallback, useState } from 'react';
import { Header, Footer, WhatsApp } from './Chrome';
import Hero from './Hero';
import Story from './Story';
import Rooms from './Rooms';
import Canang from './Canang';
import Offers from './Offers';
import Gallery from './Gallery';
import Book from './Book';
import Motion from './Motion';
import { Video } from './Modal';

export default function Site() {
  const [topic, setTopic] = useState('');
  const [video, setVideo] = useState(null);
  // pre-fill the enquiry and take the visitor to the booking section
  const ask = useCallback((t) => {
    setTopic(t);
    document.getElementById('book')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, []);
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Story />
        <Rooms ask={ask} />
        <Canang ask={ask} play={setVideo} />
        <Offers ask={ask} />
        <Gallery play={setVideo} />
        <Book topic={topic} setTopic={setTopic} />
      </main>
      <Footer />
      <WhatsApp />
      <Video id={video} onClose={() => setVideo(null)} />
      <Motion />
    </>
  );
}
