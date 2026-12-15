"""Prepares the CMR 21 Excel template for the Gas Monitoring app.

templates/CMR21.xlsx is the company's CMR 21 Gas Monitoring Record Sheet
(Revision 2), exactly as it was supplied. This script takes the pieces of it
the app needs and adjusts them:

  * removes the "Set Up Controls" sheet, its buttons and two stray line shapes
  * thin borders everywhere, wrapped/centred styles for the app's values
  * record sheet: relative pressure row (Pa + mb formula), PID time, notes box
  * summary sheet: tidy headers, a Notes column, frozen header rows
  * print set-up: A4 portrait record sheets, A3/A4 landscape summary

build.py calls cmr21_parts() and embeds the result in the Gas app. If the CMR 21
form changes, replace templates/CMR21.xlsx and adjust the steps below (each
one() call stops the build with a clear message if what it expects has moved).

Style numbers added here (used by src/gas/excel.js):
  84/85 wrapped notes   86 centred box   87 summary notes
  88 DATE_C  89 TIME_C  90 GRID  91 GRID_ALT  92 GRID_PK
  93 SUM_VAL  94 SUM_DATE  95 SUM_TIME  96 SMALL_LBL  97 B3  98 B4
"""
import re, zipfile


def one(pat, s, rep, flags=0):
    """Replace a pattern that must appear exactly once."""
    n = len(re.findall(pat, s, flags))
    assert n == 1, f'CMR21 template: expected 1 match for {pat!r}, found {n}'
    return re.sub(pat, rep, s, flags=flags)


