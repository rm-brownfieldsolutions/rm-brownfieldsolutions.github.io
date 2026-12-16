// Soakaway test screens: starting a test on a pit, the pit size, the fills (Test 1, 2, 3 ...),
// a running clock, entering depth-to-water readings on the keypad, the live BRE 365 result and graph.
//
// The method follows BSL's TP04 (Technical Protocol for Soakaway Tests) and BRE Digest 365.
//
// Saved data for one test (a "visit" with type 'soak'), all lengths and depths in metres:
//   { pit: hole id, date, operator, notes,
//     dims: { L, W: length and width at the top; Lb, Wb: at the bottom (blank = vertical sides);
//             base: depth from the datum bar to the base ("depth dry"); por: porosity },
//     fills: [ { start: clock time (ms) or 0, end, vol: litres of water used,
//                r: [ { t: seconds from start, d: depth to water below datum (m), at } ], notes } ] }

// ---- TP04 reading times, in seconds from the start: every 30 s to 5 min, every minute to 10 min,
// every 5 min to 30 min, every 15 min to 1 h, then every 30 min (on past 3 h if the test is still going)
const SOAK_SCHED = [
  0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 360, 420, 480, 540, 600, 900, 1200, 1500, 1800, 2700,
  3600, 5400, 7200, 9000, 10800,
];
const schedAt = i => (i < SOAK_SCHED.length ? SOAK_SCHED[i] : 10800 + (i - SOAK_SCHED.length + 1) * 1800);
const SOAK_MIN_S = 7200; // TP04: run each test for at least 2 hours, unless it passes 25% full sooner
// where the test is against the schedule: the next reading due, and the scheduled times missed.
// A reading counts for a scheduled time if it's within a third of the gap to the next one (10 s to 2 min).
function schedState(f) {
  const el = elapsed(f),
    ts = f.r.map(x => +x.t),
    missed = [];
  let next = null;
  for (let i = 0; schedAt(i) <= el + 3 * 3600; i++) {
    const at = schedAt(i),
      tol = Math.max(10, Math.min(120, (schedAt(i + 1) - at) / 3));
    if (ts.some(t => Math.abs(t - at) <= tol)) continue;
    if (at + tol < el) missed.push(at);
    else {
      next = { at, due: el >= at - 2 };
      break;
    }
  }
  return { next, missed };
}
function schedHtml(f) {
  if (!f.start || f.end) return '';
  const st = schedState(f),
    el = elapsed(f);
  const nx = st.next
    ? st.next.due
      ? `<b class="due">Reading due now (${mmss(st.next.at)})</b>`
      : `Next reading at <b>${mmss(st.next.at)}</b> · in ${mmss(Math.max(0, Math.ceil(st.next.at - el)))}`
    : '';
  const ms = st.missed.length
    ? ` · <span class="mut">missed ${st.missed.length}: ${st.missed.slice(-3).map(mmss).join(', ')}${st.missed.length > 3 ? '…' : ''}</span>`
    : '';
  return nx + ms;
}
// a short beep and buzz when a reading is due (Reminders on/off on the test screen)
let actx = null;
const beepReady = () => {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    actx.resume();
  } catch (e) {}
};
function soakBeep() {
  try {
    const o = actx.createOscillator(),
      g = actx.createGain();
    o.frequency.value = 880;
    g.gain.value = 0.2;
    o.connect(g);
    g.connect(actx.destination);
    o.start();
    o.stop(actx.currentTime + 0.3);
  } catch (e) {}
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
}
const beeped = {}; // fill id → the scheduled time already beeped for

let sdraft = ''; // what's typed on the keypad, not yet saved

