// PowerPoint export for a photo set, in the company photoboard layout (see buildPptx).
// Photos are fitted inside their box, never cropped. The logo (assets/bsl-logo.png) is used only here.
// A .pptx is a zip of XML files; this writes the smallest set PowerPoint needs. Everything on the
// slide is an ordinary text box or picture, so it can be edited in PowerPoint afterwards.

const EMU = 914400, // per inch
  SW = 10688638, // A4 landscape, 11.69 × 8.27 in, as the company photoboard
  SH = 7562850;
const IN = x => Math.round(x * EMU);
// 15/12/2026 from a clock time
const photoDate = ts => {
  const d = new Date(ts);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};
// colours from the company photoboard
const INK = '444444',
  PANEL = 'F6F8FA',
  BOX = '8DB2E8';
const NS =
  'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
let shapeId = 2;
const xfrm = (x, y, w, h) =>
  `<a:xfrm><a:off x="${Math.round(x)}" y="${Math.round(y)}"/><a:ext cx="${Math.round(w)}" cy="${Math.round(h)}"/></a:xfrm>`;
function pRun(t, o = {}) {
  return `<a:r><a:rPr lang="en-GB" sz="${o.sz || 1100}"${o.b ? ' b="1"' : ''}${o.i ? ' i="1"' : ''} dirty="0"><a:solidFill><a:srgbClr val="${o.c || INK}"/></a:solidFill><a:latin typeface="Calibri"/></a:rPr><a:t>${xesc(t)}</a:t></a:r>`;
}
const pPara = (runs, o = {}) =>
  `<a:p><a:pPr algn="${o.al || 'l'}"><a:spcBef><a:spcPts val="${o.before || 0}"/></a:spcBef></a:pPr>${runs}</a:p>`;
function pTextBox(x, y, w, h, paras, o = {}) {
  const fill =
    (o.fill ? `<a:solidFill><a:srgbClr val="${o.fill}"/></a:solidFill>` : '<a:noFill/>') +
    (o.line ? `<a:ln w="9525"><a:solidFill><a:srgbClr val="${o.line}"/></a:solidFill></a:ln>` : '');
  return `<p:sp><p:nvSpPr><p:cNvPr id="${shapeId++}" name="${xesc(o.name || 'Text')}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>${xfrm(x, y, w, h)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>${fill}</p:spPr><p:txBody><a:bodyPr wrap="square" lIns="${o.ins ?? 45720}" tIns="${o.ins ?? 27432}" rIns="${o.ins ?? 45720}" bIns="${o.ins ?? 27432}" anchor="${o.anchor || 't'}"><a:normAutofit/></a:bodyPr><a:lstStyle/>${paras || '<a:p><a:endParaRPr lang="en-GB"/></a:p>'}</p:txBody></p:sp>`;
}
function pRect(x, y, w, h, fill, name) {
  return `<p:sp><p:nvSpPr><p:cNvPr id="${shapeId++}" name="${name}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>${xfrm(x, y, w, h)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="${fill}"/></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr></p:sp>`;
}
function pPic(rid, x, y, w, h, name) {
  return `<p:pic><p:nvPicPr><p:cNvPr id="${shapeId++}" name="${xesc(name)}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>${xfrm(x, y, w, h)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`;
}
// fit w × h inside the box without cropping, centred
function pFit(bw, bh, w, h) {
  const k = Math.min(bw / (w || 1), bh / (h || 1));
  return { w: (w || 1) * k, h: (h || 1) * k, dx: (bw - (w || 1) * k) / 2, dy: (bh - (h || 1) * k) / 2 };
}

