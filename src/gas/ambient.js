// Site ambient air readings (TP01): one at the start of the visit and one at the end, each a single reading
// with its time: no runs, no peak or steady. They go on the round screen and in the CMR 21 Summary table:
// the start as its first row, the finish as its last row after the holes.
//
// Saved on the round: v.amb = { start: { at: clock time (ms), vals: { ch4: '0', co2: '0.1', ... }, atm }, end: {...} }

// TP01's normal ambient ranges, for a gentle flag (record what the meter shows; never change it)
const AMB_NORMAL = { o2: [20.0, 21.5], co2: [null, 1.0], ch4: [null, 0], co: [null, 0], h2s: [null, 0] };
function ambOdd(x) {
  const out = [];
  for (const [k, [lo, hi]] of Object.entries(AMB_NORMAL)) {
    const n = num((x.vals || {})[k]);
    if (isNaN(n)) continue;
    if ((lo !== null && n < lo) || (hi !== null && (hi === 0 ? n > 0 : n >= hi)))
      out.push((gases().find(g => g.k === k) || { n: k }).n);
  }
  return out;
}
const ambLine = x =>
  gases()
    .filter(g => has((x.vals || {})[g.k]))
    .map(g => `${g.n} ${x.vals[g.k]}${g.u === '%' || /%v/.test(g.u) ? '%' : ' ' + g.u}`)
    .concat(has((x.vals || {}).pid) ? [`PID ${x.vals.pid} ppm`] : [])
    .concat(has(x.atm) ? [`${x.atm} mb`] : [])
    .join(' · ');

function ambientCard(v) {
  const amb = v.amb || {},
    holesDone = holesOf(site(v.siteId)).every(b => {
      const st = status(v, b).k;
      return st === 'done' || st === 'nm';
    });
  const row = (k, label) => {
    const x = amb[k];
    if (!x)
      return `<div class="row" style="margin-top:8px"><span class="sp">${label}: <span class="mut">not taken</span></span><button class="btn sm ${k === 'start' || holesDone ? 'pri' : ''}" data-a="ambtake" data-k="${k}">Take ${label.toLowerCase()} reading</button></div>`;
    const odd = ambOdd(x);
    return `<div class="row" style="margin-top:8px"><span class="sp"><b>${label}</b> ${hhmm(x.at)} · ${esc(ambLine(x)) || '<span class="mut">no values</span>'}${odd.length ? ` <span class="tag amb">outside normal: ${esc(odd.join(', '))}</span>` : ''}</span><button class="btn sm" data-a="ambtake" data-k="${k}">Edit</button></div>`;
  };
  return `<div class="card" style="margin-top:14px"><h2>Ambient air <small class="mut">site, TP01</small></h2>${row('start', 'Start')}${row('end', 'Finish')}
  ${!amb.end && holesDone && amb.start ? '<div class="flag amb">All holes done: take the finish ambient reading before leaving site.</div>' : ''}
  <p class="hint">Away from vehicles and boreholes, with clean air pumped through. One reading each, no peaks.</p></div>`;
}

// a new ambient reading starts filled in with normal clean air (O₂ 20.9, the rest 0) and the latest
// pressure on this round, so a normal reading is one tap: the engineer only changes what differs on the meter
const AMB_CLEAN = { o2: '20.9' };
function ambDefault(v) {
  const vals = {};
  for (const g of gases()) if (g.k !== 'flow') vals[g.k] = AMB_CLEAN[g.k] ?? '0';
  vals.pid = '0';
  const amb = v.amb || {},
    holes = Object.values(v.holes || {})
      .filter(r => r.env && has(r.env.atm))
      .sort((a, b) => (b.start || 0) - (a.start || 0)),
    atm = (amb.start && amb.start.atm) || (amb.end && amb.end.atm) || (holes[0] ? holes[0].env.atm : '');
  return { at: now(), vals, atm: atm || '' };
}

// the ambient pop-up's keypad: which box is chosen, and what each key does to it
function ambPad(first) {
  const d = document.querySelector('.dlg');
  if (!d) return;
  let cur = null,
    fresh = true;
  const tiles = [...d.querySelectorAll('[data-am]')];
  const pick = m => {
    cur = m;
    fresh = true;
    tiles.forEach(b => b.classList.toggle('on', b.dataset.am === m));
    d.querySelector('.ambkp').classList.toggle('idle', !m);
  };
  const show = b => {
    const val = b.querySelector('input').value;
    b.querySelector('.tv').innerHTML = has(val) ? esc(val) : '<i>–</i>';
  };
  const press = k => {
    buzz();
    const b = tiles.find(x => x.dataset.am === cur);
    if (k === 'done') return pick(null);
    if (!b) return;
    const inp = b.querySelector('input');
    let v = inp.value;
    if (k === 'next') {
      const i = tiles.indexOf(b);
      return pick(i + 1 < tiles.length ? tiles[i + 1].dataset.am : null);
    }
    if (k === 'bs') v = fresh ? '' : v.slice(0, -1);
    else if (k === 'clr') v = '';
    else if (k === '.') v = fresh || !v ? '0.' : v.includes('.') ? v : v + '.';
    else v = fresh ? String(k) : (v === '0' ? '' : v) + k;
    fresh = false;
    inp.value = v;
    show(b);
  };
  tiles.forEach(b => (b.onclick = () => pick(b.dataset.am)));
  d.querySelectorAll('[data-ak]').forEach(b => (b.onclick = () => press(b.dataset.ak)));
  // on a PC: type digits straight in
  d.addEventListener('keydown', e => {
    if (e.target.type === 'time' || !cur) return;
    const k = /^[0-9.]$/.test(e.key)
      ? e.key
      : { Backspace: 'bs', Delete: 'clr', Tab: 'next', ',': '.' }[e.key];
    if (k) {
      e.preventDefault();
      press(k);
    }
  });
  pick(first);
}

