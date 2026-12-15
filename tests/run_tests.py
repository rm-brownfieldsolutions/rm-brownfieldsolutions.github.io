"""Automatic checks for both apps. GitHub runs these before every publish:
if any check fails, the website is NOT updated and staff keep the last good version.

Run on a PC:   pip install playwright      (once)
               python3 tests/run_tests.py

Each check drives the real app in Chrome the way a person would (taps, keypad,
timers) and fails on any error inside the app or any wrong output.
"""
import csv, io, json, pathlib, random, re, sys, traceback, zipfile
from xml.etree import ElementTree as ET
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import build  # noqa: E402

FIX = ROOT / 'tests' / 'fixtures'
APPS = {}  # 'gas' / 'gw' -> file:// address of the built single-file app


# ---------------------------------------------------------------- helpers
def open_app(browser, which, w=412, h=915, mobile=True, clock=False):
    ctx = browser.new_context(viewport={'width': w, 'height': h}, is_mobile=mobile, has_touch=mobile,
                              accept_downloads=True)
    page = ctx.new_page()
    page.errors = []
    page.on('pageerror', lambda e: page.errors.append(str(e)))
    if clock:
        page.clock.install()
    page.goto(APPS[which])
    page.wait_for_selector('main h1')
    return page


def keys(page, text, scope=''):
    for ch in text:
        page.click(f'{scope} .kp [data-k="{ch}"]')


def next_key(page, scope=''):
    page.click(f'{scope} .kp [data-k=next]')


def add_site(page, name, prefix, start, count):
    page.click('text=+ Add a site')
    page.fill('[data-m=name]', name)
    page.click('.dlg .btn.pri')
    page.click(f'.hp [data-k=pfx][data-v={prefix}]')
    page.click(f'.hp [data-k=start][data-v="{start}"]')
    page.click(f'.hp [data-h=setn][data-v="{count}"]')
    page.click('.hp [data-h=ok]')


def download(page, selector):
    with page.expect_download() as d:
        page.click(selector)
    f = d.value
    return f.suggested_filename, pathlib.Path(f.path()).read_bytes()


def to_export(page):
    # the Export page is also reachable with no sites yet (for restoring a backup)
    page.evaluate("""() => { const b = document.createElement('button'); b.dataset.a = 'nav'; b.dataset.v = 'export';
        document.body.append(b); b.click(); b.remove(); }""")


def no_errors(page):
    assert not page.errors, 'error inside the app: ' + page.errors[0]


LAYOUT = """() => {
  const W = innerWidth, out = [], de = document.documentElement;
  if (de.scrollWidth > W + 1) out.push('page wider than the screen by ' + (de.scrollWidth - W) + 'px');
  const shown = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  // the nearest box that scrolls sideways on purpose (e.g. the site table) is fine; anything else that
  // pushes a control past the edge of the screen or of a box that hides overflow is a problem
  const sideScroller = el => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll') return p.tagName !== 'MAIN'; } return false; };
  const clipRight = el => { let right = W; for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowX; if (o === 'hidden' || o === 'clip') right = Math.min(right, p.getBoundingClientRect().right); }
    return right; };
  for (const el of document.querySelectorAll('button, input, select, textarea, label.btn')) {
    if (!shown(el) || sideScroller(el)) continue;
    const r = el.getBoundingClientRect(), t = (el.innerText || el.value || el.id || el.tagName).trim().slice(0, 30);
    if (r.right > clipRight(el) + 1) out.push('off the edge: ' + t);
    // a button's words must fit inside it (the top-bar trail may shorten with … on purpose)
    if (el.tagName === 'BUTTON' && !el.closest('.crumb') && el.scrollWidth > el.clientWidth + 1)
      out.push("text doesn't fit: " + t);
  }
  return out;
}"""


def fits(page, where, problems):
    for p in page.evaluate(LAYOUT):
        problems.append(f'{where}: {p}')


def type_in(page, text, keyboard):
    """Enter a value and go to the next box: by keypad (phone) or by keyboard (PC)."""
    if keyboard:
        page.keyboard.type(text); page.keyboard.press('Enter')
    else:
        keys(page, text); next_key(page)


