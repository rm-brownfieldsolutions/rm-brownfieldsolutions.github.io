// BSL Learn: practice drills. Each drill makes a fresh question with new numbers every time, so the skill
// (reading a meter, doing the sums, judging "is it steady?") gets practised, not the answer remembered.
// Every rule used here comes from a protocol or the guides: TP01 (gas), TP07 (groundwater), TP04 (soakaway).
'use strict';

const rnd = (a, b) => a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const any = a => a[Math.floor(Math.random() * a.length)];
const r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100, r3 = x => Math.round(x * 1000) / 1000;
const f1 = x => r1(x).toFixed(1), f2 = x => r2(x).toFixed(2);
const TIMES = ['0:00', '0:30', '1:00', '2:00', '3:00', '4:00', '5:00', '6:00', '7:00', '8:00', '9:00'];

// A gas run as the meter shows it. "accumulation": gas built up in the standpipe, so the first readings are
// highest and settle down; "rising": the readings climb to a steady level. Steady = 3 the same in a row (TP01).
function gasRun() {
  const shape = any(['accumulation', 'accumulation', 'rising']);
  const p = rint(2, 5);                               // first reading of the steady level
  const co2 = r1(shape === 'rising' ? rnd(3.5, 7) : rnd(0.8, 6)), o2 = r1(rnd(14, 19.5)), ch4 = Math.random() < 0.5 ? 0 : r1(rnd(0.3, 4));
  const rows = [];
  for (let i = 0; i < p + 3; i++) {
    const k = Math.max(0, p - i);                     // steps before the plateau
    const s = shape === 'accumulation' ? 1 : -1;      // which way the readings move towards steady
    rows.push({
      t: TIMES[i],
      co2: r1(co2 + s * k * rnd(0.3, 0.6) + (k ? 0.05 : 0)),
      o2: r1(Math.min(20.9, Math.max(0, o2 - s * k * rnd(0.4, 0.9)))),
      ch4: ch4 ? r1(Math.max(0, ch4 + s * k * rnd(0.2, 0.5))) : 0,
    });
  }
  for (let i = p; i < p + 3; i++) Object.assign(rows[i], { co2, o2, ch4 });
  // make sure nothing before the plateau looks steady (CO2 changes every reading before it)
  for (let i = 1; i < p; i++) if (rows[i].co2 === rows[i - 1].co2) rows[i].co2 = r1(rows[i].co2 + (shape === 'accumulation' ? -0.1 : 0.1));
  if (rows[p - 1].co2 === co2) rows[p - 1].co2 = r1(co2 + (shape === 'accumulation' ? 0.1 : -0.1));
  return { shape, p, rows, steady: { co2, o2, ch4 } };
}
const gasTable = rows => ({ cols: ['Time', 'CH₄ %', 'CO₂ %', 'O₂ %'], rows: rows.map(r => [r.t, f1(r.ch4), f1(r.co2), f1(r.o2)]) });

