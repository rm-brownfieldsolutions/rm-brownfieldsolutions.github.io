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


def settle(page):
    """Wait for screen slides and pop-up animations to finish (the glow that loops forever is left alone)."""
    page.evaluate("""() => Promise.all(document.getAnimations()
        .filter(a => a.effect && a.effect.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})))""")


def fits(page, where, problems):
    settle(page)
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
    # TP01: readings at 1:00 and 2:00 make 3 the same in a row (0:30, 1:00, 2:00): steady
    for _ in range(2):
        page.clock.run_for(61000 if _ else 30500); page.click('[data-a=rnc]')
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
          ['', 'hh:mm', 'WS02', '', '', '', 'NGW', 'NGW', '5', '']]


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
    assert st == {'flow': 'done', 'fa': 'flow 0', 'gas': 'done', 'n': 4, 'dp': '35', 'gw': '2.5', 'base': '6'}, st
    # gas readings follow TP01: 0:00 (ambient), 0:30, 1:00, then every minute; 3 the same in a row = steady
    ts = page.evaluate("() => Object.values(__gas.S.visits[0].holes[__gas.S.sites[0].holes[0].id].run.r).map(x => x.t).sort((a, b) => a - b)")
    assert ts == [0, 30, 60, 120], ts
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


def check_gas_ambient(browser):
    """Site ambient air at the start and end of a round (TP01): single readings with a time, an amber tag
    when outside normal, a reminder when every hole is done, and a block on the CMR 21 Summary sheet."""
    page = open_app(browser, 'gas', clock=True)
    add_site(page, 'Amb Site', 'BH', '01', 3)
    page.click('.top .brand'); page.click('button:has-text("Start gas round")'); page.click('.dlg .btn.pri')
    page.click('[data-a=ambtake][data-k=start]')
    # a new reading opens filled in with clean air, without popping the keyboard up; values go in by keypad
    assert page.input_value('.dlg [data-m=g_o2]') == '20.9' and page.input_value('.dlg [data-m=g_co2]') == '0', 'clean-air prefill'
    assert 'Filled in with normal clean air' in page.inner_text('.dlg')
    assert page.evaluate("() => !document.activeElement.closest('.dlg')"), 'no keyboard on open'
    assert page.locator('.dlg [data-am=atm].on').count() == 1, 'pressure (blank) is chosen first'
    for ch in '1012': page.click(f'.dlg [data-ak="{ch}"]')
    page.click('.dlg [data-am=g_co2]')
    for ch in '0.1': page.click(f'.dlg [data-ak="{ch}"]')
    assert page.inner_text('.dlg [data-am=g_co2] .tv') == '0.1'
    page.fill('.dlg [data-m=time]', '08:05'); page.click('.dlg .btn.pri')
    amb = page.evaluate('() => __gas.S.visits[0].amb.start')
    assert amb['vals'] == {'ch4': '0', 'ch4lel': '0', 'co2': '0.1', 'o2': '20.9', 'co': '0', 'h2s': '0', 'pid': '0'} and amb['atm'] == '1012', amb
    assert 'outside normal' not in page.inner_text('main')
    page.click('[data-a=ambtake][data-k=end]')
    assert page.input_value('.dlg [data-m=atm]') == '1012', 'finish takes the latest pressure on the round'
    page.click('.dlg [data-am=g_o2]')
    for ch in '19.5': page.click(f'.dlg [data-ak="{ch}"]')
    page.click('.dlg .btn.pri')
    assert page.locator('.tag:has-text("outside normal")').count() == 1, 'low O2 should be tagged'
    # every hole done (here: not monitored) and no finish reading: the round screen reminds
    page.evaluate("""() => { const v = __gas.S.visits[0]; delete v.amb.end;
        __gas.S.sites[0].holes.forEach(b => { v.holes[b.id] = Object.assign(v.holes[b.id] || {}, { notMon: { reason: 'Flooded' } }); }); }""")
    page.evaluate("() => { document.querySelector('.top .brand').click(); }")
    page.click('.li:has-text("Amb Site") >> nth=-1')
    assert 'take the finish ambient reading' in page.inner_text('body'), 'finish reminder'
    page.evaluate("() => { const v = __gas.S.visits[0]; v.amb.end = { at: v.amb.start.at + 3 * 3600e3, vals: { o2: '20.8' }, atm: '1010' }; __gas.saveNow(true); }")
    page.click('.top .brand'); page.click('[data-a=nav][data-v=export]')
    name, data = download(page, '[data-a=xlsx]')
    sm = zipfile.ZipFile(io.BytesIO(data)).read('xl/worksheets/sheet1.xml').decode()
    # the start ambient is the first row of the table (3), the holes follow (4-6), the finish is last (7)
    cell = lambda ref: re.search(rf'<c r="{ref}"[^>]*?(?:/>|>(.*?)</c>)', sm).group(1) or ''
    assert 'Ambient (start)' in cell('C3') and 'BH01' in cell('C4') and 'Ambient (finish)' in cell('C7'), sm[:300]
    assert '<v>1012</v>' in cell('F3') and '<v>1010</v>' in cell('F7'), 'pressures in the ambient rows'
    assert abs(float(re.search(r'<v>([^<]+)</v>', cell('B3')).group(1)) - (8 * 60 + 5) / 1440) < 1e-9, 'start time 08:05'
    # a single reading: in the Steady columns (O2 steady = Q), Peak left blank
    assert '<v>20.9</v>' in cell('Q3') and '<v>20.8</v>' in cell('Q7') and '<v>' not in cell('P3'), 'O2 in the steady column'
    assert '<v>0.1</v>' in cell('O3'), 'CO2 steady'
    assert "INDIRECT(&quot;'&quot;&amp;$C4&amp;&quot;'!" in sm, 'hole rows still read their own sheets'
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


