// Gas round screens: the hole list, and the step-by-step hole screen (conditions, flow run,
// PID, gas readings, dips, finish) with its keypad.

function vVisit(v) {
  const s = site(v.siteId);
  const hs = holesOf(s);
  const sts = hs.map(b => ({ b, s: status(v, b), f: flags(v, v.holes[b.id], b) }));
  const later = sts.filter(x => x.s.k === 'later');
  let h = `<div class="row"><h1 class="sp">${esc(s.name)}<br><span class="mut" style="font-size:.6em">${esc(dstr(v.date))}</span></h1><button class="btn sm" data-a="nav" data-v="export">Export</button></div><p class="mut" style="margin:2px 0 0">Gas round${v.operator ? ' · ' + esc(v.operator) : ''}${v.pid ? ' · PID' : ' · no PID'}</p>`;
  if (later.length)
    h += `<div class="flag amb">${later.length} borehole${later.length > 1 ? 's have' : ' has'} details to add later: ${later.map(x => esc(x.b.name)).join(', ')}</div>`;
  h += ambientCard(v);
  h +=
    `<div class="list" style="margin-top:14px">` +
    sts
      .map(({ b, s: st, f }) => {
        const r = v.holes[b.id],
          sm = r && r.run && r.run.state === 'done' ? summary(v, r) : null;
        const cls = { done: 'ok', later: 'amb', live: 'or', nm: '', part: 'amb', todo: '' }[st.k];
        const reds = f.filter(x => x.sev === 'red').length,
          ambs = f.filter(x => x.sev === 'amb').length;
        return `<button class="li" data-a="openhole" data-id="${b.id}"><span class="nm">${esc(b.name)}</span><span class="meta"><span class="tag ${cls}">${esc(st.l)}</span>${sm ? `<span class="mut sm-t">CH₄ ${fmtv(sm.peak.ch4)}% · CO₂ ${fmtv(sm.peak.co2)}% · O₂ min ${fmtv(sm.peak.o2)}% · flow peak ${fmtv(sm.flowPeak)} l/hr</span>` : ''}${reds ? `<span class="tag red">${reds} check</span>` : ''}${ambs ? `<span class="tag amb">${ambs} flag${ambs > 1 ? 's' : ''}</span>` : ''}</span><span>›</span></button>`;
      })
      .join('') +
    `</div><div class="row" style="margin-top:14px"><button class="btn sm" data-a="addbhvisit">+ Borehole not on the list</button></div>`;
  h += `<details class="card" style="margin-top:22px"><summary style="cursor:pointer;font-weight:800;font-size:17px;min-height:32px">Round details: ${esc(v.operator || 'operator?')}${v.analyser ? ' · ' + esc(v.analyser) : ''}${v.pid ? ' · PID in use' : ' · no PID'}</summary>
  <div class="grid" style="margin-top:12px"><label class="f">Date<input type="date" id="v-date" data-vf="date" value="${esc(v.date)}"></label><label class="f">Engineer<input id="v-op" data-vf="operator" data-caps autocapitalize="characters" value="${esc(v.operator || '')}"></label><label class="f">Gas analyser <small>model / serial</small><input id="v-an" data-vf="analyser" value="${esc(v.analyser || '')}"></label><label class="f">PID <small>model / serial</small><input id="v-pidid" data-vf="pidId" value="${esc(v.pidId || '')}"></label><label class="f">Calibration / bump test<input id="v-cal" data-vf="cal" value="${esc(v.cal || '')}" placeholder="e.g. bump tested 08:10"></label></div>
  <div class="row" style="margin-top:12px"><span style="font-weight:600">PID on this visit?</span><button class="chip ${v.pid ? 'on' : ''}" data-a="vpid" data-v="1">Yes</button><button class="chip ${!v.pid ? 'on' : ''}" data-a="vpid" data-v="0">No PID today</button></div>
  <label class="f" style="margin-top:12px">Visit notes<textarea id="v-notes" data-vf="notes">${esc(v.notes || '')}</textarea></label>
  <div class="row" style="margin-top:12px"><button class="btn sm warn" data-a="visitdel">Delete visit</button></div></details>`;
  return h;
}

