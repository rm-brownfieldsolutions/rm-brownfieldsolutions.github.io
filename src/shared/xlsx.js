// A small Excel (.xlsx) writer for apps that make their own workbook (not from a template).
// Cells can hold text, numbers or formulas (with the value already worked out, so the file also
// reads correctly in viewers that don't recalculate). Excel recalculates everything on opening.
//
//   const wb = { sheets: [{ name: 'Test 1', cols: [12, 18], rows: [[cell, cell ...], ...] }] }
//   cell = 'text' | 12.5 | { v: 12.5, s: 'num' } | { f: 'B10-F8', v: 1.6, s: 'num' } | null
//   styles: 'b' bold, 'h' heading, 'num' 0.00, 'num3' 0.000, 'sci' 0.00E+00, 'note' small grey wrapped,
//           'th' table header, 'in' input cell (pale yellow: "type here")

const XL_STYLES = ['', 'b', 'h', 'num', 'num3', 'sci', 'note', 'th', 'in', 'int'];
const xlCol = n => {
  let s = '';
  for (n++; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
};
function xlCell(ref, c) {
  if (c === null || c === undefined || c === '') return '';
  const o = typeof c === 'object' ? c : { v: c };
  const s = XL_STYLES.indexOf(o.s || '');
  const st = s > 0 ? ` s="${s}"` : '';
  if (o.f !== undefined) {
    const isNum = typeof o.v === 'number' && isFinite(o.v);
    return `<c r="${ref}"${st}${isNum ? '' : ' t="str"'}><f>${xesc(o.f)}</f>${o.v === undefined || o.v === '' ? '' : `<v>${xesc(isNum ? o.v : String(o.v))}</v>`}</c>`;
  }
  if (typeof o.v === 'number' && isFinite(o.v)) return `<c r="${ref}"${st}><v>${o.v}</v></c>`;
  return `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${xesc(o.v)}</t></is></c>`;
}
function xlSheet(sh) {
  const cols = (sh.cols || [])
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
    .join('');
  const rows = sh.rows
    .map((r, i) => {
      const cells = (r || []).map((c, j) => xlCell(xlCol(j) + (i + 1), c)).join('');
      return cells ? `<row r="${i + 1}">${cells}</row>` : '';
    })
    .join('');
  const merges = (sh.merge || []).length
    ? `<mergeCells count="${sh.merge.length}">${sh.merge.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>`
    : '';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/>${cols ? `<cols>${cols}</cols>` : ''}<sheetData>${rows}</sheetData>${merges}<pageMargins left="0.6" right="0.6" top="0.7" bottom="0.7" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/></worksheet>`;
}
function buildXlsx(wb) {
  const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${wb.sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  const book = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${wb.sheets.map((s, i) => `<sheet name="${xesc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`;
  const brels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${wb.sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${wb.sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
  // fonts: 0 normal, 1 bold, 2 big bold, 3 small grey italic | fills: 2 header grey, 3 input yellow
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="3"><numFmt numFmtId="164" formatCode="0.00"/><numFmt numFmtId="165" formatCode="0.000"/><numFmt numFmtId="166" formatCode="0.00E+00"/></numFmts><fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font><font><i/><sz val="9"/><color rgb="FF666666"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE7E9EC"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF6D5"/></patternFill></fill></fills><borders count="2"><border/><border><left style="thin"><color rgb="FFB0B5BA"/></left><right style="thin"><color rgb="FFB0B5BA"/></right><top style="thin"><color rgb="FFB0B5BA"/></top><bottom style="thin"><color rgb="FFB0B5BA"/></bottom></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="10"><xf/><xf fontId="1" applyFont="1"/><xf fontId="2" applyFont="1"/><xf numFmtId="164" borderId="1" applyNumberFormat="1" applyBorder="1"/><xf numFmtId="165" borderId="1" applyNumberFormat="1" applyBorder="1"/><xf numFmtId="166" fontId="1" borderId="1" applyNumberFormat="1" applyFont="1" applyBorder="1"/><xf fontId="3" applyFont="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf><xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment wrapText="1" vertical="center"/></xf><xf numFmtId="164" fillId="3" borderId="1" applyNumberFormat="1" applyFill="1" applyBorder="1"/><xf numFmtId="1" borderId="1" applyNumberFormat="1" applyBorder="1"/></cellXfs></styleSheet>`;
  return zip([
    ['[Content_Types].xml', ct],
    ['_rels/.rels', rels],
    ['xl/workbook.xml', book],
    ['xl/_rels/workbook.xml.rels', brels],
    ['xl/styles.xml', styles],
    ...wb.sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, xlSheet(s)]),
  ]);
}
