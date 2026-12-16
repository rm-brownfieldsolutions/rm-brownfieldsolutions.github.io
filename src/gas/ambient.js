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

A.ambtake = async el => {
  const v = visit(S.ui.visit),
    k = el.dataset.k,
    x = (v.amb || {})[k] || { at: now(), vals: {} };
  const t = new Date(x.at);
  const r = await ask(
    (k === 'start' ? 'Start' : 'Finish') + ' ambient reading',
    `<p class="hint">Outside air, away from vehicles and boreholes. Record what the meter shows.</p>
    <div class="grid" style="margin-top:8px">${gases()
      .map(
        g =>
          `<label class="f">${esc(g.n)} <small>${esc(g.u)}</small><input data-m="g_${g.k}" class="n" inputmode="decimal" value="${esc((x.vals || {})[g.k] ?? '')}"></label>`,
      )
      .join(
        '',
      )}<label class="f">PID <small>ppm</small><input data-m="g_pid" class="n" inputmode="decimal" value="${esc((x.vals || {}).pid ?? '')}"></label><label class="f">Atmospheric pressure <small>mb</small><input data-m="atm" class="n" inputmode="decimal" value="${esc(x.atm ?? '')}"></label>
    <label class="f">Time<input data-m="time" type="time" value="${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}"></label></div>`,
    [
      { l: 'Cancel' },
      ...((v.amb || {})[k] ? [{ l: 'Remove', v: 'del', c: 'warn' }] : []),
      { l: 'Save', v: 1, c: 'pri' },
    ],
  );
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
