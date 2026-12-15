// PowerPoint export for a photo set, in the company layout:
//   * 4 photos per slide, 2 × 2, each with "Photo N · date time" underneath. Photos are fitted
//     inside their box, never cropped.
//   * A column on the right in the company colour: the description of each photo on the slide
//     (1. BH02 – Arisings ...), then the logo, title, site, job no., date and "Page x of y".
// A .pptx is a zip of XML files; this writes the smallest set PowerPoint needs. Everything on the
// slide is an ordinary text box or picture, so it can be edited in PowerPoint afterwards.

const EMU = 914400, // per inch
  SW = 12192000, // 16:9 slide, 13.33 × 7.5 in
  SH = 6858000,
  M = 228600, // margin 0.25 in
  GAP = 152400,
  COLW = 3017520; // right column 3.3 in
// 15/12/2026 from a clock time
const photoDate = ts => {
  const d = new Date(ts);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};
const BRAND = () => (S.settings.brand || '2F5D6B').replace('#', '').toUpperCase();

const NS =
  'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
let shapeId = 2;
const xfrm = (x, y, w, h) =>
  `<a:xfrm><a:off x="${Math.round(x)}" y="${Math.round(y)}"/><a:ext cx="${Math.round(w)}" cy="${Math.round(h)}"/></a:xfrm>`;
function pRun(t, o = {}) {
  return `<a:r><a:rPr lang="en-GB" sz="${o.sz || 1100}"${o.b ? ' b="1"' : ''}${o.i ? ' i="1"' : ''} dirty="0"><a:solidFill><a:srgbClr val="${o.c || '222222'}"/></a:solidFill><a:latin typeface="Arial"/></a:rPr><a:t>${xesc(t)}</a:t></a:r>`;
}
const pPara = (runs, o = {}) =>
  `<a:p><a:pPr algn="${o.al || 'l'}"><a:spcBef><a:spcPts val="${o.before || 0}"/></a:spcBef></a:pPr>${runs}</a:p>`;