def gas_round(page, look=lambda name: None, keyboard=False):
    """A full gas round on BH01: conditions, flow, PID, gas, dips, finish."""
    add_site(page, 'Test Site', 'BH', '01', 3)
    look('site page')
    page.fill('#s-ref', 'T-100')
    page.click('.top .brand'); look('home')
    page.click('button:has-text("Start gas round")'); look('start dialog')
    page.click('.dlg .btn.pri'); look('hole list')
    page.click('.li:has-text("BH01")')
    page.click('[data-a=focusf][data-f=atm]'); type_in(page, '1013', keyboard); type_in(page, '8', keyboard)
    for f, v in [('trend', 'Steady'), ('ground', 'Dry'), ('wind', 'Light'), ('cloud', 'Cloudy'), ('precip', 'None')]:
        page.click(f'[data-a=envchip][data-f={f}][data-v={v}]')
    look('conditions')
    page.click('.navbar .btn.pri'); page.click('[data-a=runstart]')
    type_in(page, '1.5', keyboard)
    page.click('[data-a=focusf][data-f=dp]'); type_in(page, '35', keyboard)
    look('flow run')
    page.clock.run_for(30500); type_in(page, '0', keyboard)  # a single 0 finishes the flow run
    page.wait_for_timeout(100); look('PID')
    type_in(page, '2.1', keyboard); type_in(page, '1', keyboard)
    page.click('.navbar .btn.pri'); page.click('[data-a=runstart]')
    for v in ['0', '0', '0.1', '20.9', '0', '0']:
        type_in(page, v, keyboard)
    page.clock.run_for(30500); look('gas run')
    for v in ['0.2', '4', '1.5', '19.8', '2', '0']:
        type_in(page, v, keyboard)
    for _ in range(4):
        page.clock.run_for(30500); page.click('[data-a=rnc]')
    page.wait_for_timeout(150); look('steady dialog')
    page.click('.dlg .btn.pri')
    page.click('.navbar .btn.pri'); type_in(page, '2.5', keyboard); type_in(page, '6', keyboard)
    look('dips')
    page.click('.navbar .btn.pri')
    page.click('[data-a=cond][data-f=cover][data-v=OK]'); page.click('[data-a=cond][data-f=tap][data-v=OK]')
    for k in ['tap', 'bung', 'cover']:
        page.click(f'[data-a=leave][data-k={k}]')
    look('finish')
    page.click('.navbar .btn.pri')
    page.click('.top .ic:has-text("List")'); look('hole list after')
    page.click('[data-a=nav][data-v=export]'); look('export')


def gw_round(page, look=lambda name: None, keyboard=False):
    """A dips round: WS01 with level, coords and a note; WS02 dry."""
    add_site(page, 'Riverside', 'WS', '01', 3)
    page.fill('#s-ref', 'BSL-1')
    page.fill('[data-bf=rzTop] >> nth=0', '1.0'); page.fill('[data-bf=rzBase] >> nth=0', '4.0')
    look('site page')
    page.click('.top .brand'); look('home')
    page.click('[data-a=newdips]'); page.fill('[data-m=eng]', 'rm'); page.fill('[data-m=date]', '2026-12-14')
    look('start dialog')
    assert page.input_value('[data-m=eng]') == 'RM', 'engineer initials should switch to capitals'
    page.click('.dlg .btn.pri'); look('hole grid')
    page.click('.hc:has-text("WS01")'); look('dips sheet')
    page.click('[data-a=coords]'); page.fill('[data-m=aod]', '52.30'); look('coords dialog'); page.click('.dlg .btn.pri')
    page.click('[data-a=dnote]'); page.fill('[data-m=t]', 'Cap missing, replaced'); page.click('.dlg .btn.pri')
    if keyboard:
        type_in(page, '2.35', True); type_in(page, '3.9', True)
    else:
        keys(page, '2.35', '.sheet'); next_key(page, '.sheet'); keys(page, '3.9', '.sheet'); next_key(page, '.sheet')
    page.click('.hc:has-text("WS02")'); page.click('.sheet [data-k=dry]'); page.keyboard.type('5'); page.keyboard.press('Enter')
    look('grid after')
    page.click('[data-a=nav][data-v=export]'); look('export')


