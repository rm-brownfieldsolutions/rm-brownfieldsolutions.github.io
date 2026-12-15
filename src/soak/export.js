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
  // inputs (yellow: change these and everything below recalculates)
  set(10, 0, { v: 'Pit (type over the yellow cells to correct them)', s: 'b' });
  const inp = [
    ['Length (m)', d.L, 'Inside length of the pit.'],
    ['Width (m)', d.W, 'Inside width of the pit.'],
    ['Depth to base (m bgl)', d.base, 'From ground level to the bottom of the pit.'],
    [
      'Porosity',
      has(d.por) ? d.por : 1,
      '1 for an open pit; the free space of the gravel (e.g. 0.3) if the pit is filled.',
    ],
  ];
  inp.forEach(([k, x, note], i) => {
    set(11 + i, 0, k);
    set(11 + i, 1, { v: val(x), s: 'in' });
    set(11 + i, 2, { v: note, s: 'note' });
  });
  // the BRE 365 working, as formulas (B11 L, B12 W, B13 base, B14 porosity; readings from row R0)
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
      'Depth to water at start (m bgl)',
      { f: `B${R0}`, v: c.start, s: 'num3' },
      'The first reading, taken as soon as the pit was full.',
    ],
    [
      'Effective depth (m)',
      { f: 'B13-E11', v: c.eff, s: 'num3' },
      '= depth to base − depth to water at start.',
    ],
    [
      'Depth at 75% full (m bgl)',
      { f: 'B13-0.75*E12', v: c.d75, s: 'num3' },
      '= depth to base − 0.75 × effective depth.',
    ],
    ['Depth at 50% full (m bgl)', { f: 'B13-0.5*E12', v: c.d50, s: 'num3' }, 'Used for the soakage area.'],
    [
      'Depth at 25% full (m bgl)',
      { f: 'B13-0.25*E12', v: c.d25, s: 'num3' },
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
      { f: 'B11*B12*(E15-E13)*B14', v: c.V, s: 'num3' },
      '= length × width × (depth at 25% − depth at 75%) × porosity: the water drained between the two levels.',
    ],
    [
      'a p50 (m²)',
      { f: 'B11*B12+2*(B11+B12)*(B13-E14)', v: c.a50, s: 'num' },
      '= base area + the four sides up to half full: the area the water soaks out through.',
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
  set(R0 - 1, 1, { v: 'Depth to water (m bgl)', s: 'th' });
  set(R0 - 1, 2, { v: 'Clock time', s: 'th' });
  set(R0 - 2, 0, { v: 'Readings (type over to correct; the working above updates)', s: 'b' });
  f.r.forEach((x, i) => {
    set(R0 + i, 0, { v: x.t / 60, s: 'num' });
    set(R0 + i, 1, { v: val(x.d), s: 'in' });
    set(R0 + i, 2, x.at ? hhmm(x.at) : '');
  });
  void last;
  return { name: shName('Test ' + n), cols: [26, 16, 18, 30, 14, 60], rows };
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
    out = [['Site', 'Job no.', 'Pit', 'Date', 'Test', 'Time (min)', 'Depth to water (m bgl)', 'Clock time']];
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
