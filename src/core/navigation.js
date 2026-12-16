// Moving between screens: the top bar, drawing the current screen, display size,
// fitting to the screen, and the phone's back button.

function go(ui) {
  S.ui = ui;
  saveNow();
  render();
  window.scrollTo(0, 0);
}
function topbar() {
  const u = S.ui,
    el = document.getElementById('top');
  const parts = [
    `<button data-a="nav" data-v="home" class="brand"><span class="appic" aria-hidden="true"></span>${APP_NAME}</button>`,
  ];
  const v = u.visit && visit(u.visit),
    st = v && site(v.siteId);
  if (u.v === 'site' && site(u.site)) parts.push(`<span>›</span><span>${esc(site(u.site).name)}</span>`);
  if (v) {
    parts.push(
      `<span>›</span>` +
        (u.v === 'visit'
          ? `<span>${esc(st ? st.name : '')} · ${esc(dstr(v.date))}</span>`
          : `<button data-a="nav" data-v="visit">${esc(st ? st.name : '')} · ${esc(dstr(v.date))}</button>`),
    );
  }
  if (u.v === 'hole' && st) {
    const b = st.holes.find(h => h.id === u.bh);
    if (b) parts.push(`<span>›</span><span>${esc(b.name)}</span>`);
  }
  if (u.v === 'settings') parts.push('<span>›</span><span>Settings</span>');
  if (u.v === 'export') parts.push('<span>›</span><span>Export</span>');
  const cs =
    {
      off: '',
      sync: ' · syncing',
      ok: ' · backed up',
      wait: ' · backup waiting for signal',
      full: ' · cloud backup full',
    }[cloud.st] || '';
  const sv = lsOK
    ? lastSaved
      ? 'Saved ' + hhmm(lastSaved)
      : 'Saved on this device'
    : 'NOT SAVING — storage blocked';
  if (u.v === 'hole' && st) {
    const hs = holesOf(st),
      b = hs.find(h => h.id === u.bh),
      i = hs.indexOf(b);
    const r = b && v.holes[b.id];
    el.className = 'top hole-top';
    el.innerHTML = `<button class="ic" data-a="nav" data-v="visit">‹ List</button><span class="hname">${esc(b ? b.name : '')}</span><span class="sv">${esc(st.name)} · ${esc(sv + cs)}</span><span class="sp"></span>${hs[i - 1] ? `<button class="ic" data-a="openhole" data-id="${hs[i - 1].id}" aria-label="Previous hole">‹ ${esc(hs[i - 1].name)}</button>` : ''}${hs[i + 1] ? `<button class="ic" data-a="openhole" data-id="${hs[i + 1].id}" aria-label="Next hole">${esc(hs[i + 1].name)} ›</button>` : ''}${r && r.notMon ? '' : `<button class="ic warn" data-a="nm">Can't monitor</button>`}`;
    return;
  }
  el.className = 'top';
  el.innerHTML = `<div class="crumb">${parts.join('')}</div><span class="sv">${esc(sv + cs)}</span>${u.v === 'home' ? '<button class="ic" data-a="nav" data-v="settings">Settings</button>' : ''}`;
}
function banner() {
  const L = liveRun(),
    el = document.getElementById('banner');
  const w = storeWarn();
  if (!IS_GAS) {
    el.innerHTML = w; // the GW app has no live runs, only storage warnings
    return;
  }
  if (!L || (S.ui.v === 'hole' && S.ui.bh === L.id && S.ui.visit === L.v.id)) {
    el.innerHTML = w;
    return;
  }
  const st = site(L.v.siteId),
    b = st && st.holes.find(h => h.id === L.id),
    inf = runInfo(L.run);
  el.innerHTML =
    w +
    `<button class="live" data-a="openlive"><span>${L.key === 'frun' ? 'Flow' : 'Gas'} run ${L.run.state === 'paused' ? 'paused' : 'live'} at ${esc(b ? b.name : '?')}</span><b data-tick="bn">${mmss(inf.t)}</b><span>${inf.pending.length ? inf.pending.length + ' reading' + (inf.pending.length > 1 ? 's' : '') + ' waiting' : ''}</span><span class="sp"></span><span>Open ›</span></button>`;
}

