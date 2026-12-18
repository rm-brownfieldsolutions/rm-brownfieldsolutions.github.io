// GW dips round: the hole grid (green when done), the dips sheet with its keypad,
// notes, 'logged by other', undo, and starting a dips round.

const dDone = r => !!r && (r.other || r.saved);
const dGwTxt = d => (d.dry ? 'NGW' : has(d.gw) ? d.gw + ' m' : '–');
function dProblems(d, b, v) {
  const out = [];
  if (!d) return out;
  const gw = num(d.gw),
    base = num(d.base);
  if (badNum(d.gw)) out.push(['red', 'Groundwater entry is not a number']);
  if (badNum(d.base)) out.push(['red', 'Base entry is not a number']);
  if (!d.dry && !isNaN(gw) && !isNaN(base) && gw > base)
    out.push(['red', `Water (${gw} m) is deeper than the base (${base} m). Check dips.`]);
  const p = v && lastDip(v, b.id);
  if (p && !isNaN(base)) {
    const pb = num(p.base);
    if (!isNaN(pb) && Math.abs(pb - base) > 0.3)
      out.push(['amb', `Base changed by ${fmtv(base - pb)} m since last dipped (${pb} m).`]);
  }
  return out;
}
function vDips(v) {
  const s = site(v.siteId),
    hs = holesOf(s),
    f = S.ui.flt || 'all';
  const done = hs.filter(b => dDone(v.holes[b.id])).length;
  const shown = hs.filter(b => f === 'all' || (f === 'todo' ? !dDone(v.holes[b.id]) : dDone(v.holes[b.id])));
  let h = `<div class="row"><h1 class="sp">${esc(s.name)}<br><span class="mut" style="font-size:.6em">Dips round · ${esc(dstr(v.date))}${v.operator ? ' · ' + esc(v.operator) : ''}</span></h1><button class="btn sm" data-a="nav" data-v="export">Export</button></div>
  <div class="prog"><div class="pbar"><i style="width:${hs.length ? (100 * done) / hs.length : 0}%"></i></div><b>${done}/${hs.length}</b></div>
  <div class="chips" style="margin-bottom:12px">${[
    ['all', 'All'],
    ['todo', 'To do (' + (hs.length - done) + ')'],
    ['done', 'Done (' + done + ')'],
  ]
    .map(([k, l]) => `<button class="chip ${f === k ? 'on' : ''}" data-a="dflt" data-v="${k}">${l}</button>`)
    .join('')}</div>`;
  if (!shown.length)
    h += `<div class="empty">${f === 'todo' ? 'All holes done ✓' : 'Nothing here yet.'}</div>`;
  h +=
    `<div class="holes">` +
    shown
      .map(b => {
        const r = v.holes[b.id],
          d = dDone(r),
          bad = r && r.saved && dProblems(r, b, null).some(p => p[0] === 'red');
        let val = '',
          st = 'Tap to log';
        if (r && r.other) {
          st = 'Logged by ' + (r.otherWho ? esc(r.otherWho) : 'other');
          val = 'no readings';
        } else if (r && r.saved) {
          st = bad ? 'Check dips' : 'Logged ' + hhmm(r.at);
          val = `GW ${esc(dGwTxt(r))}<br>Base ${has(r.base) ? esc(r.base) + ' m' : '–'}`;
        }
        const hasN = has((v.hnotes || {})[b.id]);
        return `<button class="hc ${d ? 'done' : ''} ${bad ? 'bad' : ''}" data-a="dhole" data-id="${b.id}"><span class="hn">${esc(b.name)}</span><span class="hv">${val}${hasN ? `${val ? '<br>' : ''}<span class="hnote">Note: ${esc(v.hnotes[b.id].length > 28 ? v.hnotes[b.id].slice(0, 27) + '…' : v.hnotes[b.id])}</span>` : ''}</span><span class="hs">${st}</span></button>`;
      })
      .join('') +
    `</div>`;
  h += `<details class="card" style="margin-top:22px"><summary style="cursor:pointer;font-weight:700;min-height:32px">Round details</summary><div class="grid" style="margin-top:10px"><label class="f">Date<input type="date" id="v-date" data-vf="date" value="${esc(v.date)}"></label><label class="f">Engineer<input id="v-op" data-vf="operator" data-caps autocapitalize="characters" value="${esc(v.operator || '')}"></label></div><label class="f" style="margin-top:10px">Notes<textarea id="v-notes" data-vf="notes">${esc(v.notes || '')}</textarea></label><div class="row" style="margin-top:10px"><button class="btn sm warn" data-a="visitdel">Delete this round</button></div></details>`;
  return h;
}
let ddraft = null,
  daf = 'gw',
  dfresh = true;
