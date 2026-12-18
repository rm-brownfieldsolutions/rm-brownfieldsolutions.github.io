// BSL Learn: the question types. Each type says how it starts (prep), how it looks (view), when Check can be
// pressed (ready), whether it is right (right) and what the right answer is in words (answer).
// The course files only hold data; how to write each type is in docs/how-to-add-a-lesson.md.
'use strict';

// ---------------------------------------------------------------- text helpers (shared with learn.js)
const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
function para(lines) {
  let h = '', list = false;
  for (const t of [].concat(lines || [])) {
    if (t.startsWith('• ')) { if (!list) { h += '<ul>'; list = true; } h += '<li>' + md(t.slice(2)) + '</li>'; continue; }
    if (list) { h += '</ul>'; list = false; }
    h += '<p>' + md(t) + '</p>';
  }
  return h + (list ? '</ul>' : '');
}
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const num = s => parseFloat(String(s).replace(/,/g, '.').replace(/[^0-9.\-]/g, ''));
const optText = o => (typeof o === 'string' ? o : o.t);
const optWhy = o => (typeof o === 'string' ? '' : o.why || '');

// a meter screen or record sheet: { cols: [...], rows: [[...]], note }. pick: rows can be tapped (type 'row').
function table(t, a, lock, q) {
  if (!t) return '';
  const pick = q && q.type === 'row';
  return `<div class="sheet glass" role="group"><table><thead><tr>${t.cols.map(c => `<th>${md(c)}</th>`).join('')}</tr></thead><tbody>
    ${t.rows.map((r, i) => `<tr class="${pick && a.pick === i ? 'sel' : ''} ${pick && lock && [].concat(q.answer).includes(i) ? 'ok' : ''}"
      ${pick ? `data-a="pick" data-v="${i}" tabindex="0" role="button" aria-pressed="${a.pick === i}"` : ''}>${r.map(c => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}
    </tbody></table>${t.note ? `<p class="tnote">${md(t.note)}</p>` : ''}</div>`;
}

const ITEMS = {
  teach: {
    kicker: () => '',
    prep: () => ({}),
    view: q => `<div class="teach glass"><span class="kicker">💡 ${esc(q.title || 'Quick tip')}</span>${para(q.text)}${table(q.table)}</div>`,
    ready: () => true,
  },
  choice: {
    kicker: () => 'Choose the answer',
    prep: q => ({ opts: shuffle(q.options.map((o, i) => ({ t: optText(o), i }))), pick: null }),
    view: (q, a, lock) => table(q.table) + `<div class="opts">${a.opts.map(o =>
      `<button class="opt ${a.pick === o.i ? 'sel' : ''} ${lock && o.i === q.answer ? 'ok' : ''}" data-a="pick" data-v="${o.i}" ${lock ? 'disabled' : ''}>${md(o.t)}</button>`).join('')}</div>`,
    ready: (q, a) => a.pick !== null,
    right: (q, a) => a.pick === q.answer,
    answer: q => optText(q.options[q.answer]),
    whyPicked: (q, a) => (a.pick !== q.answer ? optWhy(q.options[a.pick]) : ''),
  },
  tf: {
    kicker: () => 'True or false?',
    prep: () => ({ pick: null }),
    view: (q, a, lock) => table(q.table) + `<div class="opts two">${[true, false].map(v =>
      `<button class="opt ${a.pick === v ? 'sel' : ''}" data-a="pick" data-v="${v}" ${lock ? 'disabled' : ''}>${v ? 'True' : 'False'}</button>`).join('')}</div>`,
    ready: (q, a) => a.pick !== null,
    right: (q, a) => a.pick === q.answer,
    answer: q => (q.answer ? 'True' : 'False'),
  },
  number: {
    kicker: () => 'Work it out',
    prep: () => ({ val: '' }),
    view: (q, a, lock) => table(q.table) + `<label class="numin"><input inputmode="decimal" enterkeyhint="done" autocomplete="off" data-in="val" value="${esc(a.val)}" ${lock ? 'disabled' : ''} aria-label="Your answer">
      <span>${esc(q.unit || '')}</span></label>${q.hint ? `<details class="hint"><summary>Show a hint</summary><p>${md(q.hint)}</p></details>` : ''}`,
    ready: (q, a) => a.val.trim() !== '' && !isNaN(num(a.val)),
    right: (q, a) => Math.abs(num(a.val) - q.answer) <= (q.tol || 0) + 1e-9,
    answer: q => q.answer + (q.unit ? ' ' + q.unit : ''),
  },
  order: {
    kicker: () => 'Put the steps in order',
    prep: q => ({ pool: shuffle(q.steps.map((t, i) => ({ t, i }))), seq: [] }),
    view: (q, a, lock) => `<ol class="seq glass">${a.seq.map((o, k) => `<li><button class="tile ${lock ? (o.i === k ? 'good' : 'bad') : ''}" data-a="unseq" data-k="${k}" ${lock ? 'disabled' : ''}>${md(o.t)}</button></li>`).join('')
      || '<li class="ph">Tap the steps below, first step first</li>'}</ol>
      <div class="pool">${a.pool.map((o, k) => `<button class="tile" data-a="seq" data-k="${k}" ${lock ? 'disabled' : ''}>${md(o.t)}</button>`).join('')}</div>`,
    ready: (q, a) => a.pool.length === 0,
    right: (q, a) => a.seq.every((o, k) => o.i === k),
    answer: q => q.steps.map((s, i) => (i + 1) + '. ' + s).join('  '),
  },
  match: {
    kicker: () => 'Match the pairs',
    prep: q => ({ left: shuffle(q.pairs.map((p, i) => ({ t: p[0], i }))), right: shuffle(q.pairs.map((p, i) => ({ t: p[1], i }))), sel: null, got: [], bad: null, slips: 0 }),
    view: (q, a, lock) => `<div class="match">${['left', 'right'].map(side => `<div>${a[side].map(o => {
      const got = a.got.includes(o.i), sel = a.sel && a.sel.side === side && a.sel.i === o.i, bad = a.bad && a.bad[side] === o.i;
      return `<button class="tile ${got ? 'got' : ''} ${sel ? 'sel' : ''} ${bad ? 'bad' : ''}" data-a="mpick" data-side="${side}" data-v="${o.i}" ${got || lock ? 'disabled' : ''}>${md(o.t)}</button>`; }).join('')}</div>`).join('')}</div>`,
    ready: (q, a) => a.got.length === q.pairs.length,
    right: (q, a) => a.slips === 0,
    answer: q => q.pairs.map(p => p[0] + ' → ' + p[1]).join(';  '),
    auto: true, // checks itself when the last pair is made
  },
  row: { // tap one row of a table: "where did it become steady?"
    kicker: () => 'Tap the row',
    prep: () => ({ pick: null }),
    view: (q, a, lock) => table(q.table, a, lock, q),
    ready: (q, a) => a.pick !== null,
    right: (q, a) => [].concat(q.answer).includes(a.pick),
    answer: q => 'the row at ' + q.table.rows[[].concat(q.answer)[0]][0],
  },
  spot: { // tap every line with a mistake in it
    kicker: () => 'Spot the mistakes',
    prep: () => ({ on: [] }),
    view: (q, a, lock) => table(q.table) + `<div class="lines glass">${q.lines.map((l, i) => {
      const on = a.on.includes(i), cls = lock ? (l.bad ? (on ? 'good' : 'miss') : on ? 'bad' : '') : on ? 'sel' : '';
      return `<button class="line ${cls}" data-a="spot" data-v="${i}" aria-pressed="${on}" ${lock ? 'disabled' : ''}>${md(l.t)}
        ${lock && l.bad ? `<small>${md(l.why || '')}</small>` : ''}</button>`; }).join('')}</div>
      <p class="mut small">${lock ? '' : 'Tap each line that is wrong, then Check. There may be more than one.'}</p>`,
    ready: (q, a) => a.on.length > 0,
    right: (q, a) => q.lines.every((l, i) => !!l.bad === a.on.includes(i)),
    answer: q => q.lines.filter(l => l.bad).length + ' wrong line(s), shown above',
    whyPicked: (q, a) => { const bad = q.lines.filter(l => l.bad).length, found = q.lines.filter((l, i) => l.bad && a.on.includes(i)).length, extra = a.on.filter(i => !q.lines[i].bad).length;
      return found === bad && !extra ? '' : `You found ${found} of ${bad}${extra ? `, and marked ${extra} that ${extra === 1 ? 'was' : 'were'} fine` : ''}. The red notes say why.`; },
  },
  step: { // one decision in a site scenario (scenarios are split into steps when a lesson starts)
    kicker: q => `🦺 ${q.sc.title}` + (q.sc.steps.length > 1 ? ` · step ${q.k + 1} of ${q.sc.steps.length}` : ''),
    prep: q => ({ opts: shuffle(q.options.map((o, i) => ({ t: o.t, i }))), pick: null }),
    view: (q, a, lock) => `${q.k === 0 && q.sc.intro ? `<div class="story glass">${para(q.sc.intro)}</div>` : ''}${q.say ? `<div class="say">${para(q.say)}</div>` : ''}`
      + table(q.table) + `<h2 class="q">${md(q.q)}</h2><div class="opts">${a.opts.map(o =>
      `<button class="opt ${a.pick === o.i ? 'sel' : ''} ${lock === 'ok' && o.i === a.pick ? 'ok' : ''}" data-a="pick" data-v="${o.i}" ${lock ? 'disabled' : ''}>${md(o.t)}</button>`).join('')}</div>`,
    ready: (q, a) => a.pick !== null,
    right: (q, a) => !!q.options[a.pick].ok,
    answer: q => q.options.filter(o => o.ok).map(o => o.t).join(' / '),
    whyPicked: (q, a) => q.options[a.pick].why || '',
    retry: true, // a wrong step is tried again straight away, so the story keeps its order
  },
};
// the question line above a step comes from the step itself
const qText = q => (q.type === 'step' ? '' : q.q || '');
