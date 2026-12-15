// Sites and holes: the hole builder (WS/CP/BH... + numbering), the site page table,
// adding/removing/renaming holes, coordinates, and deleting sites and rounds.

const PFX = APPINFO.pfx,
  STARTS = ['01', '001', '101', '201'];
const genNames = b => {
  if (!b.pfx || !/^\d+$/.test(b.start)) return [];
  const w = b.start.length,
    a = parseInt(b.start, 10);
  return Array.from({ length: b.n }, (_, i) => b.pfx + String(a + i).padStart(w, '0'));
};
function holePicker(s) {
  return new Promise(res => {
    const o = document.getElementById('ovl');
    const P = {
      pfx: S.settings.lastPfx || (IS_SOAK ? 'TP' : 'BH'),
      other: '',
      start: S.settings.lastStart || '01',
      ostart: '',
      n: 5,
      batches: [],
    };
    const E = new Set(s.holes.filter(h => !h.deleted).map(h => h.name.toLowerCase()));
    const cur = () => ({
      pfx: P.pfx === '*' ? P.other.trim() : P.pfx,
      start: P.start === '*' ? P.ostart.trim() : P.start,
      n: P.n,
    });
    const items = () => {
      const seen = new Set();
      return [...P.batches.flatMap(genNames), ...genNames(cur())].map(n => {
        const k = n.toLowerCase(),
          d = E.has(k) || seen.has(k);
        seen.add(k);
        return { n, d };
      });
    };
    const done = v => {
      o.innerHTML = '';
      dlgClose = null;
      res(v);
    };
    dlgClose = () => done(null);
    const chip = (k, v, l) =>
      `<button class="chip ${P[k] === v ? 'on' : ''}" data-h="set" data-k="${k}" data-v="${esc(v)}">${esc(l)}</button>`;
    function draw(focusId) {
      const it = items(),
        fresh = it.filter(x => !x.d).length,
        c = cur(),
        g = genNames(c);
      let cont = '';
      if (g.some(n => E.has(n.toLowerCase()))) {
        const w = c.start.length;
        let a = parseInt(c.start, 10);
        while (E.has((c.pfx + String(a).padStart(w, '0')).toLowerCase())) a++;
        cont = String(a).padStart(w, '0');
      }
      o.innerHTML = `<div class="ov"><div class="dlg hp" role="dialog" aria-modal="true"><h2>Add holes <span class="mut" style="font-size:.7em;font-weight:600">${esc(s.name)}</span></h2>
      ${P.batches.length ? `<div class="hp-b">${P.batches.map((b, i) => `<span class="tag ok">${esc(b.pfx + b.start)} ×${b.n}<button data-h="rmb" data-i="${i}" aria-label="Remove">✕</button></span>`).join('')}</div>` : ''}
      <h3>Type</h3><div class="chips">${PFX.map(x => chip('pfx', x, x)).join('')}${chip('pfx', '*', 'Other…')}</div>
      ${P.pfx === '*' ? `<input id="hp-o" data-hi="other" value="${esc(P.other)}" placeholder="e.g. TP" autocomplete="off" style="margin-top:8px;max-width:220px">` : ''}
      <h3>Numbering starts at</h3><div class="chips">${STARTS.map(x => chip('start', x, x)).join('')}${chip('start', '*', 'Other…')}</div>
      ${P.start === '*' ? `<input id="hp-s" data-hi="ostart" inputmode="numeric" value="${esc(P.ostart)}" placeholder="e.g. 301" autocomplete="off" style="margin-top:8px;max-width:220px">` : ''}
      ${cont ? `<button class="btn sm" style="margin-top:8px" data-h="cont" data-v="${cont}">${esc(c.pfx + c.start)} is already on site – start at ${esc(c.pfx + cont)}</button>` : ''}
      <h3>How many</h3><div class="stp"><button data-h="dec" aria-label="One fewer">−</button><b>${P.n}</b><button data-h="inc" aria-label="One more">+</button>${[3, 5, 10, 20].map(k => `<button class="chip ${P.n === k ? 'on' : ''}" data-h="setn" data-v="${k}">${k}</button>`).join('')}</div>
      <div class="hp-pre">${it.length ? it.map(x => `<span class="tag ${x.d ? 'gone' : 'ok'}">${esc(x.n)}</span>`).join('') : '<span class="hint">Pick a type and a start number.</span>'}</div>
      ${it.some(x => x.d) ? '<p class="hint">Crossed out: already on this site, so skipped.</p>' : ''}
      <div class="row"><button class="btn" data-h="more" ${g.length ? '' : 'disabled'}>+ Another type</button><span class="sp"></span><button class="btn" data-h="cancel">Cancel</button><button class="btn pri" data-h="ok" ${fresh ? '' : 'disabled'}>Add ${fresh} hole${fresh === 1 ? '' : 's'}</button></div></div></div>`;
      o.querySelectorAll('[data-h]').forEach(
        b =>
          (b.onclick = () => {
            const h = b.dataset.h;
            if (h === 'set') {
              P[b.dataset.k] = b.dataset.v;
              return draw(b.dataset.v === '*' ? (b.dataset.k === 'pfx' ? 'hp-o' : 'hp-s') : null);
            }
            if (h === 'inc') P.n = Math.min(200, P.n + 1);
            if (h === 'dec') P.n = Math.max(1, P.n - 1);
            if (h === 'setn') P.n = +b.dataset.v;
            if (h === 'cont') {
              P.ostart = b.dataset.v;
              P.start = STARTS.includes(P.ostart) ? P.ostart : '*';
            }
            if (h === 'rmb') P.batches.splice(+b.dataset.i, 1);
            if (h === 'more') {
              P.batches.push(cur());
              P.n = 5;
            }
            if (h === 'cancel') return done(null);
            if (h === 'ok') {
              const c2 = cur();
              if (PFX.includes(c2.pfx)) S.settings.lastPfx = c2.pfx;
              if (STARTS.includes(c2.start)) S.settings.lastStart = c2.start;
              save('meta');
              return done(
                items()
                  .filter(x => !x.d)
                  .map(x => x.n),
              );
            }
            draw();
          }),
      );
      o.querySelectorAll('[data-hi]').forEach(
        i =>
          (i.oninput = () => {
            P[i.dataset.hi] = i.value;
            draw(i.id);
          }),
      );
      if (focusId) {
        const f = document.getElementById(focusId);
        if (f) {
          f.focus();
          const l = f.value.length;
          try {
            f.setSelectionRange(l, l);
          } catch (e) {}
        }
      }
    }
    draw();
  });
}
function addNames(s, names) {
  const ex = new Set(s.holes.filter(h => !h.deleted).map(h => h.name.toLowerCase()));
  let n = 0;
  for (const nm of names) {
    if (ex.has(nm.toLowerCase())) continue;
    ex.add(nm.toLowerCase());
    s.holes.push({ id: uid(), name: nm });
    n++;
  }
  s.updated = now();
  return n;
}