// gestures on the dips sheet: pull it down to close, swipe sideways for the next / previous hole
if (IS_DIPS) {
  SWIPE.down = () => S.ui.bh && dClose();
  SWIPE.drag = t => (S.ui.bh && t.closest('.sheet')) || null;
  SWIPE.side = (dir, t) => {
    if (!S.ui.bh || !t.closest('.sheet') || !ddraft) return false;
    const v = visit(S.ui.visit),
      r = v.holes[S.ui.bh] || {};
    if (ddraft.gw !== (r.gw || '') || ddraft.base !== (r.base || '') || ddraft.dry !== !!r.dry) {
      toast('Save this hole first (or Clear), then swipe to the next');
      return false;
    }
    const hs = holesOf(site(v.siteId)),
      i = hs.findIndex(b => b.id === S.ui.bh) + dir;
    if (i < 0 || i >= hs.length) return false;
    dOpen(hs[i].id);
    animIn(document.querySelector('.sheet'), dir > 0 ? 'in-l' : 'in-r');
    return true;
  };
}
function dOpen(id) {
  const v = visit(S.ui.visit),
    r = v.holes[id] || {};
  ddraft = { gw: r.gw || '', base: r.base || '', dry: !!r.dry };
  daf = (ddraft.dry || has(ddraft.gw)) && !has(ddraft.base) ? 'base' : 'gw';
  dfresh = true;
  S.ui.bh = id;
  saveNow();
  renderSheet();
}
function dClose() {
  S.ui.bh = null;
  ddraft = null;
  saveNow();
  render();
}
function syncSheet() {
  const v = S.ui.v === 'visit' && visit(S.ui.visit),
    o = document.getElementById('ovl');
  if (v && vType(v) === 'dips' && S.ui.bh) {
    if (!o.querySelector('.dlg')) renderSheet();
  } else if (o.querySelector('.sheet')) o.innerHTML = '';
}
function renderSheet() {
  const v = visit(S.ui.visit),
    s = v && site(v.siteId),
    b = s && s.holes.find(h => h.id === S.ui.bh),
    o = document.getElementById('ovl');
  if (!b) {
    S.ui.bh = null;
    o.innerHTML = '';
    return;
  }
  const r = v.holes[b.id] || {};
  if (!ddraft) {
    ddraft = { gw: r.gw || '', base: r.base || '', dry: !!r.dry };
    daf = 'gw';
  }
  const p = lastDip(v, b.id);
  const dtile = (k, l) => {
    const val = k === 'gw' && ddraft.dry ? 'NGW' : has(ddraft[k]) ? esc(ddraft[k]) : '<i>–</i>';
    const pv = p ? (k === 'gw' ? dGwTxt(p) : has(p.base) ? p.base + ' m' : '–') : '';
    return `<button class="tile ${daf === k ? 'on' : ''} ${badNum(ddraft[k]) ? 'bad' : ''}" data-a="dtf" data-k="${k}"><span class="tl">${l} <small>m</small></span><span class="tv">${val}</span>${p ? `<span class="tp">last time ${esc(pv)}</span>` : ''}</button>`;
  };
  const key = (x, l, c) => `<button class="${c || ''}" data-a="dkp" data-k="${x}">${l}</button>`;
  const logged = r.other
    ? `<div class="flag okf">Marked as logged by ${esc(r.otherWho || 'someone else')} at ${hhmm(r.at)}</div>`
    : r.saved
      ? `<div class="flag okf">Logged at ${hhmm(r.at)}</div>`
      : '';
  const sc = o.querySelector('.sheet') ? o.querySelector('.sheet').scrollTop : 0;
  o.innerHTML = `<div class="ov shv" data-a="dovclose"><div class="sheet" role="dialog" aria-modal="true" aria-label="Log ${esc(b.name)}">
  <div class="sh-top"><h2>${esc(b.name)}</h2><button class="cbtn ${hasCo(b) ? 'set' : ''}" data-a="coords">${hasCo(b) ? '✓ Coords' : '+ Coords'}</button><button class="cbtn ${has((v.hnotes || {})[b.id]) ? 'set' : ''}" data-a="dnote">${has((v.hnotes || {})[b.id]) ? '✓ Note' : '+ Note'}</button><button class="x" data-a="dclose" aria-label="Close">✕</button></div>
  ${hasCo(b) ? `<p class="coline">${esc(coTxt(b))}</p>` : ''}${has((v.hnotes || {})[b.id]) ? `<p class="coline">Note: ${esc(v.hnotes[b.id])}</p>` : ''}${logged}
  <div class="tiles" style="margin-top:8px">${dtile('gw', 'Groundwater')}${dtile('base', 'Base')}</div>
  ${dProblems(ddraft, b, v)
    .map(x => `<div class="flag ${x[0]}">${esc(x[1])}</div>`)
    .join('')}
  <div class="kp">${key(7, 7)}${key(8, 8)}${key(9, 9)}${key('bs', '⌫', 'fn')}${key(4, 4)}${key(5, 5)}${key(6, 6)}${key('clr', 'Clear', 'fn sm')}${key(1, 1)}${key(2, 2)}${key(3, 3)}<button class="fn sm dry ${ddraft.dry ? 'on' : ''}" data-a="dkp" data-k="dry" ${daf === 'gw' ? '' : 'disabled'}>NGW</button>${key('.', '.')}${key(0, 0)}${key('next', daf === 'gw' ? 'Next: base ›' : 'Save ✓', daf === 'gw' ? 'go nx' : 'go sv')}</div>
  <div class="dacts"><button class="btn" data-a="dother">${r.other ? 'Change who' : 'Logged by other'}</button>${dDone(r) ? `<button class="btn warn" data-a="dundo">Mark not done</button>` : `<button class="btn" data-a="dclose">Cancel</button>`}</div>
  </div></div>`;
  const n = o.querySelector('.sheet');
  if (n) n.scrollTop = sc;
}

