// The data model for sites, holes and rounds: readings, run timing, peak/steady values,
// flags and warnings, last dip, hole notes. Used by screens and exports in both apps.

function newRec() {
  return {
    start: 0,
    env: {},
    envLater: false,
    flow: {},
    pid: {},
    run: null,
    cancelled: [],
    dips: {},
    dipsLater: false,
    notMon: null,
    cond: {},
    notes: '',
  };
}
function rec(v, bhId, create) {
  if (!v.holes[bhId] && create) v.holes[bhId] = newRec();
  return v.holes[bhId];
}
function pidUsed(v, r) {
  return r && r.pid && r.pid.used !== undefined ? r.pid.used : v.pid;
}

function dipOf(v, r) {
  if (!r) return null;
  if (vType(v) === 'dips') return r.saved ? { gw: r.gw, dry: !!r.dry, base: r.base } : null;
  if (r.notMon || !r.dips) return null;
  return has(r.dips.gw) || r.dips.gwDry || has(r.dips.base)
    ? { gw: r.dips.gw, dry: !!r.dips.gwDry, base: r.dips.base }
    : null;
}
function lastDip(v, bhId) {
  const vs = S.visits
    .filter(
      x =>
        !x.deleted && x.siteId === v.siteId && x.id !== v.id && x.date <= v.date && dipOf(x, x.holes[bhId]),
    )
    .sort((a, b) => (b.date + (b.created || 0)).localeCompare(a.date + (a.created || 0)));
  return vs.length ? Object.assign({ v: vs[0] }, dipOf(vs[0], vs[0].holes[bhId])) : null;
}
const NAT = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const holesOf = s => s.holes.filter(x => !x.deleted).sort((a, b) => NAT.compare(a.name, b.name));
const LEAVE = [
  ['tap', 'Gas tap closed'],
  ['bung', 'Bung / cap back on'],
  ['cover', 'Cover closed and secured'],
];
const paOf = r => {
  const f = (r && r.flow) || {};
  if (has(f.dp)) return f.dp;
  const m = num(f.rel);
  return isNaN(m) ? '' : String(+(m * 100).toFixed(2));
};
const hasInfo = b => !!b && (has(b.e) || has(b.n) || has(b.aod) || has(b.rzTop) || has(b.rzBase));
const infoTxt = b =>
  [coTxt(b), has(b.rzTop) || has(b.rzBase) ? `RZ ${b.rzTop || '?'}–${b.rzBase || '?'} m` : '']
    .filter(Boolean)
    .join(' · ');
const hasCo = b => !!b && (has(b.e) || has(b.n) || has(b.aod));
const coTxt = b =>
  [has(b.e) ? 'E ' + b.e : '', has(b.n) ? 'N ' + b.n : '', has(b.aod) ? b.aod + ' mAOD' : '']
    .filter(Boolean)
    .join(' · ');
const gwAod = (b, d) => {
  const a = num(b.aod),
    g = num(d && d.gw);
  return d && !d.dry && !isNaN(a) && !isNaN(g) ? +(a - g).toFixed(2) : '';
};

function liveRun() {
  if (!IS_GAS) return null; // only gas rounds have timed runs
  for (const v of S.visits) {
    if (v.deleted) continue;
    for (const id in v.holes) {
      const r = v.holes[id];
      for (const key of ['frun', 'run']) if (isLive(r[key])) return { v, id, r, key, run: r[key] };
    }
  }
  return null;
}