function screenHtml() {
  const u = S.ui;
  if (u.v === 'site' && site(u.site)) return vSite(site(u.site));
  if (u.v === 'visit' && visit(u.visit)) {
    const v = visit(u.visit);
    return IS_GAS ? vVisit(v) : IS_DIPS ? vDips(v) : IS_SOAK ? vSoak(v) : vPhotos(v);
  }
  if (IS_GAS && u.v === 'hole' && visit(u.visit)) return vHole(visit(u.visit), u.bh);
  if (u.v === 'settings') return vSettings();
  if (u.v === 'export') return vExport();
  S.ui = { v: 'home' };
  return vHome();
}
function render() {
  const a = document.activeElement,
    fid = a && a.id,
    sel = a && a.selectionStart;
  const app = document.getElementById('app');
  let h = '';
  try {
    topbar();
    banner();
    h = screenHtml();
  } catch (e) {
    // something in the saved data couldn't be shown: never leave the person stuck
    console.error(e);
    noteErr(e);
    if (S.ui.v !== 'export') S.ui = { v: S.ui.v === 'home' ? 'export' : 'home' };
    try {
      h = screenHtml();
    } catch (e2) {
      S.ui = { v: 'home' };
      h = `<h1>Something went wrong</h1><p>Part of the saved data couldn't be shown. Nothing has been deleted.</p><p>Export a backup now and send it to whoever looks after the app.</p><div class="row"><button class="btn pri" data-a="ex" data-k="json">Backup file (.json)</button><button class="btn" data-a="fbprob">Report a problem</button></div>`;
    }
  }
  app.className = S.ui.v === 'hole' ? 'hm' : '';
  app.innerHTML = h;
  restoreFocus(fid, sel);
  fitStage();
  if (IS_DIPS) syncSheet();
}
const ZOOM = { n: 1, l: 1.15, xl: 1.3 };
function zoomNow() {
  const want = ZOOM[S.settings.ui] || 1;
  if (want === 1) return 1;
  return Math.max(1, Math.min(want, window.innerWidth / 330, window.innerHeight / 620));
}
function applyZoom() {
  const z = zoomNow();
  document.documentElement.style.zoom = z === 1 ? '' : z.toFixed(3);
}
function setAppH() {
  applyZoom();
  const z = zoomNow(),
    h = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
  if (h) document.documentElement.style.setProperty('--app-h', Math.floor(h / z) + 'px');
}
function fitStage() {
  // shrink the keypad (then the gas boxes) until the whole step fits the visible screen
  const root = document.documentElement.style;
  root.removeProperty('--kh');
  root.removeProperty('--th');
  document.body.classList.remove('tight');
  const st = document.querySelector('.stage');
  if (!st || !document.querySelector('.kp')) return;
  const over = () => st.scrollHeight - st.clientHeight > 1;
  if (!over()) return;
  const kb = document.querySelector('.kp button');
  let kh = kb ? kb.getBoundingClientRect().height : 60,
    th = 62;
  while (over() && kh > 46) {
    kh -= 2;
    root.setProperty('--kh', kh + 'px');
  }
  while (over() && th > 54) {
    th -= 2;
    root.setProperty('--th', th + 'px');
  }
  if (over()) {
    document.body.classList.add('tight');
  }
  while (over() && kh > 36) {
    kh -= 2;
    root.setProperty('--kh', kh + 'px');
  }
  while (over() && th > 42) {
    th -= 2;
    root.setProperty('--th', th + 'px');
  }
}
let fitT = 0;
function onResize() {
  setAppH();
  clearTimeout(fitT);
  fitT = setTimeout(fitStage, 120);
}
window.addEventListener('resize', onResize);
if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);
// phone back button / back swipe: step back inside the app instead of leaving it
function appBack() {
  if (dlgClose) {
    dlgClose();
    if (IS_DIPS && S.ui.bh && S.ui.v === 'visit') renderSheet();
    return;
  }
  const u = S.ui;
  if (u.v === 'hole') {
    if ((u.step | 0) > 0) {
      S.ui.step = (u.step | 0) - 1;
      S.ui.af = null;
      saveNow();
      render();
    } else go({ v: 'visit', visit: u.visit });
  } else if (IS_DIPS && u.v === 'visit' && u.bh) dClose();
  else if (u.v === 'visit') go({ v: 'home' });
  else if (u.v === 'export' && u.visit && visit(u.visit)) go({ v: 'visit', visit: u.visit });
  else if (u.v !== 'home') go({ v: 'home' });
}
function armBack() {
  try {
    if (location.hash !== '#app') location.hash = 'app';
  } catch (e) {}
}
window.addEventListener('hashchange', () => {
  if (location.hash !== '#app') {
    appBack();
    setTimeout(armBack, 0);
  }
});
function restoreFocus(fid, sel) {
  if (!fid) return;
  const n = document.getElementById(fid);
  if (n && n !== document.activeElement) {
    n.focus({ preventScroll: true });
    try {
      if (sel !== null && sel !== undefined) n.setSelectionRange(sel, sel);
    } catch (e) {}
  }
}