def check_feedback(browser):
    """Settings → Report a problem / Leave a review write an email with the app, version and phone details."""
    import urllib.parse
    for app in ('gas', 'gw', 'soak', 'photo'):
        page = open_app(browser, app)
        page.click('[data-a=nav][data-v=settings]')
        page.click('[data-a=fbprob]')
        page.click('.dlg .btn.pri')  # nothing written: not sent
        assert page.evaluate('() => window.__lastMail') is None, 'empty report should not send'
        page.click('[data-a=fbprob]')
        page.fill('.dlg [data-m=what]', 'Export did nothing')
        page.click('.dlg [data-mc=impact][data-v="Can\'t work"]')
        page.click('.dlg .btn.pri')
        mail = urllib.parse.unquote(page.evaluate('() => window.__lastMail'))
        assert mail.startswith('mailto:') and '(urgent)' in mail and 'Export did nothing' in mail, mail[:200]
        assert 'v' + build.version() in mail and 'Phone / browser:' in mail, mail[:300]
        page.click('[data-a=fbrev]')
        page.click('.dlg [data-mc=stars][data-v="★★★★★"]')
        page.fill('.dlg [data-m=better]', 'Dark mode')
        page.click('.dlg .btn.pri')
        mail = urllib.parse.unquote(page.evaluate('() => window.__lastMail'))
        assert '5 of 5' in mail and 'Dark mode' in mail, mail[:200]
        no_errors(page)
        page.context.close()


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
    assert st == ['flow 0', '35', 4, '2.5', '6'], st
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


def check_soak_schedule(browser):
    """TP04 in the soak app: the next reading on the schedule, missed readings, notes stamped with the time,
    a warning when finishing before 2 hours, and a pit measured at top and bottom (sloping sides), where the
    app and the Excel formulas must both agree with the maths done by hand here."""
    page = open_app(browser, 'soak', clock=True)
    add_site(page, 'Sched', 'TP', '01', 3)
    page.click('.top .brand'); page.click('[data-a=newsoak]'); page.click('.dlg .btn.pri')
    page.fill('#sd-L', '2.0'); page.fill('#sd-Lb', '1.6'); page.fill('#sd-W', '0.8'); page.fill('#sd-Wb', '0.6')
    page.fill('#sd-base', '2.0'); page.wait_for_timeout(800)
    page.click('[data-a=sstart]')
    nxt = lambda: page.inner_text('[data-tick=soaknext]')
    assert 'due now (0:00)' in nxt(), nxt()
    keys(page, '0.4'); next_key(page)
    page.wait_for_timeout(700)
    assert 'Next reading at 0:30' in nxt(), nxt()
    page.clock.run_for(95000); page.wait_for_timeout(700)
    assert 'missed 2: 0:30, 1:00' in nxt(), nxt()
    page.click('[data-a=snote][data-v="Wall collapse"]')
    notes = page.evaluate('() => __gas.S.visits[0].fills[0].notes')
    assert re.match(r'1:3\d Wall collapse', notes), notes
    page.fill('#sv-' + page.evaluate('() => __gas.S.visits[0].fills[0].id'), '900')
    # finishing early (under 2 h, not past 25% full) asks first
    page.click('[data-a=sfinish]'); page.wait_for_selector('.dlg')
    assert 'before 2 hours' in page.inner_text('.dlg')
    page.click('.dlg button:has-text("Keep going")')
    assert not page.evaluate('() => __gas.S.visits[0].fills[0].end'), 'should still be running'
    for m, d in [(5, '0.75'), (7, '0.85'), (40, '1.50'), (52, '1.70')]:
        page.evaluate(f"() => {{ const f = __gas.S.visits[0].fills[0]; f.r.push({{ t: {m * 60}, d: '{d}', at: Date.now() }}); }}")
    page.click('[data-a=sfinish]')
    # the sloping pit by hand: size at depth z is top + (bottom - top) * z / 2.0
    Lz = lambda z: 2.0 + (1.6 - 2.0) * z / 2.0
    Wz = lambda z: 0.8 + (0.6 - 0.8) * z / 2.0
    d75, d50, d25 = 0.8, 1.2, 1.6
    V = (d25 - d75) / 6 * (Lz(d75) * Wz(d75) + 4 * Lz(d50) * Wz(d50) + Lz(d25) * Wz(d25))
    a50 = 1.6 * 0.6 + (Lz(d50) + 1.6) * 0.8 + (Wz(d50) + 0.6) * 0.8
    t75 = 5 + (0.8 - 0.75) * 2 / 0.1; t25 = 40 + (1.6 - 1.5) * 12 / 0.2
    f_hand = V / (a50 * (t25 - t75) * 60)
    f_app = page.evaluate('() => bre365(__gas.S.visits[0].dims, __gas.S.visits[0].fills[0]).f')
    assert abs(f_app - f_hand) / f_hand < 1e-6, f'app f {f_app} vs by hand {f_hand}'
    page.click('[data-a=nav][data-v=export]')
    name, data = download(page, '[data-a=soakxlsx]')
    t1 = zipfile.ZipFile(io.BytesIO(data)).read('xl/worksheets/sheet2.xml').decode()
    assert '<f>(E15-E13)/6*(H12*I12+4*H13*I13+H14*I14)*B16</f>' in t1, 'V should use the sizes at each level'
    fx = float(re.search(r'<c r="E21"[^>]*><f>[^<]*</f><v>([^<]+)</v>', t1).group(1))
    assert abs(fx - f_hand) / f_hand < 1e-6, f'Excel f {fx} vs by hand {f_hand}'
    no_errors(page)
    page.context.close()