def soak_test(page, look=lambda name: None, keyboard=False):
    """The worked example from guide/soakaway-bre365.html: f should come out at 7.46e-5 m/s."""
    add_site(page, 'Field A', 'SA', '01', 3)
    page.fill('#s-ref', 'BSL-77'); look('site page')
    page.click('.top .brand'); look('home')
    page.click('[data-a=newsoak]'); page.fill('[data-m=eng]', 'rm'); page.fill('[data-m=date]', '2026-12-15')
    look('start dialog'); page.click('.dlg .btn.pri')
    page.fill('#sd-L', '2.0'); page.fill('#sd-W', '0.6'); page.fill('#sd-base', '2.0'); page.wait_for_timeout(800)
    look('test before start')
    page.click('[data-a=sstart]')
    t = 0
    for m, d in [(0, '0.40'), (5, '0.75'), (7, '0.85'), (40, '1.50'), (52, '1.70')]:
        if m > t:
            page.clock.run_for(int((m - t) * 60000))
        t = m
        if keyboard:
            page.keyboard.type(d); page.keyboard.press('Enter')
        else:
            keys(page, d); page.click('.kp [data-k=next]')
    look('test running')
    page.click('[data-a=sfinish]'); look('test finished')
    page.click('[data-a=nav][data-v=export]'); look('export')


def photo_set(page, look=lambda name: None, keyboard=False):
    """Take a photo, describe it, add four from the gallery, give the slides a title."""
    add_site(page, 'Riverside', 'TP', '01', 3)
    page.fill('#s-ref', 'BSL-90'); look('site page')
    page.click('.top .brand'); look('home')
    page.click('[data-a=newphotos]'); page.fill('[data-m=eng]', 'rm'); look('start dialog'); page.click('.dlg .btn.pri')
    look('empty set')
    page.set_input_files('input[data-photo=cam]', str(FIX / 'photo1.jpg'))
    page.wait_for_selector('.dlg', timeout=15000); page.wait_for_timeout(300); look('describe photo')
    page.click('.dlg [data-mc=tag][data-v="End of excavation"]'); page.click('.dlg [data-mc=hole] >> text=TP02')
    page.fill('[data-m=note]', 'Groundwater seepage at 1.2 m'); page.click('.dlg .btn.pri')
    page.set_input_files('input[data-photo=gal]', [str(FIX / f'photo{i}.jpg') for i in (2, 3, 4, 5)])
    page.wait_for_function('() => __gas.S.visits[0].photos.filter(p => p.saved).length === 5', timeout=20000)
    page.fill('#ph-title', 'Ground investigation – trial pits'); look('set with photos')
    page.click('[data-a=nav][data-v=export]'); look('export')


GW_CSV = [['14/12/2026', 'hh:mm', 'WS01', '52.3', '1', '4', '2.35', '49.95', '3.9', 'Cap missing, replaced'],
          ['', 'hh:mm', 'WS02', '', '', '', 'Dry', 'Dry', '5', '']]


def gw_csv_rows(data):
    rows = list(csv.reader(io.StringIO(data.decode('utf-8-sig'))))
    for r in rows:
        r[1] = 'hh:mm' if re.fullmatch(r'\d\d:\d\d', r[1]) else r[1]
    return rows


# ---------------------------------------------------------------- checks
def check_build(browser):
    for app in build.APPS:
        html = (ROOT / 'site' / app['folder'] / 'index.html').read_text(encoding='utf-8')
        assert f"{app['name']} v{build.version()}" in html, 'version missing from ' + app['name']
        assert 'const HOST = null;' in html, 'website build must not have a cloud host'
    gw = (ROOT / 'site' / 'gw' / 'index.html').read_text(encoding='utf-8')
    assert 'xlsxtpl' not in gw and 'function buildCmr' not in gw, 'GW app should not carry the Excel code'
    for which in ('gas', 'gw', 'soak', 'photo'):
        page = open_app(browser, which)
        no_errors(page)
        page.context.close()
    # every link between the homepage and guide pages points at a page that exists
    for page in [ROOT / 'site' / 'index.html', *sorted((ROOT / 'site' / 'guide').glob('*.html'))]:
        for href in re.findall(r'href="([^"#:]+)(?:#[^"]*)?"', page.read_text(encoding='utf-8')):
            target = (page.parent / href).resolve()
            if target.is_dir():
                target = target / 'index.html'
            assert target.exists(), f'{page.name}: broken link {href}'


