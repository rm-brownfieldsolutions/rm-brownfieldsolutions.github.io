// Motion and gestures: screens that slide in the way you're going, swipes, toasts you can flick away,
// pop-ups that rise in. Everything here is small and cheap: CSS animations on one element at a time (only
// transform and opacity, which phones draw without redoing the layout), and plain touch events.
// Phones set to reduce motion get none of the movement (see the end of theme.css).

// how deep each screen is, so going deeper slides in from the right and going back from the left
const DEPTH = { home: 0, settings: 1, export: 1, site: 1, visit: 2, hole: 3 };
const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function animIn(el, cls) {
  if (!el || calm()) return;
  el.classList.remove('in-fwd', 'in-back', 'in-up', 'in-l', 'in-r', 'in-sheet');
  void el.offsetWidth; // restart the animation if the same one ran a moment ago
  el.classList.add(cls);
  el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
}
// called by go() with the screen it came from
function screenMotion(fromV) {
  const a = DEPTH[fromV] ?? 0,
    b = DEPTH[S.ui.v] ?? 0;
  animIn(document.getElementById('app'), b > a ? 'in-fwd' : b < a ? 'in-back' : 'in-up');
}

// iOS only shows :active (pressed) styles when the page listens for touches
document.addEventListener('touchstart', () => {}, { passive: true });

// ---- swipes
// An app can register what a sideways swipe does on its own screens: SWIPE.side(dir, target) returns true
// if it used it (dir is +1 for a swipe to the left = next, -1 for a swipe to the right = back), and
// SWIPE.drag(target) returns the element that follows the finger.
const SWIPE = { side: null, drag: null, down: null };
const standalone = () =>
  (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
let sw = null;
function swipeOK(t) {
  // never steal a swipe from typing, the keypad, sliders or things that scroll sideways
  return !t.closest('input,textarea,select,.kp,.steps,.scroll,table,.dlg,[data-noswipe]');
}
document.addEventListener(
  'touchstart',
  e => {
    if (e.touches.length !== 1) return (sw = null);
    const p = e.touches[0],
      t = e.target;
    sw = {
      x: p.clientX,
      y: p.clientY,
      t: Date.now(),
      el: t,
      edge: p.clientX < 22 && standalone() && S.ui.v !== 'home',
      ok: swipeOK(t),
      drag: null,
      on: false,
      // a bottom sheet scrolled to its top can be pulled down to close it
      sheet: SWIPE.down && t.closest('.sheet') && !t.closest('.kp') ? t.closest('.sheet') : null,
    };
    if (sw.sheet && sw.sheet.scrollTop > 0) sw.sheet = null;
    if (sw.ok && SWIPE.drag) sw.drag = SWIPE.drag(t);
  },
  { passive: true },
);
document.addEventListener(
  'touchmove',
  e => {
    if (!sw) return;
    const p = e.touches[0],
      dx = p.clientX - sw.x,
      dy = p.clientY - sw.y;
    if (sw.sheet && (sw.pull || (dy > 12 && dy > Math.abs(dx) * 1.5))) {
      sw.pull = true;
      sw.sheet.style.transition = 'none';
      sw.sheet.style.transform = `translateY(${Math.max(0, dy)}px)`;
      return;
    }
    if (!sw.on) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) return (sw = null); // it's a scroll
      if (Math.abs(dx) > 12) sw.on = true;
    }
    const d = sw.edge ? document.getElementById('app') : sw.drag;
    if (sw.on && d && !calm()) {
      d.style.transition = 'none';
      d.style.transform = `translateX(${sw.edge ? Math.max(0, dx) * 0.5 : dx * 0.28}px)`;
    }
  },
  { passive: true },
);
document.addEventListener(
  'touchend',
  e => {
    if (!sw) return;
    const s = sw;
    sw = null;
    const p = e.changedTouches[0],
      dx = p.clientX - s.x,
      dy = p.clientY - s.y,
      fast = Date.now() - s.t < 700,
      far = Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8;
    if (s.pull) {
      if (dy > 110 || (dy > 50 && Date.now() - s.t < 300)) {
        s.sheet.style.transition = 'transform .18s ease-in';
        s.sheet.style.transform = 'translateY(100%)';
        return setTimeout(() => SWIPE.down(), 170);
      }
      s.sheet.style.transition = 'transform .22s cubic-bezier(.2,.8,.2,1)';
      s.sheet.style.transform = '';
      return;
    }
    const d = s.edge ? document.getElementById('app') : s.drag;
    const settle = () => {
      if (!d) return;
      d.style.transition = 'transform .22s cubic-bezier(.2,.8,.2,1)';
      d.style.transform = '';
      setTimeout(() => (d.style.transition = ''), 240);
    };
    if (!s.on || !far || !(fast || Math.abs(dx) > 140)) return settle();
    if (d) {
      d.style.transition = '';
      d.style.transform = '';
    }
    // swipe in from the left edge = back, like iPhone apps (only when installed: Safari does its own)
    if (s.edge && dx > 0) return appBack();
    if (s.ok && SWIPE.side && SWIPE.side(dx < 0 ? 1 : -1, s.el)) return;
    settle();
  },
  { passive: true },
);
document.addEventListener('touchcancel', () => (sw = null), { passive: true });

// ---- toasts: flick or tap one away
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('.toast');
  if (t) dismissToast(t);
});
function dismissToast(t) {
  if (!t || t.classList.contains('out')) return;
  if (calm()) return t.remove();
  t.classList.add('out');
  setTimeout(() => t.remove(), 200);
}
