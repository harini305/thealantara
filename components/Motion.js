'use client';
import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { layScrub } from '../lib/lay';

// Scroll flow, "Open" only: each section's lead photo is laid in terracotta courses by the scroll,
// finishing exactly when the section lands under the header, and unlaid on the way back up.
export default function Motion() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    let mm;
    let kills = [];
    const hdr = () => document.querySelector('.hdr').offsetHeight;

    function setup() {
      mm = gsap.matchMedia();
      mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
        const land = (trigger) => ({ trigger, start: 'top bottom', end: () => `top ${hdr()}px`, scrub: 0.6, invalidateOnRefresh: true });

        // Story: the tall photo is laid from the ground up; the two beside it rise at two depths
        const story = document.getElementById('story');
        const tall = story.querySelector('.ph-tall');
        const ls = layScrub(tall, tall.querySelector('img'), { rows: 5, bond: 'running', dir: 'alt' });
        kills.push(ls.kill);
        gsap.timeline({ scrollTrigger: land(story) })
          .add(ls.tl.tweenFromTo(0, ls.tl.duration(), { ease: 'none' }), 0)
          .fromTo(story.querySelectorAll('.story-photos .ph:not(.ph-tall)'), { y: (i) => 70 + i * 50 }, { y: 0, ease: 'power2.out', duration: ls.tl.duration() }, 0);

        // Rooms: the cards rise from uneven depths and settle level
        const rooms = document.getElementById('rooms');
        gsap.fromTo(rooms.querySelectorAll('.flip'), { y: (i) => [90, 160, 60, 130][i] }, { y: 0, ease: 'power2.out', scrollTrigger: land(rooms) });

        // Experiences: the tray turns into place
        const exp = document.getElementById('experiences');
        gsap.fromTo(exp.querySelector('.tray-wrap'), { rotation: -30, scale: 0.88 }, { rotation: 0, scale: 1, ease: 'power2.out', scrollTrigger: land(exp) });
        gsap.fromTo(exp.querySelector('.canang-photos'), { y: 90 }, { y: 0, ease: 'power2.out', scrollTrigger: land(exp) });

        // Offers: the postcard stack swings up from the table
        const off = document.getElementById('offers');
        gsap.fromTo(off.querySelector('.offers-stack'), { y: 120, rotation: -7 }, { y: 0, rotation: 0, ease: 'power2.out', scrollTrigger: land(off) });

        // Gallery: the grid is laid row by row from the bottom
        const gal = document.getElementById('gallery');
        gsap.timeline({ scrollTrigger: land(gal) })
          .fromTo(gal.querySelector('.grid'), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(50% 0% 0% 0%)', ease: 'power1.out', duration: 1 })
          .to(gal.querySelector('.grid'), { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power1.out', duration: 1 });

        // headings arrive once, each section in its own way
        const once = (el, from) => gsap.from(el, { ...from, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none none' } });
        once(story.querySelector('h2'), { y: 28, opacity: 0 });
        once(rooms.querySelector('.rooms-head'), { y: 24, opacity: 0 });
        once(exp.querySelector('.canang-head'), { x: -28, opacity: 0 });
        once(off.querySelector('h2'), { y: 28, opacity: 0 });
        once(gal.querySelector('.gallery-head'), { y: 20, opacity: 0 });
      });
    }

    setup();
    let t;
    const rs = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        kills.forEach((k) => k());
        kills = [];
        mm.revert();
        setup();
        ScrollTrigger.refresh();
      }, 250);
    };
    addEventListener('resize', rs);
    return () => { removeEventListener('resize', rs); clearTimeout(t); kills.forEach((k) => k()); mm?.revert(); };
  }, []);
  return null;
}