// Photoboard order: general photos (no hole) first, all together; then each hole in name order,
// each hole starting on a new page. Within a group, photos keep the order they were taken in.
function boardOrder(v, all) {
  const ps = (v.photos || []).filter(p => all || p.saved),
    s = site(v.siteId) || { holes: [] };
  const order = ['', ...holesOf(s).map(b => b.id)];
  const rank = p => (order.indexOf(p.hole || '') < 0 ? order.length : order.indexOf(p.hole || ''));
  return ps
    .map((p, i) => [p, i])
    .sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1])
    .map(x => x[0]);
}
// split into slides of up to 4, starting a new slide whenever the hole changes
function boardPages(ps) {
  const pages = [];
  for (const p of ps) {
    const cur = pages[pages.length - 1];
    if (!cur || cur.length === 4 || (cur[0].hole || '') !== (p.hole || '')) pages.push([p]);
    else cur.push(p);
  }
  return pages;
}

// Company photoboard layout (matches the existing exports), A4 landscape:
//   left: 2 × 2 photos, each fitted inside a 4.09 × 3.09 in box, "Photo N – dd/mm/yyyy hh:mm" below
//   right: grey panel with "Photo Descriptions" boxes, a GPS note, the logo, then CLIENT, JOB NO.,
//          JOB NAME and PHOTOBOARD TITLE boxes, and "Page N" at the bottom
async function buildPptx(v) {
  const s = site(v.siteId) || {},
    ps = boardOrder(v),
    sheets = boardPages(ps),
    pages = Math.max(1, sheets.length),
    files = [],
    media = [];
  const anyPos = ps.some(p => p.pos);
  if (typeof EXPORT_LOGO !== 'undefined')
    media.push(['ppt/media/logo.png', Uint8Array.from(atob(EXPORT_LOGO.data), c => c.charCodeAt(0))]);
  const field = (label, value, y) =>
    pTextBox(IN(9.08), IN(y), IN(2.04), IN(0.17), pPara(pRun(label, { b: 1, sz: 800 })), {
      name: label,
      ins: 0,
    }) +
    pTextBox(IN(9.08), IN(y + 0.17), IN(2.04), IN(0.27), pPara(pRun(value || '', { sz: 900 })), {
      name: label + ' value',
      fill: 'FFFFFF',
      line: BOX,
    });
  for (let pg = 0; pg < pages; pg++) {
    shapeId = 2;
    const rels = [
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>`,
    ];
    let sp = '';
    const on = sheets[pg] || [];
    for (let k = 0; k < on.length; k++) {
      const p = on[k],
        n = ps.indexOf(p) + 1,
        bx = IN(k % 2 ? 4.63 : 0.44),
        by = IN(k < 2 ? 0.39 : 4.13),
        bw = IN(4.09),
        bh = IN(3.09);
      const blob = await getPhoto(p.id);
      const name = `image${media.length + 1}.jpeg`;
      media.push([`ppt/media/${name}`, new Uint8Array(await blob.arrayBuffer())]);
      const rid = 'rId' + (rels.length + 1);
      rels.push(
        `<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/${name}"/>`,
      );
      const f = pFit(bw, bh, p.w, p.h);
      sp += pPic(rid, bx + f.dx, by + f.dy, f.w, f.h, 'Photo ' + n);
      sp += pTextBox(
        bx,
        by + bh + IN(0.06),
        bw,
        IN(0.3),
        pPara(pRun(`Photo ${n} – ${photoDate(p.at)} ${hhmm(p.at)}`, { sz: 800 }), { al: 'ctr' }),
        { name: 'Caption ' + n },
      );
    }
    // right-hand panel
    sp += pRect(IN(8.9), IN(0.39), IN(2.4), IN(7.48), PANEL, 'Panel');
    sp += pTextBox(
      IN(9.08),
      IN(0.59),
      IN(2.04),
      IN(0.3),
      pPara(pRun('Photo Descriptions', { b: 1, sz: 1200 })),
      { name: 'Heading', ins: 0 },
    );
    on.forEach((p, k) => {
      const n = ps.indexOf(p) + 1,
        pos = posText(p.pos);
      sp += pTextBox(
        IN(9.08),
        IN(0.99 + k * 0.48),
        IN(2.04),
        IN(0.4),
        pPara(pRun(`${n}: `, { b: 1, sz: 900 }) + pRun(photoLine(v, p) || '', { sz: 900 })) +
          (pos ? pPara(pRun(pos, { sz: 700, c: '666666' })) : ''),
        { name: 'Description ' + n, fill: 'FFFFFF', line: BOX },
      );
    });
    if (anyPos)
      sp += pTextBox(
        IN(9.08),
        IN(2.91),
        IN(2.04),
        IN(0.3),
        pPara(
          pRun('Positions are collected via GPS with the approximate accuracy shown in square brackets', {
            sz: 700,
          }),
        ),
        { name: 'GPS note', ins: 0 },
      );
    if (typeof EXPORT_LOGO !== 'undefined') {
      const rid = 'rId' + (rels.length + 1);
      rels.push(
        `<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/logo.png"/>`,
      );
      const f = pFit(IN(2.04), IN(0.81), EXPORT_LOGO.w, EXPORT_LOGO.h);
      sp += pPic(rid, IN(9.08) + f.dx, IN(4.0) + f.dy, f.w, f.h, 'Logo');
    }
    sp +=
      field('CLIENT', s.client, 5.15) +
      field('JOB NO.', s.ref, 5.74) +
      field('JOB NAME', s.name, 6.34) +
      field('PHOTOBOARD TITLE', v.title || 'SITE PHOTOGRAPHS', 6.93);
    sp += pTextBox(
      IN(8.9),
      IN(7.58),
      IN(2.3),
      IN(0.2),
      pPara(pRun(`Page ${pg + 1} of ${pages}`, { sz: 800 }), { al: 'r' }),
      { name: 'Page', ins: 0 },
    );
    files.push([
      `ppt/slides/slide${pg + 1}.xml`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld ${NS}><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${sp}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`,
    ]);
    files.push([
      `ppt/slides/_rels/slide${pg + 1}.xml.rels`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.join('')}</Relationships>`,
    ]);
  }
  const slideIds = [...Array(pages)].map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join('');
  const presRels = [...Array(pages)]
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`,
    )
    .join('');
  const emptyTree =
    '<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree>';
  return zip([
    [
      '[Content_Types].xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>${[...Array(pages)].map((_, i) => `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`).join('')}</Types>`,
    ],
    [
      '_rels/.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
    ],
    [
      'docProps/core.xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xesc(v.title || 'Photographs')}</dc:title><dc:creator>${xesc(v.operator || '')}</dc:creator></cp:coreProperties>`,
    ],
    [
      'ppt/presentation.xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentation ${NS} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${slideIds}</p:sldIdLst><p:sldSz cx="${SW}" cy="${SH}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`,
    ],
    [
      'ppt/_rels/presentation.xml.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>${presRels}<Relationship Id="rId${pages + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/></Relationships>`,
    ],
    [
      'ppt/slideMasters/slideMaster1.xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldMaster ${NS}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg>${emptyTree}</p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles></p:sldMaster>`,
    ],
    [
      'ppt/slideMasters/_rels/slideMaster1.xml.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/></Relationships>`,
    ],
    [
      'ppt/slideLayouts/slideLayout1.xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldLayout ${NS} type="blank" preserve="1"><p:cSld name="Blank">${emptyTree}</p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`,
    ],
    [
      'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>`,
    ],
    ['ppt/theme/theme1.xml', THEME_XML],
    ...files,
    ...media,
  ]);
}
const THEME_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Field Apps"><a:themeElements><a:clrScheme name="Field Apps"><a:dk1><a:srgbClr val="000000"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="1F2A30"/></a:dk2><a:lt2><a:srgbClr val="E7E9EC"/></a:lt2><a:accent1><a:srgbClr val="2F5D6B"/></a:accent1><a:accent2><a:srgbClr val="C8501E"/></a:accent2><a:accent3><a:srgbClr val="1D63B0"/></a:accent3><a:accent4><a:srgbClr val="2E8B57"/></a:accent4><a:accent5><a:srgbClr val="7A4FB0"/></a:accent5><a:accent6><a:srgbClr val="888888"/></a:accent6><a:hlink><a:srgbClr val="1D63B0"/></a:hlink><a:folHlink><a:srgbClr val="7A4FB0"/></a:folHlink></a:clrScheme><a:fontScheme name="Field Apps"><a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="Field Apps"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>`;