def check_gas_round(browser):
    page = open_app(browser, 'gas', clock=True)
    gas_round(page)
    st = page.evaluate("""() => { const r = __gas.S.visits[0].holes[__gas.S.sites[0].holes[0].id];
        return { flow: r.frun.state, fa: r.frun.autoEnd, gas: r.run.state, n: Object.keys(r.run.r).length,
                 dp: r.flow.dp, gw: r.dips.gw, base: r.dips.base }; }""")
    assert st == {'flow': 'done', 'fa': 'flow 0', 'gas': 'done', 'n': 6, 'dp': '35', 'gw': '2.5', 'base': '6'}, st
    name, data = download(page, '[data-a=xlsx]')
    assert re.fullmatch(r'CMR 21 Gas Monitoring Record Sheet \d\d \w{3} \d{4}\.xlsx', name), name
    z = zipfile.ZipFile(io.BytesIO(data))
    for n in z.namelist():
        if n.endswith('.xml') or n.endswith('.rels'):
            ET.fromstring(z.read(n))  # every part must be valid XML
    wb = z.read('xl/workbook.xml').decode()
    assert re.findall(r'<sheet name="([^"]+)"', wb) == ['Summary', 'BH01', 'BH02', 'BH03'], wb
    rec = z.read('xl/worksheets/sheet2.xml').decode()
    assert 'IF(G12=&quot;&quot;,&quot;&quot;,G12/100)' in rec or 'IF(G12="","",G12/100)' in rec, 'Pa to mb formula missing'
    assert '<c r="G12"' in rec and '>35<' in rec, 'relative pressure not written'
    no_errors(page)
    page.context.close()


def check_gw_round(browser):
    page = open_app(browser, 'gw')
    gw_round(page)
    assert page.evaluate('() => __gas.S.visits[0].operator') == 'RM'
    name, data = download(page, '[data-a=ex][data-k=dipsheet]')
    assert name == 'BSL-1 Groundwater Monitoring Record 14.12.2026.csv', name
    assert gw_csv_rows(data) == GW_CSV, gw_csv_rows(data)
    no_errors(page)
    page.context.close()


SIZES = [('small phone', 360, 640, True), ('phone', 412, 915, True), ('phone sideways', 915, 412, True),
         ('tablet', 800, 1280, True), ('tablet sideways', 1280, 800, True), ('PC', 1366, 768, False),
         ('big PC', 1920, 1080, False)]


def check_screen_sizes(browser):
    """Every screen of a full round fits at phone, tablet and PC sizes: nothing off the edge or cut off."""
    problems = []
    for label, w, h, mobile in SIZES:
        for which, run in (('gas', gas_round), ('gw', gw_round), ('soak', soak_test), ('photo', photo_set)):
            page = open_app(browser, which, w, h, mobile, clock=True)
            run(page, lambda name: fits(page, f'{which} {label} {w}x{h} {name}', problems))
            page.click('.top .brand'); page.click('[data-a=nav][data-v=settings]')
            fits(page, f'{which} {label} settings', problems)
            no_errors(page)
            page.context.close()
    assert not problems, 'layout problems:\n  ' + '\n  '.join(problems[:30])


def check_pc_keyboard(browser):
    """On a PC a whole round can be done with the keyboard (type a value, press Enter)."""
    page = open_app(browser, 'gas', 1366, 768, mobile=False, clock=True)
    gas_round(page, keyboard=True)
    st = page.evaluate("""() => { const r = __gas.S.visits[0].holes[__gas.S.sites[0].holes[0].id];
        return [r.frun.autoEnd, r.flow.dp, Object.keys(r.run.r).length, r.dips.gw, r.dips.base]; }""")
    assert st == ['flow 0', '35', 6, '2.5', '6'], st
    download(page, '[data-a=xlsx]')
    no_errors(page)
    page.context.close()
    page = open_app(browser, 'gw', 1366, 768, mobile=False)
    gw_round(page, keyboard=True)
    _, data = download(page, '[data-a=ex][data-k=dipsheet]')
    assert gw_csv_rows(data) == GW_CSV, gw_csv_rows(data)
    no_errors(page)
    page.context.close()


