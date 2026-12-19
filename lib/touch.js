// The cursor resting on a button acts like a click. A short wait ignores a cursor that is only passing,
// and only real movement counts, so scrolling under a still cursor changes nothing.
let at = null;
let timer;
export const onTouch = (fn, wait = 140) => ({
  onPointerMove(e) {
    if (e.pointerType !== 'mouse' || e.buttons || !(e.movementX || e.movementY) || at === e.currentTarget) return;
    at = e.currentTarget;
    clearTimeout(timer);
    timer = setTimeout(fn, wait);
  },
  onPointerLeave() { at = null; clearTimeout(timer); },
  onPointerDown() { clearTimeout(timer); },
});
