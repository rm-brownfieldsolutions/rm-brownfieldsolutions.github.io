// Saving on the phone. Everything stays on the device: free, works offline, nothing is sent anywhere.
//
// Where the data lives:
//   * IndexedDB, the browser's large storage (hundreds of MB, usually far more): one record holds
//     the sites and settings, and each round is its own record. Only rounds that changed are
//     rewritten, so saving stays quick however many rounds build up over the years.
//   * A small safety copy in localStorage of the recent work (settings, sites and the rounds
//     touched in the last RECENT_DAYS days). It saves instantly, so nothing typed is lost even if
//     the phone closes the app in the middle of a save. On start-up the newer copy of each wins.
//   * If a browser has no IndexedDB (very old, or some private-browsing modes), everything goes
//     into localStorage as in version 1.x.
//
// Also here: bringing over data from older versions, keeping two open tabs in step, and the
// warnings shown when saving fails or space is running low (see storeWarn and the Storage card).

const RECENT_DAYS = 14;
const MIRROR = KEY + '.recent'; // localStorage safety copy
const WARN_AT = 0.8; // warn when 80% of the space the browser allows is used
let damaged = false,
  migrated = 0,
  lastSaved = 0,
  saveT = 0;
const store = {
  db: null, // the IndexedDB database, or null in the old localStorage-only mode
  saved: new Map(), // what's on disk for each record (as JSON) so only changes are written
  usage: 0, // bytes used / allowed, from the browser (navigator.storage.estimate)
  quota: 0,
  persisted: false, // true = the browser has promised not to clear this data by itself
  legacyBytes: 0, // size of the data in old localStorage-only mode
};

// ---- small IndexedDB helpers
function openDB() {
  return new Promise(res => {
    try {
      const rq = indexedDB.open(KEY, 1);
      rq.onupgradeneeded = () => {
        const db = rq.result;
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
        if (!db.objectStoreNames.contains('visits')) db.createObjectStore('visits', { keyPath: 'id' });
      };
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => res(null);
      rq.onblocked = () => res(null);
    } catch (e) {
      res(null);
    }
  });
}
const reqDone = rq =>
  new Promise((res, rej) => {
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => rej(rq.error);
  });
const txDone = tx =>
  new Promise((res, rej) => {
    tx.oncomplete = () => res();
    tx.onerror = tx.onabort = () => rej(tx.error || new Error('save failed'));
  });
// note what's on disk, so the next save only writes what has changed since
function remember(d) {
  store.saved.set('meta', JSON.stringify(metaOf(d)));
  for (const v of d.visits) store.saved.set(v.id, JSON.stringify(v));
}
async function readDB() {
  const tx = store.db.transaction(['meta', 'visits'], 'readonly');
  const [meta, visits] = await Promise.all([
    reqDone(tx.objectStore('meta').get('meta')),
    reqDone(tx.objectStore('visits').getAll()),
  ]);
  return meta ? Object.assign({}, meta, { visits }) : null;
}

// ---- reading
// read a JSON copy from localStorage; if it can't be read, keep it aside rather than lose it
function readLocal(k) {
  let raw = null;
  try {
    raw = localStorage.getItem(k);
    if (!raw) return null;
    if (k === KEY) store.legacyBytes = raw.length;
    return JSON.parse(raw);
  } catch (e) {
    try {
      if (raw) localStorage.setItem(k + '.damaged.' + Date.now(), raw);
    } catch (e2) {}
    if (raw) damaged = true;
    return null;
  }
}
const metaOf = d => {
  const m = Object.assign({}, d);
  delete m.visits;
  return m;
};
// combine two copies: the newer settings/sites win, and for each round the newer one wins
function newerOf(a, b) {
  if (!a) return b;
  if (!b) return a;
  const out = metaOf(((b.settings || {}).updated || 0) > ((a.settings || {}).updated || 0) ? b : a);
  const byId = new Map((a.visits || []).map(v => [v.id, v]));
  for (const v of b.visits || []) {
    const o = byId.get(v.id);
    if (!o || (v.updated || 0) > (o.updated || 0)) byId.set(v.id, v);
  }
  out.visits = [...byId.values()];
  return out;
}
function useData(d) {
  const ui = S.ui;
  S = Object.assign(blank(), d);
  S.settings = Object.assign(blank().settings, d.settings || {});
  S.visits = (S.visits || []).map(normVisit).filter(mine);
  if (!d.ui) S.ui = ui;
  if ((S.settings.gasVer || 1) < GAS_VER) {
    S.settings.gases = DEF_GASES.map(g => Object.assign({}, g));
    S.settings.gasVer = GAS_VER;
  }
}