def check_soak_test(browser):
    """Soakaway test: readings, the BRE 365 result, and an Excel file whose formulas give the same answer."""
    page = open_app(browser, 'soak', clock=True)
    soak_test(page)
    f = page.evaluate('() => { const v = __gas.S.visits[0]; return v.fills[0].r.length; }')
    assert f == 5, f'{f} readings saved'
    name, data = download(page, '[data-a=soakxlsx]')
    assert name == 'BSL-77 SA01 Soakaway Test 15.12.2026.xlsx', name
    z = zipfile.ZipFile(io.BytesIO(data))
    for n in z.namelist():
        ET.fromstring(z.read(n))
    t1 = z.read('xl/worksheets/sheet2.xml').decode()
    assert '<f>E19/(E20*E18)</f>' in t1, 'f is not a formula'
    fv = float(re.search(r'<c r="E21"[^>]*><f>[^<]*</f><v>([^<]+)</v>', t1).group(1))
    assert abs(fv - 7.4611e-5) / 7.4611e-5 < 0.002, f'f = {fv}, expected 7.46e-5'
    summ = z.read('xl/worksheets/sheet1.xml').decode()
    assert "'Test 1'!E21" in summ and 'MIN(' in summ, 'summary should point at the test sheets'
    name, data = download(page, '[data-a=soakcsv]')
    assert data.decode('utf-8-sig').count('\n') >= 5
    no_errors(page)
    page.context.close()


def check_photo_set(browser):
    """Photos: every one saved (and really readable back), whole picture kept, PowerPoint in the
    company layout (4 per slide, descriptions column, page x of y) and a zip of the photo files."""
    page = open_app(browser, 'photo')
    photo_set(page)
    ps = page.evaluate('() => __gas.S.visits[0].photos.map(p => [p.saved, p.w, p.h, p.tag, p.note])')
    assert all(p[0] for p in ps) and len(ps) == 5, ps
    assert ps[1][1] < ps[1][2], 'portrait photo should stay portrait (nothing cropped or turned)'
    assert ps[0][3:] == ['End of excavation', 'Groundwater seepage at 1.2 m'], ps[0]
    name, data = download(page, '[data-a=phpptx]')
    assert name == 'BSL-90 Photographs ' + page.evaluate('() => __gas.S.visits[0].date.split("-").reverse().join(".")') + '.pptx', name
    z = zipfile.ZipFile(io.BytesIO(data))
    for n in z.namelist():
        if n.endswith('.xml') or n.endswith('.rels'):
            ET.fromstring(z.read(n))
    slides = sorted(n for n in z.namelist() if re.fullmatch(r'ppt/slides/slide\d+\.xml', n))
    assert len(slides) == 2, slides
    s1 = z.read('ppt/slides/slide1.xml').decode()
    assert s1.count('<p:pic>') == 4 and 'Page 1 of 2' in s1 and 'TP02 – End of excavation' in s1, 'slide 1 layout'
    assert len([n for n in z.namelist() if n.startswith('ppt/media/')]) == 5
    name, data = download(page, '[data-a=phzip]')
    names = zipfile.ZipFile(io.BytesIO(data)).namelist()
    assert len(names) == 5 and names[0].startswith('01 TP02'), names
    # the photos are still there after the app is closed and opened again
    page.reload(); page.wait_for_selector('main h1')
    page.click('.top .brand'); page.click('[data-a=openvisit]'); page.wait_for_timeout(800)
    assert page.evaluate("() => [...document.querySelectorAll('img[data-ph]')].filter(i => i.naturalWidth > 0).length") == 5
    no_errors(page)
    page.context.close()