A.newsoak = async el => {
  const s = site(el.dataset.id),
    hs = holesOf(s);
  if (!hs.length) return toast('Add the pits to the site first');
  const res = await ask(
    'Soak test: ' + s.name,
    `<p class="hint">Which pit?</p><div class="chips">${hs.map((b, i) => `<button class="chip ${i ? '' : 'on'}" data-mc="pit" data-v="${b.id}">${esc(b.name)}</button>`).join('')}</div>
    <label class="f" style="margin-top:10px">Engineer <small>initials</small><input data-m="eng" data-caps autocapitalize="characters" value="${esc(S.settings.operator || '')}" autocomplete="off"></label>
    <label class="f" style="margin-top:10px">Date<input type="date" data-m="date" value="${today()}"></label>`,
    [{ l: 'Cancel' }, { l: 'Start', v: 1, c: 'pri' }],
  );
  if (!res) return;
  const eng = (res.vals.eng || '').trim().toUpperCase();
  if (eng) {
    S.settings.operator = eng;
    save('meta');
  }
  const pit = res.vals.pit || hs[0].id;
  // the pit size carries over from the last test on the same pit
  const prev = S.visits
    .filter(x => !x.deleted && x.siteId === s.id && x.pit === pit && x.dims)
    .sort((a, b) => (b.created || 0) - (a.created || 0))[0];
  const v = {
    id: uid(),
    siteId: s.id,
    type: 'soak',
    pit,
    date: res.vals.date || today(),
    operator: eng,
    dims: prev ? Object.assign({}, prev.dims) : { L: '', W: '', base: '', por: '1' },
    fills: [{ id: uid(), start: 0, r: [], notes: '' }],
    notes: '',
    holes: {},
    created: now(),
    updated: now(),
  };
  S.visits.push(v);
  save(v.id);
  go({ v: 'visit', visit: v.id, fill: 0 });
};

const soakPit = v => (site(v.siteId) || { holes: [] }).holes.find(h => h.id === v.pit) || { name: '?' };
const curFill = v => v.fills[Math.min(S.ui.fill || 0, v.fills.length - 1)];
const elapsed = f => (f.start ? ((f.end || now()) - f.start) / 1000 : 0);