// dips round actions
A.newdips = async el => {
  const s = site(el.dataset.id);
  const res = await ask(
    'Dips round: ' + s.name,
    `<label class="f">Engineer <small>name or initials</small><input data-m="eng" data-caps autocapitalize="characters" value="${esc(S.settings.operator || '')}" autocomplete="off"></label><label class="f" style="margin-top:10px">Date<input type="date" data-m="date" value="${today()}"></label>`,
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
    type: 'dips',
    date: res.vals.date || today(),
    operator: eng,
    notes: '',
    holes: {},
    created: now(),
    updated: now(),
  };
  S.visits.push(v);
  save(v.id);
  go({ v: 'visit', visit: v.id, flt: 'all' });
};
A.dflt = el => {
  S.ui.flt = el.dataset.v;
  saveNow();
  render();
};
A.dhole = el => {
  dOpen(el.dataset.id);
  animIn(document.querySelector('.sheet'), 'in-sheet');
};
A.dclose = () => dClose();
A.dovclose = (el, e) => {
  if (e && e.target === el) dClose();
};
A.dtf = el => {
  daf = el.dataset.k;
  dfresh = true;
  renderSheet();
};
A.dkp = el => {
  buzz();
  const k = el.dataset.k;
  if (!ddraft) return;
  if (k === 'next') {
    if (daf === 'gw') {
      daf = 'base';
      dfresh = true;
      return renderSheet();
    }
    return A.dsave();
  }
  if (k === 'dry') {
    if (daf !== 'gw') return;
    ddraft.dry = !ddraft.dry;
    if (ddraft.dry) {
      ddraft.gw = '';
      daf = 'base';
      dfresh = true;
    }
    return renderSheet();
  }
  let t = String(ddraft[daf] || '');
  if (k === 'bs') {
    t = t.slice(0, -1);
    dfresh = false;
  } else if (k === 'clr') {
    t = '';
    dfresh = false;
  } else if (k === '.') {
    if (dfresh) t = '';
    dfresh = false;
    if (t.includes('.')) return;
    t = (t || '0') + '.';
  } else {
    if (dfresh) t = '';
    dfresh = false;
    if (t.replace('.', '').length >= 6) return;
    t = t === '0' ? k : t + k;
  }
  ddraft[daf] = t;
  if (daf === 'gw') ddraft.dry = false;
  renderSheet();
};
A.dsave = () => {
  if (!ddraft) return;
  if (!ddraft.dry && !has(ddraft.gw) && !has(ddraft.base)) {
    toast('Nothing entered yet');
    return;
  }
  const v = visit(S.ui.visit),
    id = S.ui.bh,
    b = site(v.siteId).holes.find(h => h.id === id);
  v.holes[id] = {
    gw: ddraft.dry ? '' : ddraft.gw,
    dry: ddraft.dry,
    base: ddraft.base,
    saved: true,
    at: now(),
  };
  save(v.id);
  dClose();
  toast(b.name + ' logged ✓  ·  Cap back on, cover closed', 4200);
};
A.dother = async () => {
  const v = visit(S.ui.visit),
    id = S.ui.bh,
    prev = v.holes[id] || {};
  const res = await ask(
    'Logged by someone else',
    `<label class="f">Who logged it? <small>optional, initials are fine</small><input data-m="who" value="${esc(prev.otherWho || S.settings.lastOther || '')}" autocomplete="off"></label>`,
    [{ l: 'Cancel' }, { l: 'Mark done ✓', v: 1, c: 'pri' }],
  );
  if (!res) {
    renderSheet();
    return;
  }
  const who = (res.vals.who || '').trim();
  if (who) {
    S.settings.lastOther = who;
    save('meta');
  }
  v.holes[id] = { other: true, otherWho: who, at: now() };
  save(v.id);
  toast('Marked done');
  dClose();
};
A.dnote = async () => {
  const v = visit(S.ui.visit),
    id = S.ui.bh,
    b = site(v.siteId).holes.find(h => h.id === id),
    cur = (v.hnotes || {})[id] || '';
  const res = await ask(
    'Note: ' + b.name,
    `<label class="f">Anything to record for this hole<textarea data-m="t" rows="3" placeholder="e.g. cap missing, water cloudy">${esc(cur)}</textarea></label>`,
    [
      { l: 'Cancel' },
      ...(cur ? [{ l: 'Delete', v: 'del', c: 'warn' }] : []),
      { l: 'Save note', v: 1, c: 'pri' },
    ],
  );
  if (res) {
    v.hnotes = v.hnotes || {};
    const t = res.v === 'del' ? '' : (res.vals.t || '').trim();
    if (t) v.hnotes[id] = t;
    else delete v.hnotes[id];
    save(v.id);
  }
  renderSheet();
};
A.dundo = async () => {
  const v = visit(S.ui.visit),
    id = S.ui.bh;
  const res = await ask(
    'Mark not done?',
    '<p>Any readings saved for this hole on this round will be cleared.</p>',
    [{ l: 'Keep' }, { l: 'Mark not done', v: 1, c: 'warn' }],
  );
  if (!res) {
    renderSheet();
    return;
  }
  delete v.holes[id];
  save(v.id);
  dClose();
};