const DRILLS = [
  { id: 'steady', course: 'tp01', title: 'Is it steady yet?', about: 'Find the steady point in a gas run', make() {
    const g = gasRun();
    return { type: 'row', q: 'Tap the reading where the gas run became **steady**.', table: gasTable(g.rows), answer: g.p + 2,
      why: `Steady means the same for **3 readings in a row**: ${g.rows[g.p].t}, ${g.rows[g.p + 1].t} and ${g.rows[g.p + 2].t}. You can stop at the third.` };
  } },
  { id: 'peak', course: 'tp01', title: 'Peak or steady?', about: 'Pick the right number to record', make() {
    const g = gasRun(), gas = any(['co2', 'o2', 'ch4']), name = { co2: 'CO₂', o2: 'O₂', ch4: 'CH₄' }[gas];
    if (gas === 'ch4' && !g.steady.ch4) return this.make();
    const kind = any(['peak', 'peak', 'steady']), vals = g.rows.map(r => r[gas]);
    const ans = kind === 'steady' ? g.steady[gas] : gas === 'o2' ? Math.min(...vals) : Math.max(...vals);
    return { type: 'number', q: `What is the **${kind} ${name}** to record?`, table: gasTable(g.rows), answer: r1(ans), tol: 0.01, unit: '%',
      why: kind === 'steady' ? `Steady is the level that stayed the same for 3 readings: ${f1(ans)} %.`
        : gas === 'o2' ? `Peak O₂ is the **lowest** O₂ reading: ${f1(ans)} %.` : `Peak ${name} is the **highest** reading: ${f1(ans)} %.`
          + (g.shape === 'accumulation' ? ' Here it came first, from gas built up in the standpipe.' : '') };
  } },
  { id: 'ambient', course: 'tp01', title: 'Ambient air check', about: 'Spot readings outside normal', make() {
    const lines = [
      { k: 'O₂', ok: () => f1(rnd(20.2, 21.3)) + ' %', bad: () => f1(any([rnd(18.5, 19.8), rnd(21.7, 22.5)])) + ' %', why: 'Normal ambient O₂ is 20.0–21.5 %.' },
      { k: 'CO₂', ok: () => f1(rnd(0, 0.4)) + ' %', bad: () => f1(rnd(1.1, 2.5)) + ' %', why: 'Normal ambient CO₂ is below 1.0 %.' },
      { k: 'CH₄', ok: () => '0.0 %', bad: () => f1(rnd(0.1, 0.6)) + ' %', why: 'Ambient CH₄ should be below the limit of detection.' },
      { k: 'CO', ok: () => '0 ppm', bad: () => rint(3, 12) + ' ppm', why: 'Ambient CO should be below the limit of detection.' },
      { k: 'H₂S', ok: () => '0 ppm', bad: () => rint(1, 5) + ' ppm', why: 'Ambient H₂S should be below the limit of detection.' },
      { k: 'Flow (no wind)', ok: () => f2(rnd(0, 0.05)) + ' l/hr', bad: () => f1(rnd(0.3, 1.2)) + ' l/hr', why: 'Normal ambient flow is below 0.1 l/hr.' },
    ];
    const nBad = any([0, 1, 1, 2]), bad = shuffle(lines.map((l, i) => i)).slice(0, nBad);
    const shown = lines.map((l, i) => ({ t: `${l.k}: **${bad.includes(i) ? l.bad() : l.ok()}**`, bad: bad.includes(i), why: l.why }));
    if (!nBad) return { type: 'tf', q: 'Start-of-visit ambient air. Is every reading within the normal range?', answer: true,
      table: { cols: ['Gas', 'Reading'], rows: shown.map(s => s.t.split(': ')) }, why: 'All normal: O₂ 20.0–21.5 %, CO₂ under 1 %, CH₄, CO and H₂S not detected, flow under 0.1 l/hr.' };
    return { type: 'spot', q: 'Start-of-visit ambient air. Tap any reading **outside** the normal range.', lines: shown,
      why: 'Record it exactly as the meter shows, don\'t change it, and talk to a senior before the data goes to the server.' };
  } },
  { id: 'gsv', course: 'tp01', title: 'Gas screening value', about: 'GSV = concentration × flow ÷ 100', make() {
    const gas = any(['CH₄', 'CO₂']), c = r1(gas === 'CH₄' ? rnd(0.5, 25) : rnd(1, 15)), f = any([r1(rnd(0.1, 3)), r2(rnd(0.05, 0.9)), r1(rnd(2, 12))]);
    const gsv = r3(c * f / 100);
    if (Math.random() < 0.35) {
      const cs = gsv < 0.07 ? 0 : gsv < 0.7 ? 1 : gsv < 3.5 ? 2 : gsv < 15 ? 3 : gsv < 70 ? 4 : 5;
      return { type: 'choice', q: `A GSV of **${gsv} l/hr** falls in which Characteristic Situation?`, options: ['CS1', 'CS2', 'CS3', 'CS4', 'CS5', 'CS6'], answer: cs,
        why: 'CS1 below 0.07 · CS2 0.07–0.7 · CS3 0.7–3.5 · CS4 3.5–15 · CS5 15–70 · CS6 above 70 l/hr.' };
    }
    return { type: 'number', q: `Peak ${gas} **${c} %**, steady flow **${f} l/hr**. What is the ${gas} GSV?`, answer: gsv, tol: 0.0015, unit: 'l/hr',
      hint: 'GSV = concentration (%) × flow (l/hr) ÷ 100', why: `${c} × ${f} ÷ 100 = ${gsv} l/hr. Steady flow is used, not peak flow.` };
  } },
  { id: 'sheet', course: 'tp01', title: 'Check the field sheet', about: 'A colleague\'s write-up: find the slips', make() {
    // the readings are on screen; the summary lines underneath are someone's write-up, with 1 to 3 slips in it
    const g = gasRun(), vals = k => g.rows.map(r => r[k]), pk = Math.max(...vals('co2')), lo = Math.min(...vals('o2')), hi = Math.max(...vals('o2'));
    const f0 = r1(rnd(1.2, 4)), fs = r1(rnd(0.2, f0 - 0.5)), dw = r2(rnd(1.2, 6));
    const W = [
      { ok: `Peak CO₂ **${f1(pk)} %**`, bad: g.steady.co2 !== pk && `Peak CO₂ **${f1(g.steady.co2)} %**`, why: `Peak CO₂ is the highest reading, ${f1(pk)} %. ${f1(g.steady.co2)} % is the steady level.` },
      { ok: `Peak O₂ **${f1(lo)} %**`, bad: hi !== lo && `Peak O₂ **${f1(hi)} %**`, why: `Peak O₂ is the **lowest** reading, ${f1(lo)} %.` },
      { ok: `Steady CO₂ **${f1(g.steady.co2)} %**, reached at ${g.rows[g.p + 2].t}`, bad: `Steady CO₂ **${f1(g.steady.co2)} %**, reached at ${g.rows[g.p + 1].t}`,
        why: `At ${g.rows[g.p + 1].t} it had only been the same twice. Steady is 3 in a row: ${g.rows[g.p + 2].t}.` },
      { ok: `Steady flow **${f1(fs)} l/hr** (opened at ${f1(f0)})`, bad: `Steady flow **${f1(f0)} l/hr** (settled at ${f1(fs)})`, why: `${f1(f0)} was the first reading on opening. The flow settled at ${f1(fs)} l/hr.` },
      { ok: `CO₂ GSV **${r3(pk * fs / 100)} l/hr**`, bad: `CO₂ GSV **${r3(pk * f0 / 100)} l/hr**`, why: `GSV uses the steady flow: ${f1(pk)} × ${f1(fs)} ÷ 100 = ${r3(pk * fs / 100)} l/hr, not the opening flow.` },
      { ok: `Depth to water **${dw.toFixed(2)} m bgl**`, bad: `Depth to water **${(dw + rint(1, 9) / 1000).toFixed(3)} m bgl**`, why: 'Water levels go to the nearest centimetre.' },
      { ok: 'Ambient air and pressure recorded at the start and the end', bad: 'Ambient air and pressure recorded at the start', why: 'Ambient air and pressure go down at the start **and** the end of the visit.' },
    ];
    const pickN = shuffle(W).slice(0, 5), nBad = rint(1, 3);
    let made = 0;
    const lines = pickN.map(l => { const b = made < nBad && l.bad; if (b) made++; return b ? { t: l.bad, bad: true, why: l.why } : { t: l.ok }; });
    if (!made) return this.make();
    return { type: 'spot', q: 'Readings from the meter at BH04, and a colleague\'s write-up underneath. Tap the lines in the write-up that are **wrong**.',
      table: gasTable(g.rows), lines: shuffle(lines) };
  } },
  { id: 'purge', course: 'tp07', title: 'Purge volumes', about: '3 well volumes, any pipe size', make() {
    const [d, l] = any([[25, 0.5], [35, 1], [50, 2], [50, 2], [75, 4], [100, 8]]);
    const base = r1(rnd(5, 20)), gw = r1(rnd(1, base - 1)), vol = r1((base - gw) * l * 3);
    if (Math.random() < 0.3) {
      const b = Math.ceil(vol / 15);
      return { type: 'number', q: `${d} mm well to ${base} m bgl, water at ${gw} m bgl. How many full 15-litre buckets will 3 well volumes take? (round up)`,
        answer: b, unit: 'buckets', hint: `${d} mm pipe holds ${l} l per metre.`, why: `(${base} − ${gw}) × ${l} × 3 = ${vol} l, so ${b} buckets.` };
    }
    return { type: 'number', q: `${d} mm well to **${base} m bgl**, water at **${gw} m bgl**. How many litres to purge (3 well volumes)?`, answer: vol, tol: 0.15, unit: 'litres',
      hint: `${d} mm pipe holds ${l} l per metre. (base − water) × ${l} × 3`, why: `(${base} − ${gw}) × ${l} × 3 = ${vol} l.` };
  } },
  { id: 'stable', course: 'tp07', title: 'Has it stabilised?', about: 'Low-flow readings against the limits', make() {
    const ok = Math.random() < 0.5, rows = [];
    let ph = r2(rnd(6.5, 8)), sc = rint(400, 1500), orp = rint(-80, 150);
    const breakAt = ok ? -1 : rint(1, 2), what = any(['ph', 'sc', 'orp']);
    for (let i = 0; i < 3; i++) {
      if (i) {
        ph = r2(ph + rnd(-0.12, 0.12)); sc = Math.round(sc * (1 + rnd(-0.02, 0.02))); orp = Math.round(orp + rnd(-12, 12));
        if (i === breakAt) { if (what === 'ph') ph = r2(ph + any([-1, 1]) * rnd(0.3, 0.5)); if (what === 'sc') sc = Math.round(sc * (1 + any([-1, 1]) * rnd(0.05, 0.09))); if (what === 'orp') orp += any([-1, 1]) * rint(30, 60); }
      }
      rows.push([['0:00', '0:03', '0:06'][i], ph.toFixed(2), sc + '', orp + '']);
    }
    // judge it with the TP07 limits, reading to reading
    let stable = true;
    for (let i = 1; i < 3; i++) {
      const [, a1, b1, c1] = rows[i - 1], [, a2, b2, c2] = rows[i];
      if (Math.abs(a2 - a1) > 0.2 + 1e-9 || Math.abs(b2 - b1) > 0.03 * b1 + 1e-9 || Math.abs(c2 - c1) > 20) stable = false;
    }
    return { type: 'tf', q: 'Three readings, 3 minutes apart. Have they **stabilised**?', answer: stable,
      table: { cols: ['Time', 'pH', 'SpC µS/cm', 'ORP mV'], rows },
      why: 'Limits between readings: pH ± 0.2, specific conductance ± 3 %, ORP ± 20 mV. ' + (stable ? 'All within, so it is steady.' : 'One jumps by more than that, so keep pumping (up to 30 minutes).') };
  } },
  { id: 'soak', course: 'tp04', title: 'Soakaway sums', about: '75 % and 25 % effective depths', make() {
    const dry = r2(rnd(1.5, 2.5)), w0 = r2(rnd(0.3, dry - 0.6)), th = r2(dry - w0), d75 = r2(dry - th * 0.75), d25 = r2(dry - th * 0.25);
    const kind = any(['th', 'd75', 'd25', 'pass', 'pass']);
    if (kind === 'pass') {
      const end = r2(Math.random() < 0.5 ? rnd(d25 + 0.02, dry - 0.01) : rnd(d75, d25 - 0.02));
      return { type: 'tf', q: `Depth dry **${dry.toFixed(2)} m**, water at time 0 **${w0.toFixed(2)} m**. After the test the depth to water is **${end.toFixed(2)} m**. Is the test BRE compliant?`,
        answer: end >= d25, hint: '', why: `25 % effective depth = ${dry.toFixed(2)} − (${th.toFixed(2)} × 0.25) = ${d25.toFixed(2)} m. The water has to drop past it (a bigger depth to water). ${end >= d25 ? 'It has.' : 'It hasn\'t.'}` };
    }
    const ans = { th, d75, d25 }[kind], lbl = { th: 'thickness of water', d75: '75 % effective depth', d25: '25 % effective depth' }[kind];
    return { type: 'number', q: `Depth dry **${dry.toFixed(2)} m**, depth to water at time 0 **${w0.toFixed(2)} m**. What is the **${lbl}**?`, answer: ans, tol: 0.011, unit: 'm',
      hint: 'Thickness = dry − water at 0. Effective depth = dry − thickness × 0.75 (or × 0.25).',
      why: kind === 'th' ? `${dry.toFixed(2)} − ${w0.toFixed(2)} = ${th.toFixed(2)} m.` : `${dry.toFixed(2)} − (${th.toFixed(2)} × ${kind === 'd75' ? '0.75' : '0.25'}) = ${ans.toFixed(2)} m.` };
  } },
  { id: 'vane', course: 'tp08', title: 'Shear vane readings', about: 'Scale × factor, then average', make() {
    const [mm, f] = any([[16, 20], [19, 10], [25, 5]]), base = rnd(mm === 25 ? 3 : 4, mm === 25 ? 9 : mm === 19 ? 14 : 7);
    const r = [0, 1, 2].map(() => r1(base + rnd(-0.4, 0.4))), kpa = r.map(x => r1(x * f)), avg = r1(kpa.reduce((a, b) => a + b) / 3);
    return { type: 'number', q: `Control T-vane **${mm} mm**. Scale readings **${r.join(', ')}**. What result do you log (the average, in kPa)?`, answer: avg, tol: 0.15, unit: 'kPa',
      hint: '16 mm × 20, 19 mm × 10, 25 mm × 5. Then average the three.', why: `× ${f}: ${kpa.join(', ')} kPa. Average ${avg} kPa.` };
  } },
  { id: 'pp', course: 'tp09', title: 'Penetrometer to strength', about: 'kg/cm² × 50, and the strength term', make() {
    const r = [0, 1, 2].map(() => r1(rnd(0.3, 3.8))), m = (r[0] + r[1] + r[2]) / 3;
    const base = r1(m), spread = r.map(x => r1(base + (x - m) * 0.25)), kpa = r1((spread[0] + spread[1] + spread[2]) / 3 * 50);
    if (Math.random() < 0.5) return { type: 'number', q: `Pocket penetrometer readings **${spread.join(', ')} kg/cm²**. Average in kPa?`, answer: kpa, tol: 0.6, unit: 'kPa',
      hint: 'Average the three, then × 50.', why: `Average ${r2(kpa / 50)} kg/cm² × 50 = ${kpa} kPa.` };
    const names = ['Extremely low', 'Very low', 'Low', 'Medium', 'High', 'Very high'], lim = [10, 20, 40, 75, 150, 300];
    let k = rint(5, 290); if (lim.includes(k)) k++;
    const cls = lim.findIndex(l => k < l);
    return { type: 'choice', q: `Undrained shear strength **${k} kPa**. How is it described?`, options: names, answer: cls,
      why: 'Under 10 extremely low · 10–20 very low · 20–40 low · 40–75 medium · 75–150 high · 150–300 very high.' };
  } },
];