async function load() {
  try {
    store.db = typeof indexedDB === 'undefined' ? null : await openDB();
    const fromDB = store.db ? await readDB().catch(() => null) : null;
    if (fromDB) remember(fromDB);
    const legacy = fromDB ? null : readLocal(KEY); // all the data from version 1.x, if this is the first start
    const mirror = store.db ? readLocal(MIRROR) : null;
    const d = newerOf(fromDB || legacy, mirror);
    if (d) useData(d);
    else migrateOld();
    if (store.db && !fromDB) {
      // first start with the large storage: move everything into it, check, then tidy up
      await writeChanged(true);
      const back = await readDB().catch(() => null);
      if (back && back.visits.length >= S.visits.length && legacy) {
        try {
          localStorage.removeItem(KEY);
        } catch (e) {}
      }
    }
    if (!store.db) store.legacyBytes = store.legacyBytes || JSON.stringify(S).length;
  } catch (e) {
    S = blank();
  }
  checkSpace(true);
}

// first start: bring over this app's rounds from the old combined app on this device (old data is left in place)
function migrateOld() {
  try {
    const old = localStorage.getItem(OLD_KEY);
    if (!old) return;
    const d = JSON.parse(old),
      m = pickMine(d);
    S = Object.assign(blank(), {
      sites: m.sites,
      visits: m.visits,
      settings: Object.assign(blank().settings, d.settings || {}),
    });
    migrated = m.visits.length + m.sites.length;
    if (migrated) {
      S.ui = { v: 'home' };
      setTimeout(() => {
        saveNow();
        toast(
          'Brought over ' +
            m.sites.length +
            ' site(s) and ' +
            m.visits.length +
            ' round(s) from Borehole Monitor',
          5000,
        );
      }, 300);
    }
  } catch (e) {}
}

// ---- writing
const typing = () => {
  const a = document.activeElement;
  return !!a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !a.readOnly && a.type !== 'checkbox'));
};
function save(dirty) {
  if (dirty) markDirty(dirty);
  clearTimeout(saveT);
  // while someone is typing, wait for a pause before writing: writing to storage on every few keys made
  // typing lag on iPhones. Leaving the app or closing it still saves straight away (pagehide below).
  saveT = setTimeout(saveNow, typing() ? 900 : 250);
}
const isRecent = v => (v.updated || 0) > now() - RECENT_DAYS * 864e5 || v.id === S.ui.visit;
// full = also look at old rounds and remove deleted ones (on close, and after tidying up)
function saveNow(full) {
  clearTimeout(saveT);
  const was = lsOK;
  if (store.db) {
    writeMirror();
    writeChanged(full === true);
  } else {
    try {
      const j = JSON.stringify(S);
      localStorage.setItem(KEY, j);
      store.legacyBytes = j.length;
      lastSaved = now();
      lsOK = true;
    } catch (e) {
      lsOK = false;
    }
  }
  topbar();
  if (was !== lsOK) banner();
}
function writeMirror() {
  const keep = Object.assign(metaOf(S), { visits: S.visits.filter(isRecent) });
  try {
    localStorage.setItem(MIRROR, JSON.stringify(keep));
  } catch (e) {
    // not enough room for the safety copy: keep at least the round in use
    try {
      localStorage.setItem(
        MIRROR,
        JSON.stringify(Object.assign(metaOf(S), { visits: S.visits.filter(v => v.id === S.ui.visit) })),
      );
    } catch (e2) {}
  }
}
let writing = Promise.resolve();
function writeChanged(full) {
  writing = writing.then(async () => {
    const puts = [],
      ids = new Set();
    const mj = JSON.stringify(metaOf(S));
    if (store.saved.get('meta') !== mj) puts.push(['meta', mj]);
    for (const v of S.visits) {
      ids.add(v.id);
      if (!full && !isRecent(v) && store.saved.has(v.id)) continue;
      const j = JSON.stringify(v);
      if (store.saved.get(v.id) !== j) puts.push([v.id, j]);
    }
    const dels = full ? [...store.saved.keys()].filter(k => k !== 'meta' && !ids.has(k)) : [];
    if (!puts.length && !dels.length) return;
    const was = lsOK;
    try {
      const tx = store.db.transaction(['meta', 'visits'], 'readwrite');
      for (const [k, j] of puts)
        if (k === 'meta') tx.objectStore('meta').put(JSON.parse(j), 'meta');
        else tx.objectStore('visits').put(JSON.parse(j));
      for (const k of dels) tx.objectStore('visits').delete(k);
      await txDone(tx);
      for (const [k, j] of puts) store.saved.set(k, j);
      for (const k of dels) store.saved.delete(k);
      lastSaved = now();
      lsOK = true;
      tell({ ids: puts.map(p => p[0]).concat(dels) });
    } catch (e) {
      lsOK = false;
    }
    topbar();
    if (was !== lsOK) banner();
    checkSpace();
  });
  return writing;
}

