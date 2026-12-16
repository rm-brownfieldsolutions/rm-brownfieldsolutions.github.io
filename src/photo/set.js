// Photo sets: starting a set for a site and type of work, taking photos (saved the moment they're
// taken, with a tick once safely stored), describing each one with a couple of taps (what it shows,
// which hole, optional note), and putting them in order.
//
// Saved data for one set (a "visit" with type 'photo'):
//   { date, operator, work, title, photos: [ { id, at, tag, hole, note, w, h, saved } ] }
// The pictures themselves are in the photo database (src/photo/store.js), keyed by photo id.

// Quick descriptions, in two groups. Photos don't have to be of a hole: general site, working and
// conditions photos are just as common. Your own descriptions (Settings) are added to the list.
const PHOTO_TAGS = {
  General: [
    'Site overview',
    'Working',
    'Plant & equipment',
    'Weather / conditions',
    'Ground conditions',
    'Environment',
    'Access',
    'Welfare',
    'Hazard / issue',
    'Services',
  ],
  'At a hole': [
    'Location before',
    'Excavation / drilling',
    'End of excavation',
    'Base of pit',
    'Arisings',
    'Samples',
    'Groundwater',
    'Installation / headworks',
    'Reinstatement',
  ],
};

A.newphotos = async el => {
  const s = site(el.dataset.id);
  const res = await ask(
    'Photos: ' + s.name,
    `<label class="f">Title for the slides <small>optional</small><input data-m="title" placeholder="e.g. Ground investigation" autocomplete="off"></label>
    <label class="f" style="margin-top:10px">Engineer <small>initials</small><input data-m="eng" data-caps autocapitalize="characters" value="${esc(S.settings.operator || '')}" autocomplete="off"></label>
    <label class="f" style="margin-top:10px">Date<input type="date" data-m="date" value="${today()}"></label>`,
    [{ l: 'Cancel' }, { l: 'Start', v: 1, c: 'pri' }],
  );
  if (!res) return;
  const eng = (res.vals.eng || '').trim().toUpperCase();
  if (eng) {
    S.settings.operator = eng;
    save('meta');
  }
  const v = {
    id: uid(),
    siteId: s.id,
    type: 'photo',
    date: res.vals.date || today(),
    operator: eng,
    title: (res.vals.title || '').trim(),
    photos: [],
    holes: {},
    created: now(),
    updated: now(),
  };
  S.visits.push(v);
  save(v.id);
  go({ v: 'visit', visit: v.id });
};

// ---- position (optional): the phone's GPS, recorded with each photo as it's taken
let geoWatch = null,
  lastFix = null,
  geoErr = '';
function geoStart() {
  if (geoWatch !== null || !navigator.geolocation || S.settings.gps === false) return;
  geoWatch = navigator.geolocation.watchPosition(
    p => {
      lastFix = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, at: now() };
      geoErr = '';
      const el = document.getElementById('geo');
      if (el) el.textContent = geoLabel();
    },
    e => {
      geoErr = e.code === 1 ? 'blocked' : 'no fix';
      const el = document.getElementById('geo');
      if (el) el.textContent = geoLabel();
    },
    { enableHighAccuracy: true, maximumAge: 15000, timeout: 30000 },
  );
}
function geoStop() {
  if (geoWatch !== null) navigator.geolocation.clearWatch(geoWatch);
  geoWatch = null;
}
const fixNow = () => (lastFix && now() - lastFix.at < 60000 ? Object.assign({}, lastFix) : null);
const geoLabel = () =>
  S.settings.gps === false
    ? '📍 Location off'
    : geoErr === 'blocked'
      ? '📍 Location blocked (phone settings)'
      : fixNow()
        ? `📍 Location ±${Math.round(lastFix.acc)} m`
        : '📍 Finding location…';
A.geotoggle = () => {
  S.settings.gps = S.settings.gps === false;
  save('meta');
  if (S.settings.gps === false) geoStop();
  else geoStart();
  render();
};
document.addEventListener('visibilitychange', () =>
  document.hidden ? geoStop() : S.ui.v === 'visit' && geoStart(),
);

