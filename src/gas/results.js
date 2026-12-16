// Per-hole results for a gas round: the summary values (peaks, steady, flow, GSV),
// what's still missing, the hole's status colour, and warning flags.

function summary(v, r) {
  const out = {
    amb: {},
    peak: {},
    steady: {},
    n: 0,
    missed: 0,
    late: 0,
    dur: 0,
    flowPeak: NaN,
    flowSteady: NaN,
  };
  if (!r) return out;
  {
    const fl = flowPeakSteady(r);
    out.flowPeak = fl.peak;
    out.flowSteady = fl.steady;
    out.fdur = r.frun && r.frun.state === 'done' ? runSeconds(r.frun) : 0;
    out.fn = r.frun ? readingsOf(r.frun, true).filter(x => !x.skip).length : 0;
  }
  if (!r.run) return out;
  const run = r.run,
    rs = readingsOf(run, true);
  const a = run.r[0];
  if (a && !a.skip) for (const g of gases()) out.amb[g.k] = num(a.vals[g.k]);
  const bh = rs.filter(x => x.k > 0 && !x.skip);
  out.n = bh.length;
  out.missed = rs.filter(x => x.skip).length;
  out.late = rs.filter(x => x.late && !x.skip).length;
  out.dur = run.state === 'done' ? runSeconds(run) : 0;
  for (const g of gases()) {
    const vals = bh.map(x => num(x.vals[g.k])).filter(x => !isNaN(x));
    if (!vals.length) {
      out.peak[g.k] = NaN;
      out.steady[g.k] = NaN;
      continue;
    }
    out.peak[g.k] = g.k === 'o2' ? Math.min(...vals) : Math.max(...vals);
    const last = [...bh].reverse().find(x => !isNaN(num(x.vals[g.k])));
    out.steady[g.k] = num(last.vals[g.k]);
  }
  const fl = flowPeakSteady(r);
  out.flowUsed = fl.pos.length ? Math.max(...fl.pos) : fl.any ? +S.settings.flowLod : NaN;
  out.flowLodUsed = !fl.pos.length && fl.any;
  const gsv = k => (isNaN(out.peak[k]) || isNaN(out.flowUsed) ? NaN : (out.peak[k] * out.flowUsed) / 100);
  out.gsvCH4 = gsv('ch4');
  out.gsvCO2 = gsv('co2');
  const worst = Math.max(isNaN(out.gsvCH4) ? -1 : out.gsvCH4, isNaN(out.gsvCO2) ? -1 : out.gsvCO2);
  out.cs =
    worst < 0
      ? ''
      : worst < 0.07
        ? 'CS1'
        : worst < 0.7
          ? 'CS2'
          : worst < 3.5
            ? 'CS3'
            : worst < 15
              ? 'CS4'
              : worst < 70
                ? 'CS5'
                : 'CS6';
  if (out.cs === 'CS1' && (out.peak.ch4 > 1 || out.peak.co2 > 5))
    out.csNote = 'CS1 by GSV, but CH₄ > 1% or CO₂ > 5%: consider CS2';
  return out;
}

function missing(v, r, bh) {
  const m = [];
  if (!r) return ['everything'];
  if (r.notMon) return [];
  const e = r.env;
  if (!has(e.atm) || !e.trend || !e.ground || !e.wind || !e.cloud || !e.precip) m.push('conditions');
  if (pidUsed(v, r) && (!has(r.pid.max) || !has(r.pid.stable))) m.push('PID');
  if (!r.frun || r.frun.state !== 'done') m.push('flow run');
  if (!r.run || r.run.state !== 'done') m.push('gas run');
  if (!(r.dips.gwDry || has(r.dips.gw))) m.push('GW level');
  if (!has(r.dips.base)) m.push('base depth');
  return m;
}
function status(v, bh) {
  const r = v.holes[bh.id];
  if (!r || (!r.start && !r.notMon && !r.run && !r.frun)) return { k: 'todo', l: 'Not started' };
  if (r.notMon) return { k: 'nm', l: 'Not monitored: ' + r.notMon.reason };
  const lr = isLive(r.frun) ? r.frun : isLive(r.run) ? r.run : null;
  if (lr)
    return {
      k: 'live',
      l: (kindOf(lr) === 'flow' ? 'Flow' : 'Gas') + ' run ' + (lr.state === 'paused' ? 'paused' : 'live'),
    };
  const m = missing(v, r, bh);
  if (!m.length) return { k: 'done', l: 'Complete' };
  const core = m.filter(x => x === 'gas run' || x === 'flow run');
  if (r.run && r.run.state === 'done' && !core.length) return { k: 'later', l: 'To add: ' + m.join(', ') };
  return { k: 'part', l: 'Missing: ' + m.join(', ') };
}

