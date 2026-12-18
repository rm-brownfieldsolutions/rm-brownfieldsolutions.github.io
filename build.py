"""Builds the BSL Field Apps website from the source files.

    python3 build.py          ->  site/   (what GitHub publishes)

Needs only Python 3 (standard library). Nothing is downloaded.

How an app is put together
--------------------------
Each app is ONE self-contained HTML file, so it works offline and can be
opened straight from a phone's Downloads too. build.py makes it by joining:

    src/page.html          the page skeleton
    src/styles.css         how it looks
    src/core/*.js          shared by both apps (saving, sites, exports, ...)
    src/gas/*.js           Gas Monitoring only
    src/dips/*.js          GW Monitoring only
    learn/                 BSL Learn (protocol lessons): copied as it is, unlisted
    templates/CMR21.xlsx   (Gas only) prepared by tools/cmr21_template.py

The version number lives in the file VERSION.
"""
import base64, datetime, json, pathlib, re, shutil, sys, urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent
# where "Report a problem" and "Leave a review" emails go (blank: the person types the address in)
FEEDBACK_TO = ''
SITE_URL = 'https://rm-brownfieldsolutions.github.io/'  # where the website lives (for Help links in the apps)
SRC = ROOT / 'src'
OUT = ROOT / 'site'
sys.path.insert(0, str(ROOT / 'tools'))
from cmr21_template import cmr21_parts  # noqa: E402

# Order matters only in that config.js comes first and boot.js last.
CORE = ['config', 'storage', 'cloud', 'helpers', 'device', 'rounds', 'navigation', 'motion', 'home', 'site',
        'feedback', 'settings', 'export-page', 'exports', 'events']

APPS = [
    dict(folder='gas', mode='gas', name='Gas Monitoring', colour='#c8501e', icon='gas',
         files=['shared/files', 'gas/run-maths', 'gas/results', 'gas/round', 'gas/ambient', 'gas/hole-screen', 'gas/hole-sections', 'gas/runs', 'gas/settings',
                'gas/export-page', 'gas/csv', 'gas/excel', 'gas/ticker'], excel=True,
         desc='Gas monitoring rounds on site, offline. Exports the CMR 21 Excel record sheet.'),
    dict(folder='gw', mode='dips', name='GW Monitoring', colour='#1d63b0', icon='gw',
         files=['dips/round', 'dips/export-page'], excel=False,
         desc='Groundwater dips rounds on site, offline. Exports the CSV for the monitoring sheet.'),
    dict(folder='soak', mode='soak', name='Soakaway Testing', colour='#7a4fb0', icon='soak',
         files=['shared/files', 'shared/xlsx', 'soak/calc', 'soak/test', 'soak/export', 'soak/export-page'], excel=False,
         desc='Soakaway (BRE 365) tests on site, offline. Works out the infiltration rate; Excel export with formulas.'),
    dict(folder='photo', mode='photo', name='Site Photos', colour='#2e8b57', icon='photo', logo=True,
         files=['shared/files', 'photo/geo', 'photo/store', 'photo/set', 'photo/settings', 'photo/pptx', 'photo/export-page'], excel=False,
         desc='Site photos saved the moment they are taken, described in two taps, exported to PowerPoint.'),
]


def version():
    v = (ROOT / 'VERSION').read_text().strip()
    assert re.fullmatch(r'\d+\.\d+(\.\d+)?', v), 'VERSION must look like 1.1 or 2.0'
    return v


def icon_uri(name):
    svg = (ROOT / 'icons' / f'{name}.svg').read_text(encoding='utf-8').strip()
    return 'data:image/svg+xml,' + urllib.parse.quote(svg, safe=':/=,; ')


def fill(page, **parts):
    for k, v in parts.items():
        key = '{{' + k + '}}'
        assert page.count(key) == 1, f'page.html needs exactly one {key}'
        page = page.replace(key, v)
    return page