function vPhotos(v) {
  geoStart();
  const s = site(v.siteId),
    ps = v.photos || (v.photos = []);
  const unsaved = ps.filter(p => !p.saved).length;
  let h = `<div class="row"><h1 class="sp">Photos${v.title ? ` <small class="mut">${esc(v.title)}</small>` : ''}</h1></div>
  <p class="mut">${esc(s ? s.name : '')}${s && s.ref ? ' · ' + esc(s.ref) : ''} · ${esc(dstr(v.date))}${v.operator ? ' · ' + esc(v.operator) : ''}</p>
  <div class="row" style="margin:8px 0"><button class="chip" id="geo" data-a="geotoggle">${geoLabel()}</button></div>
  <div class="row" style="margin:12px 0">
    <label class="btn pri huge sp">📷 Take photo<input type="file" accept="image/*" capture="environment" data-photo="cam" hidden></label>
    <label class="btn">Add from gallery<input type="file" accept="image/*" multiple data-photo="gal" hidden></label>
  </div>`;
  if (unsaved)
    h += `<div class="flag red">${unsaved} photo${unsaved > 1 ? 's' : ''} not saved: take ${unsaved > 1 ? 'them' : 'it'} again.</div>`;
  if (!ps.length)
    h += `<div class="empty"><h2>No photos yet</h2><p>Each photo is saved on the phone the moment it's taken. A ✓ shows it's safe.</p></div>`;
  else {
    // same order and numbering as the photoboard: general first, then hole by hole
    const order = boardOrder(v, true),
      num = p => order.indexOf(p) + 1,
      groups = [];
    for (const p of order) {
      const g = groups[groups.length - 1];
      if (g && (g[0].hole || '') === (p.hole || '')) g.push(p);
      else groups.push([p]);
    }
    h += groups
      .map(
        g =>
          `<h2 style="margin:16px 0 6px">${esc(holeName(v, g[0].hole) || 'General')}</h2><div class="phgrid">${g
            .map(
              p =>
                `<button class="ph ${p.saved ? '' : 'bad'}" data-a="phedit" data-id="${p.id}"><span class="pimg"><img data-ph="${p.id}" alt="Photo ${num(p)}"></span>
      <span class="pcap"><b>${num(p)}.</b> ${esc([p.tag, p.note].filter(has).join(' – ')) || '<i>tap to describe</i>'}<br><small>${esc(dstr(v.date))} ${hhmm(p.at)}${p.saved ? ' · ✓ saved' : ' · NOT SAVED'}</small></span></button>`,
            )
            .join('')}</div>`,
      )
      .join('');
  }
  h += `<div class="card"><h2>Title for the slides</h2><input id="ph-title" data-pt="title" value="${esc(v.title || '')}" placeholder="e.g. Ground investigation – trial pits"><div class="row" style="margin-top:10px"><button class="btn" data-a="nav" data-v="export">Export PowerPoint</button>${ps.length ? '<button class="btn sm warn" data-a="phdelset">Delete set…</button>' : ''}</div></div>`;
  setTimeout(paintThumbs, 0);
  return h;
}
// "BH02 – Arisings – note"
const holeName = (v, id) => ((site(v.siteId) || { holes: [] }).holes.find(b => b.id === id) || {}).name || '';
const photoLine = (v, p) => [holeName(v, p.hole), p.tag, p.note].filter(has).join(' – ');

// taking / adding photos
document.addEventListener('change', async e => {
  const el = e.target;
  if (!el.dataset || !el.dataset.photo) return;
  const v = visit(S.ui.visit);
  if (!v || v.type !== 'photo') return;
  const files = [...(el.files || [])];
  el.value = '';
  let last = null;
  for (const file of files) {
    const p = {
      id: uid(),
      at: now(),
      tag: '',
      hole: '',
      note: '',
      saved: false,
      pos: el.dataset.photo === 'cam' ? fixNow() : null,
    };
    const prev = v.photos[v.photos.length - 1];
    if (prev) {
      p.tag = prev.tag; // most photos follow on from the one before
      p.hole = prev.hole;
    }
    v.photos.push(p);
    save(v.id);
    try {
      const { blob, w, h } = await shrinkPhoto(file);
      await putPhoto(p.id, blob);
      const back = await getPhoto(p.id); // only show ✓ once it's really stored
      p.saved = !!back && back.size === blob.size;
      Object.assign(p, { w, h, size: blob.size });
    } catch (err) {
      console.error(err);
      p.saved = false;
    }
    save(v.id);
    last = p;
  }
  render();
  if (last && files.length === 1) {
    toast(last.saved ? 'Photo ' + v.photos.length + ' saved ✓' : 'Photo NOT saved – take it again', 2500);
    if (last.saved) describePhoto(v, last, true);
  } else if (files.length) toast(files.length + ' photos added', 2500);
  checkSpace(true);
});