function flags(v, r, bh) {
  const f = [];
  if (!r || r.notMon) return f;
  const s = summary(v, r);
  const add = (sev, t) => f.push({ sev, t });
  for (const g of gases()) {
    const p = s.peak[g.k];
    if (isNaN(p)) continue;
    if (g.hi !== undefined && g.hi !== '' && p >= +g.hi)
      add(g.k === 'ch4' && p >= 5 ? 'red' : 'amb', `${g.n} peak ${fmtv(p)} ${g.u} (flag at ≥ ${g.hi})`);
    if (g.lo !== undefined && g.lo !== '' && p < +g.lo)
      add(p < 15 ? 'red' : 'amb', `${g.n} lowest ${fmtv(p)} ${g.u} (flag below ${g.lo})`);
  }
  if (s.peak.ch4 >= 5) add('red', 'CH₄ at or above 5% (lower explosive limit)');
  // sanity
  const run = r.run;
  if (run)
    for (const x of readingsOf(run, true)) {
      if (x.skip) continue;
      const o2 = num(x.vals.o2),
        ch4 = num(x.vals.ch4),
        co2 = num(x.vals.co2);
      const lab = x.k === 0 ? 'Ambient' : mmss(x.t);
      if (o2 > 21.5) add('amb', `${lab}: O₂ ${o2}% is above air (21%). Typo or analyser needs zeroing?`);
      const tot = [o2, ch4, co2].filter(n => !isNaN(n)).reduce((a, b) => a + b, 0);
      if (tot > 100.5) add('red', `${lab}: CH₄ + CO₂ + O₂ adds up to ${fmtv(tot, 1)}%. Check entries.`);
      for (const g of gases())
        if (badNum(x.vals[g.k])) add('red', `${lab}: ${g.n} "${x.vals[g.k]}" is not a number`);
    }
  if (run && run.r[0] && !run.r[0].skip) {
    const a = run.r[0].vals,
      o2 = num(a.o2),
      co2 = num(a.co2),
      ch4 = num(a.ch4);
    if ((!isNaN(o2) && (o2 < 20.3 || o2 > 21.4)) || co2 > 0.2 || ch4 > 0.1)
      add(
        'amb',
        "Ambient reading doesn't look like clean air. Was it taken before connecting? Analyser zeroed?",
      );
  }

  if (badNum(r.flow.dp)) add('red', 'Relative pressure is not a number');
  if (r.frun)
    for (const x of readingsOf(r.frun, true))
      if (!x.skip && badNum(x.vals.flow))
        add('red', `Flow at ${mmss(x.t)}: "${x.vals.flow}" is not a number`);
  const pm = num(r.pid.max),
    ps = num(r.pid.stable);
  if (!isNaN(pm) && !isNaN(ps) && ps > pm) add('amb', 'PID stable is higher than PID max. Swapped?');
  if (badNum(r.pid.max) || badNum(r.pid.stable)) add('red', 'PID entry is not a number');
  if (badNum(r.env.atm)) add('red', 'Atmospheric pressure is not a number');
  const atm = num(r.env.atm);
  if (!isNaN(atm) && (atm < 940 || atm > 1060))
    add('amb', `Atmospheric pressure ${atm} mb is unusual. Check units (mb / hPa).`);
  const gw = num(r.dips.gw),
    base = num(r.dips.base);
  if (badNum(r.dips.gw) || badNum(r.dips.base)) add('red', 'Dip entry is not a number');
  if (!isNaN(gw) && !isNaN(base) && gw > base)
    add('red', `Groundwater (${gw} m) is deeper than the base (${base} m). Check dips.`);
  const rzTop = num(bh.rzTop),
    inst = num(bh.depth);
  if (!isNaN(gw) && !isNaN(rzTop) && gw < rzTop)
    add(
      'amb',
      `Water (${gw} m) is above the top of the response zone (${rzTop} m): response zone flooded, gas readings may not be representative.`,
    );
  if (!isNaN(base) && !isNaN(inst) && inst - base > 0.5)
    add(
      'amb',
      `Base is ${fmtv(inst - base)} m shallower than installed depth (${inst} m): silting or obstruction?`,
    );
  const pv = lastDip(v, bh.id);
  if (pv && !isNaN(base)) {
    const pb = num(pv.base);
    if (!isNaN(pb) && Math.abs(pb - base) > 0.3)
      add('amb', `Base depth changed by ${fmtv(base - pb)} m since last visit (${pb} m).`);
  }
  if (s.missed) add('info', `${s.missed} reading${s.missed > 1 ? 's' : ''} missed in the gas run`);
  if (s.late) add('info', `${s.late} reading${s.late > 1 ? 's' : ''} entered late (actual time recorded)`);
  if (s.flowLodUsed) add('info', `No positive flow: GSV uses ${S.settings.flowLod} l/hr (set in Settings)`);
  if (s.csNote) add('amb', s.csNote);
  return f;
}