def check_soak_readings(browser):
    """Soak keypad guards: a depth below the pit base is refused, water rising asks first, Undo last
    takes off the last reading only after a yes, and the porosity buttons fill in the porosity."""
    page = open_app(browser, 'soak', clock=True)
    add_site(page, 'Guards', 'TP', '01', 3)
    page.click('.top .brand'); page.click('[data-a=newsoak]'); page.click('.dlg .btn.pri')
    page.fill('#sd-L', '1.5'); page.fill('#sd-W', '0.5'); page.fill('#sd-base', '2.0'); page.wait_for_timeout(800)
    page.click('[data-a=spor][data-v="0.3"]')  # the stone-fill option
    count = lambda: page.evaluate('() => __gas.S.visits[0].fills[0].r.length')
    assert page.evaluate('() => __gas.S.visits[0].dims.por') == '0.3', 'porosity button'
    page.click('[data-a=sstart]')
    keys(page, '0.4'); next_key(page)
    page.clock.run_for(60000)
    keys(page, '2.5'); next_key(page)
    assert count() == 1, 'a reading below the base should be refused'
    page.click('.kp [data-k=clr]'); keys(page, '0.3'); next_key(page)
    page.wait_for_selector('.dlg'); page.click('.dlg button:has-text("Fix it")')
    assert count() == 1, '"Fix it" should not save'
    page.click('.kp [data-k=clr]'); keys(page, '0.3'); next_key(page)
    page.wait_for_selector('.dlg'); page.click('.dlg button:has-text("Save anyway")'); page.wait_for_timeout(200)
    assert count() == 2, '"Save anyway" should save'
    assert 60 <= page.evaluate('() => __gas.S.visits[0].fills[0].r[1].t') < 75, 'time is taken when Save is tapped'
    page.click('[data-a=sundo]'); page.click('.dlg button:has-text("Keep it")')
    assert count() == 2
    page.click('[data-a=sundo]'); page.click('.dlg button:has-text("Remove")'); page.wait_for_timeout(200)
    assert count() == 1, 'undo should remove the last reading'
    assert page.locator('.sbar').count() == 1, 'drained bar should show'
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
    assert s1.count('<p:pic>') == 5 and 'Page 1 of 2' in s1 and 'TP02 – End of excavation' in s1, 'slide 1: 4 photos + logo'
    for label in ('Photo Descriptions', 'CLIENT', 'JOB NO.', 'JOB NAME', 'PHOTOBOARD TITLE', 'BSL-90'):
        assert label in s1, 'company photoboard layout: missing ' + label
    assert len([n for n in z.namelist() if n.startswith('ppt/media/')]) == 6, 'five photos and the logo'
    name, data = download(page, '[data-a=phzip]')
    names = zipfile.ZipFile(io.BytesIO(data)).namelist()
    assert len(names) == 5 and names[0].startswith('01 TP02'), names
    # the photos are still there after the app is closed and opened again
    page.reload(); page.wait_for_selector('main h1')
    page.click('.top .brand'); page.click('[data-a=openvisit]'); page.wait_for_timeout(800)
    assert page.evaluate("() => [...document.querySelectorAll('img[data-ph]')].filter(i => i.naturalWidth > 0).length") == 5
    # both files made: the set shows as exported; change a description and it shows as changed
    page.click('.top .brand')
    assert page.locator('.li .tag:has-text("exported")').count() == 1, 'set should show as exported'
    page.evaluate("() => { const v = __gas.S.visits[0]; v.photos[0].note = 'changed'; }")
    page.click('[data-a=openvisit]'); page.click('.top .brand')
    assert page.locator('.li .tag:has-text("changed since export")').count() == 1, 'set should show as changed'
    no_errors(page)
    page.context.close()