def check_storage_safety(browser):
    """Saved data is never silently lost: two tabs, damaged data, saving blocked, space running low,
    and the app being closed in the middle of a save."""
    key = {'gas': 'bhmon.gas.v1', 'gw': 'bhmon.dips.v1'}
    # two tabs of the GW app open at once, each logging a different hole of the same round
    ctx = browser.new_context(viewport={'width': 412, 'height': 915})
    p1 = ctx.new_page(); p1.goto(APPS['gw']); p1.wait_for_selector('main h1')
    add_site(p1, 'Tabs', 'WS', '01', 3)
    p1.click('.top .brand'); p1.click('[data-a=newdips]'); p1.click('.dlg .btn.pri'); p1.wait_for_timeout(500)
    p2 = ctx.new_page(); p2.goto(APPS['gw']); p2.wait_for_selector('main h1')
    p1.click('.hc:has-text("WS01")'); type_in(p1, '1', True); type_in(p1, '2', True); p1.wait_for_timeout(600)
    if not p2.locator('.hc').count():
        p2.click('[data-a=openvisit]')
    p2.click('.hc:has-text("WS02")'); type_in(p2, '3', True); type_in(p2, '4', True); p2.wait_for_timeout(600)
    p3 = ctx.new_page(); p3.goto(APPS['gw']); p3.wait_for_selector('main h1')
    kept = p3.evaluate("() => Object.values(__gas.S.visits[0].holes).filter(h => h.saved).length")
    assert kept == 2, f'two tabs: {kept} of 2 holes kept'
    ctx.close()
    for which in ('gas', 'gw'):
        # data from version 1.x that can't be read: warning shown and a copy kept, not overwritten
        ctx = browser.new_context()
        ctx.add_init_script("if(!sessionStorage.getItem('d')){sessionStorage.setItem('d',1);"
                            f"localStorage.setItem('{key[which]}','{{broken')}}")
        page = ctx.new_page(); page.goto(APPS[which]); page.wait_for_selector('main h1'); page.wait_for_timeout(300)
        assert page.inner_text('#banner').strip(), 'no warning for damaged data'
        assert any('damaged' in k for k in page.evaluate('() => Object.keys(localStorage)')), 'damaged copy not kept'
        ctx.close()
        # the phone refuses to save: a clear NOT SAVING warning
        page = open_app(browser, which)
        page.evaluate("() => { IDBObjectStore.prototype.put = function () { throw new DOMException('full', 'QuotaExceededError'); }; }")
        add_site(page, 'Full', 'WS', '01', 3); page.wait_for_timeout(600)
        assert 'NOT SAVING' in page.inner_text('#banner').upper(), 'no warning when saving fails'
        page.context.close()
        # space running low: early warning with what to do
        ctx = browser.new_context()
        ctx.add_init_script("navigator.storage.estimate = async () => ({ usage: 850e6, quota: 1000e6 });")
        page = ctx.new_page(); page.goto(APPS[which]); page.wait_for_selector('main h1'); page.wait_for_timeout(300)
        assert '85% full' in page.inner_text('#banner'), page.inner_text('#banner')
        ctx.close()
    # closed in the middle of a save: the instant safety copy brings the work back
    ctx = browser.new_context()
    page = ctx.new_page(); page.goto(APPS['gw']); page.wait_for_selector('main h1')
    add_site(page, 'Crash', 'WS', '01', 3)
    page.click('.top .brand'); page.click('[data-a=newdips]'); page.click('.dlg .btn.pri'); page.wait_for_timeout(500)
    page.evaluate("() => { IDBObjectStore.prototype.put = function () { throw new Error('app closed mid-save'); }; }")
    page.click('.hc:has-text("WS01")'); type_in(page, '7.25', True); type_in(page, '9', True); page.wait_for_timeout(500)
    page.goto(APPS['gw']); page.wait_for_selector('main h1'); page.wait_for_timeout(300)
    got = page.evaluate("() => { const r = Object.values(__gas.S.visits[0].holes)[0]; return r && r.gw; }")
    assert got == '7.25', f'work typed before a failed save was lost: {got}'
    page.wait_for_timeout(500)
    page.goto(APPS['gw']); page.wait_for_selector('main h1')
    assert page.evaluate("() => __gas.store.saved.size") >= 2, 'recovered work was not written back to storage'
    ctx.close()


def seed_years(page, rounds, holes=20):
    """Fill the app with `rounds` rounds of `holes` holes each, spread over the past 3 years."""
    return page.evaluate("""([n, h]) => {
      const S = __gas.S, gas = !!__gas.buildCmr, holes = [];
      for (let i = 1; i <= h; i++) holes.push({ id: 'h' + i, name: 'WS' + String(i).padStart(2, '0'), rzTop: '1', rzBase: '4', aod: '50.' + i });
      S.sites.push({ id: 'big', name: 'Big Site', ref: 'J1', holes, updated: Date.now() });
      for (let k = 0; k < n; k++) {
        const d = new Date(Date.now() - (k * 3 * 864e5)), date = d.toISOString().slice(0, 10);
        const v = { id: 'old' + k, siteId: 'big', type: gas ? 'gas' : 'dips', date, operator: 'RM', holes: {}, hnotes: {}, created: +d, updated: +d };
        for (const b of holes) v.holes[b.id] = gas
          ? { notes: 'Cover OK, tap closed', cond: { cover: 'OK', tap: 'OK' }, dips: { gw: '2.' + k % 9, base: '4.1' }, flow: { dp: '12' },
              run: { kind: 'gas', state: 'done', startAt: +d, endAt: +d + 180e3, interval: 30, r: Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => [i, { t: i * 30, v: { ch4: '0.1', co2: '2.' + i, o2: '19.' + i, co: '0', h2s: '0', ch4lel: '2' } }])) } }
          : { saved: 1, gw: '2.' + k % 9, base: '4.1', at: +d };
        S.visits.push(v);
      }
      __gas.saveNow(true);
      return JSON.stringify(S).length;
    }""", [rounds, holes])


