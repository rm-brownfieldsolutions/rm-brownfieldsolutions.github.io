// Optional private cloud backup. Switched off on the website (HOST is null), so the app
// only ever saves on the device; kept here so a company backup service can be added later.

const cloud = { db: null, col: null, st: 'off', dirty: new Set(), busy: new Set(), t: 0 };
function markDirty(k) {
  const t = now();
  if (k === 'meta') S.settings.updated = t;
  else {
    const v = S.visits.find(x => x.id === k);
    if (v) v.updated = t;
  }
  cloud.dirty.add(k);
  clearTimeout(cloud.t);
  cloud.t = setTimeout(flush, 1500);
}
function docBody(k) {
  if (k === 'meta')
    return { kind: 'meta', settings: S.settings, sites: S.sites, updated: S.settings.updated || 0 };
  const v = S.visits.find(x => x.id === k);
  return v ? { kind: 'visit', visit: v, updated: v.updated || 0 } : null;
}
async function flush() {
  if (!cloud.col) return;
  for (const k of [...cloud.dirty]) {
    if (cloud.busy.has(k)) continue;
    const body = docBody(k);
    cloud.dirty.delete(k);
    if (!body) continue;
    cloud.busy.add(k);
    try {
      await cloud.col.doc(k === 'meta' ? 'meta' : 'v_' + k).set(JSON.parse(JSON.stringify(body)));
      cloud.st = 'ok';
    } catch (e) {
      cloud.dirty.add(k);
      cloud.st = e && e.code === 'quota_exceeded' ? 'full' : 'wait';
    }
    cloud.busy.delete(k);
  }
  topbar();
  if (cloud.dirty.size) {
    clearTimeout(cloud.t);
    cloud.t = setTimeout(flush, cloud.st === 'wait' ? 20000 : 1500);
  }
}
async function initCloud() {
  if (!HOST) return;
  try {
    const [db, user] = await Promise.all([HOST('db'), HOST('user')]);
    if (!db || !user) return;
    const id = await user.id();
    if (!id) return;
    cloud.db = db;
    cloud.col = db.collection('data/users/' + id);
    cloud.st = 'sync';
    topbar();
    const snap = await Promise.race([
      cloud.col.get(),
      new Promise((_, r) => setTimeout(() => r({ code: 'timeout' }), 10000)),
    ]);
    let changed = false;
    for (const d of snap.docs) {
      const b = d.data();
      if (!b) continue;
      if (b.kind === 'meta') {
        if ((b.updated || 0) > (S.settings.updated || 0)) {
          S.settings = Object.assign(blank().settings, b.settings);
          changed = true;
        }
        for (const s of b.sites || []) {
          const i = S.sites.findIndex(x => x.id === s.id);
          if (i < 0) {
            S.sites.push(s);
            changed = true;
          } else if ((s.updated || 0) > (S.sites[i].updated || 0)) {
            S.sites[i] = s;
            changed = true;
          }
        }
      } else if (b.kind === 'visit' && b.visit) {
        const i = S.visits.findIndex(x => x.id === b.visit.id);
        normVisit(b.visit);
        if (!mine(b.visit)) continue;
        if (i < 0) {
          S.visits.push(b.visit);
          changed = true;
        } else if ((b.updated || 0) > (S.visits[i].updated || 0)) {
          S.visits[i] = b.visit;
          changed = true;
        }
      }
    }
    // push anything that is only (or newer) on this tablet
    const remote = new Map(snap.docs.map(d => [d.id, d.data()]));
    if (!remote.has('meta') || (remote.get('meta').updated || 0) < (S.settings.updated || 0))
      cloud.dirty.add('meta');
    for (const v of S.visits) {
      const r = remote.get('v_' + v.id);
      if (!r || (r.updated || 0) < (v.updated || 0)) cloud.dirty.add(v.id);
    }
    cloud.st = 'ok';
    if (changed) {
      saveNow();
      render();
    }
    flush();
  } catch (e) {
    cloud.st = 'wait';
    topbar();
    setTimeout(initCloud, 30000);
  }
}
let dl = null;
async function initDownloads() {
  try {
    if (HOST) dl = await HOST('downloads');
  } catch (e) {
    dl = null;
  }
}