def cmr21_parts(path):
    z = zipfile.ZipFile(path)
    rd = lambda p: z.read(p).decode('utf-8').replace('\r\n', '\n')
    # styles: add wrap variants of 47 and 41
    st=rd('xl/styles.xml')
    m=re.search(r'<cellXfs count="(\d+)">(.*?)</cellXfs>',st,re.S)
    cnt=int(m.group(1))
    new=['<xf numFmtId="0" fontId="7" fillId="0" borderId="7" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="top" wrapText="1"/></xf>',
         '<xf numFmtId="0" fontId="7" fillId="0" borderId="9" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="top" wrapText="1"/></xf>',
         '<xf numFmtId="0" fontId="7" fillId="0" borderId="13" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>',
         '<xf numFmtId="0" fontId="0" fillId="0" borderId="13" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1" indent="1"/></xf>']
    CC='<alignment horizontal="center" vertical="center"/>'
    def XF(fmt,font,fill,border,al=CC): return f'<xf numFmtId="{fmt}" fontId="{font}" fillId="{fill}" borderId="{border}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">{al}</xf>'
    new += [XF(14,7,0,13), XF(20,7,0,13), XF(0,8,0,13), XF(0,8,2,13), XF(0,8,3,13), XF(0,0,0,13), XF(14,0,0,13), XF(20,0,0,13),
            XF(0,9,0,13,'<alignment horizontal="center" vertical="center" wrapText="1"/>'), XF(14,7,0,14), XF(20,7,0,14)]
    # 88 DATE_C 89 TIME_C 90 GRID 91 GRID_ALT 92 GRID_PK 93 SUM_VAL 94 SUM_DATE 95 SUM_TIME 96 SMALL_LBL 97 B3 98 B4
    st=st.replace(m.group(0), f'<cellXfs count="{cnt+len(new)}">'+m.group(2)+''.join(new)+'</cellXfs>')
    WRAP46, WRAP47 = cnt, cnt+1
    st=st.replace('style="medium"','style="thin"')
    # record sheet
    r=rd('xl/worksheets/sheet3.xml')
    r=r.replace(' tabSelected="1"','').replace(' topLeftCell="A32"','')
    r=one(r'<selection [^>]*/>', r, '<selection activeCell="A1" sqref="A1"/>')
    r=one(r'<c r="A17" s="60" t="s"><v>31</v></c>', r, '<c r="A17" s="60"/>')
    r=one(r'<c r="H12" s="14"/><c r="I12" s="14"/><c r="J12" s="14"/><c r="K12" s="14"/>', r, '<c r="H12" s="70"/><c r="I12" s="70"/><c r="J12" s="70"/><c r="K12" s="23"/>')
    r=one(r'<mergeCells count="32">', r, '<mergeCells count="33"><mergeCell ref="H12:J12"/>')
    r=one(r'<c r="A46" s="47"/>', r, f'<c r="A46" s="{WRAP46}"/>')
    r=one(r'<c r="A47" s="41"/>', r, f'<c r="A47" s="{WRAP47}"/>')
    r=one(r' r:id="rId1"/><headerFooter>', r, '/><headerFooter>')
    r=one(r'<drawing r:id="rId2"/>', r, '')
    r=re.sub(r'<dimension ref="[^"]*"/>','<dimension ref="A1:L50"/>',r)
    # summary
    s=rd('xl/worksheets/sheet2.xml')
    s=one(r'<sheetView ', s, '<sheetView tabSelected="1" ')
    s=one(r'<selection [^>]*/>', s, '<selection activeCell="A3" sqref="A3"/>')
    row3=re.search(r'<row r="3" .*?</row>',s).group(0)
    clean=re.sub(r'<c r="([A-Z]+3)" s="(\d+)"(?: t="s")?><v>[^<]*</v></c>',r'<c r="\1" s="\2"/>',row3)
    s=s.replace(row3,clean)
    s=s[:s.index('<drawing r:id="rId1"/>')]+'</worksheet>'
    s=re.sub(r'<pageMargins [^>]*/>', '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape"/>', s)
    # notes column W
    s=one(r'<c r="V1" s="81" t="s"><v>21</v></c>', s, '<c r="V1" s="81" t="s"><v>21</v></c><c r="W1" s="83" t="inlineStr"><is><t>Notes</t></is></c>')
    s=one(r'<c r="V2" s="81"/>', s, '<c r="V2" s="81"/><c r="W2" s="83"/>')
    s=one(r'<mergeCells count="13">', s, '<mergeCells count="14"><mergeCell ref="W1:W2"/>')
    s=re.sub(r'(<col min="20" max="20"[^>]*/>)', r'\1', s)
    s=s.replace('</cols>','<col min="23" max="23" width="48" customWidth="1"/></cols>')
    for i in range(3,19): s=one(rf'(<c r="V{i}" s="10"/>)', s, rf'\1<c r="W{i}" s="10"/>')
    s=re.sub(r'spans="1:22"','spans="1:23"',s)
    # ---- tidy pass
    def sty(x, ref, st_, val=None, drop=False):
        m=re.search(rf'<c r="{ref}"[^>]*?(?:/>|>.*?</c>)', x); assert m, ref
        if val is not None: c=f'<c r="{ref}" s="{st_}" t="inlineStr"><is><t>{val}</t></is></c>'
        elif drop: c=f'<c r="{ref}" s="{st_}"/>'
        else:
            c=re.sub(r' s="\d+"', f' s="{st_}"', m.group(0), count=1)
        return x[:m.start()]+c+x[m.end():]
    def merges(x, add=(), remove=()):
        m=re.search(r'<mergeCells count="\d+">(.*?)</mergeCells>', x, re.S)
        refs=[r_ for r_ in re.findall(r'<mergeCell ref="([^"]+)"/>', m.group(1)) if r_ not in remove]+list(add)
        return x[:m.start()]+f'<mergeCells count="{len(refs)}">'+''.join(f'<mergeCell ref="{r_}"/>' for r_ in refs)+'</mergeCells>'+x[m.end():]
    r=sty(r,'B3',97); r=sty(r,'B4',98)
    for c in 'CDE': r=sty(r,c+'3',79); r=sty(r,c+'4',79)
    r=sty(r,'F3',80); r=sty(r,'F4',80)
    for row in (7,8,9,10):
        for c in 'DGIK': r=sty(r,f'{c}{row}',86)
    r=sty(r,'K11',86)
    r=sty(r,'A12',70,val='Rel. Well Pressure (mb):'); r=sty(r,'B12',70); r=sty(r,'C12',73); r=sty(r,'D12',73,drop=True)
    r=sty(r,'E12',70,val='Relative Pressure (Pa):'); r=sty(r,'F12',70,drop=True)
    r=sty(r,'G12',73); r=sty(r,'H12',73); r=sty(r,'I12',70,val='PID time (min:s):'); r=sty(r,'J12',70); r=sty(r,'K12',86)
    r=merges(r, add=['C12:D12','E12:F12','G12:H12','I12:J12','B3:F3','B4:F4'], remove=['H12:J12'])
    r=sty(r,'D13',86); r=sty(r,'F13',86)
    for row in range(17,44):
        for c in 'CDEFGHI': r=sty(r,f'{c}{row}', 90 if row<=37 else 91 if row<=41 else 92)
    for ref in ['J16','K16','J17','K17','J19','K19','J20','K20','J23','K23']: r=sty(r,ref,86)
    for ref in ['J18','K18','J21','K21','J22','K22']: r=sty(r,ref,96)
    # summary
    s=sty(s,'H1',83,val='Gas flows (l/hr)'); s=sty(s,'R1',83,val='Other gases (ppm)')
    s=sty(s,'J1',83,val='CH₄ (%v/v)'); s=sty(s,'L1',83,val='CH₄ (%LEL)'); s=sty(s,'N1',83,val='CO₂ (%v/v)'); s=sty(s,'P1',83,val='O₂ (%v/v)')
    s=sty(s,'U1',83,val='Depth to water (m)'); s=sty(s,'V1',83,val='Well base (m)'); s=sty(s,'U2',83); s=sty(s,'V2',83)
    s=sty(s,'D2',13); s=sty(s,'E2',13); s=sty(s,'F2',13); s=sty(s,'G2',13)
    s=sty(s,'S2',13,val='H₂S'); s=sty(s,'R2',13,val='CO')
    for i in range(3,19):
        s=sty(s,f'A{i}',94); s=sty(s,f'B{i}',95)
        for c in 'CDEFGHIJKLMNOPQRSTUV': s=sty(s,f'{c}{i}',93)
    s=re.sub(r'<cols>.*?</cols>', '<cols>'+''.join(f'<col min="{a}" max="{b}" width="{w}" customWidth="1"/>' for a,b,w in [(1,1,11.5),(2,2,8),(3,3,14),(4,5,8.5),(6,7,12),(8,17,8.5),(18,19,8),(20,20,10),(21,21,10.5),(22,22,9),(23,23,36)])+'</cols>', s, flags=re.S)
    # ---- print setup
    r=one(r'<sheetPr codeName="Sheet1"/>', r, '<sheetPr codeName="Sheet1"><pageSetUpPr fitToPage="1"/></sheetPr>')
    r=one(r'<pageMargins [^>]*/><pageSetup [^>]*/><headerFooter><oddHeader>(.*?)</oddHeader></headerFooter>', r,
      lambda m: '<pageMargins left="0.3" right="0.3" top="0.75" bottom="0.5" header="0.3" footer="0.25"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="1"/><headerFooter><oddHeader>'+m.group(1)+'</oddHeader><oddFooter>&amp;L&amp;8CMR21 · Revision 2&amp;C&amp;8&amp;A&amp;R&amp;8@@DATE@@</oddFooter></headerFooter>')
    s=one(r'<tabColor rgb="FF00B050"/>', s, '<tabColor rgb="FF00B050"/><pageSetUpPr fitToPage="1"/>')
    s=one(r'<pageMargins [^>]*/><pageSetup [^>]*/>', s, '<pageMargins left="0.3" right="0.3" top="0.75" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="@@PAPER@@" orientation="landscape" fitToWidth="1" fitToHeight="0"/><headerFooter><oddHeader>@@SUMHEAD@@</oddHeader><oddFooter>&amp;L&amp;9CMR21 · Revision 2&amp;R&amp;9Page &amp;P of &amp;N</oddFooter></headerFooter>')
    s=one(r'<sheetView tabSelected="1" zoomScale="70" zoomScaleNormal="70" workbookViewId="0"><selection activeCell="A3" sqref="A3"/></sheetView>', s,
      '<sheetView tabSelected="1" zoomScale="70" zoomScaleNormal="70" workbookViewId="0"><pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A3" sqref="A3"/></sheetView>')
    s=s.replace('width="48" customWidth="1"/></cols>','width="36" customWidth="1"/></cols>')
    for i in range(3,19): s=one(rf'<c r="W{i}" s="10"/>', s, f'<c r="W{i}" s="87"/>')

    return {'styles': st, 'theme': rd('xl/theme/theme1.xml'), 'sst': rd('xl/sharedStrings.xml'),
            'metadata': rd('xl/metadata.xml'), 'summary': s, 'record': r}
