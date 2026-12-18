// CMR 21 Excel export: fills the template (see tools/cmr21_template.py) with a Summary sheet
// and one record sheet per hole, and zips it into an .xlsx file.

const XT = (() => {
  try {
    return JSON.parse(document.getElementById('xlsxtpl').textContent);
  } catch (e) {
    return null;
  }
})();
const hf = t => xesc(String(t).replace(/&/g, '&&'));
const cmrName = v => {
  const [y, m, d] = v.date.split('-').map(Number);
  return `CMR 21 Gas Monitoring Record Sheet ${String(d).padStart(2, '0')} ${MON[m - 1]} ${y}.xlsx`;
};

// cell xml: x = {v} number | {s} text | {f, v|s} formula with cached result | {fa, v|s} array formula
function cellXml(ref, st, x) {
  const sa = st !== undefined && st !== null ? ` s="${st}"` : '';
  if (x === null || x === undefined) return `<c r="${ref}"${sa}/>`;
  const cached =
    x.v !== undefined && x.v !== '' && !isNaN(x.v)
      ? { t: '', v: `<v>${+x.v}</v>` }
      : { t: ' t="str"', v: `<v>${xesc(x.s ?? x.v ?? '')}</v>` };
  if (x.fa)
    return `<c r="${ref}"${sa}${cached.t} cm="1"><f t="array" ref="${ref}">${xesc(x.fa)}</f>${cached.v}</c>`;
  if (x.f) return `<c r="${ref}"${sa}${cached.t}><f>${xesc(x.f)}</f>${cached.v}</c>`;
  if (typeof x.v === 'number' && isFinite(x.v)) return `<c r="${ref}"${sa}><v>${x.v}</v></c>`;
  const t = String(x.s ?? x.v ?? '');
  if (t === '') return `<c r="${ref}"${sa}/>`;
  return `<c r="${ref}"${sa} t="inlineStr"><is><t xml:space="preserve">${xesc(t)}</t></is></c>`;
}
// write cells into a sheet xml, keeping each cell's existing style
function fillSheet(xml, cells, extraRows) {
  const a = xml.indexOf('<sheetData>') + 11,
    b = xml.indexOf('</sheetData>');
  const rows = new Map();
  for (const m of xml.slice(a, b).matchAll(/<row r="(\d+)"([^>]*?)(?:\/>|>(.*?)<\/row>)/gs)) {
    const cs = new Map();
    for (const c of (m[3] || '').matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>.*?<\/c>)/gs))
      cs.set(c[1], { xml: c[0], s: (c[2].match(/ s="(\d+)"/) || [])[1] });
    rows.set(+m[1], { attrs: m[2], cs });
  }
  for (const [n, src] of extraRows || []) {
    const o = rows.get(src);
    const cs = new Map();
    for (const [c, v] of o.cs) cs.set(c, { xml: `<c r="${c}${n}"${v.s ? ` s="${v.s}"` : ''}/>`, s: v.s });
    rows.set(n, { attrs: o.attrs, cs });
  }
  for (const ref in cells) {
    const [, c, n] = ref.match(/^([A-Z]+)(\d+)$/);
    const x = cells[ref];
    if (!rows.has(+n)) rows.set(+n, { attrs: '', cs: new Map() });
    const row = rows.get(+n),
      old = row.cs.get(c);
    row.cs.set(c, { xml: cellXml(ref, x && x.st !== undefined ? x.st : old && old.s, x), s: old && old.s });
  }
  const out = [...rows.keys()]
    .sort((p, q) => p - q)
    .map(n => {
      const r = rows.get(n);
      const cs = [...r.cs.keys()].sort((p, q) => colNum(p) - colNum(q));
      return cs.length
        ? `<row r="${n}"${r.attrs}>${cs.map(c => r.cs.get(c).xml).join('')}</row>`
        : `<row r="${n}"${r.attrs}/>`;
    })
    .join('');
  return xml.slice(0, a) + out + xml.slice(b);
}