A.ambtake = async el => {
  const v = visit(S.ui.visit),
    k = el.dataset.k,
    fresh = !(v.amb || {})[k],
    x = (v.amb || {})[k] || ambDefault(v);
  const t = new Date(x.at);
  // tap a box, then use the keypad, like the hole screens: no phone keyboard and no scrolling.
  // The values travel in hidden boxes (data-m) that ask() reads when Save is pressed.
  const boxes = gases()
    .map(g => ({ m: 'g_' + g.k, n: g.n, u: g.u, val: (x.vals || {})[g.k] ?? '' }))
    .concat([
      { m: 'g_pid', n: 'PID', u: 'ppm', val: (x.vals || {}).pid ?? '' },
      { m: 'atm', n: 'Pressure', u: 'mb', val: x.atm ?? '' },
    ]);
  const key = (k, l, c) => `<button type="button" class="${c || ''}" data-ak="${k}">${l}</button>`;
  const p = ask(
    (k === 'start' ? 'Start' : 'Finish') + ' ambient reading',
    `<p class="hint" style="margin-top:0">Outside air, away from vehicles and boreholes. Record what the meter shows.</p>${fresh ? '<p class="flag amb" style="margin:6px 0 0">Filled in with normal clean air' + (has(x.atm) ? ' and the latest pressure on this round' : '') + '. Tap any box that differs on the meter and type it.</p>' : ''}
    <div class="ambg">${boxes
      .map(
        b =>
          `<button type="button" class="tile amt" data-am="${b.m}"><span class="tl">${esc(b.n)} <small>${esc(b.u)}</small></span><span class="tv">${has(b.val) ? esc(b.val) : '<i>–</i>'}</span><input type="hidden" data-m="${b.m}" value="${esc(b.val)}"></button>`,
      )
      .join(
        '',
      )}<label class="tile amt amtime"><span class="tl">Time</span><input data-m="time" type="time" value="${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}"></label></div>
    <div class="kp ambkp">${key(7, 7)}${key(8, 8)}${key(9, 9)}${key('bs', '⌫', 'fn')}${key(4, 4)}${key(5, 5)}${key(6, 6)}${key('clr', 'Clear', 'fn sm')}${key(1, 1)}${key(2, 2)}${key(3, 3)}${key('next', 'Next', 'fn sm')}${key('.', '.')}${key(0, 0)}${key('done', 'Done', 'go')}</div>`,
    [
      { l: 'Cancel' },
      ...((v.amb || {})[k] ? [{ l: 'Remove', v: 'del', c: 'warn' }] : []),
      { l: 'Save', v: 1, c: 'pri' },
    ],
    { noFocus: true },
  );
  ambPad(has(x.atm) ? null : 'atm');
  const r = await p;
  if (!r) return;
  v.amb = v.amb || {};
  if (r.v === 'del') delete v.amb[k];
  else {
    const vals = {};
    for (const k2 of [...gases().map(g => g.k), 'pid'])
      if (has(r.vals['g_' + k2])) vals[k2] = String(r.vals['g_' + k2]).trim();
    const [hh, mm] = (r.vals.time || '').split(':').map(Number);
    const at = new Date(x.at);
    if (!isNaN(hh)) at.setHours(hh, mm || 0, 0, 0);
    v.amb[k] = { at: at.getTime(), vals, atm: (r.vals.atm || '').trim() };
    const odd = ambOdd(v.amb[k]);
    if (odd.length)
      toast(
        `${odd.join(', ')} outside normal ambient. Keep the reading as shown and talk to senior staff (TP01).`,
        6000,
      );
  }
  v.updated = now();
  save(v.id);
  render();
};

// one row of the CMR 21 Summary table: the start ambient is the first row, the finish ambient the last.
// A single reading, so it goes in the Steady columns (CH₄, LEL, CO₂, O₂), with CO, H₂S and PID; Peak stays blank.
const AMB_COLS = { ch4: 'K', ch4lel: 'M', co2: 'O', o2: 'Q', co: 'R', h2s: 'S', pid: 'T' };
function ambientRow(v, k, row) {
  const x = (v.amb || {})[k],
    C = {};
  C['A' + row] = { v: xlDate(v.date) };
  C['B' + row] = x ? { v: xlTime(x.at) } : { s: '' };
  C['C' + row] = { s: k === 'start' ? 'Ambient (start)' : 'Ambient (finish)' };
  const n = raw => (has(raw) && !isNaN(num(raw)) ? { v: num(raw) } : { s: has(raw) ? String(raw) : '' });
  C['F' + row] = n(x && x.atm);
  for (const [g, c] of Object.entries(AMB_COLS)) C[c + row] = n(x && (x.vals || {})[g]);
  const odd = x ? ambOdd(x) : [];
  C['W' + row] = {
    s: !x
      ? 'Not taken'
      : 'Site ambient air, single reading (TP01)' + (odd.length ? '. Outside normal: ' + odd.join(', ') : ''),
  };
  return C;
}