def make_app(app, host='null', head='', tail=''):
    """One app as a single HTML file. host: JavaScript for the optional cloud-backup
    provider (always null on the website)."""
    ver = version()
    js = [f"// ===== built by build.py: {app['name']} v{ver} =====",
          f"const MODE = '{app['mode']}';",
          f"const APP_VERSION = '{ver}';",
          f"const HOST = {host};",
          f"const HELP_URL = '{SITE_URL}guide/';",
          f"const FEEDBACK_TO = '{FEEDBACK_TO}';",
          f"const APP_SUMMARY = {json.dumps(next((t for v, d, t in summaries() if v == ver), ''))};"]
    if app.get('logo'):  # company logo, used only inside exported files (never on screen)
        b64 = base64.b64encode((ROOT / 'assets' / 'bsl-logo.png').read_bytes()).decode()
        js.append(f"const EXPORT_LOGO = {{ data: '{b64}', w: 1200, h: 371 }};")
    for f in CORE + app['files'] + ['boot']:
        p = SRC / f'{"core/" if "/" not in f else ""}{f}.js'
        js.append(f'\n// ===== src/{p.relative_to(SRC).as_posix()} =====\n' + p.read_text(encoding='utf-8'))
    script = '\n'.join(js)
    assert '</script' not in script.lower(), 'a source file contains </script>'
    icon = icon_uri(app['icon'])
    styles = (SRC / 'styles.css').read_text(encoding='utf-8') + (SRC / 'theme.css').read_text(encoding='utf-8') + f':root{{--appic:url("{icon}")}}\n'
    template = ''
    if app['excel']:
        parts = cmr21_parts(ROOT / 'templates' / 'CMR21.xlsx')
        template = '<script type="application/json" id="xlsxtpl">' + json.dumps(parts).replace('<', '\\u003c') + '</script>'
    return fill((SRC / 'page.html').read_text(encoding='utf-8'),
                TITLE=f"{app['name']} v{ver}", HEAD=f'<link rel="icon" href="{icon}">' + head,
                STYLES=styles, TEMPLATE=template, SCRIPT=script, TAIL=tail)


SW = """// %(name)s service worker: keeps the app working with no signal.
const CACHE = '%(folder)s-v%(ver)s';
const FILES = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('%(folder)s-v') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
// network first, so updates arrive when there is signal; the saved copy when offline
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(cc => cc.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request).then(m => m || caches.match('./index.html'))));
});
"""

HOME_SW = """// Homepage + guides service worker: these pages open with no signal once visited.
// It only handles the homepage and /guide/; each app has its own service worker in its folder.
const CACHE = 'home-v%(ver)s';
const FILES = %(files)s;
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('home-v') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), base = new URL('./', self.registration.scope).pathname, p = u.pathname;
  const mine = p === base || p === base + 'index.html' || p === base + 'favicon.png' || p.startsWith(base + 'guide/');
  if (e.request.method !== 'GET' || u.origin !== location.origin || !mine) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(cc => cc.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request).then(m => m || caches.match('./index.html'))));
});
"""

WEB_HEAD = ('<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="%s">'
            '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png"><meta name="mobile-web-app-capable" content="yes">')
WEB_TAIL = """<script>
// installable + offline + update notice (only when served from the website)
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  const note = (w) => { if (document.getElementById('upd')) return; const b = document.createElement('button'); b.id = 'upd'; b.textContent = 'New version ready – tap to update'; b.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:99;min-height:52px;padding:0 20px;border:0;border-radius:14px;background:#2e9c57;color:#fff;font:700 17px system-ui;box-shadow:0 4px 18px rgb(0 0 0/.3)'; b.onclick = () => { b.textContent = 'Updating…'; w.postMessage('skipWaiting'); }; document.body.appendChild(b); };
  navigator.serviceWorker.register('sw.js').then(reg => {
    if (reg.waiting && navigator.serviceWorker.controller) note(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) note(w); }); });
    setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
  }).catch(() => {});
  let reloaded = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
}
</script>"""


