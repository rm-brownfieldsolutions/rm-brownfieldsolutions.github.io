// Soakaway test maths (BRE Digest 365). Plain-English version: guide/soakaway-bre365.html.
//
// For one fill of the pit:
//   effective depth  = depth to base − depth to water at the start      (depths in m below ground)
//   75% / 25% levels = depth to base − 0.75 / 0.25 × effective depth
//   t p75-25         = time for the water to fall from the 75% level to the 25% level (s),
//                      each time found in proportion between the two readings either side
//   V p75-25         = length × width × (0.5 × effective depth) × porosity   (m³)
//   a p50            = length × width + 2 × (length + width) × (0.5 × effective depth)   (m²)
//   f                = V p75-25 ÷ (a p50 × t p75-25)   (m/s)
// The pit's design value is the slowest (lowest) f of its fills.

// time (s from the start) when the water level passed `level`, between readings i and i+1
function crossing(rd, level) {
  for (let i = 0; i < rd.length - 1; i++) {
    const a = rd[i],
      b = rd[i + 1];
    if (a.d <= level && b.d >= level && b.d !== a.d)
      return { t: a.t + ((level - a.d) * (b.t - a.t)) / (b.d - a.d), i, j: i + 1 };
  }
  return null;
}
// readings as numbers, in time order
const soakReadings = fill =>
  (fill.r || [])
    .map(x => ({ t: +x.t, d: num(x.d) }))
    .filter(x => !isNaN(x.t) && !isNaN(x.d))
    .sort((a, b) => a.t - b.t);

// everything about one fill: levels, times, f, and whether it's valid (with the reason if not)
function bre365(dims, fill) {
  const L = num(dims.L),
    W = num(dims.W),
    base = num(dims.base),
    por = has(dims.por) ? num(dims.por) : 1;
  const rd = soakReadings(fill),
    out = { rd, ok: false };
  if (!(L > 0 && W > 0 && base > 0))
    return Object.assign(out, { why: 'Enter the pit length, width and depth to base' });
  if (!rd.length) return Object.assign(out, { why: 'No readings yet' });
  out.start = rd[0].d;
  out.eff = base - out.start;
  if (!(out.eff > 0))
    return Object.assign(out, { why: 'The first reading is at or below the base: check the depths' });
  out.d75 = base - 0.75 * out.eff;
  out.d50 = base - 0.5 * out.eff;
  out.d25 = base - 0.25 * out.eff;
  const last = rd[rd.length - 1];
  out.fell = Math.max(0, Math.min(100, ((last.d - out.start) / out.eff) * 100)); // % of the effective depth drained
  out.dur = last.t;
  out.c75 = crossing(rd, out.d75);
  out.c25 = crossing(rd, out.d25);
  out.V = L * W * (out.d25 - out.d75) * (isNaN(por) ? 1 : por);
  out.a50 = L * W + 2 * (L + W) * (base - out.d50);
  if (!out.c75) return Object.assign(out, { why: `Not yet down to 75% full (${out.d75.toFixed(2)} m)` });
  if (!out.c25)
    return Object.assign(out, {
      why: `Not yet down to 25% full (${out.d25.toFixed(2)} m): ${Math.round(out.fell)}% drained in ${mins(out.dur)}`,
    });
  out.tp = out.c25.t - out.c75.t;
  if (!(out.tp > 0))
    return Object.assign(out, { why: 'Times at 75% and 25% don’t make sense: check the readings' });
  out.f = out.V / (out.a50 * out.tp);
  out.ok = true;
  return out;
}
const mins = s => (s < 3600 ? Math.round(s / 60) + ' min' : (s / 3600).toFixed(1) + ' h');
const sci = f =>
  isFinite(f)
    ? f
        .toExponential(1)
        .replace(
          /e([+-])(\d+)/,
          (m, sg, p) => ` × 10${sg === '-' ? '⁻' : ''}${[...p].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')}`,
        )
    : '–';

// the pit's design value: the lowest f of the valid fills
function soakResult(v) {
  const res = (v.fills || []).map(f => bre365(v.dims || {}, f));
  const good = res.filter(r => r.ok);
  return { res, good: good.length, f: good.length ? Math.min(...good.map(r => r.f)) : NaN };
}