def check_photo_clear_exported(browser):
    """Settings → Free up space deletes only sets that are fully exported and over 30 days old, photo files included."""
    page = open_app(browser, 'photo')
    photo_set(page)
    download(page, '[data-a=phpptx]'); download(page, '[data-a=phzip]')
    page.evaluate("() => { const v = __gas.S.visits[0]; v.date = '2025-01-10'; __gas.saveNow(true); }")
    page.click('.top .brand'); page.click('[data-a=nav][data-v=settings]')
    page.click('[data-a=phclearold]'); page.click('.dlg .btn.warn'); page.wait_for_timeout(800)
    assert page.evaluate('() => __gas.S.visits.length') == 0, 'old exported set should be gone'
    left = page.evaluate("""() => new Promise(res => { const r = indexedDB.open('bsl.photo.v1.photos');
        r.onsuccess = () => { const db = r.result, n = db.objectStoreNames[0];
          const c = db.transaction(n).objectStore(n).count(); c.onsuccess = () => res(c.result); }; })""")
    assert left == 0, f'{left} photo files left behind'
    no_errors(page)
    page.context.close()


def check_photo_grouping(browser):
    """Photoboard order: general photos together first, then each hole on its own page(s)."""
    page = open_app(browser, 'photo')
    add_site(page, 'Mixed', 'TP', '01', 3); page.click('.top .brand')
    page.click('[data-a=newphotos]'); page.click('.dlg .btn.pri')
    plan = [('TP02', 'Arisings'), ('None / general', 'Working'), ('TP01', 'End of excavation'), ('TP02', 'Reinstatement'),
            ('None / general', 'Site overview'), ('TP01', 'Base of pit'), ('TP01', 'Arisings'), ('TP01', 'Samples'),
            ('TP01', 'Reinstatement')]
    for i, (h, t) in enumerate(plan):
        page.set_input_files('input[data-photo=cam]', str(FIX / f'photo{i % 5 + 1}.jpg')); page.wait_for_selector('.dlg', timeout=15000)
        page.click(f'.dlg [data-mc=hole] >> text="{h}"'); page.click(f'.dlg [data-mc=tag][data-v="{t}"]'); page.click('.dlg .btn.pri')
        page.wait_for_timeout(150)
    page.click('[data-a=nav][data-v=export]')
    _, data = download(page, '[data-a=phpptx]')
    z = zipfile.ZipFile(io.BytesIO(data))
    got = []
    for n in range(1, 5):
        x = z.read(f'ppt/slides/slide{n}.xml').decode()
        got.append([int(m) for m in re.findall(r'<a:t>(\d+): </a:t>', x)])
    assert got == [[1, 2], [3, 4, 5, 6], [7], [8, 9]], f'pages should be General | TP01 | TP01 cont. | TP02, got {got}'
    assert 'ppt/slides/slide5.xml' not in z.namelist()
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


def learn_settle(page):
    """Wait for any screen slide (View Transition) to finish, so the screen on show is the real one."""
    page.wait_for_function("() => !document.documentElement.classList.contains('vt')")