function vSoak(v) {
  const s = site(v.siteId),
    b = soakPit(v),
    fi = Math.min(S.ui.fill || 0, v.fills.length - 1),
    f = v.fills[fi],
    d = v.dims || (v.dims = {}),
    calc = bre365(d, f),
    all = soakResult(v);
  const dim = (k, l, u, hint) =>
    `<label class="f">${l} <small>${u}</small><input id="sd-${k}" class="n" inputmode="decimal" data-sd="${k}" value="${esc(d[k] ?? '')}" placeholder="${hint || ''}"></label>`;
  const stone = num(d.por) > 0 && num(d.por) < 1;
  const tabs = v.fills
    .map((x, i) => {
      const r = bre365(d, x);
      return `<button class="chip ${i === fi ? 'on' : ''}" data-a="sfill" data-i="${i}">Test ${i + 1}${r.ok ? ' ✓' : x.end ? ' ✗' : x.start ? ' ●' : ''}</button>`;
    })
    .join('');
  const running = f.start && !f.end;
  let h = `<div class="row"><h1 class="sp">${esc(b.name)} <small class="mut">soak test</small></h1></div>
  <p class="mut">${esc(s ? s.name : '')}${s && s.ref ? ' · ' + esc(s.ref) : ''} · ${esc(dstr(v.date))}${v.operator ? ' · ' + esc(v.operator) : ''}</p>
  ${
    v.fills.some(x => x.start) && !S.ui.pitOpen
      ? `<div class="card"><div class="row"><span class="sp"><b>Pit</b> top ${d.L || '?'} × ${d.W || '?'} m · bottom ${d.Lb || '?'} × ${d.Wb || '?'} m · base ${has(d.base) ? fmtD(num(d.base)) : '?'}${stone ? ' · stone filled (' + d.por + ')' : ''}</span><button class="btn sm" data-a="spit">Edit pit</button></div></div>`
      : `<div class="card"><h2>Pit</h2>
  <div class="grid" style="margin-top:8px;grid-template-columns:1fr 1fr">${dim('L', 'Length at top', 'm')}${dim('Lb', 'Length at bottom', 'm')}${dim('W', 'Width at top', 'm')}${dim('Wb', 'Width at bottom', 'm')}${dim('base', 'Depth to base (dry)', 'm below datum')}${stone ? dim('por', 'Porosity of the stone', 'e.g. 0.3') : ''}</div>
  <p class="hint">Measure once the pit is finished, and again before any re-test. Take every depth from the same spot on the datum bar.</p>
  ${
    stone
      ? `<p class="hint">Stone filled: stand a pipe on the base in the centre of the pit and dip inside it. <button class="btn sm" data-a="spor" data-v="1">Open pit (no stone)</button></p>`
      : `<p class="hint"><button class="btn sm" data-a="spor" data-v="0.3">Pit filled with stone…</button> only if the sides won't stand</p>`
  }</div>${v.fills.some(x => x.start) ? '<div class="row" style="margin-top:8px"><button class="btn sm" data-a="spit">Done</button></div>' : ''}`
  }
  <div class="chips" style="margin:14px 0 8px">${tabs}<button class="chip" data-a="saddfill">+ Test ${v.fills.length + 1}</button></div>`;
  if (!f.start) {
    h += `<div class="card"><div class="startbox"><button class="btn pri huge wrap" data-a="sstart">Water in – start the clock</button>
    <p class="big">Fill the pit quickly, then start the clock and enter the <b>depth to water</b> straight away. That first reading is the start level.</p></div></div>`;
  } else {
    const remind = S.settings.soakBeep !== false;
    h += `<div class="card"><div class="row"><span class="sp"><b class="clock" data-tick="soak">${mmss(Math.floor(elapsed(f)))}</b>${running ? '' : ' <span class="tag">finished</span>'} <small class="mut">started ${hhmm(f.start)}</small></span>
      ${running ? `<button class="btn" data-a="sfinish">Finish test ${fi + 1}</button>` : `<button class="btn sm" data-a="sunfinish">Carry on</button>`}</div>
      ${running ? `<div class="row" style="margin-top:6px"><span class="sp" data-tick="soaknext">${schedHtml(f)}</span><button class="chip ${remind ? 'on' : ''}" data-a="sbeep">${remind ? '🔔 Reminders on' : '🔕 Reminders off'}</button></div>` : ''}
      ${soakProgress(calc, f)}
      ${running ? soakPad() : ''}
      ${running ? `<div class="chips" style="margin-top:8px">${f.r.length ? '<button class="chip" data-a="sundo">Undo last reading</button>' : ''}${['Wall collapse', 'IBC / bowser refilled', 'Rain'].map(x => `<button class="chip" data-a="snote" data-v="${x}">+ ${x}</button>`).join('')}<button class="chip" data-a="snote">+ Note…</button></div>` : ''}
      ${soakChart(calc)}
      ${soakTable(f, calc)}</div>`;
  }
  h += soakResultCard(calc, all, fi);
  h += `<div class="card"><h2>Test ${fi + 1} notes</h2><label class="f">Water used <small>litres</small><input id="sv-${f.id}" class="n" inputmode="decimal" data-sv="${fi}" value="${esc(f.vol || '')}"></label>
  <textarea id="sn-${f.id}" data-sn="${fi}" rows="3" style="margin-top:10px" placeholder="Weather, ground, wall collapses (with the time), anything odd">${esc(f.notes || '')}</textarea>
  <div class="row" style="margin-top:10px"><button class="btn" data-a="nav" data-v="export">Export</button>${
    v.fills.length > 1 && !f.r.length
      ? `<button class="btn sm warn" data-a="sdelfill">Remove test ${fi + 1}</button>`
      : ''
  }</div></div>`;
  return h;
}
function soakPad() {
  const key = (x, l, c) =>
    `<button class="${c || ''}" data-a="skp" data-k="${x}"${c === 'z' ? ' style="grid-column:span 2"' : ''}>${l}</button>`;
  const bad = has(sdraft) && isNaN(num(sdraft));
  return `<div class="tiles" style="margin:10px 0"><div class="tile on ${bad ? 'bad' : ''}"><span class="tl">Depth to water <small>m below datum</small></span><span class="tv">${esc(sdraft) || '&nbsp;'}</span></div></div>
  <div class="kp">${key(7, 7)}${key(8, 8)}${key(9, 9)}${key('bs', '⌫', 'fn')}${key(4, 4)}${key(5, 5)}${key(6, 6)}${key('clr', 'Clear', 'fn sm')}${key(1, 1)}${key(2, 2)}${key(3, 3)}${key('.', '.', 'fn')}${key(0, 0, 'z')}${key('next', 'Save reading ✓', 'go sv')}</div>`;
}
// how far the water has dropped: the test needs it to pass the 25% full level
function soakProgress(c, f) {
  if (!(c.eff > 0) || !c.rd.length) return '';
  const pct = Math.round(c.fell),
    left = SOAK_MIN_S - elapsed(f);
  // TP04: at least 2 hours, unless the water has already passed 25% full
  const min =
    f.start && !f.end && !c.c25 && left > 0
      ? `<p class="hint" style="margin-top:4px">Keep going: run for at least 2 h (${mins(left)} to go), or until past 25% full.</p>`
      : '';
  return `<div style="margin-top:10px"><div class="row"><span class="sp hint">Drained ${pct}% of the effective depth</span><span class="hint">needs 75% (${fmtD(c.d25)})</span></div>
  <div class="sbar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i><b style="left:25%"></b><b style="left:75%"></b></div>${min}</div>`;
}
function soakTable(f, c) {
  if (!f.r.length) return '<p class="hint" style="margin-top:10px">No readings yet.</p>';
  const rows = f.r
    .map((x, i) => {
      const mark =
        c.c75 && (i === c.c75.i || i === c.c75.j)
          ? ' <span class="tag">75%</span>'
          : c.c25 && (i === c.c25.i || i === c.c25.j)
            ? ' <span class="tag">25%</span>'
            : '';
      return `<tr><td>${mmss(Math.round(x.t))}</td><td>${esc(x.d)}${mark}</td><td><button class="btn sm" data-a="sedit" data-i="${i}">Edit</button></td></tr>`;
    })
    .join('');
  return `<div class="scroll" style="margin-top:10px"><table><thead><tr><th>Time</th><th>Depth to water (m)</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
// depth against time, with the 75% and 25% lines
function soakChart(c) {
  if (!c.rd || c.rd.length < 2 || !(c.eff > 0)) return '';
  const W = 320,
    H = 170,
    p = 30,
    tMax = Math.max(60, c.rd[c.rd.length - 1].t),
    d0 = Math.min(c.start, ...c.rd.map(r => r.d)),
    d1 = Math.max(c.d25 + 0.1 * c.eff, ...c.rd.map(r => r.d));
  const x = t => p + ((W - p - 8) * t) / tMax,
    y = d => 8 + ((H - 8 - p) * (d - d0)) / (d1 - d0 || 1);
  const line = (d, col, l) =>
    `<line x1="${p}" x2="${W - 8}" y1="${y(d)}" y2="${y(d)}" stroke="${col}" stroke-dasharray="5 4"/><text x="${W - 10}" y="${y(d) - 3}" text-anchor="end" font-size="11" fill="${col}">${l}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:560px;margin-top:10px" role="img" aria-label="Depth to water against time">
  <rect x="${p}" y="8" width="${W - p - 8}" height="${H - 8 - p}" fill="none" stroke="currentColor" opacity=".25"/>
  ${line(c.d75, '#7a4fb0', '75% ' + fmtN(c.d75))}${line(c.d25, '#7a4fb0', '25% ' + fmtN(c.d25))}
  <polyline fill="none" stroke="#1d63b0" stroke-width="2.5" points="${c.rd.map(r => x(r.t) + ',' + y(r.d)).join(' ')}"/>
  ${c.rd.map(r => `<circle cx="${x(r.t)}" cy="${y(r.d)}" r="3" fill="#1d63b0"/>`).join('')}
  <text x="${p}" y="${H - 10}" font-size="11" fill="currentColor">0</text><text x="${W - 8}" y="${H - 10}" text-anchor="end" font-size="11" fill="currentColor">${mins(tMax)}</text>
  <text x="2" y="16" font-size="11" fill="currentColor">${fmtN(d0)}</text><text x="2" y="${H - p}" font-size="11" fill="currentColor">${fmtN(d1)}</text></svg>`;
}
function soakResultCard(c, all, fi) {
  let h = `<div class="card"><h2>Result (BRE 365)</h2>`;
  if (c.ok)
    h += `<p class="big">Test ${fi + 1}: <b>f = ${sci(c.f)} m/s</b></p>
    <p class="hint">Effective depth ${fmtD(c.eff)} · 75% at ${fmtD(c.d75)} (${mmss(Math.round(c.c75.t))}) · 25% at ${fmtD(c.d25)} (${mmss(Math.round(c.c25.t))}) · t p75-25 ${Math.round(c.tp)} s · V ${c.V.toFixed(3)} m³ · a p50 ${c.a50.toFixed(2)} m² ${c.sloped ? ' · sloping sides (top and bottom sizes)' : ' · vertical sides (no bottom size entered)'}</p>`;
  else
    h += `<p><b>Test ${fi + 1}:</b> ${esc(c.why)}</p>${c.eff > 0 ? `<p class="hint">Effective depth ${fmtD(c.eff)} · 75% level ${fmtD(c.d75)} · 25% level ${fmtD(c.d25)} below datum</p>` : ''}`;
  h += `<p style="margin-top:8px">${
    all.good
      ? `Lowest of ${all.good} valid test${all.good === 1 ? '' : 's'}: <b>${sci(all.f)} m/s</b>`
      : 'No valid test yet.'
  }${all.good && all.good < 3 ? ' <span class="tag">BRE 365 asks for 3 fills</span>' : ''}</p>
  <p class="hint"><a href="${HELP_URL}soakaway-bre365.html" target="_blank" rel="noopener">How this is worked out, and when a test isn't valid</a></p></div>`;
  return h;
}

