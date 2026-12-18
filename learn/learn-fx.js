// BSL Learn: small touches of delight. A burst of light on a right answer, a "+2" that floats up, confetti at the
// end of a lesson. Plain DOM and CSS, nothing to download; all of it is skipped if the phone asks for less motion.
'use strict';

const fx = {
  quiet: () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches,
  layer() {
    let l = document.getElementById('fx');
    if (!l) { l = document.createElement('div'); l.id = 'fx'; l.setAttribute('aria-hidden', 'true'); document.body.appendChild(l); }
    return l;
  },
  at(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, 40) }; },
  burst(el, label) {
    if (!el || fx.quiet()) return;
    const { x, y } = fx.at(el), l = fx.layer();
    for (let i = 0; i < 14; i++) {
      const s = document.createElement('i'), a = (i / 14) * Math.PI * 2, d = 38 + Math.random() * 34;
      s.className = 'spark'; s.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;--h:${[145, 195, 45][i % 3]}`;
      l.appendChild(s); setTimeout(() => s.remove(), 700);
    }
    if (label) { const t = document.createElement('b'); t.className = 'xpfloat'; t.textContent = label + ' XP'; t.style.cssText = `left:${x}px;top:${y}px`; l.appendChild(t); setTimeout(() => t.remove(), 1000); }
  },
  confetti() {
    if (fx.quiet()) return;
    const l = fx.layer(), w = window.innerWidth;
    for (let i = 0; i < 46; i++) {
      const c = document.createElement('i'); c.className = 'conf';
      c.style.cssText = `left:${Math.random() * w}px;--r:${Math.random() * 720 - 360}deg;--d:${0.9 + Math.random() * 1.1}s;--x:${Math.random() * 80 - 40}px;background:${['#7dc3e3', '#2a72a0', '#4fc685', '#d9a21b', '#e8743f', '#325360'][i % 6]};animation-delay:${Math.random() * 0.25}s`;
      l.appendChild(c); setTimeout(() => c.remove(), 2600);
    }
  },
};