function xv(raw, lod) {
  if (lod && num(raw) === 0) return S.settings.lodExport === '<LOD' ? { s: '<LOD' } : { v: 0 };
  if (!has(raw)) return null;
  const n = num(raw);
  return isNaN(n) ? { s: String(raw) } : { v: n };
}
function holeCells(v, s, b, r) {
  const C = {},
    set = (ref, x) => {
      C[ref] = x;
    };
  const e = (r && r.env) || {};
  set('B2', { s: s.name });
  set('H2', { s: s.ref || '' });
  set('H4', { s: s.client || '' });
  set('B3', { v: xlDate(v.date) });
  if (r && r.start) set('B4', { v: xlTime(r.start) });
  set('H3', { s: v.operator || '' });
  const boxes = [
    ['ground', 7, ['Dry', 'Moist', 'Wet', 'Flooded']],
    ['wind', 8, ['Calm', 'Light', 'Moderate', 'Strong']],
    ['cloud', 9, ['None', 'Slight', 'Cloudy', 'Overcast']],
    ['precip', 10, ['None', 'Slight', 'Moderate', 'Heavy']],
  ];
  for (const [k, row, opts] of boxes) {
    const i = opts.indexOf(e[k]);
    if (i >= 0) set('DGIK'[i] + row, { s: 'X' });
  }
  set('C11', xv(e.atm));
  set('G11', { s: e.trend || '' });
  set('K11', xv(e.temp));
  {
    const pa = r ? paOf(r) : '',
      x = xv(pa);
    set('G12', x);
    set('C12', {
      f: 'IF(G12="","",G12/100)',
      ...(x && typeof x.v === 'number' ? { v: +(x.v / 100).toFixed(4) } : { s: '' }),
    });
  }
  set('K12', r && !r.notMon && pidUsed(v, r) && r.pid.sw ? { s: mmss(swEl(r.pid.sw) / 1000) } : null);
  set('D13', xv(b.rzTop));
  set('F13', xv(b.rzBase));
  const ld = lastDip(v, b.id);
  set('J13', ld ? (ld.dry ? { s: 'NGW' } : xv(ld.gw)) : null);
  set('A17', { s: b.name });
  // readings table
  const byT = new Map(),
    put = (t, k, x) => {
      if (!byT.has(t)) byT.set(t, {});
      byT.get(t)[k] = x;
    };
  if (r && r.frun)
    for (const x of readingsOf(r.frun, true))
      if (!x.skip) put(x.t, 'flow', xv(x.vals.flow, x.lod && x.lod.flow));
      else put(x.t, '_', 1);
  if (r && r.run)
    for (const x of readingsOf(r.run, true)) {
      if (x.skip) {
        put(x.t, '_', 1);
        continue;
      }
      for (const g of gases()) if (GCOL[g.k]) put(x.t, g.k, xv(x.vals[g.k], x.lod && x.lod[g.k]));
    }
  const times = [...byT.keys()].sort((p, q) => p - q);
  const grid = times.every(t => t % 30 === 0 && t <= 600);
  let over = 0;
  times.forEach((t, i) => {
    const row = grid ? 17 + t / 30 : 17 + i;
    if (row > 41) {
      over++;
      return;
    }
    if (!grid || row > 37) set('B' + row, { v: t });
    const d = byT.get(t);
    for (const k in GCOL) if (d[k]) set(GCOL[k] + row, d[k]);
  });
  if (!grid) for (let row = 17 + Math.min(times.length, 25); row <= 37; row++) set('B' + row, { s: '' });
  // peak / steady
  for (const k in GCOL) {
    const c = GCOL[k],
      vals = [];
    for (let row = 17; row <= 41; row++) {
      const x = C[c + row];
      if (x && (x.v !== undefined || x.s)) vals.push(x);
    }
    const nums = vals.filter(x => typeof x.v === 'number').map(x => x.v);
    const pk = nums.length ? (k === 'o2' ? Math.min(...nums) : Math.max(...nums)) : '';
    set(c + '42', {
      f: `IF(COUNT(${c}17:${c}41)=0,"",${k === 'o2' ? 'MIN' : 'MAX'}(${c}17:${c}41))`,
      v: pk === '' ? undefined : pk,
      s: '',
    });
    const last = vals[vals.length - 1];
    set(c + '43', {
      fa: `IFERROR(LOOKUP(2,1/(${c}17:${c}41<>""),${c}17:${c}41),"")`,
      v: last && last.v !== undefined ? last.v : undefined,
      s: last ? (last.s ?? '') : '',
    });
  }
  if (r && !r.notMon) {
    set('J16', r.dips.gwDry ? { s: 'NGW' } : xv(r.dips.gw));
    set('J19', xv(r.dips.base));
    if (pidUsed(v, r)) {
      set('J23', xv(r.pid.max));
      set('K23', xv(r.pid.stable));
    } else {
      set('J23', { s: 'N/A' });
      set('K23', { s: 'N/A' });
    }
  }
  const nt = holeNotes(v, b, r);
  if (over)
    nt.auto += (nt.auto ? ' · ' : '') + over + ' later reading(s) did not fit the sheet – see app export';
  set('A46', { s: nt.user });
  set('A47', { s: nt.auto });
  const lines = t => Math.max(1, Math.ceil(String(t).length / 105));
  return { C, h46: lines(nt.user), h47: lines(nt.auto), nt };
}
function sheetNames(holes) {
  const used = new Set(['summary', 'history']);
  return holes.map(b => {
    let base =
        (b.name || 'Hole')
          .replace(/[\\\/?*\[\]:']/g, '-')
          .trim()
          .slice(0, 31) || 'Hole',
      n = base,
      i = 2;
    while (used.has(n.toLowerCase())) {
      const suf = ' (' + i++ + ')';
      n = base.slice(0, 31 - suf.length) + suf;
    }
    used.add(n.toLowerCase());
    return n;
  });
}
function buildCmr(v) {
  const s = site(v.siteId),
    holes = s.holes.filter(x => !x.deleted),
    names = sheetNames(holes);
  const files = [],
    sheetsXml = [],
    rels = [],
    ct = [],
    defs = [];
  const rec = holes.map((b, i) => Object.assign({ b, name: names[i] }, holeCells(v, s, b, v.holes[b.id])));
  // summary
  const SC = {},
    need = holes.length,
    extra = [];
  // rows: 3 = start ambient, 4 … 3 + holes = one per hole, then the finish ambient (template rows go to 18)
  const finRow = 4 + need;
  for (let n = 19; n <= finRow; n++) extra.push([n, 18]);
  const map = {
    A: ['B3'],
    B: ['B4'],
    D: ['D13'],
    E: ['F13'],
    F: ['C11'],
    G: ['C12'],
    H: ['C42'],
    I: ['C43'],
    J: ['D42'],
    K: ['D43'],
    L: ['E42'],
    M: ['E43'],
    N: ['F42'],
    O: ['F43'],
    P: ['G42'],
    Q: ['G43'],
    R: ['H42'],
    S: ['I42'],
    T: ['J23'],
    U: ['J16'],
    V: ['J19'],
  };
  rec.forEach((h, i) => {
    const row = 4 + i;
    SC['C' + row] = { s: h.name };
    for (const col in map) {
      const ref = map[col][0],
        ind = `INDIRECT("'"&$C${row}&"'!${ref}")`,
        x = h.C[ref],
        lod = 'FGHIJKLMNOPQRST'.includes(col);
      let cv = x ? (x.v !== undefined && x.v !== '' ? { v: x.v } : { s: x.s ?? '' }) : { s: '' };
      if (lod && cv.v === 0) cv = { v: 0.1 };
      SC[col + row] = Object.assign(
        {
          f: lod
            ? `IFERROR(IF(${ind}="","",IF(${ind}=0,0.1,${ind})),"")`
            : `IFERROR(IF(${ind}="","",${ind}),"")`,
        },
        cv,
      );
    }
    const w = `IFERROR(IF(INDIRECT("'"&$C${row}&"'!A46")="","",INDIRECT("'"&$C${row}&"'!A46")),"")`;
    SC['W' + row] = { f: w, s: h.nt.user, st: 87 };
  });
  // the site ambient readings (TP01): first row of the table and last row after the holes
  Object.assign(SC, ambientRow(v, 'start', 3), ambientRow(v, 'end', finRow));
  SC['W3'].st = SC['W' + finRow].st = 87;
  const lastRow = Math.max(18, finRow);
  let sum = fillSheet(XT.summary, SC, extra)
    .replace(/<dimension ref="[^"]*"\/>/, `<dimension ref="A1:W${lastRow}"/>`)
    .replace('@@PAPER@@', S.settings.sumPaper === 'A4' ? '9' : '8')
    .replace(
      '@@SUMHEAD@@',
      `&amp;L&amp;"Calibri,Bold"&amp;11${hf(s.name)}${s.ref ? '  ·  Job ' + hf(s.ref) : ''}&amp;C&amp;"Montserrat,Bold"&amp;16&amp;K325462Gas Monitoring Summary&amp;R&amp;"Calibri,Bold"&amp;11${hf(dstr(v.date))}${v.operator ? '  ·  ' + hf(v.operator) : ''}`,
    );
  rec.forEach((h, i) => {
    const n = Math.max(1, Math.ceil((h.nt.user || '').length / 38));
    if (n > 1)
      sum = sum.replace(
        new RegExp(`<row r="${4 + i}"([^>]*?)>`),
        (m0, at) =>
          `<row r="${4 + i}"${at.replace(/ ht="[^"]*"| customHeight="1"/g, '')} ht="${(15.75 * n).toFixed(2)}" customHeight="1">`,
      );
  });
  defs.push(
    `<definedName name="_xlnm.Print_Area" localSheetId="0">Summary!$A$1:$W$${lastRow}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">Summary!$1:$2</definedName>`,
  );
  files.push(['xl/worksheets/sheet1.xml', sum]);
  sheetsXml.push(`<sheet name="Summary" sheetId="1" r:id="rId1"/>`);
  rels.push(
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>`,
  );
  ct.push(
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>',
  );
  rec.forEach((h, i) => {
    const n = i + 2;
    let x = fillSheet(XT.record, h.C).replace('@@DATE@@', hf(dstr(v.date)));
    x = x
      .replace(/<row r="46"([^>]*?)>/, (m0, at) =>
        h.h46 > 1
          ? `<row r="46"${at.replace(/ ht="[^"]*"| customHeight="1"/g, '')} ht="${15 * h.h46}" customHeight="1">`
          : m0,
      )
      .replace(/<row r="47"([^>]*?)>/, (m0, at) =>
        h.h47 > 1
          ? `<row r="47"${at.replace(/ ht="[^"]*"| customHeight="1"/g, '')} ht="${15 * h.h47}" customHeight="1">`
          : m0,
      );
    files.push([`xl/worksheets/sheet${n}.xml`, x]);
    sheetsXml.push(`<sheet name="${xesc(h.name)}" sheetId="${n}" r:id="rId${n}"/>`);
    rels.push(
      `<Relationship Id="rId${n}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${n}.xml"/>`,
    );
    ct.push(
      `<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    );
    defs.push(
      `<definedName name="_xlnm.Print_Area" localSheetId="${i + 1}">'${xesc(h.name)}'!$A$1:$K$47</definedName>`,
    );
  });
  const k = rec.length + 2;
  rels.push(
    `<Relationship Id="rId${k}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId${k + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/><Relationship Id="rId${k + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/><Relationship Id="rId${k + 3}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sheetMetadata" Target="metadata.xml"/>`,
  );
  files.push([
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${ct.join('')}<Override PartName="/xl/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/xl/metadata.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheetMetadata+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
  ]);
  files.push([
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
  ]);
  files.push([
    'docProps/core.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xesc(cmrName(v).replace(/\.xlsx$/, ''))}</dc:title><dc:creator>${xesc(v.operator || '')}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</dcterms:created></cp:coreProperties>`,
  ]);
  files.push([
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><workbookPr defaultThemeVersion="202300"/><bookViews><workbookView xWindow="0" yWindow="0" windowWidth="23256" windowHeight="12456" tabRatio="700" activeTab="0"/></bookViews><sheets>${sheetsXml.join('')}</sheets><definedNames>${defs.join('')}</definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`,
  ]);
  files.push([
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.join('')}</Relationships>`,
  ]);
  files.push(
    ['xl/styles.xml', XT.styles],
    ['xl/theme/theme1.xml', XT.theme],
    ['xl/sharedStrings.xml', XT.sst],
    ['xl/metadata.xml', XT.metadata],
  );
  return zip(files);
}
async function exportCmr(v) {
  if (!XT) {
    toast('Excel template missing');
    return;
  }
  let bytes;
  try {
    bytes = buildCmr(v);
  } catch (e) {
    console.error(e);
    toast('Could not build the Excel file');
    return;
  }
  await saveFile(cmrName(v), bytes, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