def learn_answer(page, right=True):
    """Answer the question on screen in BSL Learn by tapping, the way a person would (right or deliberately wrong)."""
    learn_settle(page)
    q = page.evaluate("""() => { const L = __learn.L, q = L.queue[L.i].q, a = L.ans;
        return { type: q.type, answer: q.answer, n: (q.steps || q.pairs || q.options || q.lines || (q.table && q.table.rows) || []).length,
                 ok: q.options && q.options.map(o => !!o.ok), bad: q.lines && q.lines.map(l => !!l.bad) }; }""")
    t = q['type']
    if t == 'teach':
        page.click('footer.act [data-a=next]'); learn_settle(page); return
    if t == 'choice':
        want = q['answer'] if right else (q['answer'] + 1) % q['n']
        page.click(f'.opt[data-v="{want}"]')
    elif t == 'step':
        want = q['ok'].index(True) if right else q['ok'].index(False)
        page.click(f'.opt[data-v="{want}"]')
    elif t == 'tf':
        page.click(f'.opt[data-v="{str(q["answer"] == right).lower()}"]')
    elif t == 'number':
        page.fill('[data-in=val]', str(q['answer'] if right else q['answer'] + 99))
    elif t == 'row':
        want = q['answer'][0] if isinstance(q['answer'], list) else q['answer']
        page.click(f'.sheet tr[data-v="{want if right else (want + 1) % q["n"]}"]')
    elif t == 'spot':
        for i, bad in enumerate(q['bad']):
            if bad == right or (not right and i == 0 and not bad):
                page.click(f'.line[data-v="{i}"]')
        if not right and all(q['bad']):
            pass
    elif t == 'order':
        order = list(range(q['n'])) if right else list(range(q['n']))[::-1]
        for i in order:  # the pool shrinks as tiles move up, so always tap by step number
            k = page.evaluate(f"() => __learn.L.ans.pool.findIndex(o => o.i === {i})")
            page.click(f'.pool .tile[data-k="{k}"]')
    elif t == 'match':
        if not right:
            page.click('.match [data-side=left][data-v="0"]'); page.click('.match [data-side=right][data-v="1"]')
        for i in range(q['n']):
            page.click(f'.match [data-side=left][data-v="{i}"]'); page.click(f'.match [data-side=right][data-v="{i}"]')
    if t != 'match':
        page.click('footer.act [data-a=check]')
    page.wait_for_selector('footer.act.good' if right else 'footer.act.bad')
    page.click('footer.act [data-a=next], footer.act [data-a=retry]')
    learn_settle(page)


def open_learn(browser, w=412, h=915, mobile=True, scheme='light'):
    ctx = browser.new_context(viewport={'width': w, 'height': h}, is_mobile=mobile, has_touch=mobile, color_scheme=scheme)
    page = ctx.new_page(); page.errors = []
    page.on('pageerror', lambda e: page.errors.append(str(e)))
    page.goto((ROOT / 'site' / 'learn' / 'index.html').as_uri())
    page.wait_for_selector('.course')
    tap = page.click  # every tap waits for the screen slide it starts to finish, as a person's eye would

    def click(*a, **k):
        tap(*a, **k); learn_settle(page)
    page.click = click
    return page


LEARN_DATA = """() => { const out = [], ids = new Set(), T = ['teach', 'choice', 'tf', 'order', 'number', 'match', 'row', 'spot', 'step'];
    const item = (q, where) => {
      if (!T.includes(q.type)) out.push(where + ' unknown type ' + q.type);
      if (q.type !== 'teach' && !q.q) out.push(where + ' has no question');
      if (q.table && !(q.table.cols && q.table.rows.every(r => r.length === q.table.cols.length))) out.push(where + ' table rows and columns differ');
      if (q.type === 'choice' && !(q.options.length >= 2 && q.answer >= 0 && q.answer < q.options.length)) out.push(where + ' answer out of range');
      if (q.type === 'tf' && typeof q.answer !== 'boolean') out.push(where + ' answer must be true or false');
      if (q.type === 'order' && !(q.steps.length >= 3)) out.push(where + ' needs 3+ steps');
      if (q.type === 'match' && !(q.pairs.length >= 3 && q.pairs.every(p => p.length === 2))) out.push(where + ' needs 3+ pairs');
      if (q.type === 'number' && !(typeof q.answer === 'number' && isFinite(q.answer))) out.push(where + ' answer must be a number');
      if (q.type === 'row' && !(q.table && [].concat(q.answer).every(i => i >= 0 && i < q.table.rows.length))) out.push(where + ' row answer out of range');
      if (q.type === 'spot' && !(q.lines.length >= 3 && q.lines.some(l => l.bad) && q.lines.filter(l => l.bad).every(l => l.why))) out.push(where + ' needs 3+ lines, a wrong one, and a why for each wrong one');
      if (q.type === 'step' && !(q.options.length >= 2 && q.options.filter(o => o.ok).length === 1 && q.options.every(o => o.why))) out.push(where + ' needs one right option and a why on every option');
    };
    for (const c of __learn.COURSES) for (const u of c.units) for (const l of u.lessons) {
      if (ids.has(l.id)) out.push('duplicate lesson id ' + l.id); ids.add(l.id);
      if (!l.items.some(q => q.type !== 'teach')) out.push(l.id + ' has no questions');
      for (const q of l.items) item(q, q.id || l.id);
    }
    return out; }"""