const STEPS = [
  { k: 'env', l: 'Conditions', s: 'Cond.' },
  { k: 'flow', l: 'Flow run', s: 'Flow' },
  { k: 'pid', l: 'PID', s: 'PID' },
  { k: 'gas', l: 'Gas', s: 'Gas' },
  { k: 'dips', l: 'Dips', s: 'Dips' },
  { k: 'end', l: 'Finish', s: 'End' },
];
let kfresh = true;
const stepIdx = () => Math.min(STEPS.length - 1, Math.max(0, S.ui.step | 0));
function stepState(v, r, k) {
  if (!r) return '';
  if (k === 'env')
    return has(r.env.atm) && r.env.trend && r.env.ground && r.env.wind && r.env.cloud && r.env.precip
      ? 'ok'
      : has(r.env.atm) || r.env.trend || r.env.ground || r.env.wind || r.env.cloud || r.env.precip
        ? 'part'
        : '';
  if (k === 'pid')
    return !pidUsed(v, r)
      ? 'ok'
      : has(r.pid.max) && has(r.pid.stable)
        ? 'ok'
        : has(r.pid.max) || has(r.pid.stable)
          ? 'part'
          : '';
  if (k === 'flow') return r.frun ? (r.frun.state === 'done' ? 'ok' : 'live') : '';
  if (k === 'gas') return r.run ? (r.run.state === 'done' ? 'ok' : 'live') : '';
  if (k === 'dips')
    return (r.dips.gwDry || has(r.dips.gw)) && has(r.dips.base)
      ? 'ok'
      : has(r.dips.gw) || has(r.dips.base) || r.dips.gwDry
        ? 'part'
        : '';
  if (k === 'end')
    return LEAVE.every(([q]) => r.leave && r.leave[q])
      ? 'ok'
      : r.cond.cover || r.cond.tap || has(r.notes) || r.leave
        ? 'part'
        : '';
  return '';
}
function fdefs(k, v, r) {
  if (k === 'env')
    return [
      { id: 'atm', s: 'env', p: 'atm', l: 'Barometric', u: 'mb' },
      { id: 'temp', s: 'env', p: 'temp', l: 'Air temp', u: '°C', pm: 1 },
    ];
  if (k === 'pid')
    return pidUsed(v, r)
      ? [
          { id: 'pmax', s: 'pid', p: 'max', l: 'PID peak', u: 'ppm', lod: 1 },
          { id: 'pst', s: 'pid', p: 'stable', l: 'PID steady', u: 'ppm', lod: 1 },
        ]
      : [];
  const PRES = [{ id: 'dp', s: 'flow', p: 'dp', l: 'Relative pressure', u: 'Pa', pm: 1 }];
  if (k === 'flow')
    return isLive(r.frun)
      ? [{ id: 'g_flow', s: 'draft', p: 'flow', l: 'Flow', u: 'l/hr', pm: 1, lod: 1 }, ...PRES]
      : r.frun && r.frun.state === 'done'
        ? PRES
        : [];
  if (k === 'gas')
    return isLive(r.run)
      ? gases().map(g => ({ id: 'g_' + g.k, s: 'draft', p: g.k, l: g.n, u: g.u, lod: 1 }))
      : [];
  if (k === 'dips')
    return [
      { id: 'gw', s: 'dips', p: 'gw', l: 'Groundwater', u: 'm below top' },
      { id: 'base', s: 'dips', p: 'base', l: 'Base of hole', u: 'm below top' },
    ];
  return [];
}
function fval(f, r) {
  const rr = r[runKey()];
  const o = f.s === 'draft' ? (rr && rr.draft ? rr.draft.vals : {}) : r[f.s];
  return o ? (o[f.p] ?? '') : '';
}
function flod(f, r) {
  const rr = r[runKey()];
  return f.s === 'draft' && rr && rr.draft && rr.draft.lod[f.p];
}
function tile(f, r, extra) {
  const val = fval(f, r),
    on = S.ui.af === f.id;
  const shown = f.id === 'gw' && r.dips.gwDry ? 'NGW' : has(val) ? esc(val) : '';
  return `<button class="tile ${on ? 'on' : ''} ${on && kfresh && has(val) ? 'fresh' : ''} ${badNum(val) ? 'bad' : ''}" data-a="focusf" data-f="${f.id}"><span class="tl">${esc(f.l)} <small>${esc(f.u)}</small></span><span class="tv" data-tv="${f.id}">${shown || '<i>–</i>'}${flod(f, r) ? '<em>LOD</em>' : ''}</span>${extra ? `<span class="tp">${extra}</span>` : ''}</button>`;
}
function keypad(fs, k) {
  const i = fs.findIndex(f => f.id === S.ui.af),
    f = fs[i];
  const last = i === fs.length - 1;
  const nextL =
    k === 'flow'
      ? f && f.id === 'g_flow'
        ? 'Save ✓'
        : last || fs.some(x => x.id === 'g_flow')
          ? 'Done'
          : 'Next ›'
      : k === 'gas' && last
        ? 'Save ✓'
        : last
          ? 'Done'
          : 'Next ›';
  const key = (x, l, c) => `<button class="${c || ''}" data-a="kp" data-k="${x}">${l}</button>`;
  return `<div class="kp" aria-label="Number pad">${key(7, 7)}${key(8, 8)}${key(9, 9)}${key('bs', '⌫', 'fn')}${key(4, 4)}${key(5, 5)}${key(6, 6)}${f && f.pm ? key('pm', '±', 'fn') : key('clr', 'Clear', 'fn sm')}${key(1, 1)}${key(2, 2)}${key(3, 3)}${f && f.lod ? key('lod', '0 / LOD', 'fn sm') : key('clr', 'Clear', 'fn sm')}${key('.', '.')}${key(0, 0)}${key('next', nextL, 'go')}</div>`;
}
function vHole(v, bhId) {
  const s = site(v.siteId),
    b = s && s.holes.find(x => x.id === bhId);
  if (!b) {
    S.ui = { v: 'visit', visit: v.id };
    return vVisit(v);
  }
  const r = v.holes[bhId] || newRec();
  const si = stepIdx(),
    st = STEPS[si];
  const hs = holesOf(s),
    nxt = hs[hs.indexOf(b) + 1];
  if (r.notMon) {
    return `<div class="hole"><div class="stage pad"><h1>${esc(b.name)}</h1><div class="nmcard"><h2>Not monitored</h2><p class="big">${esc(r.notMon.reason)}</p>${r.notMon.note ? `<p>${esc(r.notMon.note)}</p>` : ''}<p class="mut">Recorded ${hhmm(r.notMon.at)}</p><button class="btn" data-a="unnm">Undo – monitor this hole</button></div></div>
    <div class="navbar"><button class="btn nv" data-a="nav" data-v="visit">‹ List</button>${nxt ? `<button class="btn nv pri" data-a="openhole" data-id="${nxt.id}">Next hole: ${esc(nxt.name)} ›</button>` : `<button class="btn nv pri" data-a="nav" data-v="visit">Done ›</button>`}</div></div>`;
  }
  const pills = STEPS.map((x, i) => {
    const ss = stepState(v, r, x.k);
    return `<button class="pill ${i === si ? 'cur' : ''} ${ss}" data-a="step" data-i="${i}"><span class="pn">${ss === 'ok' ? '✓' : i + 1}</span><span class="pl">${x.l}</span><span class="ps">${x.s}</span>${x.k === 'gas' && ss === 'live' ? `<b data-tick="pill">${mmss(runSeconds(r.run))}</b>` : ''}</button>`;
  }).join('');
  const fs = fdefs(st.k, v, r);
  if (
    fs.length &&
    !fs.some(f => f.id === S.ui.af) &&
    st.k !== 'env' &&
    !(st.k === 'flow' && !isLive(r.frun))
  ) {
    S.ui.af = fs[0].id;
    kfresh = true;
  }
  if (!fs.length) S.ui.af = null;
  let body = '';
  const pv = prevVisit(v, bhId);
  if (st.k === 'env') {
    const e = r.env;
    const ch = (f, opts) =>
      `<div class="chips big">${opts.map(o => `<button class="chip ${e[f] === o ? 'on' : ''}" data-a="envchip" data-f="${f}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
    const kpOpen = fs.some(f => f.id === S.ui.af);
    body = `<div class="split ${kpOpen ? 'kpo' : 'kpc'}"><div class="lhs"><div class="tiles t2">${fs.map(f => tile(f, r)).join('')}</div>
    <div class="cgrp"><h3>Local pressure system</h3>${ch('trend', ['Rising', 'Steady', 'Falling'])}</div>
    <div class="cgrp"><h3>State of ground</h3>${ch('ground', ['Dry', 'Moist', 'Wet', 'Flooded'])}</div>
    <div class="cgrp"><h3>Wind</h3>${ch('wind', ['Calm', 'Light', 'Moderate', 'Strong'])}</div>
    <div class="cgrp"><h3>Cloud cover</h3>${ch('cloud', ['None', 'Slight', 'Cloudy', 'Overcast'])}</div>
    <div class="cgrp"><h3>Precipitation</h3>${ch('precip', ['None', 'Slight', 'Moderate', 'Heavy'])}</div>
    <div class="row" style="margin-top:10px"><button class="btn sm" data-a="envcopy">Copy from last hole</button></div></div>
    <div class="rhs">${kpOpen ? keypad(fs, 'env') : '<p class="hint kph">Tap pressure or temperature to type it.</p>'}</div></div>`;
  } else if (st.k === 'pid') {
    const pu = pidUsed(v, r);
    if (pu && !r.pid.sw) {
      const R = rec(v, bhId, true);
      R.pid.sw = { at: now(), acc: 0, on: true };
      touchStart(R);
      save(v.id);
    }
    const sw = (v.holes[bhId] || r).pid.sw;
    body = `<div class="split ${pu ? '' : 'kpc'}"><div class="lhs"><div class="chips big"><button class="chip ${pu ? 'on' : ''}" data-a="pidu" data-v="1">PID used</button><button class="chip ${!pu ? 'on' : ''}" data-a="pidu" data-v="0">No PID here</button></div>${pu ? `<div class="swatch ${sw && sw.on ? 'on' : ''}"><span class="swl">PID time</span><span class="swt" data-tick="pidsw">${mmss(swEl(sw) / 1000)}</span><span class="sp"></span><button class="btn sm" data-a="pidsw">${sw && sw.on ? '❚❚ Stop' : '▶ Start'}</button><button class="btn sm" data-a="pidswr">Restart</button></div><div class="tiles t2" style="margin-top:10px">${fs.map(f => tile(f, r)).join('')}</div><p class="hint">Stopwatch starts when you open this step and stops when you move on.</p>` : '<p class="big mut" style="margin-top:20px">No PID for this hole.</p>'}</div><div class="rhs">${pu ? keypad(fs, 'pid') : ''}</div></div>`;
  } else if (st.k === 'gas' || st.k === 'flow') {
    body = runStep(v, bhId, r, fs, st.k);
  } else if (st.k === 'dips') {
    body = `<div class="split"><div class="lhs"><p class="hint" style="margin-top:0">Dip after the gas readings so you don't disturb the gas.</p><div class="tiles t2">${fs.map(f => tile(f, r)).join('')}</div><div class="row" style="margin-top:10px"><button class="btn ${r.dips.gwDry ? 'dark' : ''}" data-a="gwdry">${r.dips.gwDry ? '✓ NGW' : 'NGW (no groundwater)'}</button></div>${(ld => (ld ? `<p class="hint">Last dipped (${esc(dstr(ld.v.date))}): GW ${ld.dry ? 'NGW' : esc(ld.gw || '–')} m, base ${esc(ld.base || '–')} m</p>` : ''))(lastDip(v, bhId))}${!isNaN(num(b.depth)) ? `<p class="hint">Installed depth ${esc(b.depth)} m${!isNaN(num(b.rzTop)) ? `, response zone ${esc(b.rzTop)}–${esc(b.rzBase || '?')} m` : ''}</p>` : ''}</div><div class="rhs">${keypad(fs, 'dips')}</div></div>`;
  } else {
    const fl = flags(v, v.holes[bhId], b),
      m = missing(v, v.holes[bhId], b);
    const lv = r.leave || {},
      lvDone = LEAVE.every(([k]) => lv[k]);
    body = `<div class="split fin"><div class="lhs"><div class="leave ${lvDone ? 'ok' : ''}"><h3>${lvDone ? '✓ Safe to leave' : 'Before you leave'}</h3>${LEAVE.map(([k, l]) => `<button class="lchk ${lv[k] ? 'on' : ''}" data-a="leave" data-k="${k}" aria-pressed="${lv[k] ? 'true' : 'false'}"><span class="lbox">${lv[k] ? '✓' : ''}</span>${l}</button>`).join('')}</div><div class="cgrp stack"><h3>Cover / headworks</h3><div class="chips big">${['OK', 'Damaged', 'Missing lid', 'Bolts seized'].map(o => `<button class="chip ${r.cond.cover === o ? 'on' : ''}" data-a="cond" data-f="cover" data-v="${o}">${{ 'Missing lid': 'No lid', 'Bolts seized': 'Seized' }[o] || o}</button>`).join('')}</div></div>
    <div class="cgrp stack"><h3>Gas tap / bung</h3><div class="chips big">${['OK', 'Leaking', 'Damaged', 'Replaced'].map(o => `<button class="chip ${r.cond.tap === o ? 'on' : ''}" data-a="cond" data-f="tap" data-v="${o}">${o}</button>`).join('')}</div>
    <div class="chips" style="margin-top:8px"><button class="chip ${r.cond.water ? 'on' : ''}" data-a="cond" data-f="water" data-v="Yes">Water drawn up the tubing</button></div>${
      r.cond.water
        ? '<p class="hint">TP01: stop the pump and disconnect straight away. Change the filter if wet, clear or swap the tubing, and check the meter works (and tell a senior) before the next site.</p>'
        : ''
    }</div>
    <label class="f">Notes<textarea id="h-notes" data-s="rec" data-p="notes" placeholder="Anything unusual" rows="2" style="min-height:64px">${esc(r.notes || '')}</textarea></label></div>
    <div class="rhs">${m.length ? `<div class="flag amb"><b>Still to do:</b>&nbsp;${esc(m.join(', '))}</div>` : '<div class="flag okf"><b>Hole complete</b></div>'}<div class="row" style="margin:10px 0"><button class="cbtn ${hasCo(b) ? 'set' : ''}" data-a="coords">${hasCo(b) ? '✓ Coords' : '+ Coords'}</button>${hasCo(b) ? `<span class="mut sm-t">${esc(coTxt(b))}</span>` : ''}</div>${fl.map(x => `<div class="flag ${x.sev}">${esc(x.t)}</div>`).join('')}</div></div>`;
  }
  const prevS = si > 0 ? STEPS[si - 1] : null,
    nextS = si < STEPS.length - 1 ? STEPS[si + 1] : null;
  const nav = `<div class="navbar">${prevS ? `<button class="btn nv" data-a="step" data-i="${si - 1}">‹ ${prevS.l}</button>` : `<button class="btn nv" data-a="nav" data-v="visit">‹ List</button>`}${nextS ? `<button class="btn nv pri" data-a="step" data-i="${si + 1}">${nextS.l} ›</button>` : nxt ? `<button class="btn nv pri" data-a="leavego" data-id="${nxt.id}">Next hole: ${esc(nxt.name)} ›</button>` : `<button class="btn nv pri" data-a="leavego" data-id="">Back to list ›</button>`}</div>`;
  const liveHere = (st.k === 'gas' && isLive(r.run)) || (st.k === 'flow' && isLive(r.frun));
  return `<div class="hole ${liveHere ? 'livegas' : ''}"><nav class="steps">${pills}</nav><div class="stage">${body}</div>${nav}</div>`;
}