def build():
    ver = version()
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    for app in APPS:
        d = OUT / app['folder']
        (d / 'icons').mkdir(parents=True)
        (d / 'releases').mkdir()
        fname = app['name'].replace(' ', '-') + f'-v{ver}.html'
        (d / 'releases' / fname).write_text(make_app(app), encoding='utf-8')  # plain offline copy
        for kind in ('icon-192', 'icon-512', 'maskable-512', 'apple-touch-icon'):
            shutil.copy(ROOT / 'icons' / f"{app['icon']}-{kind}.png", d / 'icons' / f'{kind}.png')
        page = make_app(app, head=WEB_HEAD % '#25424e', tail=WEB_TAIL)
        (d / 'index.html').write_text(page, encoding='utf-8')
        (d / 'sw.js').write_text(SW % {'name': app['name'], 'folder': app['folder'], 'ver': ver})
        (d / 'manifest.webmanifest').write_text(json.dumps({
            'name': app['name'], 'short_name': app['name'], 'id': './', 'start_url': './', 'scope': './',
            'display': 'standalone', 'background_color': '#f7fafb', 'theme_color': '#25424e',
            'description': app['desc'],
            'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
                      {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
                      {'src': 'icons/maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]},
            indent=2))
        (d / 'version.json').write_text(json.dumps({'app': app['name'], 'version': ver,
                                                    'built': datetime.date.today().isoformat(),
                                                    'download': 'releases/' + fname}, indent=2))
    home = (ROOT / 'homepage' / 'index.html').read_text(encoding='utf-8')
    home = home.replace('@@GASVER@@', ver).replace('@@GWVER@@', ver).replace('@@SOAKVER@@', ver).replace('@@PHOTOVER@@', ver)
    assert '@@' not in home
    (OUT / 'index.html').write_text(home, encoding='utf-8')
    shutil.copy(ROOT / 'icons' / 'gas-icon-192.png', OUT / 'favicon.png')
    # guides, and a small service worker so the homepage and guides open offline too
    shutil.copytree(ROOT / 'guide', OUT / 'guide')
    (OUT / 'guide' / 'whats-new.html').write_text(whats_new(), encoding='utf-8')
    (OUT / 'guide' / 'roadmap.html').write_text(roadmap(), encoding='utf-8')
    pages = ['./', './index.html', './favicon.png'] + [f'./guide/{p.name}' for p in sorted((ROOT / 'guide').iterdir())]
    (OUT / 'sw.js').write_text(HOME_SW % {'ver': ver, 'files': json.dumps(pages)})
    # BSL Learn (protocol lessons): unlisted, reached by direct link only (nothing links to it), with its own
    # small service worker so it opens with no signal once visited
    shutil.copytree(ROOT / 'learn', OUT / 'learn')
    files = ['./'] + [f'./{f.relative_to(ROOT / "learn").as_posix()}' for f in sorted((ROOT / 'learn').rglob('*')) if f.is_file()]
    (OUT / 'learn' / 'sw.js').write_text(SW.replace("'./manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'", '')
                                       .replace("const FILES = ['./', './index.html', ];", f'const FILES = {json.dumps(files)};')
                                       % {'name': 'BSL Learn', 'folder': 'learn', 'ver': ver})
    print(f'built site/ - ' + ', '.join(a['name'] for a in APPS) + f' v{ver}')


def summaries():
    """[(version, date, one-line summary)] from the "In short:" lines in CHANGELOG.md, newest first."""
    md = (ROOT / 'CHANGELOG.md').read_text(encoding='utf-8').split('\n---')[0]
    return re.findall(r'^## (\d+(?:\.\d+)+) – ([^\n(]+?)\s*(?:\(.*\))?\nIn short: (.+)$', md, flags=re.M)


def md_inline(t):
    """**bold**, `code` and [links](url) in one line of the markdown files."""
    import html
    t = html.escape(t, quote=False)
    t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t)
    t = re.sub(r'\*(.+?)\*', r'<i>\1</i>', t)
    t = re.sub(r'`([^`]+)`', r'<code>\1</code>', t)
    return re.sub(r'\[([^\]]+)\]\(([^)]+)\)', lambda m: f'<a href="{guide_link(m[2])}">{m[1]}</a>', t)


def guide_link(url):
    """Links between the markdown files, pointed at their pages on the website."""
    return {'CHANGELOG.md': 'whats-new.html', 'ROADMAP.md': 'roadmap.html'}.get(url, url)


def md_to_html(md):
    """The plain markdown used in CHANGELOG.md and ROADMAP.md: headings, paragraphs, bullets (with ticks) and
    "In short:" lines. Kept simple on purpose, so the files stay easy to write."""
    out, in_list = [], False
    def close():
        nonlocal in_list
        if in_list:
            out.append('</ul>'); in_list = False
    for line in md.splitlines():
        if not line.strip() or line.startswith('# '):
            continue
        m = re.match(r'(#{2,3}) (.*)', line)
        if m:
            close(); n = len(m[1]); out.append(f'<h{n}>{md_inline(m[2])}</h{n}>')
        elif line.startswith('In short: '):
            close(); out.append(f'<p class="short"><b>In short:</b> {md_inline(line[10:])}</p>')
        elif line.startswith('- '):
            if not in_list:
                out.append('<ul>'); in_list = True
            item = line[2:]
            tick = re.match(r'\[( |x|~)\] ', item)
            if tick:
                mark = {'x': '<span class="tick done">✓</span>', '~': '<span class="tick part">◐</span>',
                        ' ': '<span class="tick">○</span>'}[tick[1]]
                item = mark + ' ' + md_inline(item[4:])
            else:
                item = md_inline(item)
            out.append(f'<li>{item}')
        elif line.startswith('  ') and in_list:
            out[-1] += ' ' + md_inline(line.strip())
        else:
            close(); out.append(f'<p>{md_inline(line)}</p>')
    close()
    return '\n'.join(out)


def guide_page(title, intro, body):
    return f"""<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} – BSL Field Apps</title>
<link rel="stylesheet" href="guide.css">
</head>
<body>
<header><div class="in"><small><a href="./">← Guides</a></small><h1>{title}</h1></div></header>
<main>
{intro}
{body}
</main>
</body>
</html>
"""


def whats_new():
    """guide/whats-new.html, made from CHANGELOG.md (the field-app releases, newest first)."""
    import html
    md = (ROOT / 'CHANGELOG.md').read_text(encoding='utf-8').split('\n---')[0]
    md = md.split('\n## ', 1)[1] if '\n## ' in md else md  # skip the file's own introduction
    rows = ''.join(f'<tr><td><b>{v}</b></td><td>{html.escape(d)}</td><td>{md_inline(t)}</td></tr>' for v, d, t in summaries())
    patch = (f'<h2>Patch notes</h2><table class="patch"><tr><th>Version</th><th>Date</th><th>In short</th></tr>{rows}</table>'
             '<h2 style="margin-top:28px">In detail</h2>')
    intro = ('<p>Every update to the field apps, newest first. The apps update themselves: open the app with signal and '
             'tap <b>New version ready – tap to update</b> when it appears. Your saved data carries over. '
             'Where the apps are heading: <a href="roadmap.html">the roadmap</a>.</p>')
    return guide_page("What's new", intro, patch + md_to_html('## ' + md))


def roadmap():
    """guide/roadmap.html, made from ROADMAP.md."""
    md = (ROOT / 'ROADMAP.md').read_text(encoding='utf-8')
    intro = '<p class="short"><b>Now:</b> version ' + version() + '. ✓ done · ◐ part done · ○ still to do.</p>'
    return guide_page('Roadmap', intro, md_to_html(md))


if __name__ == '__main__':
    build()
