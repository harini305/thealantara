import M from './images.json';

// srcset for a key in public/img, e.g. src('hero-aerial')
export function srcset(k) {
  const m = M[k];
  if (!m) throw new Error('Unknown image ' + k);
  return m.w.map((w) => `/img/${k}-${w}.webp ${w}w`).join(', ');
}
export function src(k, want = 1280) {
  const m = M[k];
  const w = m.w.find((x) => x >= want) || m.w[m.w.length - 1];
  return `/img/${k}-${w}.webp`;
}
// the file a frame of css width `px` needs at the device pixel ratio
export function fit(k, px) {
  const dpr = typeof window === 'undefined' ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  return src(k, px * dpr);
}
export const ratio = (k) => M[k].r;
