// Getting around a gas round: opening the round and holes, moving between steps, the
// keypad and which box it types into, the run log, adding a hole mid-round.

A.openlive = () => {
  const L = liveRun();
  if (L) {
    kfresh = true;
    go({
      v: 'hole',
      visit: L.v.id,
      bh: L.id,
      step: STEPS.findIndex(x => x.k === (L.key === 'frun' ? 'flow' : 'gas')),
      af: null,
    });
  }
};
A.newvisit = async el => {
  const s = site(el.dataset.id);
  const prevV = S.visits
    .filter(v => !v.deleted && v.siteId === s.id && vType(v) === 'gas')
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const lastPid = prevV ? !!prevV.pid : !!S.settings.pidDefault;
  const res = await ask(
    'Gas round: ' + s.name,
    `<label class="f">Engineer <small>name or initials</small><input data-m="eng" data-caps autocapitalize="characters" value="${esc(S.settings.operator || '')}" placeholder="e.g. RM" autocomplete="off"></label><label class="f" style="margin-top:10px">Date<input type="date" data-m="date" value="${today()}"></label><p style="font-weight:600;margin:12px 0 6px">PID today?</p><div class="chips">${[
      ['1', 'Yes'],
      ['0', 'No PID'],
    ]
      .map(
        ([k, l]) =>
          `<button class="chip ${(lastPid ? '1' : '0') === k ? 'on' : ''}" data-mc="pid" data-v="${k}">${l}</button>`,
      )
      .join('')}</div>`,
    [{ l: 'Cancel' }, { l: 'Start round', v: 1, c: 'pri' }],
  );
  if (!res) return;
  const eng = (res.vals.eng || '').trim().toUpperCase();
  if (eng) {
    S.settings.operator = eng;
    save('meta');
  }
  const last = prevV;
  const v = {
    id: uid(),
    siteId: s.id,
    date: res.vals.date || today(),
    operator: eng,
    analyser: (last && last.analyser) || S.settings.analyser,
    pidId: last ? last.pidId : '',
    cal: '',
    pid: res.vals.pid ? res.vals.pid === '1' : lastPid,
    notes: '',
    holes: {},
    created: now(),
    updated: now(),
    type: 'gas',
  };
  S.visits.push(v);
  save(v.id);
  go({ v: 'visit', visit: v.id });
};
A.openhole = el => {
  swStopIfLeaving();
  const v = visit(S.ui.visit),
    r = v && v.holes[el.dataset.id];
  let step = 0;
  if (r && isLive(r.frun)) step = STEPS.findIndex(x => x.k === 'flow');
  else if (r && isLive(r.run)) step = STEPS.findIndex(x => x.k === 'gas');
  else if (r && r.start) {
    const i = STEPS.findIndex(x => stepState(v, r, x.k) !== 'ok');
    step = i < 0 ? STEPS.length - 1 : i;
  }
  kfresh = true;
  go({ v: 'hole', visit: S.ui.visit, bh: el.dataset.id, step, af: null });
};
A.step = el => {
  swStopIfLeaving();
  const i = +el.dataset.i;
  S.ui.step = i;
  S.ui.af = null;
  kfresh = true;
  saveNow();
  render();
  const sg = document.querySelector('.stage');
  if (sg) sg.scrollTop = 0;
};
// swipe left / right on a hole screen = next / previous step (the same as tapping the step above)
if (IS_GAS) {
  SWIPE.drag = t => (S.ui.v === 'hole' && t.closest('.stage')) || null;
  SWIPE.side = (dir, t) => {
    if (S.ui.v !== 'hole' || !t.closest('.stage') || document.querySelector('.dlg')) return false;
    const i = stepIdx() + dir;
    if (i < 0 || i >= STEPS.length) return false;
    A.step({ dataset: { i } });
    animIn(document.querySelector('.stage'), dir > 0 ? 'in-fwd' : 'in-back');
    return true;
  };
}
A.focusf = el => {
  S.ui.af = el.dataset.f;
  kfresh = true;
  render();
};
A.kp = el => {
  buzz();
  const key = el.dataset.k,
    c = curCtx();
  if (!c) return;
  const sk = STEPS[stepIdx()].k,
    fs = fdefs(sk, c.v, c.r),
    i = fs.findIndex(f => f.id === S.ui.af);
  if (i < 0) return;
  const f = fs[i];
  if (key === 'next') return moveField(c, fs, i, sk);
  const o = f.s === 'draft' ? (c.run.draft || (c.run.draft = { vals: {}, lod: {} })).vals : c.r[f.s];
  const lodO = f.s === 'draft' ? c.run.draft.lod : null;
  let t = String(o[f.p] ?? '');
  if (key === 'bs') {
    kfresh = false;
    t = t.slice(0, -1);
  } else if (key === 'clr') {
    t = '';
    kfresh = false;
  } else if (key === 'pm') {
    t = t.startsWith('-') ? t.slice(1) : '-' + t;
    kfresh = false;
  } else if (key === 'lod') {
    o[f.p] = '0';
    if (lodO) lodO[f.p] = true;
    if (f.id === 'gw') c.r.dips.gwDry = false;
    touchStart(c.r);
    save(c.v.id);
    return moveField(c, fs, i, sk);
  } else if (key === '.') {
    if (kfresh) t = '';
    kfresh = false;
    if (t.includes('.')) return;
    t = t === '' || t === '-' ? t + '0.' : t + '.';
  } else {
    if (kfresh) t = '';
    kfresh = false;
    if (t.replace(/[-.]/g, '').length >= 7) return;
    t = t === '0' ? key : t === '-0' ? '-' + key : t + key;
  }
  if (lodO) lodO[f.p] = false;
  if (f.id === 'gw') c.r.dips.gwDry = false;
  o[f.p] = t;
  touchStart(c.r);
  save(c.v.id);
  paintTile(f, c.r);
};
function paintTile(f, r) {
  const b = document.querySelector(`[data-a=focusf][data-f="${f.id}"]`);
  if (!b) return render();
  const val = fval(f, r);
  b.classList.toggle('fresh', false);
  b.classList.toggle('bad', badNum(val));
  const tv = b.querySelector('.tv');
  tv.innerHTML =
    (f.id === 'gw' && r.dips.gwDry ? 'NGW' : has(val) ? esc(val) : '<i>–</i>') +
    (flod(f, r) ? '<em>LOD</em>' : '');
}
function moveField(c, fs, i, sk) {
  if (sk === 'flow') {
    if (isLive(c.r.frun)) {
      if (fs[i].id !== 'g_flow') {
        S.ui.af = 'g_flow';
        kfresh = true;
        render();
        return;
      }
      const b = document.querySelector('[data-a=rsave]');
      if (b && !b.disabled) A.rsave();
      else toast('Not due yet – wait for the beep');
      return;
    }
    S.ui.af = i < fs.length - 1 ? fs[i + 1].id : null;
    kfresh = true;
    render();
    return;
  }
  if (i < fs.length - 1) {
    S.ui.af = fs[i + 1].id;
    kfresh = true;
    render();
    return;
  }
  if (sk === 'gas' || sk === 'flow') {
    const b = document.querySelector('[data-a=rsave]');
    if (b && !b.disabled) A.rsave();
    else toast(b ? 'Not due yet – wait for the beep' : '');
    return;
  }
  S.ui.af = sk === 'env' ? null : S.ui.af;
  kfresh = true;
  render();
}
A.runlog = async () => {
  const c = curCtx();
  if (!c || !c.run) return;
  const live = c.run.state !== 'done';
  const r = await ask(
    kindOf(c.run) === 'flow' ? 'Flow readings' : 'Gas readings',
    gasTable(c.run, true),
    live
      ? [
          { l: 'Cancel test…', v: 'cancel', c: 'warn' },
          { l: 'Close', c: 'pri' },
        ]
      : [{ l: 'Close', c: 'pri' }],
  );
  if (r && r.v === 'cancel') A.runcancel();
};
A.vpid = el => {
  const v = visit(S.ui.visit);
  v.pid = el.dataset.v === '1';
  save(v.id);
  render();
};
A.addbhvisit = async () => {
  const v = visit(S.ui.visit),
    s = site(v.siteId);
  const r = await ask(
    'Add a borehole',
    '<label class="f">Borehole name<input data-m="n" placeholder="e.g. BH07"></label>',
    [{ l: 'Cancel' }, { l: 'Add', v: 1, c: 'pri' }],
  );
  if (!r || !r.vals.n.trim()) return;
  if (s.holes.some(h => !h.deleted && h.name.toLowerCase() === r.vals.n.trim().toLowerCase())) {
    toast('Already on the list');
    return;
  }
  const b = { id: uid(), name: r.vals.n.trim() };
  s.holes.push(b);
  s.updated = now();
  save('meta');
  go({ v: 'hole', visit: v.id, bh: b.id });
};

// which record a typed box belongs to (used by the input listener in core/events.js)
function scopeObj(sc) {
  if (sc === 'settings') return S.settings;
  const c = curCtx();
  if (!c) return null;
  if (sc === 'rec') return c.r;
  if (sc === 'draft') return c.run ? (c.run.draft || (c.run.draft = { vals: {}, lod: {} })).vals : null;
  return c.r[sc];
}