function gasTable(run, editable) {
  const rows = readingsOf(run, true);
  if (!rows.length) return '<p class="mut">No readings yet.</p>';
  const cols =
    kindOf(run) === 'flow'
      ? [FLOW]
      : (readingsOf(run, false).some(x => x.vals && has(x.vals.flow)) ? [FLOW] : []).concat(gases());
  const amb = x => x.k === 0 && kindOf(run) === 'gas';
  return `<div class="scroll"><table><thead><tr><th>Time</th>${cols.map(g => `<th>${g.n}<br><small>${g.u}</small></th>`).join('')}<th></th></tr></thead><tbody>${rows
    .map(x => {
      const attrs = editable
        ? `class="tap ${x.late && !x.skip ? 'amb' : ''}" data-a="editr" data-k="${x.k}"`
        : '';
      if (x.skip)
        return `<tr ${attrs}><td>${amb(x) ? 'Ambient' : mmss(x.t)}</td><td colspan="${cols.length}" style="text-align:center" class="mut">missed</td><td></td></tr>`;
      const tags = [x.nc ? 'NC' : '', x.late ? 'late' : '', x.edited ? 'edited' : '']
        .filter(Boolean)
        .join(' ');
      return `<tr ${attrs}><td>${amb(x) ? 'Ambient' : mmss(x.t)}</td>${cols.map(g => `<td class="${x.lod && x.lod[g.k] ? 'lod' : ''}">${has(x.vals[g.k]) ? esc(x.vals[g.k]) + (x.lod && x.lod[g.k] ? '*' : '') : '–'}</td>`).join('')}<td class="mut" style="text-align:left">${esc(tags)}</td></tr>`;
    })
    .join(
      '',
    )}</tbody></table></div><p class="hint">* below detection (0). NC = no change.${editable ? ' Tap a row to correct it.' : ''}</p>`;
}