// ---- actions
const soakV = () => visit(S.ui.visit);
A.sfill = el => {
  S.ui.fill = +el.dataset.i;
  sdraft = '';
  render();
};
A.saddfill = () => {
  const v = soakV();
  v.fills.push({ id: uid(), start: 0, r: [], notes: '' });
  S.ui.fill = v.fills.length - 1;
  save(v.id);
  render();
};
A.sdelfill = () => {
  const v = soakV(),
    fi = S.ui.fill || 0;
  if (v.fills.length < 2 || v.fills[fi].r.length) return;
  v.fills.splice(fi, 1);
  S.ui.fill = Math.max(0, fi - 1);
  save(v.id);
  render();
};
A.spit = () => {
  S.ui.pitOpen = !S.ui.pitOpen;
  render();
};
A.sbeep = () => {
  S.settings.soakBeep = S.settings.soakBeep === false;
  if (S.settings.soakBeep) beepReady();
  save('meta');
  render();
};
// a note stamped with the test time, e.g. "12:30 Wall collapse" (TP04: note the time of any collapse)
A.snote = async el => {
  const v = soakV(),
    f = curFill(v),
    t = Math.round(elapsed(f));
  let txt = el.dataset.v;
  if (!txt) {
    const r = await ask(
      'Note at ' + mmss(t),
      `<label class="f">What happened?<input data-m="n" autocomplete="off"></label>`,
      [{ l: 'Cancel' }, { l: 'Add', v: 1, c: 'pri' }],
    );
    txt = r && (r.vals.n || '').trim();
    if (!txt) return;
  }
  f.notes = (f.notes ? f.notes.replace(/\s+$/, '') + '\n' : '') + mmss(t) + ' ' + txt;
  save(v.id);
  render();
  toast('Noted at ' + mmss(t) + ': ' + txt);
};
A.spor = el => {
  const v = soakV();
  v.dims.por = el.dataset.v;
  save(v.id);
  render();
};
A.sundo = async () => {
  const v = soakV(),
    f = curFill(v),
    x = f.r[f.r.length - 1];
  if (!x) return;
  const r = await ask(
    'Undo last reading?',
    `<p>Remove <b>${esc(fmtD(num(x.d)))}</b> at ${mmss(Math.round(x.t))}?</p>`,
    [{ l: 'Keep it' }, { l: 'Remove', v: 1, c: 'warn' }],
  );
  if (!r) return;
  f.r.pop();
  save(v.id);
  render();
};
A.sstart = () => {
  const v = soakV(),
    f = curFill(v);
  wake(true);
  beepReady(); // sound needs a tap to start on phones: this is it
  f.start = now();
  f.end = 0;
  sdraft = '';
  save(v.id);
  render();
};
A.sfinish = async () => {
  const v = soakV(),
    f = curFill(v),
    c = bre365(v.dims || {}, f);
  if (elapsed(f) < SOAK_MIN_S && !c.c25) {
    const r = await ask(
      'Finish before 2 hours?',
      `<p>The water hasn't passed 25% full yet, and TP04 asks for at least 2 hours (${mins(elapsed(f))} so far). A test finished now won't give a BRE 365 result.</p>`,
      [{ l: 'Keep going' }, { l: 'Finish anyway', v: 1, c: 'warn' }],
    );
    if (!r) return;
  }
  f.end = now();
  unwake();
  save(v.id);
  render();
  toast('Test ' + ((S.ui.fill || 0) + 1) + ' finished. Refill the pit for the next test.', 4000);
};
A.sunfinish = () => {
  const v = soakV(),
    f = curFill(v);
  f.end = 0;
  save(v.id);
  render();
};
async function soakSave() {
  const v = soakV(),
    f = curFill(v),
    d = num(sdraft),
    base = num(v.dims.base),
    last = f.r.length ? num(f.r[f.r.length - 1].d) : NaN;
  if (isNaN(d)) return toast('Type the depth to water first');
  const t = Math.round(elapsed(f)); // the time is taken when Save is tapped, before any question below
  // a reading below the bottom of the pit can't be right
  if (base > 0 && d > base + 0.005)
    return toast(
      `${fmtD(d)} is deeper than the pit base (${fmtD(base)}). Check the reading or the depth to base.`,
      4000,
    );
  // the water shouldn't rise during a test: a typo, or rain/inflow worth a note
  if (!isNaN(last) && d < last - 0.02) {
    const r = await ask(
      'Water higher than last time?',
      `<p>Last reading was <b>${fmtD(last)}</b>, this one is <b>${fmtD(d)}</b> (higher). Is that right?</p>`,
      [{ l: 'Fix it' }, { l: 'Save anyway', v: 1, c: 'pri' }],
    );
    if (!r) return;
  }
  f.r.push({ t, d: String(d), at: now() });
  sdraft = '';
  save(v.id);
  render();
  toast('Saved ' + fmtD(d) + ' at ' + mmss(t));
}
A.skp = el => {
  buzz();
  const k = el.dataset.k;
  if (k === 'next') return soakSave();
  if (k === 'bs') sdraft = sdraft.slice(0, -1);
  else if (k === 'clr') sdraft = '';
  else if (k === '.' ? !sdraft.includes('.') : sdraft.length < 7) sdraft += k;
  render();
};
// edit or remove a reading
A.sedit = async el => {
  const v = soakV(),
    f = curFill(v),
    i = +el.dataset.i,
    x = f.r[i];
  const r = await ask(
    'Reading at ' + mmss(Math.round(x.t)),
    `<label class="f">Depth to water <small>m below datum</small><input data-m="d" class="n" inputmode="decimal" value="${esc(x.d)}"></label>
     <label class="f" style="margin-top:10px">Time from start <small>minutes</small><input data-m="t" class="n" inputmode="decimal" value="${+(x.t / 60).toFixed(2)}"></label>`,
    [{ l: 'Cancel' }, { l: 'Remove', v: 'del', c: 'warn' }, { l: 'Save', v: 1, c: 'pri' }],
  );
  if (!r) return;
  if (r.v === 'del') f.r.splice(i, 1);
  else {
    if (!isNaN(num(r.vals.d))) x.d = String(num(r.vals.d));
    if (!isNaN(num(r.vals.t))) x.t = Math.round(num(r.vals.t) * 60);
    f.r.sort((a, b) => a.t - b.t);
  }
  save(v.id);
  render();
};
// typing in the pit size or notes boxes
document.addEventListener('input', e => {
  const el = e.target,
    v = S.ui.v === 'visit' && soakV();
  if (!v || v.type !== 'soak') return;
  if (el.dataset.sd) {
    v.dims[el.dataset.sd] = el.value;
    save(v.id);
    clearTimeout(soakT);
    soakT = setTimeout(() => {
      const c = document.activeElement;
      render();
      if (c && c.id) {
        const n = document.getElementById(c.id);
        if (n) n.focus();
      }
    }, 600);
  } else if (el.dataset.sv !== undefined) {
    v.fills[+el.dataset.sv].vol = el.value;
    save(v.id);
  } else if (el.dataset.sn !== undefined) {
    v.fills[+el.dataset.sn].notes = el.value;
    save(v.id);
  }
});
let soakT = 0;
// physical keyboard on a PC: type the depth, press Enter
document.addEventListener('keydown', e => {
  const v = S.ui.v === 'visit' && soakV();
  if (
    !v ||
    v.type !== 'soak' ||
    document.querySelector('.dlg') ||
    /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)
  )
    return;
  const f = curFill(v);
  if (!f.start || f.end) return;
  if (/^[0-9.]$/.test(e.key)) A.skp({ dataset: { k: e.key } });
  else if (e.key === 'Backspace') A.skp({ dataset: { k: 'bs' } });
  else if (e.key === 'Enter') A.skp({ dataset: { k: 'next' } });
  else return;
  e.preventDefault();
});
// the clock
setInterval(() => {
  const el = document.querySelector('[data-tick=soak]'),
    v = el && soakV();
  if (v && v.type === 'soak') {
    const f = curFill(v);
    el.textContent = mmss(Math.floor(elapsed(f)));
    if (f.start && !f.end) {
      wake(true); // the phone drops the keep-screen-on lock when hidden; take it again
      const nx = document.querySelector('[data-tick=soaknext]');
      if (nx) nx.innerHTML = schedHtml(f);
      const st = schedState(f).next;
      if (st && st.due && beeped[f.id] !== st.at && S.settings.soakBeep !== false) {
        beeped[f.id] = st.at;
        soakBeep();
      }
    }
  }
}, 500);