def check_years_of_data(browser):
    """Three years of heavy use (one round every 3 days, 20 holes each) stays fast and safe."""
    for which in ('gas', 'gw'):
        page = open_app(browser, which)
        size = seed_years(page, 365)
        page.wait_for_timeout(3000)
        page.reload()
        page.wait_for_selector('main h1')
        load_ms = page.evaluate('() => performance.now()')
        n = page.evaluate('() => __gas.S.visits.length')
        assert n == 365, f'{which}: {n} of 365 rounds after reload'
        mirror = page.evaluate(f"() => (localStorage.getItem('{('bhmon.gas.v1' if which == 'gas' else 'bhmon.dips.v1')}.recent') || '').length")
        assert mirror < 1.5e6, f'{which}: safety copy too big ({mirror} bytes)'
        # saving one change with 3 years of data on the phone
        ms = page.evaluate("""async () => { const v = __gas.S.visits[0]; v.notes = 'edit'; v.updated = Date.now();
            const t = performance.now(); __gas.saveNow(); await new Promise(r => setTimeout(r, 0)); return performance.now() - t; }""")
        assert load_ms < 8000 and ms < 400, f'{which}: slow with 3 years of data (load {load_ms:.0f} ms, save {ms:.0f} ms)'
        print(f'      {which}: {size / 1e6:.1f} MB of data, opens in {load_ms:.0f} ms, a save takes {ms:.0f} ms')
        no_errors(page)
        page.context.close()


def check_clear_old_rounds(browser):
    """Settings → Storage → clear old rounds: backs them up to a file first, and they restore from it."""
    for which in ('gas', 'gw'):
        page = open_app(browser, which)
        seed_years(page, 200, 3)  # ~600 days: rounds older than 12 months exist
        page.wait_for_timeout(800)
        page.reload(); page.wait_for_selector('main h1')
        old = page.evaluate("() => { const c = new Date(); c.setMonth(c.getMonth() - 12); const d = c.toISOString().slice(0, 10);"
                            " return __gas.S.visits.filter(v => v.date < d).length; }")
        assert old > 0
        page.click('[data-a=nav][data-v=settings]')
        name, data = download(page, '[data-a=archive]')
        assert len(json.loads(data)['visits']) == old, 'backup file does not hold every old round'
        page.click('.dlg .btn.warn'); page.wait_for_timeout(800)
        page.reload(); page.wait_for_selector('main h1')
        left = page.evaluate('() => __gas.S.visits.length')
        assert left == 200 - old, f'{which}: {left} rounds left, expected {200 - old}'
        to_export(page)
        page.set_input_files('#imp', files=[{'name': name, 'mimeType': 'application/json', 'buffer': data}])
        page.wait_for_timeout(800)
        assert page.evaluate('() => __gas.S.visits.length') == 200, 'old rounds did not restore from the backup file'
        no_errors(page)
        page.context.close()


def check_backups(browser):
    """Restoring an old combined Borehole Monitor backup: each app takes only its own rounds."""
    expect = {'gas': (['Gas Site', 'Empty Site'], ['v1']), 'gw': (['Dips Site', 'Empty Site'], ['v2', 'v3'])}
    for which, (sites, rounds) in expect.items():
        page = open_app(browser, which)
        to_export(page)
        page.set_input_files('#imp', str(FIX / 'old-combined-backup.json'))
        page.wait_for_timeout(300)
        got = page.evaluate('() => [__gas.S.sites.map(s => s.name), __gas.S.visits.map(v => v.id)]')
        assert got == [sites, rounds], (which, got)
        name, data = download(page, '[data-a=ex][data-k=json]')
        b = json.loads(data)
        assert b['app'] == ('gas' if which == 'gas' else 'gw') + '-monitoring' and len(b['visits']) == len(rounds)
        # and the backup restores into a fresh copy of the app
        fresh = open_app(browser, which)
        to_export(fresh)
        fresh.set_input_files('#imp', files=[{'name': 'backup.json', 'mimeType': 'application/json', 'buffer': data}])
        fresh.wait_for_timeout(300)
        assert fresh.evaluate('() => __gas.S.visits.length') == len(rounds)
        no_errors(page); no_errors(fresh)
        page.context.close(); fresh.context.close()