def check_learn(browser):
    """BSL Learn (protocol lessons): unlisted, every lesson's data is sound, and every lesson can be played through.
    A wrong answer comes back at the end of the lesson (or straight away in a scenario) and is saved for 'Practise
    your mistakes'."""
    for f in [ROOT / 'site' / 'index.html', *sorted((ROOT / 'site' / 'guide').glob('*.html'))]:
        assert 'learn/' not in f.read_text(encoding='utf-8'), f'{f.name} links to the unlisted Learn page'
    assert 'noindex' in (ROOT / 'site' / 'learn' / 'index.html').read_text(encoding='utf-8')
    page = open_learn(browser)
    bad = page.evaluate(LEARN_DATA)
    assert not bad, bad
    # first lesson: one deliberate mistake, which comes back at the end and is remembered
    page.click('.course >> nth=0'); page.click('.node.next')
    page.wait_for_selector('main.play')
    first = True
    while page.query_selector('main.play'):
        typ = page.evaluate('() => __learn.L.queue[__learn.L.i].q.type')
        learn_answer(page, right=not (first and typ != 'teach'))
        if typ != 'teach':
            first = False
    page.wait_for_selector('main.end')
    st = page.evaluate('() => ({ done: Object.keys(__learn.P.done), missed: Object.keys(__learn.P.missed).length, xp: __learn.P.xp })')
    assert len(st['done']) == 1 and st['missed'] == 1 and st['xp'] > 0, st
    page.click('main.end .btn.go'); page.click('.top [data-a=home]')
    page.click('[data-a=review]'); page.wait_for_selector('main.play')
    assert page.evaluate('() => __learn.L.queue.length') == 3, 'review: 1 mistake + 2 fresh drill questions'
    while page.query_selector('main.play'):
        learn_answer(page)
    page.wait_for_selector('main.end')
    m = page.evaluate('() => Object.values(__learn.P.missed)')  # right in review: comes back in 3 days, not today
    assert len(m) == 1 and m[0]['b'] == 1 and m[0]['due'] > page.evaluate('() => new Date().toISOString().slice(0, 10)'), m
    page.click('main.end .btn.go')
    assert 'Practise early (1 coming back)' in page.inner_text('main'), 'review not shown as coming back later'
    # a scenario step answered wrong is tried again on the spot, then the story carries on
    page.evaluate("() => __learn.A.start({ dataset: { l: 'tp01-hard' } })")
    learn_answer(page, right=False)
    assert page.evaluate('() => __learn.L.i') == 0 and page.evaluate('() => __learn.L.queue.length') == 4, 'scenario step not retried in place'
    while page.query_selector('main.play'):
        learn_answer(page)
    page.wait_for_selector('main.end'); page.click('main.end .btn.go')
    # every lesson in every course, answered right first time: each must finish (no slides, to keep it quick)
    page.emulate_media(reduced_motion='reduce')
    n = page.evaluate('() => __learn.COURSES.flatMap(c => c.units.flatMap(u => u.lessons)).length')
    for c in range(len(page.evaluate('() => __learn.COURSES.map(c => c.id)'))):
        page.click('.top [data-a=home]') if page.query_selector('.top [data-a=home]') else None
        page.click(f'.course >> nth={c}')
        while page.query_selector('.node.next'):
            page.click('.node.next'); page.wait_for_selector('main.play')
            while page.query_selector('main.play'):
                learn_answer(page)
            page.wait_for_selector('main.end'); page.click('main.end .btn.go'); page.wait_for_selector('main.path')
    done = page.evaluate('() => Object.keys(__learn.P.done).length')
    assert done == n, f'{done} of {n} lessons finished'
    page.reload(); page.wait_for_selector('.course')
    assert page.evaluate('() => Object.keys(__learn.P.done).length') == n, 'progress not kept after reload'
    no_errors(page)
    page.context.close()


