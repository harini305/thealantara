'use client';
import { hero } from '../lib/content';
import { srcset, src } from '../lib/img';
import LiveBackground from './LiveBackground';

// One still photo, laid in terracotta: a WebGL copy of it, cut into brick courses, lifts under the pointer and
// to taps (lib/bg/laid.js). Without WebGL, or under reduced motion, the plain photo is the hero.
export default function Hero() {
  const photo = hero.slides[0];
  return (
    <section id="top" className="hero" aria-label="The Alantara Sanur">
      <div className="hero-frame">
        <img
          className="hero-img"
          src={src(photo.img, 1920)}
          srcSet={srcset(photo.img)}
          sizes="(max-aspect-ratio: 192/100) 192vh, 100vw"
          alt={photo.alt}
          style={{ objectPosition: photo.pos }}
          fetchPriority="high"
        />
        <LiveBackground kind="laid" avoid=".hero-copy" delay={900} />
        <div className="hero-scrim" />
      </div>
      <div className="hero-copy">
        <h1>{hero.title}</h1>
        <p>{hero.line}</p>
        <div className="btns">
          <a className="btn btn-gold" href="#book">Check availability</a>
          <a className="btn btn-line" href="#rooms">Explore the rooms</a>
        </div>
      </div>
    </section>
  );
}