// ---------------------------------------------------------------- Site day: one whole gas visit, start to finish
// The same numbers carry through (the flow and gas run you read at BH01 are the ones the GSV is worked out from),
// so it practises the order of the day, not just single facts. Fresh numbers and a different twist every time.
function siteDay() {
  const S = (title, steps) => { const sc = { title, steps }; return steps.map((s, k) => Object.assign({ type: 'step', sc, k }, s)); };
  const trend = any(['falling', 'falling', 'rising', 'steady']), mb = rint(992, 1024);
  const g = gasRun(), f0 = r1(rnd(1.2, 4)), fs = r1(rnd(0.2, f0 - 0.5)), gsv = r3(Math.max(...g.rows.map(r => r.co2)) * fs / 100);
  const flow = [f0, r1((f0 + fs) / 2 + 0.1), fs, fs, fs], peak = Math.max(...g.rows.map(r => r.co2));
  const amb = Object.assign(DRILLS.find(d => d.id === 'ambient').make(), { kick: '🦺 Morning · ambient air' });
  const twist = any(['water', 'seized']);
  const items = [
    { type: 'teach', title: 'Site day', text: [`A day out on a gas round: **3 boreholes**, BH01 to BH03. The numbers carry through, so what you read at BH01 is what you work with later.`,
      `Pressure **${mb} mb** and **${trend}** over the last 48 hours.`] },
    ...S('Morning', [
      { say: `Pressure has been **${trend}** for 48 hours (${mb} mb).`, q: 'What does that mean for today\'s round?', options: [
        { t: trend === 'falling' ? 'Close to worst case: good timing. Note the trend' : 'Not worst case. Monitor and note the trend; at least 2 rounds should catch falling pressure', ok: true,
          why: 'At least 2 rounds should be in or near worst-case conditions, after falling pressure. Always record the trend.' },
        { t: trend === 'falling' ? 'Postpone until the pressure settles' : 'Worst case: the gas will be at its highest today', why: trend === 'falling' ? 'Falling pressure is what we want to catch.' : 'Worst case comes after falling pressure, not ' + trend + '.' },
        { t: 'Pressure makes no difference to ground gas', why: 'Falling pressure can draw more gas out of the ground. That\'s why the trend matters.' }] }]),
    amb,
    ...S('BH01', [
      { say: 'Cover off at BH01. Meter on, purged in clean air.', q: 'What do you measure first?', options: [
        { t: 'Flow: tubing to the flow-in port, gas valve closed, zero the flow, then open the valve', ok: true, why: 'Flow first, then gas concentrations.' },
        { t: 'Gas concentrations, then flow', why: 'Flow first: pumping gas out first would change the flow.' },
        { t: 'Dip the water level first', why: 'Flow, then gas, then the dip. Putting the dip meter in first disturbs the well before you measure.' }] }]),
    { type: 'number', kick: '🦺 BH01 · flow', q: 'Flow, read every 30 seconds. What **steady flow** do you record?', unit: 'l/hr', answer: fs, tol: 0.01,
      table: { cols: ['Time', 'Flow l/hr'], rows: flow.map((v, i) => [['0:00', '0:30', '1:00', '1:30', '2:00'][i], f1(v)]) },
      why: `It settled at ${f1(fs)} l/hr. The first reading (${f1(f0)}) is the peak flow, not the steady flow.` },
    { type: 'row', kick: '🦺 BH01 · gas', q: 'Now the gas run. Tap where it became **steady**.', table: gasTable(g.rows), answer: g.p + 2,
      why: `Same for 3 readings in a row: ${g.rows[g.p].t}, ${g.rows[g.p + 1].t} and ${g.rows[g.p + 2].t}.` },
    { type: 'number', kick: '🦺 BH01 · gas', q: 'Same run. What is the **peak CO₂** to record?', table: gasTable(g.rows), unit: '%', answer: r1(peak), tol: 0.01,
      why: `Peak CO₂ is the highest reading: ${f1(peak)} %.` },
    { type: 'number', kick: '🦺 Back in the van', q: `Back in the van: the CO₂ **GSV** for BH01, from your peak CO₂ and steady flow?`, unit: 'l/hr', answer: gsv, tol: 0.0015,
      hint: 'GSV = concentration (%) × flow (l/hr) ÷ 100', why: `${f1(peak)} × ${f1(fs)} ÷ 100 = ${gsv} l/hr. Peak concentration, steady flow.` },
    ...(twist === 'water' ? S('BH02', [
      { say: 'BH02, a minute into the gas run. The pump\'s note **rises** and CO₂ jumps. There\'s water in the clear tubing.', q: 'Your first move?', options: [
        { t: 'Pump off and disconnect the tubing straight away', ok: true, why: 'Water in the meter means long, costly repairs. Stop it getting there first.' },
        { t: 'Let it finish the reading first', why: 'Every second lets more water towards the meter.' },
        { t: 'Lift the tubing higher', why: 'That won\'t stop the pump drawing water. Turn it off and disconnect.' }] },
      { q: 'Pump off, tubing off. Then?', options: [
        { t: 'Record the readings and that water was drawn up, check the filter (replace if wet), clear or replace the tubing', ok: true, why: 'Record, note it, filter, tubing.' },
        { t: 'Reconnect and start again', why: 'A wet filter or tubing can let water work into the meter. Sort them first.' },
        { t: 'Skip BH03 and go home', why: 'Once the filter and tubing are sorted and the meter checks out, carry on. Call a senior before another site.' }] }])
      : S('BH02', [
      { say: 'BH02\'s cover is **seized**. Two goes with the key and a tap round the rim: it won\'t budge.', q: 'What now?', options: [
        { t: 'Note it, carry on with BH03, and call the PM before you leave site', ok: true, why: 'Gaps in the data: the PM needs to know while you\'re still on site, in case there\'s a fix.' },
        { t: 'Note it in the report next week', why: 'The PM should hear before you leave site, so it can be sorted today if possible.' },
        { t: 'Lever it open with the crowbar from the van', why: 'Forcing it risks damaging the installation or yourself. Call the PM.' }] }])),
    ...S('BH03', [
      { say: 'BH03: gas done. You dip it: the meter **beeps 0.4 m down** a pipe that looked dry, then goes quiet further down, and the base is at 4.2 m.', q: 'What do you record?', options: [
        { t: 'Move the probe up and down to check, adjust the sensitivity; if there\'s no water, record it as dry to the base (NGW)', ok: true, why: 'Moisture on the pipe with the sensitivity too high can beep high up. Find where it really starts.' },
        { t: 'Water at 0.40 m', why: 'A beep high up a dry-looking pipe is often moisture on the pipe. Check before recording.' },
        { t: 'Leave the water level blank', why: 'Record what you find: no groundwater is a result.' }] }]),
  ];
  const end = typeof QS !== 'undefined' && QS['tp01-leave#0'];
  if (end) items.push(Object.assign({}, end, { kick: '🦺 Leaving site' }));
  return items;
}
