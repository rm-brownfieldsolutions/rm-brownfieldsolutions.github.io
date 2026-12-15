// The parts of a hole's steps: weather/ground conditions, PID and its stopwatch,
// 'can't monitor', dips, cover/tap condition, and the 'before you leave' checks.

A.envchip = el => {
  const c = curCtx();
  touchStart(c.r);
  S.ui.af = null;
  c.r.env[el.dataset.f] = c.r.env[el.dataset.f] === el.dataset.v ? '' : el.dataset.v;
  save(c.v.id);
  render();
};
A.envlater = () => {
  const c = curCtx();
  c.r.envLater = true;
  save(c.v.id);
  render();
};
A.envnow = () => {
  const c = curCtx();
  c.r.envLater = false;
  save(c.v.id);
  render();
};
const swEl = sw => (sw ? (sw.acc || 0) + (sw.on ? now() - sw.at : 0) : 0);
function swStopIfLeaving() {
  if (S.ui.v !== 'hole' || STEPS[stepIdx()].k !== 'pid') return;
  const v = visit(S.ui.visit),
    r = v && v.holes[S.ui.bh];
  if (r && r.pid.sw && r.pid.sw.on) {
    r.pid.sw.acc = swEl(r.pid.sw);
    r.pid.sw.on = false;
    save(v.id);
  }
}
A.pidsw = () => {
  const c = curCtx(),
    sw = c.r.pid.sw || (c.r.pid.sw = { at: now(), acc: 0, on: false });
  if (sw.on) {
    sw.acc = swEl(sw);
    sw.on = false;
  } else {
    sw.at = now();
    sw.on = true;
  }
  save(c.v.id);
  render();
};
A.pidswr = () => {
  const c = curCtx();
  c.r.pid.sw = { at: now(), acc: 0, on: true };
  save(c.v.id);
  render();
};
A.envcopy = () => {
  const c = curCtx();
  const others = Object.entries(c.v.holes)
    .filter(([id, r]) => id !== S.ui.bh && (has(r.env.atm) || r.env.ground || r.env.wind))
    .sort((a, b) => (b[1].start || 0) - (a[1].start || 0));
  if (!others.length) {
    toast('No other hole with conditions yet on this visit');
    return;
  }
  c.r.env = Object.assign({}, others[0][1].env);
  c.r.envLater = false;
  touchStart(c.r);
  save(c.v.id);
  render();
  toast('Copied – check the pressure is still right');
};
A.nm = async () => {
  const reasons = [
    'Flooded',
    'No access',
    'Cannot locate',
    'Damaged / destroyed',
    'Tap or cover seized',
    'Other',
  ];
  const r = await ask(
    "Can't monitor this hole",
    `<div class="chips">${reasons.map((x, i) => `<button class="chip ${i ? '' : 'on'}" data-mc="reason" data-v="${x}">${x}</button>`).join('')}</div><label class="f" style="margin-top:12px">Details <small>optional</small><textarea data-m="note" placeholder="e.g. car parked over cover, tried 10:40 and 13:15"></textarea></label>`,
    [{ l: 'Back' }, { l: 'Record', v: 1, c: 'pri' }],
  );
  if (!r) return;
  const c = curCtx();
  for (const key of ['frun', 'run'])
    if (isLive(c.r[key])) {
      c.r.cancelled.push(Object.assign({}, c.r[key], { cancelReason: 'hole not monitored' }));
      c.r[key] = null;
      unwake();
    }
  c.r.notMon = { reason: r.vals.reason || 'Other', note: r.vals.note || '', at: now() };
  save(c.v.id);
  render();
};
A.unnm = () => {
  const c = curCtx();
  c.r.notMon = null;
  save(c.v.id);
  render();
};
A.pidu = el => {
  const c = curCtx();
  touchStart(c.r);
  c.r.pid.used = el.dataset.v === '1';
  S.ui.af = null;
  save(c.v.id);
  render();
};
A.dipslater = () => {
  const c = curCtx();
  c.r.dipsLater = true;
  save(c.v.id);
  render();
};
A.gwdry = () => {
  const c = curCtx();
  touchStart(c.r);
  c.r.dips.gwDry = !c.r.dips.gwDry;
  if (c.r.dips.gwDry) {
    c.r.dips.gw = '';
    S.ui.af = 'base';
    kfresh = true;
  }
  save(c.v.id);
  render();
};
A.leave = el => {
  const c = curCtx();
  touchStart(c.r);
  c.r.leave = c.r.leave || {};
  c.r.leave[el.dataset.k] = !c.r.leave[el.dataset.k];
  buzz();
  save(c.v.id);
  render();
};
A.leavego = async el => {
  const c = curCtx(),
    id = el.dataset.id,
    miss = c && !c.r.notMon ? LEAVE.filter(([k]) => !(c.r.leave || {})[k]) : [];
  if (miss.length) {
    const res = await ask(
      'Before you leave',
      `<p class="big" style="margin:0 0 6px">Not ticked yet:</p>${miss.map(([, l]) => `<p class="big" style="margin:4px 0"><b>☐ ${l}</b></p>`).join('')}`,
      [
        { l: 'Leave anyway', v: 'go', c: 'warn' },
        { l: 'Tick all & go', v: 'all', c: 'pri' },
      ],
    );
    if (!res) return;
    if (res.v === 'all') {
      c.r.leave = c.r.leave || {};
      LEAVE.forEach(([k]) => (c.r.leave[k] = true));
      save(c.v.id);
    }
  }
  if (id) A.openhole({ dataset: { id } });
  else go({ v: 'visit', visit: S.ui.visit });
};
A.cond = el => {
  const c = curCtx();
  touchStart(c.r);
  c.r.cond[el.dataset.f] = c.r.cond[el.dataset.f] === el.dataset.v ? '' : el.dataset.v;
  save(c.v.id);
  render();
};
A.pm = el => {
  const i = document.getElementById(el.dataset.for);
  let t = i.value.trim();
  i.value = t.startsWith('-') ? t.slice(1) : '-' + t;
  i.dispatchEvent(new Event('input', { bubbles: true }));
  i.dispatchEvent(new Event('change', { bubbles: true }));
  i.focus();
};
A.zero = el => {
  const i = document.getElementById(el.dataset.for);
  i.value = '0';
  i.dispatchEvent(new Event('input', { bubbles: true }));
  i.dispatchEvent(new Event('change', { bubbles: true }));
};