def check_learn_drills(browser):
    """The practice drills make new questions every time: thousands of them must all be sound, and the right answer
    must really be right (worked out again here from the numbers on screen). Then a round is played by tapping,
    on a small phone with big text and in dark mode."""
    page = open_learn(browser, scheme='dark')
    bad = page.evaluate("""() => { const out = [];
      for (const d of __learn.DRILLS) for (let n = 0; n < 400; n++) {
        const q = d.make(), where = d.id + ' #' + n;
        if (q.type === 'number' && !(isFinite(q.answer) && q.answer >= 0)) out.push(where + ' bad number ' + q.answer);
        if (q.type === 'choice' && !(q.answer >= 0 && q.answer < q.options.length)) out.push(where + ' bad choice');
        if (q.type === 'spot' && !q.lines.some(l => l.bad)) out.push(where + ' spot with nothing wrong');
        if (d.id === 'steady') { // the answer row must be the 3rd of 3 identical readings, with no earlier 3 in a row
          const r = q.table.rows.map(x => x.slice(1).join()), a = q.answer;
          if (!(r[a] === r[a - 1] && r[a] === r[a - 2])) out.push(where + ' answer row is not steady');
          for (let i = 2; i < a; i++) if (r[i] === r[i - 1] && r[i] === r[i - 2]) out.push(where + ' steady earlier than the answer');
        }
        if (d.id === 'peak' && q.type === 'number') { // recompute from the table
          const col = q.q.includes('CO₂') ? 2 : q.q.includes('O₂') ? 3 : 1, v = q.table.rows.map(x => +x[col]);
          const want = q.q.includes('steady') ? v[v.length - 1] : col === 3 ? Math.min(...v) : Math.max(...v);
          if (Math.abs(want - q.answer) > 0.001) out.push(where + ' peak/steady wrong: ' + q.q + ' ' + q.answer + ' vs ' + want);
        }
        if (d.id === 'vane') {
          const mm = +q.q.match(/\\*\\*(\\d+) mm/)[1], f = { 16: 20, 19: 10, 25: 5 }[mm], r = q.q.match(/readings \\*\\*([^*]+)\\*\\*/)[1].split(', ').map(Number);
          if (Math.abs(r.reduce((a, b) => a + b) / 3 * f - q.answer) > 0.15) out.push(where + ' vane average wrong');
        }
        if (d.id === 'pp' && q.type === 'choice') {
          const k = +q.q.match(/(\\d+) kPa/)[1], lim = [10, 20, 40, 75, 150, 300];
          if (lim.findIndex(l => k < l) !== q.answer) out.push(where + ' strength term wrong');
        }
        if (d.id === 'purge' && q.unit === 'litres') {
          const m = q.q.match(/(\\d+) mm well to \\*\\*([\\d.]+) m bgl\\*\\*, water at \\*\\*([\\d.]+)/), l = { 25: 0.5, 35: 1, 50: 2, 75: 4, 100: 8 }[m[1]];
          if (Math.abs((m[2] - m[3]) * l * 3 - q.answer) > 0.1) out.push(where + ' purge sum wrong');
        }
      }
      return out.slice(0, 10); }""")
    assert not bad, bad
    page.context.close()
    # play a mixed round by tapping, on a small phone with the text much bigger than normal
    page = open_learn(browser, w=320, h=600)
    page.add_style_tag(content='body { font-size: 23px !important; }')
    page.click('[data-a=drill][data-d=mix]'); page.wait_for_selector('main.play')
    while page.query_selector('main.play'):
        wide = page.evaluate('() => document.documentElement.scrollWidth')
        assert wide <= 320, f'question wider than the phone: {wide}px'
        learn_answer(page)
    page.wait_for_selector('main.end')
    assert page.evaluate('() => __learn.P.drills.mix') == 8, 'drill best score not saved'
    wide = page.evaluate('() => document.documentElement.scrollWidth')
    assert wide <= 320, f'page wider than the phone: {wide}px'
    no_errors(page)
    page.context.close()