def check_old_app_data(browser):
    """First start on a phone that had Borehole Monitor brings over this app's rounds."""
    old = (FIX / 'old-combined-backup.json').read_text()
    for which, n in (('gas', 1), ('gw', 2)):
        ctx = browser.new_context()
        ctx.add_init_script("if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);localStorage.clear();"
                            "localStorage.setItem('bhmon.v1'," + json.dumps(old) + ")}")
        page = ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        page.goto(APPS[which]); page.wait_for_timeout(500)
        assert page.evaluate('() => __gas.S.visits.length') == n
        assert page.evaluate("() => !!localStorage.getItem('bhmon.v1')"), 'old data must be left in place'
        assert not errs, errs
        ctx.close()


def check_random_taps(browser):
    """Hundreds of random taps, keys, back presses and reloads: the app must never throw an error."""
    for which in ('gas', 'gw', 'soak', 'photo'):
        for seed in (1, 2):
            random.seed(seed)
            page = open_app(browser, which, clock=True)
            add_site(page, 'Monkey', {'soak': 'SA', 'photo': 'TP'}.get(which, 'WS'), '01', 3)
            for _ in range(250):
                r = random.random()
                if r < 0.06:
                    page.clock.run_for(random.choice([5000, 31000, 65000]))
                elif r < 0.09:
                    page.go_back(); page.wait_for_timeout(30)
                    if not page.url.startswith('file:'):
                        page.goto(APPS[which])
                elif r < 0.12:
                    page.keyboard.press(random.choice(['Enter', 'Escape', 'Backspace', '1', '.', 'Tab']))
                elif r < 0.14:
                    page.reload(); page.wait_for_timeout(80)
                else:
                    els = [e for e in page.query_selector_all(
                        '[data-a]:not([disabled]), .hp [data-h], .dlg .row .btn, input:not([type=file]):not([type=date]), textarea')
                        if e.is_visible()]
                    if not els:
                        continue
                    e = random.choice(els)
                    try:
                        if e.evaluate('e => e.tagName') in ('INPUT', 'TEXTAREA'):
                            e.fill(random.choice(['1.5', 'BH9', 'x"&<', '', '12.25', 'note, with comma']))
                        elif e.get_attribute('data-a') not in ('ex', 'xlsx'):
                            e.click(timeout=1500)
                    except Exception:
                        pass
                page.wait_for_timeout(10)
            if which == 'gas':
                page.evaluate("() => { for (const v of __gas.S.visits) if (!v.deleted) __gas.buildCmr(v); }")
            no_errors(page)
            page.context.close()


CHECKS = [check_build, check_gas_round, check_gw_round, check_soak_test, check_photo_set, check_screen_sizes, check_pc_keyboard, check_storage_safety,
          check_years_of_data, check_clear_old_rounds, check_backups, check_old_app_data, check_random_taps]


def main():
    only = sys.argv[1:]  # e.g. python3 tests/run_tests.py check_gw_round
    build.build()
    APPS['gas'] = (ROOT / 'site' / 'gas' / 'index.html').as_uri()
    APPS['gw'] = (ROOT / 'site' / 'gw' / 'index.html').as_uri()
    APPS['soak'] = (ROOT / 'site' / 'soak' / 'index.html').as_uri()
    APPS['photo'] = (ROOT / 'site' / 'photo' / 'index.html').as_uri()
    failed = 0
    with sync_playwright() as p:
        try:
            browser = p.chromium.launch(channel='chrome')
        except Exception:
            browser = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for check in [c for c in CHECKS if not only or c.__name__ in only]:
            try:
                check(browser)
                print('PASS', check.__name__)
            except Exception:
                failed += 1
                print('FAIL', check.__name__)
                traceback.print_exc()
        browser.close()
    n = len([c for c in CHECKS if not only or c.__name__ in only])
    print(f'\n{n - failed} of {n} checks passed')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
