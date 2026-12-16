// Run timing and maths: when each reading is due, which readings exist, the steady and
// zero checks that finish a run, peak/steady values, and the flow series.

// When readings are due. A run's own record says how it was timed, so old rounds keep their timing:
//   run.timing 'tp01' (gas runs, BSL TP01): 0:00, 0:30, 1:00, then every minute
//   otherwise every run.interval seconds (flow runs: every 30 s, as TP01 asks)
const isTp01 = run => run.timing === 'tp01' && run.pace !== 'paced';
// time (s) reading k is due on the fixed clock
const slotAt = (run, k) => (isTp01(run) ? (k <= 2 ? k * 30 : (k - 1) * 60) : k * run.interval);
// how many readings are due by t seconds
const slotsBy = (run, t) =>
  isTp01(run) ? (t < 60 ? Math.floor(t / 30) + 1 : Math.floor(t / 60) + 2) : Math.floor(t / run.interval) + 1;
// the gap before the next reading (for the progress bar)
const slotGap = (run, k) => Math.max(1, slotAt(run, k) - slotAt(run, Math.max(0, k - 1)));

// seconds the run has been going, not counting pauses
function runSeconds(run) {
  if (!run || !run.startAt) return 0;
  const end = run.state === 'paused' ? run.pausedAt : run.state === 'done' ? run.endAt : now();
  return Math.max(0, (end - run.startAt - (run.pausedMs || 0)) / 1000);
}
function runInfo(run) {
  const I = run.interval,
    t = runSeconds(run),
    r = run.r;
  const pending = [];
  let nextIn = null,
    dueCount = 0;
  if (run.pace === 'paced') {
    let k = 0,
      due = 0;
    while (true) {
      if (k > 0) {
        const p = r[k - 1];
        if (!p) break;
        due = p.at + I;
      }
      if (due > t) {
        nextIn = due - t;
        break;
      }
      dueCount = k + 1;
      if (!r[k]) {
        pending.push(k);
        break;
      }
      k++;
      if (k > 2000) break;
    }
  } else {
    dueCount = slotsBy(run, t);
    for (let k = 0; k < dueCount; k++) if (!r[k]) pending.push(k);
    nextIn = slotAt(run, dueCount) - t;
  }
  return { t, pending, nextIn, dueCount, gap: run.pace === 'paced' ? I : slotGap(run, dueCount) };
}
function slotDue(run, k) {
  if (run.pace === 'paced') return k === 0 ? 0 : run.r[k - 1] ? run.r[k - 1].at + run.interval : null;
  return slotAt(run, k);
}
function slotLabel(run, k) {
  return k === 0 && kindOf(run) === 'gas'
    ? 'Ambient 0:00'
    : 'Reading ' + mmss(run.pace === 'paced' && run.r[k] ? run.r[k].t : (slotDue(run, k) ?? slotAt(run, k)));
}
function readingsOf(run, withAmbient) {
  if (!run) return [];
  return Object.keys(run.r)
    .map(Number)
    .sort((a, b) => a - b)
    .filter(k => withAmbient || k > 0 || kindOf(run) === 'flow')
    .map(k => Object.assign({ k }, run.r[k]));
}
const FLOW = { k: 'flow', n: 'Flow', u: 'l/hr', pm: 1 };
const isLive = x => !!x && (x.state === 'running' || x.state === 'paused');
const kindOf = run => (run && run.kind === 'flow' ? 'flow' : 'gas');
const STEADY_N = 3, // TP01: stable once 3 readings in a row are the same
  LONG_RUN = 600;
// the boxes a run asks for: flow on a flow run, the gas list on a gas run
function runFields(run) {
  return kindOf(run) === 'flow' ? [FLOW] : gases();
}
function steadyCount(run) {
  // latest consecutive gas readings that are exactly the same as the newest one, for every gas
  const ks = Object.keys(run.r)
    .map(Number)
    .filter(k => k > 0)
    .sort((a, b) => b - a);
  if (!ks.length || run.r[ks[0]].skip) return 0;
  const top = run.r[ks[0]];
  let n = 0,
    prev = null;
  for (const k of ks) {
    const x = run.r[k];
    if (prev !== null && k !== prev - 1) break;
    if (x.skip) break;
    const ok = gases().every(g => {
      const a = num(x.vals[g.k]),
        b = num(top.vals[g.k]);
      if (isNaN(a) && isNaN(b)) return true;
      if (isNaN(a) || isNaN(b)) return false;
      return a === b;
    });
    if (!ok) break;
    n++;
    prev = k;
  }
  return n;
}
function zeroRun(run) {
  // how many of the latest consecutive borehole readings have flow = 0 (missed readings break the run)
  const ks = Object.keys(run.r)
    .map(Number)
    .filter(k => k > 0 || kindOf(run) === 'flow')
    .sort((a, b) => b - a);
  let n = 0,
    prev = null;
  for (const k of ks) {
    const x = run.r[k];
    if (prev !== null && k !== prev - 1) break;
    if (x.skip || num(x.vals.flow) !== 0) break;
    n++;
    prev = k;
  }
  return n;
}
function flowSeries(r) {
  const src = r.frun || r.run;
  return src
    ? readingsOf(src, false)
        .filter(x => !x.skip)
        .map(x => num(x.vals.flow))
        .filter(x => !isNaN(x))
    : [];
}
function flowPeakSteady(r) {
  const fs = flowSeries(r);
  if (fs.length) {
    const pos = fs.filter(x => x > 0);
    return {
      peak: fs.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0),
      steady: fs[fs.length - 1],
      pos,
      any: true,
    };
  }
  const old = [num(r.flow.max), num(r.flow.stable)].filter(x => !isNaN(x)); // records made before flow was logged per reading
  return {
    peak: num(r.flow.max),
    steady: num(r.flow.stable),
    pos: old.filter(x => x > 0),
    any: old.length > 0,
  };
}
function prevFilled(run, k) {
  for (let j = k - 1; j >= 0; j--) {
    const x = run.r[j];
    if (x && !x.skip) return x;
  }
  return null;
}
