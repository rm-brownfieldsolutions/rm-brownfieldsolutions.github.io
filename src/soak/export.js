// Soak test exports.
//   Excel: a Summary sheet, then one sheet per fill (Test 1, 2, 3) with the readings and the BRE 365
//   working laid out as FORMULAS, each with a note saying what it is, so a grad can follow it and
//   anyone can correct a reading and see the result update.
//   CSV: time against depth to water for every fill, for pasting elsewhere.

const soakName = (v, ext) => {
  const s = site(v.siteId) || {},
    [y, m, d] = v.date.split('-');
  return `${s.ref ? s.ref + ' ' : ''}${soakPit(v).name} Soakaway Test ${d}.${m}.${y}.${ext}`.replace(
    /[\\/:*?"<>|]+/g,
    '_',
  );
};
// a sheet name Excel accepts
const shName = s => s.replace(/[\\/?*[\]:']/g, '_').slice(0, 31);

function soakFillSheet(v, f, n) {
  const s = site(v.siteId) || {},
    d = v.dims || {},
    c = bre365(d, f),
    R0 = 24; // first reading row
  const val = x => (isNaN(num(x)) ? '' : num(x));
  const rows = [];
  const set = (r, col, x) => ((rows[r - 1] = rows[r - 1] || [])[col] = x);
  set(1, 0, { v: `Soakaway test – BRE Digest 365 – Test ${n}`, s: 'h' });
  [
    ['Site', s.name || ''],
    ['Job no.', s.ref || ''],
    ['Pit', soakPit(v).name],
    ['Date', dstr(v.date)],
    ['Engineer', v.operator || ''],
    ['Notes', f.notes || ''],
  ].forEach(([k, x], i) => {
    set(3 + i, 0, { v: k, s: 'b' });
    set(3 + i, 1, x);
  });
  [
    ['Clock started', f.start ? hhmm(f.start) : ''],
    ['Water used (litres)', val(f.vol)],
    ['Method', 'BSL TP04 / BRE Digest 365'],
  ].forEach(([k, x], i) => {
    set(3 + i, 3, { v: k, s: 'b' });
    set(3 + i, 4, x);
  });
  // inputs (yellow: change these and everything below recalculates)
  // B11 length top, B12 length bottom, B13 width top, B14 width bottom, B15 depth to base, B16 porosity
  set(10, 0, { v: 'Pit (type over the yellow cells to correct them)', s: 'b' });
  const inp = [
    ['Length at top (m)', d.L, 'Inside length at the top of the pit (datum level).'],
    ['Length at bottom (m)', d.Lb, 'Inside length at the bottom. Leave blank if the sides are vertical.'],
    ['Width at top (m)', d.W, 'Inside width at the top of the pit.'],
    ['Width at bottom (m)', d.Wb, 'Inside width at the bottom. Leave blank if the sides are vertical.'],
    ['Depth to base (m)', d.base, 'From the datum bar to the bottom of the pit ("depth dry").'],
    [
      'Porosity',
      has(d.por) ? d.por : 1,
      '1 for an open pit; the free space of the stone (e.g. 0.3) if filled.',
    ],
  ];
  inp.forEach(([k, x, note], i) => {
    set(11 + i, 0, k);
    set(11 + i, 1, { v: val(x), s: 'in' });
    set(11 + i, 2, { v: note, s: 'note' });
  });
  // the pit's size at each level, sides taken as straight slopes from top to bottom (G:I)
  const Lbot = 'IF(B12="",B11,B12)',
    Wbot = 'IF(B14="",B13,B14)',
    at = c.at || {};
  set(10, 6, { v: 'Pit size at each level', s: 'b' });
  set(11, 6, { v: 'Level', s: 'th' });
  set(11, 7, { v: 'Length (m)', s: 'th' });
  set(11, 8, { v: 'Width (m)', s: 'th' });
  [
    ['75% full', 'E13', 'd75'],
    ['50% full', 'E14', 'd50'],
    ['25% full', 'E15', 'd25'],
  ].forEach(([k, z, key], i) => {
    const v2 = at[key] || [];
    set(12 + i, 6, k);
    set(12 + i, 7, { f: `B11+(${Lbot}-B11)*${z}/B15`, v: v2[0], s: 'num3' });
    set(12 + i, 8, { f: `B13+(${Wbot}-B13)*${z}/B15`, v: v2[1], s: 'num3' });
  });
  set(15, 6, 'Bottom');
  set(15, 7, { f: Lbot, v: (at.base || [])[0], s: 'num3' });
  set(15, 8, { f: Wbot, v: (at.base || [])[1], s: 'num3' });
  set(16, 6, {
    v: 'Size at depth z = top + (bottom − top) × z ÷ depth to base: straight sides between the top and bottom measurements.',
    s: 'note',
  });
  // the BRE 365 working, as formulas (pit B11:B16; sizes H12:I15; readings from row R0)
  const last = R0 + Math.max(f.r.length, 1) - 1;
  const lin = (cr, lvl) =>
    cr
      ? {
          f: `A${R0 + cr.i}+(${lvl}-B${R0 + cr.i})*(A${R0 + cr.j}-A${R0 + cr.i})/(B${R0 + cr.j}-B${R0 + cr.i})`,
          v: cr.t / 60,
          s: 'num',
        }
      : { v: 'not reached', s: 'b' };
  const w = [
    [
      'Depth to water at start (m below datum)',
      { f: `B${R0}`, v: c.start, s: 'num3' },
      'The first reading, taken as soon as the pit was full.',
    ],
    [
      'Effective depth (m)',
      { f: 'B15-E11', v: c.eff, s: 'num3' },
      '= depth to base − depth to water at start.',
    ],
    [
      'Depth at 75% full (m below datum)',
      { f: 'B15-0.75*E12', v: c.d75, s: 'num3' },
      '= depth to base − 0.75 × effective depth.',
    ],
    [
      'Depth at 50% full (m below datum)',
      { f: 'B15-0.5*E12', v: c.d50, s: 'num3' },
      'Used for the soakage area.',
    ],
    [
      'Depth at 25% full (m below datum)',
      { f: 'B15-0.25*E12', v: c.d25, s: 'num3' },
      '= depth to base − 0.25 × effective depth.',
    ],
    [
      'Time at 75% full (min)',
      lin(c.c75, 'E13'),
      'Found in proportion between the two readings either side of the 75% depth.',
    ],
    [
      'Time at 25% full (min)',
      lin(c.c25, 'E15'),
      'Found in proportion between the two readings either side of the 25% depth.',
    ],
    [
      't p75-25 (s)',
      c.ok ? { f: '(E17-E16)*60', v: c.tp, s: 'int' } : '',
      'Time to fall from 75% to 25% full, in seconds.',
    ],
    [
      'V p75-25 (m³)',
      { f: '(E15-E13)/6*(H12*I12+4*H13*I13+H14*I14)*B16', v: c.V, s: 'num3' },
      '= the water drained between the 75% and 25% levels: height ÷ 6 × (area at 75% + 4 × area at 50% + area at 25%) × porosity. Exact for straight sloping sides; the same as length × width × height when the sides are vertical.',
    ],
    [
      'a p50 (m²)',
      { f: 'H15*I15+(H13+H15)*(B15-E14)+(I13+I15)*(B15-E14)', v: c.a50, s: 'num' },
      '= bottom area + the four sides up to half full (each side: its average length × the height): the area the water soaks out through.',
    ],
    [
      'Soil infiltration rate f (m/s)',
      c.ok ? { f: 'E19/(E20*E18)', v: c.f, s: 'sci' } : { v: c.why, s: 'b' },
      '= V p75-25 ÷ (a p50 × t p75-25). Typical range 1E-03 (sands, gravels) to 1E-06 (clayey ground).',
    ],
  ];
  set(10, 3, { v: 'BRE 365 working', s: 'b' });
  w.forEach(([k, x, note], i) => {
    set(11 + i, 3, k);
    set(11 + i, 4, x);
    set(11 + i, 5, { v: note, s: 'note' });
  });
  set(R0 - 1, 0, { v: 'Time (min)', s: 'th' });
  set(R0 - 1, 1, { v: 'Depth to water (m below datum)', s: 'th' });
  set(R0 - 1, 2, { v: 'Clock time', s: 'th' });
  set(R0 - 1, 3, { v: 'TP04 time (min)', s: 'th' });
  set(R0 - 2, 0, { v: 'Readings (type over to correct; the working above updates)', s: 'b' });
  f.r.forEach((x, i) => {
    set(R0 + i, 0, { v: x.t / 60, s: 'num' });
    set(R0 + i, 1, { v: val(x.d), s: 'in' });
    set(R0 + i, 2, x.at ? hhmm(x.at) : '');
    // the TP04 scheduled time this reading was for, if it was taken close to one
    const k = SOAK_SCHED.find(
      (at, j) => Math.abs(at - x.t) <= Math.max(10, Math.min(120, (schedAt(j + 1) - at) / 3)),
    );
    if (k !== undefined) set(R0 + i, 3, { v: k / 60, s: 'num' });
  });
  void last;
  return { name: shName('Test ' + n), cols: [26, 16, 18, 34, 14, 60, 12, 12, 12], rows };
}

function buildSoakXlsx(v) {
  const s = site(v.siteId) || {},
    all = soakResult(v);
  const rows = [
    [{ v: 'Soakaway test summary – BRE Digest 365', s: 'h' }],
    [],
    [{ v: 'Site', s: 'b' }, s.name || ''],
    [{ v: 'Job no.', s: 'b' }, s.ref || ''],
    [{ v: 'Pit', s: 'b' }, soakPit(v).name],
    [{ v: 'Date', s: 'b' }, dstr(v.date)],
    [{ v: 'Engineer', s: 'b' }, v.operator || ''],
    [],
    [
      { v: 'Test', s: 'th' },
      { v: 'f (m/s)', s: 'th' },
      { v: 'Valid?', s: 'th' },
      { v: 'Comment', s: 'th' },
    ],
  ];
  all.res.forEach((r, i) => {
    const sh = `'${shName('Test ' + (i + 1))}'`;
    rows.push([
      `Test ${i + 1}`,
      r.ok ? { f: `${sh}!E21`, v: r.f, s: 'sci' } : '–',
      r.ok ? 'Yes' : 'No',
      r.ok ? '' : r.why,
    ]);
  });
  const first = 10,
    lastRow = first + all.res.length - 1;
  rows.push([]);
  rows.push([
    { v: 'Design value (lowest valid f)', s: 'b' },
    all.good ? { f: `MIN(B${first}:B${lastRow})`, v: all.f, s: 'sci' } : { v: 'no valid test', s: 'b' },
  ]);
  rows.push([
    {
      v: 'BRE 365 uses the slowest (lowest) of three fills of the pit. A test that never drained to 25% full has no valid f: report how far it fell and over how long.',
      s: 'note',
    },
  ]);
  return buildXlsx({
    sheets: [
      { name: 'Summary', cols: [30, 16, 10, 60], rows, merge: [`A${lastRow + 3}:D${lastRow + 3}`] },
      ...v.fills.map((f, i) => soakFillSheet(v, f, i + 1)),
    ],
  });
}

function soakCsv(v) {
  const s = site(v.siteId) || {},
    out = [
      [
        'Site',
        'Job no.',
        'Pit',
        'Date',
        'Test',
        'Time (min)',
        'Depth to water (m below datum)',
        'Clock time',
      ],
    ];
  v.fills.forEach((f, i) =>
    f.r.forEach(x =>
      out.push([
        s.name || '',
        s.ref || '',
        soakPit(v).name,
        v.date,
        i + 1,
        +(x.t / 60).toFixed(2),
        x.d,
        x.at ? hhmm(x.at) : '',
      ]),
    ),
  );
  return out.map(r => r.map(csvc).join(',')).join('\r\n');
}
A.soakxlsx = async el => {
  const v = visit(el.dataset.id);
  if (!v) return;
  let bytes;
  try {
    bytes = buildSoakXlsx(v);
  } catch (e) {
    console.error(e);
    return toast('Could not build the Excel file');
  }
  await saveFile(
    soakName(v, 'xlsx'),
    bytes,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
};
A.soakcsv = el => {
  const v = visit(el.dataset.id);
  if (v) deliver(soakName(v, 'csv'), soakCsv(v));
};
// a test's line on the home screen
function soakHomeRow(v, s) {
  const r = soakResult(v);
  return `<button class="li" data-a="openvisit" data-id="${v.id}"><span class="nm">${esc(dstr(v.date))}</span><span class="meta"><b>${esc(s.name)}</b><span class="tag">${esc(soakPit(v).name)}</span>${v.operator ? `<span class="mut sm-t">${esc(v.operator)}</span>` : ''}<span class="tag ${r.good >= 3 ? 'ok' : ''}">${r.good}/${Math.max(3, v.fills.length)} valid</span>${r.good ? `<span class="tag">f ${esc(sci(r.f))}</span>` : ''}</span><span>›</span></button>`;
}