const photoName = (v, ext) => {
  const s = site(v.siteId) || {},
    [y, m, d] = v.date.split('-');
  return `${s.ref ? s.ref + ' ' : ''}Photographs ${d}.${m}.${y}.${ext}`.replace(/[\\/:*?"<>|]+/g, '_');
};
A.phpptx = async el => {
  const v = visit(el.dataset.id);
  if (!v) return;
  if (!(v.photos || []).some(p => p.saved)) return toast('No saved photos in this set');
  toast('Making the PowerPoint…', 1500);
  let bytes;
  try {
    bytes = await buildPptx(v);
  } catch (e) {
    console.error(e);
    return toast('Could not build the PowerPoint');
  }
  await saveFile(
    photoName(v, 'pptx'),
    bytes,
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  );
  markExported(v, 'pptx');
};
// every photo as its own file, named so they sort in order: "01 BH02 - Arisings.jpg"
A.phzip = async el => {
  const v = visit(el.dataset.id);
  if (!v) return;
  const files = [];
  for (const [i, p] of boardOrder(v).entries()) {
    const b = await getPhoto(p.id);
    if (b)
      files.push([
        `${String(i + 1).padStart(2, '0')} ${
          photoLine(v, p)
            .replace(/[\\/:*?"<>|]+/g, '_')
            .slice(0, 80) || 'photo'
        }.jpg`,
        new Uint8Array(await b.arrayBuffer()),
      ]);
  }
  if (!files.length) return toast('No saved photos in this set');
  await saveFile(photoName(v, 'zip'), zip(files), 'application/zip');
  markExported(v, 'zip');
};

// ---- has this set been exported since it last changed?
// v.exp = { pptx: { at, sig }, zip: { at, sig } }; sig is a fingerprint of the photos, their order and wording,
// so adding, removing or re-describing a photo after exporting shows the set as "changed since export".
function setSig(v) {
  const txt =
    (v.title || '') +
    '|' +
    boardOrder(v)
      .map(p => p.id + ':' + photoLine(v, p))
      .join('|');
  let h = 0;
  for (let i = 0; i < txt.length; i++) h = (h * 31 + txt.charCodeAt(i)) | 0;
  return txt.length + '.' + (h >>> 0).toString(36);
}
function markExported(v, kind) {
  v.exp = Object.assign({}, v.exp, { [kind]: { at: now(), sig: setSig(v) } });
  v.updated = now();
  save(v.id);
}
// '' never exported · 'changed' exported, then changed · 'ok' up to date
function expState(v, kind) {
  const e = v.exp && v.exp[kind];
  return !e ? '' : e.sig === setSig(v) ? 'ok' : 'changed';
}
const setFiled = v =>
  (v.photos || []).length > 0 && expState(v, 'pptx') === 'ok' && expState(v, 'zip') === 'ok';
function expTag(v) {
  if (!(v.photos || []).length) return '';
  if (setFiled(v)) return '<span class="tag ok">exported</span>';
  const st = [expState(v, 'pptx'), expState(v, 'zip')];
  return st.includes('changed')
    ? '<span class="tag amb">changed since export</span>'
    : st.includes('ok')
      ? `<span class="tag amb">${st[0] === 'ok' ? 'zip' : 'PowerPoint'} not exported</span>`
      : '<span class="tag">not exported</span>';
}
const expWhen = (v, kind) => {
  const st = expState(v, kind),
    at = st && v.exp[kind].at;
  return !st
    ? 'not exported yet'
    : (st === 'ok' ? 'exported ' : 'exported, but changed since, ') + photoDate(at) + ' ' + hhmm(at);
};