function runStep(v, bhId, r, fs, kind) {
  const run = kind === 'flow' ? r.frun : r.run,
    L = liveRun();
  const word = kind === 'flow' ? 'flow run' : 'gas run';
  if (!run) {
    const other = L
      ? L.v.id === v.id && L.id === bhId
        ? `The ${L.key === 'frun' ? 'flow' : 'gas'} run on this hole is still open. Finish it first.`
        : `A run is still open at ${esc((site(L.v.siteId).holes.find(h => h.id === L.id) || {}).name || '?')}. Finish or cancel it first.`
      : '';
    const intro =
      kind === 'flow'
        ? `<p class="big">Enter the <b>flow (l/hr)</b> every ${S.settings.interval} s, starting at 0:00.<br>It finishes by itself as soon as flow reads <b>0</b>.</p>`
        : `<p class="big">First entry is the <b>ambient</b> (outside air) reading at 0:00, then gases ${S.settings.gasTiming === 'interval' || S.settings.pace === 'paced' ? `every ${S.settings.interval} s` : 'at 0:30 and 1:00, then every minute (TP01)'}.<br>After <b>${STEADY_N} identical readings in a row</b> it offers to finish, or you can carry on to 10 minutes.</p>${r.frun && r.frun.state === 'done' ? '' : '<div class="flag amb">Flow run not done yet for this hole.</div>'}`;
    return `<div class="startbox"><button class="btn pri huge" data-a="runstart" ${L ? 'disabled' : ''}>Start ${word}</button>${intro}
    ${other ? `<div class="flag amb">${other}</div>` : ''}
    <p class="hint">${S.settings.pace === 'paced' ? 'Paced clock' : 'Fixed clock'}${r.cancelled.length ? ` · ${r.cancelled.length} cancelled run(s) kept in backup` : ''}</p></div>`;
  }
  if (run.state === 'done') {
    const sm = summary(v, r);
    const endTxt =
      {
        'flow 0': 'Flow 0',
        'flow 0 twice': 'Flow 0 twice',
        'flow 0 at start': 'No flow at start',
        'steady 5': `${STEADY_N} identical readings`,
        '10 minutes': '10 minutes',
      }[run.autoEnd] || 'Finished by hand';
    const btns = `<div class="rhs"><div class="col donebtns"><button class="btn big" data-a="runlog">All readings</button><button class="btn big" data-a="rununfinish">Undo finish</button><button class="btn big warn" data-a="runredo">Redo ${word}</button></div></div>`;
    if (kind === 'flow')
      return `<div class="split"><div class="lhs"><div class="tiles pres" style="margin-bottom:10px">${fs.map(f => tile(f, r)).join('')}</div><div class="sum"><div><span>Flow peak l/hr</span><b>${fmtv(sm.flowPeak)}</b></div><div><span>Flow steady l/hr</span><b>${fmtv(sm.flowSteady)}</b></div><div><span>Duration</span><b>${mmss(runSeconds(run))}</b></div><div><span>Readings</span><b>${sm.fn}</b></div><div><span>Ended</span><b style="font-size:17px">${esc(endTxt)}</b></div></div><div style="margin-top:10px">${gasTable(run, false)}</div></div>${fs.some(f => f.id === S.ui.af) ? `<div class="rhs">${keypad(fs, 'flow')}</div>` : btns}</div>`;
    const gsv = x => (isNaN(x) ? '–' : (+x.toPrecision(3)).toString());
    return `<div class="split"><div class="lhs"><div class="sum"><div><span>Duration</span><b>${mmss(sm.dur)}</b></div><div><span>Readings</span><b>${sm.n}${sm.missed ? ` <small>(${sm.missed} missed)</small>` : ''}</b></div><div><span>Ended</span><b style="font-size:17px">${esc(endTxt)}</b></div><div><span>GSV CH₄</span><b>${gsv(sm.gsvCH4)}</b></div><div><span>GSV CO₂</span><b>${gsv(sm.gsvCO2)}</b></div><div><span>Situation</span><b>${sm.cs || '–'}</b></div></div>
    <div class="scroll" style="margin-top:10px"><table><thead><tr><th></th>${gases()
      .map(g => `<th>${g.n}<br><small>${g.u}</small></th>`)
      .join('')}</tr></thead><tbody><tr><td>Ambient</td>${gases()
      .map(g => `<td>${fmtv(sm.amb[g.k])}</td>`)
      .join('')}</tr><tr><td><b>Peak</b></td>${gases()
      .map(g => `<td><b>${fmtv(sm.peak[g.k])}</b></td>`)
      .join('')}</tr><tr><td>Steady</td>${gases()
      .map(g => `<td>${fmtv(sm.steady[g.k])}</td>`)
      .join(
        '',
      )}</tr></tbody></table></div><p class="hint">Peak for O₂ is the lowest reading. Flow peak ${fmtv(sm.flowPeak)} l/hr from the flow run. Situation is indicative only.</p></div>${btns}</div>`;
  }
  const inf = runInfo(run),
    paused = run.state === 'paused';
  const pend = inf.pending,
    k = pend.length ? pend[0] : null,
    kk = k !== null ? k : inf.dueCount;
  const late = k !== null && slotDue(run, k) !== null ? inf.t - slotDue(run, k) : 0;
  const pf = prevFilled(run, kk);
  const pct = paused || inf.nextIn === null ? 0 : Math.min(100, 100 * (1 - inf.nextIn / inf.gap));
  const stTxt = paused
    ? 'Paused'
    : pend.length > 1
      ? `${pend.length} waiting`
      : pend.length
        ? 'Due now'
        : `Next ${mmss(inf.nextIn)}`;
  let tag = '';
  if (kk === 0 && kind === 'gas') tag = '<span class="tag">outside air</span>';
  if (k !== null && pend.length > 1) tag += `<span class="tag amb">${pend.length} behind</span>`;
  else if (k !== null && late > 10) tag += `<span class="tag amb">${Math.round(late)} s late</span>`;
  if (k === null && !paused) tag += '<span class="tag">not due yet – type ahead</span>';
  const n = readingsOf(run, true).length;
  let hint;
  if (kind === 'flow') hint = 'A reading of 0 finishes the run';
  else {
    const sc = steadyCount(run);
    hint = run.ext
      ? `Carrying on to ${mmss(LONG_RUN)}`
      : sc >= 2
        ? `Same ${sc} of ${STEADY_N}`
        : `Finish offered after ${STEADY_N} identical`;
  }
  return `<div class="cstrip ${paused ? 'paused' : ''} ${pend.length ? 'due' : ''}"><span class="ct" data-tick="rt">${mmss(inf.t)}</span><span class="cs"><b data-tick="st">${esc(stTxt)}</b><small>${esc(hint)}</small></span><span class="bar"><i data-tick="bar" style="width:${pct}%"></i></span>
  ${paused ? '<button class="btn dark" data-a="runresume">▶ Resume</button>' : '<button class="btn" data-a="runpause" aria-label="Pause">❚❚<span class="bl">&nbsp;Pause</span></button>'}<button class="btn" data-a="runfinish">Finish</button><button class="btn" data-a="runlog">Log (${n})</button></div>
  <div class="split"><div class="lhs"><div class="slot"><h2>${esc(slotLabel(run, kk))}</h2>${tag}</div>
  ${
    kind === 'flow'
      ? `<div class="tiles tg one">${tile(fs[0], r, pf && has(pf.vals.flow) ? 'prev ' + esc(pf.vals.flow) : '')}</div><div class="tiles pres">${fs
          .slice(1)
          .map(f => tile(f, r))
          .join('')}</div>`
      : `<div class="tiles tg" style="--n:${fs.length <= 5 ? fs.length : Math.ceil(fs.length / 2)}">${fs.map(f => tile(f, r, pf && has(pf.vals[f.p]) ? 'prev ' + esc(pf.vals[f.p]) : '')).join('')}</div>`
  }
  <div class="acts"><button class="btn pri big" data-a="rsave" ${k === null || paused ? 'disabled' : ''}>Save ✓</button><button class="btn big" data-a="rnc" ${k === null || paused || !pf ? 'disabled' : ''}>No change</button><button class="btn big" data-a="rskip" ${k === null || paused ? 'disabled' : ''}>Missed</button>${pend.length > 1 ? `<button class="btn big" data-a="rcatch">Skip to latest</button>` : ''}</div></div>
  <div class="rhs">${keypad(fs, kind)}</div></div>`;
}

function runKey() {
  if (S.ui.v !== 'hole') return 'run';
  const st = STEPS[stepIdx()];
  return st && st.k === 'flow' ? 'frun' : 'run';
}