def check_learn_play(browser):
    """The two games. Quick-fire: answer by keys, buttons and by dragging the card; the clock ends it and the best
    score is kept. Live gas meter: hundreds of simulated runs must be sound (steady really is the 3rd identical
    reading, water only shows when it should, never-settles runs reach 10:00), then five runs are played by tapping
    the right call at the right moment, on a small phone with big text and reduced motion."""
    page = open_learn(browser, scheme='dark')
    page.click('[data-a=quick]'); page.wait_for_selector('.qcard')
    for i in range(6):
        a = page.evaluate('() => __learn.play.Q.card.answer')
        say = a if i != 1 else not a
        if i < 3: page.keyboard.press('ArrowRight' if say else 'ArrowLeft')
        else: page.click('[data-a=qyes]' if say else '[data-a=qno]')
        page.wait_for_function(f'() => __learn.play.Q.k > {i + 1}')
    q = page.evaluate('() => ({ r: __learn.play.Q.right, w: __learn.play.Q.wrong, s: __learn.play.Q.score })')
    assert q['r'] == 5 and q['w'] == 1, q
    assert q['s'] == 10 + 10 + 10 + 10 + 20, f'combo scoring off: {q}'  # the 3rd in a row makes it x2
    a = page.evaluate('() => __learn.play.Q.card.answer')
    box = page.locator('.qcard').bounding_box(); x, y = box['x'] + box['width'] / 2, box['y'] + 40
    page.mouse.move(x, y); page.mouse.down(); page.mouse.move(x + (150 if a else -150), y, steps=6); page.mouse.up()
    page.wait_for_function('() => __learn.play.Q.k > 7')
    assert page.evaluate('() => __learn.play.Q.right') == 6, 'dragging the card did not answer it'
    page.evaluate('() => { __learn.play.Q.end = Date.now(); }')
    page.wait_for_selector('main.end')
    assert page.evaluate('() => __learn.P.quick') == 80
    assert 'Worth another look' in page.inner_text('main.end')
    no_errors(page)
    page.context.close()

    page = open_learn(browser, w=320, h=600)
    page.emulate_media(reduced_motion='reduce')
    page.add_style_tag(content='body { font-size: 23px !important; }')
    page.click('[data-a=live]'); page.wait_for_selector('.lcd')
    bad = page.evaluate("""() => { const out = [], P = __learn.play, L = P.LIVE; clearInterval(L.timer);
      const seen = new Set(), M = P.M;
      for (let n = 0; n < 600; n++) {
        A.lnext(); clearInterval(L.timer); const m = P.M; seen.add(m.kind);
        const r = m.rows.map(x => [x.co2, x.o2, x.ch4].join());
        if (m.kind === 'steady') {
          if (!(r[m.key] === r[m.key - 1] && r[m.key] === r[m.key - 2])) out.push(n + ' steady key not 3 identical');
          for (let i = 2; i < m.key; i++) if (r[i] === r[i - 1] && r[i] === r[i - 2]) out.push(n + ' steady before key');
        }
        if (m.kind === 'water' && !m.rows[m.key].water) out.push(n + ' water key has no water');
        if (m.kind !== 'water' && m.rows.some(x => x.water)) out.push(n + ' water where it should not be');
        if (m.kind === 'never') { if (m.rows[m.key].t !== '10:00') out.push(n + ' never key not 10:00');
          for (let i = 2; i < m.rows.length; i++) if (r[i] === r[i - 1] && r[i] === r[i - 2]) out.push(n + ' never-settles run settled'); }
        if (m.rows.some(x => [x.co2, x.o2, x.ch4].some(v => !(v >= 0 && v <= 100)))) out.push(n + ' reading out of range');
      }
      if (seen.size !== 3) out.push('not every kind of run came up: ' + [...seen]);
      return out.slice(0, 10); }""")
    assert not bad, bad
    page.click('[data-a=home]'); page.wait_for_selector('.course')
    page.click('[data-a=live]'); page.wait_for_selector('.lcd')
    for run in range(5):
        page.evaluate('() => clearInterval(__learn.play.LIVE.timer)')
        m = page.evaluate('() => ({ kind: __learn.play.M.kind, key: __learn.play.M.key })')
        if run == 0 and m['kind'] == 'steady' and m['key'] > 2:  # pressing too early is marked wrong
            page.click('[data-a=lsteady]'); assert page.evaluate('() => __learn.play.M.done.ok') is False
            page.evaluate('() => { const M = __learn.play.M; M.done = null; M.log.pop(); }'); page.evaluate('() => __learn.render()')
        for _ in range(m['key']):
            page.click('[data-a=ltick]')
        page.click({'steady': '[data-a=lsteady]', 'water': '[data-a=lstop]', 'never': '[data-a=lpm]'}[m['kind']])
        assert page.evaluate('() => __learn.play.M.done.ok'), f'right call marked wrong: {m}'
        if run < 4: page.click('[data-a=lnext]')
    assert page.evaluate('() => __learn.P.live') == 5

    # Site day: a whole visit with the same numbers carried through, played by tapping
    bad = page.evaluate("""() => { const out = [];
      for (let n = 0; n < 300; n++) { const it = siteDay(), num = it.filter(q => q.type === 'number');
        const flow = num[0], peak = num[1], gsv = num[2];
        if (Math.abs(peak.answer * flow.answer / 100 - gsv.answer) > 0.0015) out.push(n + ' GSV does not follow from the flow and peak');
        if (!(flow.answer > 0)) out.push(n + ' no steady flow');
        it.filter(q => q.type === 'step').forEach(q => { if (q.options.filter(o => o.ok).length !== 1) out.push(n + ' step without one right answer'); });
      }
      return out.slice(0, 10); }""")
    assert not bad, bad
    page.click('[data-a=home]')
    page.click('[data-a=drill][data-d=siteday]'); page.wait_for_selector('main.play')
    total = page.evaluate('() => __learn.L.total')
    while page.query_selector('main.play'):
        learn_answer(page)
    page.wait_for_selector('main.end')
    assert page.evaluate('() => __learn.P.drills.siteday') == total, 'site day best not saved'
    wide = page.evaluate('() => document.documentElement.scrollWidth')
    assert wide <= 320, f'page wider than the phone: {wide}px'
    no_errors(page)
    page.context.close()


CHECKS = [check_build, check_gas_round, check_gas_ambient, check_gw_round, check_soak_test, check_soak_readings, check_soak_schedule, check_photo_set, check_photo_grouping, check_photo_clear_exported, check_feedback, check_screen_sizes, check_pc_keyboard, check_storage_safety,
          check_years_of_data, check_clear_old_rounds, check_backups, check_old_app_data, check_random_taps, check_learn, check_learn_drills, check_learn_play]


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
            # a check that fails gets one more try: GitHub's computers are sometimes slow and a tap can land
            # before the screen is ready. A real fault fails both times; a pass on the second try is reported.
            for attempt in (1, 2):
                try:
                    check(browser)
                    print('PASS', check.__name__, '(on the second try)' if attempt == 2 else '')
                    break
                except Exception:
                    if attempt == 2:
                        failed += 1
                        print('FAIL', check.__name__)
                    else:
                        print('retry', check.__name__, '- first try failed:')
                    traceback.print_exc()
                    for ctx in list(browser.contexts):
                        ctx.close()
        browser.close()
    n = len([c for c in CHECKS if not only or c.__name__ in only])
    print(f'\n{n - failed} of {n} checks passed')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
