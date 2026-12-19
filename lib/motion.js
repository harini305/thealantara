export const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
export async function decode(url) {
  const i = new Image();
  i.src = url;
  try { await i.decode(); } catch { /* fall through: the browser still has it */ }
  return url;
}