function prevVisit(v, bhId) {
  const vs = S.visits
    .filter(
      x =>
        !x.deleted &&
        vType(x) === 'gas' &&
        x.siteId === v.siteId &&
        x.id !== v.id &&
        x.date <= v.date &&
        x.holes[bhId] &&
        !x.holes[bhId].notMon,
    )
    .sort((a, b) => (b.date + (b.created || 0)).localeCompare(a.date + (a.created || 0)));
  return vs.length ? { v: vs[0], r: vs[0].holes[bhId] } : null;
}

// spreadsheet column for each reading on the CMR 21 record sheet (also used for notes)
const GCOL = { flow: 'C', ch4: 'D', ch4lel: 'E', co2: 'F', o2: 'G', co: 'H', h2s: 'I' };
function holeNotes(v, b, r) {
  const user = [],
    auto = [];
  if (r && r.notMon)
    user.push('NOT MONITORED: ' + r.notMon.reason + (r.notMon.note ? ' – ' + r.notMon.note : ''));
  if (r && has(r.notes)) user.push(r.notes.trim());
  if (r && !r.notMon) {
    if (r.cond.cover) auto.push('Cover/headworks: ' + r.cond.cover);
    if (r.cond.tap) auto.push('Gas tap/bung: ' + r.cond.tap);
    if (r.cond.water) auto.push('Water drawn up the tubing');
    if (r.frun && r.frun.autoEnd === 'flow 0 at start') auto.push('No flow at start');
    const sm = r.run ? summary(v, r) : null;
    if (sm && sm.missed) auto.push(sm.missed + ' gas reading' + (sm.missed > 1 ? 's' : '') + ' missed');
    const extra = gases().filter(g => !GCOL[g.k] && sm && !isNaN(sm.peak[g.k]));
    if (extra.length) auto.push(extra.map(g => `${g.n} peak ${fmtv(sm.peak[g.k])} ${g.u}`).join(', '));
  }
  if (has(v.notes)) auto.push('Round notes: ' + v.notes.trim());
  return { user: user.join(' | '), auto: auto.join(' · ') };
}