// describe a photo: what it shows, which hole, a note; also move or delete it
async function describePhoto(v, p, fresh) {
  const s = site(v.siteId),
    i = v.photos.indexOf(p);
  const chips = (k, list, cur) =>
    list
      .map(
        ([val, l]) =>
          `<button class="chip ${val === cur ? 'on' : ''}" data-mc="${k}" data-v="${esc(val)}">${esc(l)}</button>`,
      )
      .join('');
  const holes = [['', 'None / general'], ...holesOf(s).map(b => [b.id, b.name])];
  const r = await ask(
    `Photo ${boardOrder(v, true).indexOf(p) + 1}`,
    `<div class="phbig"><img data-ph="${p.id}" alt=""></div>${p.pos ? `<p class="hint">${esc(posText(p.pos))}</p>` : ''}
    ${Object.entries(PHOTO_TAGS)
      .map(
        ([g, list]) =>
          `<p class="hint" style="margin-top:8px">${g}</p><div class="chips">${chips(
            'tag',
            list.map(t => [t, t]),
            p.tag,
          )}</div>`,
      )
      .join('')}${
      (S.settings.customTags || []).length
        ? `<p class="hint" style="margin-top:8px">Mine</p><div class="chips">${chips(
            'tag',
            S.settings.customTags.map(t => [t, t]),
            p.tag,
          )}</div>`
        : ''
    }
    <p class="hint" style="margin-top:8px">Hole / location <small>(optional)</small></p><div class="chips">${chips('hole', holes, p.hole || '')}</div>
    <label class="f" style="margin-top:10px">Note <small>optional</small><input data-m="note" value="${esc(p.note || '')}" placeholder="e.g. groundwater seepage at 1.2 m"></label>`,
    fresh
      ? [
          { l: 'Retake', v: 'del', c: 'warn' },
          { l: 'Save', v: 1, c: 'pri' },
        ]
      : [
          { l: 'Delete', v: 'del', c: 'warn' },
          { l: '◀ Earlier', v: 'up' },
          { l: 'Later ▶', v: 'dn' },
          { l: 'Save', v: 1, c: 'pri' },
        ],
  );
  setTimeout(paintThumbs, 0);
  if (!r) return;
  if (r.v === 'del') {
    if (!fresh) {
      const ok = await ask(
        'Delete photo ' + (boardOrder(v, true).indexOf(p) + 1) + '?',
        '<p>It will be removed from this phone.</p>',
        [{ l: 'Keep it' }, { l: 'Delete', v: 1, c: 'warn' }],
      );
      if (!ok) return;
    }
    v.photos.splice(i, 1);
    await delPhoto(p.id).catch(() => {});
    if (fresh) document.querySelector('input[data-photo=cam]')?.click();
  } else {
    p.tag = r.vals.tag ?? p.tag;
    p.hole = r.vals.hole ?? p.hole;
    p.note = (r.vals.note || '').trim();
    if (r.v === 'up' && i > 0) v.photos.splice(i - 1, 0, v.photos.splice(i, 1)[0]);
    if (r.v === 'dn' && i < v.photos.length - 1) v.photos.splice(i + 1, 0, v.photos.splice(i, 1)[0]);
  }
  save(v.id);
  render();
}
A.phedit = el => {
  const v = visit(S.ui.visit),
    p = v && v.photos.find(x => x.id === el.dataset.id);
  if (p) describePhoto(v, p, false);
};
document.addEventListener('input', e => {
  const el = e.target;
  if (!el.dataset || !el.dataset.pt) return;
  const v = visit(S.ui.visit);
  if (v && v.type === 'photo') {
    v[el.dataset.pt] = el.value;
    save(v.id);
  }
});
// a set's line on the home screen
function photoHomeRow(v, s) {
  const n = (v.photos || []).length,
    bad = (v.photos || []).filter(p => !p.saved).length;
  return `<button class="li" data-a="openvisit" data-id="${v.id}"><span class="nm">${esc(dstr(v.date))}</span><span class="meta"><b>${esc(s.name)}</b>${v.title ? `<span class="tag">${esc(v.title)}</span>` : ''}${v.operator ? `<span class="mut sm-t">${esc(v.operator)}</span>` : ''}<span class="tag">${n} photo${n === 1 ? '' : 's'}</span>${expTag(v)}${bad ? `<span class="tag amb">${bad} not saved</span>` : ''}</span><span>›</span></button>`;
}

// free the space once the set has been exported and filed
A.phdelset = async () => {
  const v = visit(S.ui.visit);
  if (!v) return;
  const n = v.photos.length;
  const r = await ask(
    'Delete this photo set?',
    `<p>This deletes <b>${n} photo${n === 1 ? '' : 's'}</b> from this phone. Only do this once the <b>PowerPoint</b> and the <b>photos zip</b> are exported and filed.</p>
    <p class="hint">PowerPoint: ${expWhen(v, 'pptx')}<br>Photos zip: ${expWhen(v, 'zip')}</p>`,
    [{ l: 'Keep it' }, { l: 'Export first', v: 'ex' }, { l: 'Delete set', v: 1, c: 'warn' }],
  );
  if (!r) return;
  if (r.v === 'ex') return go({ v: 'export', visit: v.id });
  for (const p of v.photos) await delPhoto(p.id).catch(() => {});
  S.visits = S.visits.filter(x => x !== v);
  save('meta');
  saveNow(true);
  go({ v: 'home' });
  toast('Photo set deleted from this phone');
};
