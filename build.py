"""Builds the BSL Field Apps website (GitHub Pages) from this folder.

    python3 build.py            ->  site/  (upload this; GitHub does it for you)

source/field-monitoring.html is the ONE shared source for both monitoring apps.
Fix something there once and both apps get it. This script makes:
    site/index.html             homepage with a button for each app
    site/gas/                   Gas Monitoring  (installable, works offline)
    site/gw/                    GW Monitoring   (installable, works offline)
    site/<app>/releases/        plain offline copies of each version
Only Python's standard library is needed.
"""
import json, re, shutil, datetime, pathlib, urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / 'site'

APPS = [
    # folder, mode in the source, full name, short name (under the phone icon), colour, icon file prefix, one-line description
    ('gas', 'gas', 'Gas Monitoring', 'Gas Monitoring', '#c8501e', 'gas', 'Gas monitoring rounds on site, offline. Exports the CMR 21 Excel record sheet.'),
    ('gw', 'dips', 'GW Monitoring', 'GW Monitoring', '#1d63b0', 'gw', 'Groundwater dips rounds on site, offline. Exports the CSV for the monitoring sheet.'),
]

def one(h, a, b):
    assert h.count(a) == 1, 'expected once: ' + a[:60]
    return h.replace(a, b)

def svg_uri(prefix):
    svg = (ROOT / 'icons' / f'{prefix}.svg').read_text(encoding='utf-8').strip()
    return 'data:image/svg+xml,' + urllib.parse.quote(svg, safe=':/=,; ')

def version(src):
    return re.search(r"const APP_VERSION = '([\d.]+)'", src).group(1)

def make_app(src, mode, name, icon_prefix):
    """The single-file app for one mode."""
    h = one(src, "const MODE = 'gas';", f"const MODE = '{mode}';")
    h = re.sub(r'<title>[^<]*</title>', f'<title>{name} v{version(src)}</title>', h, count=1)
    icon = svg_uri(icon_prefix)
    h = one(h, '</title>', f'</title>\n<link rel="icon" href="{icon}">')
    h = one(h, '</style>', f':root{{--appic:url("{icon}")}}</style>')
    if mode == 'gas':
        h = h.replace('/*GAS{*/', '').replace('/*}GAS*/', '')
    else:  # the GW app has no Excel export, so leave that code and its template out
        h, n = re.subn(r'/\*GAS\{\*/.*?/\*\}GAS\*/', '', h, flags=re.S); assert n == 3, n
        h, n = re.subn(r'<script type="application/json" id="xlsxtpl">.*?</script>\n?', '', h, flags=re.S); assert n == 1
        for w in ('buildCmr', 'exportCmr', 'xlsxtpl'): assert w not in h, w
    assert 'const HOST = null;' in h, 'the website build must not have a cloud host hook'
    return h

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

HEAD = '<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="%s"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">'
TAIL = """<script>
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
    src = (ROOT / 'source' / 'field-monitoring.html').read_text(encoding='utf-8')
    ver = version(src)
    if OUT.exists(): shutil.rmtree(OUT)
    OUT.mkdir()
    cards = {}
    for folder, mode, name, short, colour, ip, desc in APPS:
        d = OUT / folder; (d / 'icons').mkdir(parents=True); (d / 'releases').mkdir()
        app = make_app(src, mode, name, ip)
        fname = name.replace(' ', '-') + f'-v{ver}.html'
        (d / 'releases' / fname).write_text(app, encoding='utf-8')       # plain offline copy
        for kind in ('icon-192', 'icon-512', 'maskable-512', 'apple-touch-icon'):
            shutil.copy(ROOT / 'icons' / f'{ip}-{kind}.png', d / 'icons' / f'{kind}.png')
        page = one(app, '</title>', '</title>' + HEAD % colour)
        i = page.rindex('</body>'); page = page[:i] + TAIL + page[i:]
        (d / 'index.html').write_text(page, encoding='utf-8')
        (d / 'sw.js').write_text(SW % {'name': name, 'folder': folder, 'ver': ver})
        (d / 'manifest.webmanifest').write_text(json.dumps({
            'name': name, 'short_name': short, 'id': './', 'start_url': './', 'scope': './',
            'display': 'standalone', 'background_color': '#ffffff', 'theme_color': colour, 'description': desc,
            'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
                      {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
                      {'src': 'icons/maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}, indent=2))
        (d / 'version.json').write_text(json.dumps({'app': name, 'version': ver, 'built': datetime.date.today().isoformat(), 'download': 'releases/' + fname}, indent=2))
        cards[folder] = ver
    home = (ROOT / 'homepage' / 'index.html').read_text(encoding='utf-8')
    home = home.replace('@@GASVER@@', cards['gas']).replace('@@GWVER@@', cards['gw'])
    assert '@@' not in home
    (OUT / 'index.html').write_text(home, encoding='utf-8')
    shutil.copy(ROOT / 'icons' / 'gas-icon-192.png', OUT / 'favicon.png')
    print('built site/ - Gas Monitoring and GW Monitoring v' + ver)

if __name__ == '__main__':
    build()