// ---- two tabs or windows open at once: each tells the other what it saved
const tabId = uid();
let chan = null;
try {
  chan = new BroadcastChannel(KEY);
  chan.onmessage = async e => {
    if (!store.db || !e.data || e.data.from === tabId) return;
    const d = await readDB().catch(() => null);
    if (!d) return;
    // keep anything this tab changed more recently than the other tab's save, and stay on this screen
    const ui = S.ui;
    remember(d);
    useData(newerOf(d, S));
    S.ui = ui;
    render();
  };
} catch (e) {}
function tell(msg) {
  try {
    if (chan) chan.postMessage(Object.assign({ from: tabId }, msg));
  } catch (e) {}
}
// old localStorage-only mode: the browser tells other tabs itself
window.addEventListener('storage', e => {
  if (store.db || e.key !== KEY || !e.newValue) return;
  try {
    useData(Object.assign(JSON.parse(e.newValue), { ui: S.ui }));
    store.legacyBytes = e.newValue.length;
    render();
  } catch (err) {}
});

// ---- space on the phone
let spaceT = 0;
async function checkSpace(force) {
  if (!force && Date.now() - spaceT < 60000) return; // at most once a minute
  spaceT = Date.now();
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const e = await navigator.storage.estimate();
      store.usage = e.usage || 0;
      store.quota = e.quota || 0;
    }
    if (navigator.storage && navigator.storage.persisted) {
      store.persisted = await navigator.storage.persisted();
      // ask the browser to protect the data from being cleared when the phone is short of space
      if (!store.persisted && navigator.storage.persist && S.visits.length)
        store.persisted = await navigator.storage.persist();
    }
  } catch (e) {}
  banner();
}
const spaceUsed = () => (store.db ? (store.quota ? store.usage / store.quota : 0) : store.legacyBytes / 5e6);
const mb = n => (n / 1e6 < 10 ? (n / 1e6).toFixed(1) : Math.round(n / 1e6)) + ' MB';
function storeWarn() {
  if (!lsOK)
    return `<div class="swarn red"><b>NOT SAVING.</b> This phone won't store any more (storage full, blocked or private browsing). Export a backup now, then see Settings → Storage.<button class="btn sm" data-a="nav" data-v="export">Export / backup</button></div>`;
  if (damaged)
    return `<div class="swarn amb">Saved data on this device couldn't be read, so a copy was kept and the app started fresh. Restore from your latest backup file in Export / backup.<button class="btn sm" data-a="nav" data-v="export">Export / backup</button></div>`;
  if (spaceUsed() > WARN_AT)
    return `<div class="swarn amb">Storage is ${Math.round(spaceUsed() * 100)}% full. Back up and clear old rounds: Settings → Storage.<button class="btn sm" data-a="nav" data-v="settings">Storage</button></div>`;
  return '';
}

window.addEventListener('pagehide', () => saveNow(true));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveNow(true);
  else {
    if (IS_GAS) tick(true);
    wake();
  }
});
