// Small shared helpers: escaping text for the page, reading numbers, dates and times,
// the pop-up message (toast) and the dialog box (ask).

const esc = s =>
  String(s ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
function num(s) {
  if (s === null || s === undefined) return NaN;
  if (typeof s === 'number') return s;
  const t = String(s).trim().replace(',', '.').replace(/^\+/, '');
  if (t === '') return NaN;
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return NaN;
  return parseFloat(t);
}
const has = s => s !== undefined && s !== null && String(s).trim() !== '';
const badNum = s => has(s) && isNaN(num(s));
const mmss = s => {
  s = Math.max(0, Math.round(s));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};
const hhmm = ts =>
  ts ? new Date(ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
const dstr = d =>
  d
    ? new Date(d + 'T12:00').toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '';
const today = () => {
  const d = new Date();
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
};
const fmtv = (v, dp) => (isNaN(v) ? '–' : (+v.toFixed(dp ?? 2)).toString());
const gases = () => S.settings.gases;
const site = id => S.sites.find(s => s.id === id);
const visit = id => S.visits.find(v => v.id === id && !v.deleted);
function toast(m, ms) {
  document.querySelectorAll('.toast').forEach(x => x.remove());
  if (!m) return;
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.textContent = m;
  document.body.appendChild(t);
  setTimeout(() => dismissToast(t), ms || 2600);
}

// modal that returns a promise
let dlgClose = null;
function ask(title, body, buttons, opts = {}) {
  return new Promise(res => {
    const o = document.getElementById('ovl');
    dlgClose = () => {
      o.innerHTML = '';
      dlgClose = null;
      res(null);
    };
    o.innerHTML = `<div class="ov"><div class="dlg" role="dialog" aria-modal="true"><h2>${esc(title)}</h2><div>${body}</div><div class="row">${buttons.map((b, i) => `<button class="btn ${b.c || ''}" data-i="${i}">${esc(b.l)}</button>`).join('')}</div></div></div>`;
    o.querySelectorAll('.dlg .row button').forEach(
      btn =>
        (btn.onclick = () => {
          const b = buttons[+btn.dataset.i];
          const vals = {};
          o.querySelectorAll('[data-m]').forEach(
            el => (vals[el.dataset.m] = el.type === 'checkbox' ? el.checked : el.value),
          );
          o.querySelectorAll('.chip.on[data-mc]').forEach(el => (vals[el.dataset.mc] = el.dataset.v));
          o.innerHTML = '';
          dlgClose = null;
          res(b.v === undefined ? null : { v: b.v, vals });
        }),
    );
    o.querySelectorAll('[data-mc]').forEach(
      ch =>
        (ch.onclick = () => {
          o.querySelectorAll(`[data-mc="${ch.dataset.mc}"]`).forEach(x => x.classList.remove('on'));
          ch.classList.add('on');
        }),
    );
    // opts.noFocus: the boxes are already filled in, so don't pop the keyboard up over the Save button
    const f = !opts.noFocus && o.querySelector('[data-m]');
    if (f) f.focus();
  });
}