function pTextBox(x, y, w, h, paras, o = {}) {
  const fill = o.fill ? `<a:solidFill><a:srgbClr val="${o.fill}"/></a:solidFill>` : '<a:noFill/>';
  return `<p:sp><p:nvSpPr><p:cNvPr id="${shapeId++}" name="${xesc(o.name || 'Text')}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>${xfrm(x, y, w, h)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>${fill}</p:spPr><p:txBody><a:bodyPr wrap="square" lIns="91440" tIns="45720" rIns="91440" bIns="45720" anchor="${o.anchor || 't'}"><a:normAutofit/></a:bodyPr><a:lstStyle/>${paras || '<a:p><a:endParaRPr lang="en-GB"/></a:p>'}</p:txBody></p:sp>`;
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

async function buildPptx(v) {
  const s = site(v.siteId) || {},
    ps = (v.photos || []).filter(p => p.saved),
    pages = Math.max(1, Math.ceil(ps.length / 4)),
    files = [],
    media = [];
  const colX = SW - M - COLW,
    areaW = colX - GAP - M,
    cellW = (areaW - GAP) / 2,
    rowH = (SH - 2 * M - GAP) / 2,
    capH = 320040,
    boxH = rowH - capH;
  const logo = S.settings.logo; // { data: base64 PNG/JPEG, type, w, h } from Settings
  for (let pg = 0; pg < pages; pg++) {
    shapeId = 2;
    const rels = [
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>`,
    ];
    let sp = '';
    const on = ps.slice(pg * 4, pg * 4 + 4);
    for (let k = 0; k < on.length; k++) {
      const p = on[k],
        n = pg * 4 + k + 1,
        x = M + (k % 2) * (cellW + GAP),
        y = M + Math.floor(k / 2) * (rowH + GAP);
      const blob = await getPhoto(p.id);
      const name = `image${media.length + 1}.jpeg`;
      media.push([`ppt/media/${name}`, new Uint8Array(await blob.arrayBuffer())]);
      const rid = 'rId' + (rels.length + 1);
      rels.push(
        `<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/${name}"/>`,
      );
      sp += pRect(x, y, cellW, boxH, 'F2F3F4', 'Photo frame ' + n);
      const f = pFit(cellW, boxH, p.w, p.h);
      sp += pPic(rid, x + f.dx, y + f.dy, f.w, f.h, 'Photo ' + n);
      sp += pTextBox(
        x,
        y + boxH,
        cellW,
        capH,
        pPara(
          pRun(`Photo ${n}`, { b: 1, sz: 1100 }) +
            pRun(`   ${photoDate(p.at)} ${hhmm(p.at)}`, { sz: 1000, c: '555555' }),
          { al: 'ctr' },
        ),
        { name: 'Caption ' + n },
      );
    }
    // right-hand column
    sp += pRect(colX, M, COLW, SH - 2 * M, BRAND(), 'Side panel');
    const desc =
      pPara(pRun('Photo descriptions', { b: 1, sz: 1400, c: 'FFFFFF' })) +
      on
        .map((p, k) =>
          pPara(
            pRun(`${pg * 4 + k + 1}. `, { b: 1, sz: 1200, c: 'FFFFFF' }) +
              pRun(photoLine(v, p) || '–', { sz: 1200, c: 'FFFFFF' }),
            { before: 900 },
          ),
        )
        .join('');
    sp += pTextBox(colX, M, COLW, (SH - 2 * M) * 0.52, desc, { name: 'Descriptions' });
    let detailsTop = M + (SH - 2 * M) * 0.55;
    if (logo && logo.data) {
      const name = `logo.${logo.type === 'image/png' ? 'png' : 'jpeg'}`;
      if (!media.some(m => m[0].endsWith(name)))
        media.push([`ppt/media/${name}`, Uint8Array.from(atob(logo.data), c => c.charCodeAt(0))]);
      const rid = 'rId' + (rels.length + 1);
      rels.push(
        `<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/${name}"/>`,
      );
      const f = pFit(COLW - 2 * GAP, 640080, logo.w, logo.h);
      sp += pPic(rid, colX + GAP + f.dx, detailsTop + f.dy, f.w, f.h, 'Logo');
      detailsTop += 640080 + GAP;
    }
    const det = (k, t) =>
      pPara(pRun(k + ' ', { b: 1, sz: 1000, c: 'FFFFFF' }) + pRun(t || '–', { sz: 1000, c: 'FFFFFF' }), {
        before: 300,
      });
    sp += pTextBox(
      colX,
      detailsTop,
      COLW,
      SH - M - detailsTop,
      (v.title ? pPara(pRun(v.title, { b: 1, sz: 1200, c: 'FFFFFF' })) : '') +
        det('Site:', s.name) +
        det('Job no.:', s.ref) +
        det('Date:', dstr(v.date)) +
        det('Taken by:', v.operator) +
        pPara(pRun(`Page ${pg + 1} of ${pages}`, { b: 1, sz: 1000, c: 'FFFFFF' }), { before: 600 }),
      { name: 'Details', anchor: 'b' },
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
const THEME_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Field Apps"><a:themeElements><a:clrScheme name="Field Apps"><a:dk1><a:srgbClr val="000000"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="1F2A30"/></a:dk2><a:lt2><a:srgbClr val="E7E9EC"/></a:lt2><a:accent1><a:srgbClr val="2F5D6B"/></a:accent1><a:accent2><a:srgbClr val="C8501E"/></a:accent2><a:accent3><a:srgbClr val="1D63B0"/></a:accent3><a:accent4><a:srgbClr val="2E8B57"/></a:accent4><a:accent5><a:srgbClr val="7A4FB0"/></a:accent5><a:accent6><a:srgbClr val="888888"/></a:accent6><a:hlink><a:srgbClr val="1D63B0"/></a:hlink><a:folHlink><a:srgbClr val="7A4FB0"/></a:folHlink></a:clrScheme><a:fontScheme name="Field Apps"><a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="Field Apps"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>`;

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
};
// every photo as its own file, named so they sort in order: "01 BH02 - Arisings.jpg"
A.phzip = async el => {
  const v = visit(el.dataset.id);
  if (!v) return;
  const files = [];
  for (const [i, p] of v.photos.filter(x => x.saved).entries()) {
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
};