function vSite(s) {
  const hs = holesOf(s);
  let h = `<div class="row sitehead"><h1 class="sp">${esc(s.name)}</h1><button class="btn pri" data-a="${APPINFO.newAct}" data-id="${s.id}" ${hs.length ? '' : 'disabled'}>${APPINFO.start}</button></div>
  <div class="grid" style="margin-top:14px"><label class="f">Site name<input id="s-name" data-sf="name" value="${esc(s.name)}"></label><label class="f">Client <small>optional</small><input id="s-client" data-sf="client" value="${esc(s.client || '')}"></label><label class="f">Job / project ref <small>optional</small><input id="s-ref" data-sf="ref" value="${esc(s.ref || '')}"></label></div>
  <h2 style="margin:22px 0 6px">${WELLS ? 'Boreholes' : APPINFO.holes === 'pit' ? 'Pits' : 'Holes / locations'}</h2><p class="hint">${
    WELLS
      ? 'Listed alphabetically. Response zone, installed depth and coordinates are all optional. With depths the app warns about flooded response zones and silting; with a level (mAOD) exports also give groundwater in mAOD.'
      : 'Listed alphabetically. Coordinates and level are optional.'
  }</p>`;
  h +=
    `<div class="scroll htbl"><table><thead><tr><th>Hole</th>${WELLS ? '<th>RZ top<br>(m)</th><th>RZ base<br>(m)</th><th>Installed<br>depth (m)</th>' : ''}<th>Easting</th><th>Northing</th><th>Level<br>(mAOD)</th><th></th></tr></thead><tbody>` +
    hs
      .map(
        (b, i) =>
          `<tr><td><input id="b-n-${b.id}" data-bf="name" data-id="${b.id}" value="${esc(b.name)}" style="width:100px"></td>${WELLS ? `<td><input id="b-t-${b.id}" class="n" inputmode="decimal" data-bf="rzTop" data-id="${b.id}" value="${esc(b.rzTop || '')}" style="width:78px"></td><td><input id="b-b-${b.id}" class="n" inputmode="decimal" data-bf="rzBase" data-id="${b.id}" value="${esc(b.rzBase || '')}" style="width:78px"></td><td><input id="b-d-${b.id}" class="n" inputmode="decimal" data-bf="depth" data-id="${b.id}" value="${esc(b.depth || '')}" style="width:78px"></td>` : ''}${['e', 'n', 'aod'].map(k => `<td><input id="b-${k}-${b.id}" class="n" inputmode="decimal" data-bf="${k}" data-id="${b.id}" value="${esc(b[k] || '')}" style="width:${k === 'aod' ? 82 : 104}px"></td>`).join('')}<td><button class="btn sm warn" data-a="bhdel" data-id="${b.id}" aria-label="Remove ${esc(b.name)}">Remove</button></td></tr>`,
      )
      .join('') +
    `</tbody></table></div>`;
  if (!hs.length) h += `<div class="empty">No ${APPINFO.holes}s yet.</div>`;
  h += `<div class="card"><div class="row"><button class="btn pri big" data-a="hpick">+ Add holes</button><span class="hint">Pick ${APPINFO.pfx.join(', ')}…, a start number and how many.</span></div><details style="margin-top:12px"><summary style="cursor:pointer;font-weight:700;min-height:36px">Or type names</summary><label class="f" style="margin-top:6px">One per line or separated by commas<textarea id="s-add" placeholder="${APPINFO.pfx[0]}01, ${APPINFO.pfx[0]}02"></textarea></label><div class="row" style="margin-top:10px"><button class="btn dark" data-a="bhadd">Add these</button></div></details></div>
  <div class="row" style="margin-top:24px"><button class="btn warn" data-a="sitedel">Delete site</button></div>`;
  return h;
}
A.coords = async () => {
  const v = visit(S.ui.visit),
    s = site(v.siteId),
    b = s.holes.find(h => h.id === S.ui.bh);
  if (!b) return;
  const inp = (k, l, hint) =>
    `<label class="f" style="margin-top:10px">${l} <small>${hint}</small><input data-m="${k}" inputmode="decimal" autocomplete="off" value="${esc(b[k] || '')}"></label>`;
  const two = (a, b2) => `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${a}${b2}</div>`;
  const res = await ask(
    'Coordinates: ' + b.name,
    `<p class="hint">Optional, and kept with the hole for every round.</p>${two(inp('e', 'Easting', 'm, National Grid'), inp('n', 'Northing', 'm, National Grid'))}${inp('aod', 'Height of well (mAOD)', 'the point you dip from')}`,
    [
      { l: 'Cancel' },
      ...(hasCo(b) ? [{ l: 'Clear', v: 'clr', c: 'warn' }] : []),
      { l: 'Save', v: 1, c: 'pri' },
    ],
  );
  if (res) {
    const t = x =>
      String(x || '')
        .trim()
        .replace(',', '.');
    if (res.v === 'clr') {
      b.e = b.n = b.aod = '';
    } else {
      const e = t(res.vals.e),
        n = t(res.vals.n),
        a = t(res.vals.aod),
        bad = [];
      if (e && !(num(e) >= 0 && num(e) <= 700000)) bad.push('easting');
      if (n && !(num(n) >= 0 && num(n) <= 1300000)) bad.push('northing');
      if (a && isNaN(num(a))) bad.push('level');
      b.e = e;
      b.n = n;
      b.aod = a;
      if (bad.length) toast('Saved – check the ' + bad.join(' and '));
    }
    s.updated = now();
    save('meta');
  }
  if (IS_DIPS && S.ui.v === 'visit') renderSheet();
  else render();
};
A.nav = el => {
  if (IS_GAS) swStopIfLeaving();
  return go(Object.assign({}, S.ui, { v: el.dataset.v }));
};
A.newsite = async () => {
  const res = await ask(
    'New site',
    `<label class="f">Site name<input data-m="name" placeholder="e.g. Riverside Phase 2"></label><label class="f" style="margin-top:10px">Job ref <small>optional</small><input data-m="ref" autocomplete="off"></label>`,
    [{ l: 'Cancel' }, { l: 'Next: holes ›', v: 1, c: 'pri' }],
  );
  if (!res || !res.vals.name.trim()) return;
  const s = {
    id: uid(),
    name: res.vals.name.trim(),
    ref: (res.vals.ref || '').trim(),
    holes: [],
    updated: now(),
  };
  S.sites.push(s);
  save('meta');
  go({ v: 'site', site: s.id });
  const names = await holePicker(s);
  if (names && names.length) {
    addNames(s, names);
    save('meta');
    render();
    toast(names.length + ' holes added');
  }
};
A.demo = () => {
  const s = {
    id: uid(),
    name: 'Practice site',
    ref: 'PRACTICE',
    holes: [
      { id: uid(), name: 'BH01', rzTop: '1.0', rzBase: '4.0', depth: '4.0' },
      { id: uid(), name: 'BH02', rzTop: '1.0', rzBase: '5.0', depth: '5.0' },
      { id: uid(), name: 'WS03', rzTop: '0.5', rzBase: '3.0', depth: '3.0' },
    ],
    updated: now(),
  };
  S.sites.push(s);
  save('meta');
  render();
  toast('Practice site added – start a visit to try it');
};
A.opensite = el => go({ v: 'site', site: el.dataset.id });
A.openvisit = el => go({ v: 'visit', visit: el.dataset.id });
A.hpick = async () => {
  const s = site(S.ui.site);
  const names = await holePicker(s);
  if (!names || !names.length) return;
  const n = addNames(s, names);
  save('meta');
  render();
  toast(n + ' hole' + (n === 1 ? '' : 's') + ' added');
};
A.bhadd = () => {
  const s = site(S.ui.site),
    t = document.getElementById('s-add').value;
  const ex = new Set(s.holes.filter(x => !x.deleted).map(h => h.name.toLowerCase()));
  let dup = 0;
  t.split(/[\n,;]+/)
    .map(x => x.trim())
    .filter(Boolean)
    .forEach(n => {
      if (ex.has(n.toLowerCase())) {
        dup++;
        return;
      }
      ex.add(n.toLowerCase());
      s.holes.push({ id: uid(), name: n });
    });
  s.updated = now();
  save('meta');
  render();
  if (dup) toast(dup + ' already on the list, skipped');
};
A.bhup = el => moveBh(el.dataset.id, -1);
A.bhdn = el => moveBh(el.dataset.id, 1);
function moveBh(id, d) {
  const s = site(S.ui.site),
    live = s.holes.filter(x => !x.deleted),
    i = live.findIndex(h => h.id === id),
    j = i + d;
  if (j < 0 || j >= live.length) return;
  const a = s.holes.indexOf(live[i]),
    b = s.holes.indexOf(live[j]);
  [s.holes[a], s.holes[b]] = [s.holes[b], s.holes[a]];
  s.updated = now();
  save('meta');
  render();
}
A.bhdel = async el => {
  const s = site(S.ui.site),
    b = s.holes.find(h => h.id === el.dataset.id);
  const used = S.visits.some(v => !v.deleted && v.holes[b.id]);
  const r = await ask(
    'Remove ' + b.name + '?',
    used
      ? '<p>It has readings on earlier visits. Those are kept in backups but the hole will no longer show.</p>'
      : '<p>It will be removed from this site.</p>',
    [{ l: 'Keep' }, { l: 'Remove', v: 1, c: 'warn' }],
  );
  if (!r) return;
  b.deleted = true;
  s.updated = now();
  save('meta');
  render();
};
A.sitedel = async () => {
  const s = site(S.ui.site);
  const r = await ask(
    'Delete ' + s.name + '?',
    '<p>The site and all its visits will be hidden. Export a backup first if you might need them.</p>',
    [{ l: 'Keep' }, { l: 'Delete', v: 1, c: 'warn' }],
  );
  if (!r) return;
  s.deleted = true;
  s.updated = now();
  S.visits
    .filter(v => v.siteId === s.id)
    .forEach(v => {
      v.deleted = true;
      markDirty(v.id);
    });
  save('meta');
  go({ v: 'home' });
};
A.visitdel = async () => {
  const v = visit(S.ui.visit);
  const r = await ask(
    'Delete this visit?',
    '<p>All readings for this visit will be removed from the list.</p>',
    [{ l: 'Keep' }, { l: 'Delete', v: 1, c: 'warn' }],
  );
  if (!r) return;
  v.deleted = true;
  save(v.id);
  go({ v: 'home' });
};
