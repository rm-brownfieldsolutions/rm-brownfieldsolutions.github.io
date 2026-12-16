// Readings and runs: saving a reading, auto-finishing a run (flow reads 0, gas readings
// steady), and the run buttons (start, pause, finish, cancel, redo, edit a reading).

function curCtx() {
  const v = visit(S.ui.visit);
  if (!v) return null;
  const r = rec(v, S.ui.bh, true),
    key = runKey();
  return { v, r, run: r[key], key };
}
function touchStart(r) {
  if (!r.start) r.start = now();
}
function saveReading(c, k, entry) {
  const run = c.run,
    inf = runInfo(run),
    due = slotDue(run, k);
  const at = inf.t;
  const t = k === 0 ? 0 : run.pace === 'paced' ? Math.round(at) : slotAt(run, k);
  run.r[k] = Object.assign({ t, at, due: due ?? at, ts: now(), late: due !== null && at - due > 10 }, entry);
}
function rerunPanel() {
  render();
}
function finishRun(c, why) {
  const run = c.run;
  if (run.state === 'paused') {
    run.pausedMs += now() - run.pausedAt;
    run.pausedAt = 0;
  }
  run.state = 'done';
  run.endAt = now();
  if (why) run.autoEnd = why;
  else delete run.autoEnd;
  delete run.draft;
  unwake();
  S.ui.af = null;
  kfresh = true;
  save(c.v.id);
}
function nextStepAfter(k) {
  const c = curCtx();
  let i = STEPS.findIndex(x => x.k === k) + 1;
  while (i < STEPS.length - 1 && c && stepState(c.v, c.r, STEPS[i].k) === 'ok') i++;
  return i;
}
function afterEntry(c) {
  c.run.draft = { vals: {}, lod: {} };
  save(c.v.id);
  const inf = runInfo(c.run);
  lastPending = inf.pending.length;
  S.ui.af = null;
  kfresh = true;
  if (c.run.state === 'running' && !inf.pending.length) {
    const zr = kindOf(c.run) === 'flow' ? zeroRun(c.run) : 0,
      firstZero = zr === 1 && readingsOf(c.run, true).length === 1;
    // a single flow reading of 0 ends the flow run
    if (zr >= 1) {
      finishRun(c, firstZero ? 'flow 0 at start' : 'flow 0');
      beep();
      const why = firstZero ? 'No flow at start' : 'Flow read 0';
      if (!has(paOf(c.r))) {
        S.ui.af = 'dp';
        kfresh = true;
        render();
        toast(why + ' – flow run finished. Now enter the relative pressure (Pa).');
        return;
      }
      S.ui.step = nextStepAfter('flow');
      render();
      toast(why + ' – flow run finished. Now ' + STEPS[stepIdx()].l + '.');
      return;
    }
    if (kindOf(c.run) === 'gas') {
      const ks = Object.keys(c.run.r).map(Number),
        last = c.run.r[Math.max(...ks)];
      if (c.run.ext && last && last.t >= LONG_RUN) {
        finishRun(c, '10 minutes');
        beep();
        render();
        toast('10 minutes reached – gas run finished');
        return;
      }
      const sc = steadyCount(c.run);
      if (!c.run.ext && sc >= STEADY_N && !c.run.offered) {
        c.run.offered = true;
        save(c.v.id);
        render();
        offerFinish();
        return;
      }
    }
  }
  render();
}
async function offerFinish() {
  beep();
  const c0 = curCtx();
  if (!c0 || !c0.run) return;
  const sc = steadyCount(c0.run);
  const res = await ask(
    'Readings have stabilised',
    `<p class="big">The last ${sc} readings are exactly the same. Finish the gas run now, or carry on to ${mmss(LONG_RUN)}?</p>`,
    [
      { l: `Carry on to ${mmss(LONG_RUN)}`, v: 'ext' },
      { l: 'Finish ✓', v: 'fin', c: 'pri' },
    ],
  );
  const c = curCtx();
  if (!c || !c.run || c.run.state === 'done') return;
  if (res && res.v === 'fin') {
    const inf = runInfo(c.run);
    for (const k of inf.pending) saveReading(c, k, { skip: true, vals: {} });
    finishRun(c, 'steady 5');
    render();
  } else {
    c.run.ext = true;
    save(c.v.id);
    render();
    toast(`Carrying on – it finishes itself at ${mmss(LONG_RUN)}`);
  }
}

// run buttons
let lastPending = 0;
A.runstart = () => {
  unlockAudio();
  const c = curCtx();
  const L = liveRun();
  if (L) {
    toast('Another run is still open – finish it first');
    return;
  }
  touchStart(c.r);
  c.r[c.key] = {
    kind: c.key === 'frun' ? 'flow' : 'gas',
    state: 'running',
    startAt: now(),
    pausedMs: 0,
    pausedAt: 0,
    interval: Math.max(5, +S.settings.interval || 30),
    pace: S.settings.pace,
    // gas runs follow TP01 (0:00, 0:30, 1:00, then every minute) unless Settings says otherwise
    timing: c.key === 'frun' ? 'interval' : S.settings.gasTiming || 'tp01',
    gases: gases().map(g => g.k),
    r: {},
    draft: { vals: {}, lod: {} },
  };
  S.ui.af = null;
  kfresh = true;
  lastPending = 1;
  save(c.v.id);
  render();
  wake();
};
A.runpause = () => {
  const c = curCtx();
  c.run.state = 'paused';
  c.run.pausedAt = now();
  save(c.v.id);
  rerunPanel();
};
A.runresume = () => {
  unlockAudio();
  const c = curCtx();
  c.run.pausedMs += now() - c.run.pausedAt;
  c.run.pausedAt = 0;
  c.run.state = 'running';
  save(c.v.id);
  rerunPanel();
  wake();
};
A.runfinish = async () => {
  const c = curCtx(),
    inf = runInfo(c.run),
    flow = kindOf(c.run) === 'flow';
  const n = readingsOf(c.run, false).filter(x => !x.skip).length;
  if (n === 0) {
    const r = await ask(flow ? 'No flow readings yet' : 'No borehole readings yet', '<p>Finish anyway?</p>', [
      { l: 'Keep going' },
      { l: 'Finish', v: 1, c: 'warn' },
    ]);
    if (!r) return;
  } else if (inf.pending.length) {
    const r = await ask(
      `${inf.pending.length} reading${inf.pending.length > 1 ? 's' : ''} not entered`,
      '<p>Mark them as missed and finish?</p>',
      [{ l: 'Go back' }, { l: 'Mark missed & finish', v: 1, c: 'pri' }],
    );
    if (!r) return;
    for (const k of inf.pending) saveReading(c, k, { skip: true, vals: {} });
  } else if (flow && zeroRun(c.run) < 1) {
    const r = await ask("Flow hasn't read 0 yet", `<p>Run time ${mmss(inf.t)}. Finish anyway?</p>`, [
      { l: 'Keep going' },
      { l: 'Finish now', v: 1, c: 'pri' },
    ]);
    if (!r) return;
  } else if (!flow && steadyCount(c.run) < STEADY_N && !c.run.ext) {
    const r = await ask(
      'Not steady yet',
      `<p>Only ${steadyCount(c.run)} identical reading${steadyCount(c.run) === 1 ? '' : 's'} in a row (aiming for ${STEADY_N}). Finish anyway?</p>`,
      [{ l: 'Keep going' }, { l: 'Finish now', v: 1, c: 'pri' }],
    );
    if (!r) return;
  }
  finishRun(c, null);
  render();
};
A.rununfinish = () => {
  const c = curCtx();
  if (liveRun()) {
    toast('Another run is still open – finish it first');
    return;
  }
  c.run.offered = c.run.autoEnd === 'steady 5' ? true : c.run.offered;
  c.run.state = 'paused';
  c.run.pausedAt = c.run.endAt;
  c.run.draft = { vals: {}, lod: {} };
  delete c.run.endAt;
  save(c.v.id);
  render();
  toast('Run reopened, paused. Resume to carry on.');
};
A.runcancel = async () => {
  const r = await ask(
    kindOf(curCtx().run) === 'flow' ? 'Cancel this flow run?' : 'Cancel this gas run?',
    `<p>The readings so far are set aside (kept in the backup, not in reports) and you can start again.</p><div class="chips" style="margin-top:10px">${['Tube came off / leak', 'Analyser fault', 'Wrong hole', 'Started too early', 'Other'].map((x, i) => `<button class="chip ${i ? '' : 'on'}" data-mc="why" data-v="${x}">${x}</button>`).join('')}</div>`,
    [{ l: 'Keep run' }, { l: 'Cancel test', v: 1, c: 'warn' }],
  );
  if (!r) return;
  const c = curCtx();
  c.r.cancelled.push(Object.assign({}, c.run, { cancelReason: r.vals.why, cancelledAt: now() }));
  c.r[c.key] = null;
  unwake();
  save(c.v.id);
  render();
};
A.runredo = async () => {
  const w = kindOf(curCtx().run) === 'flow' ? 'flow run' : 'gas run';
  const r = await ask(
    'Redo the ' + w + '?',
    '<p>The finished run is set aside (kept in the backup) and you start a fresh one.</p>',
    [{ l: 'Keep it' }, { l: 'Redo', v: 1, c: 'warn' }],
  );
  if (!r) return;
  const c = curCtx();
  c.r.cancelled.push(Object.assign({}, c.run, { cancelReason: 'redo', cancelledAt: now() }));
  c.r[c.key] = null;
  save(c.v.id);
  render();
};
A.rsave = async () => {
  const c = curCtx(),
    inf = runInfo(c.run);
  if (!inf.pending.length) return;
  const d = c.run.draft || { vals: {}, lod: {} };
  const F = runFields(c.run);
  const bad = F.filter(g => badNum(d.vals[g.k]));
  if (bad.length) {
    toast(bad.map(g => g.n).join(', ') + ' is not a number');
    S.ui.af = 'g_' + bad[0].k;
    kfresh = true;
    render();
    return;
  }
  const blanks = F.filter(g => !has(d.vals[g.k]));
  if (blanks.length === F.length) {
    toast('Nothing entered. Use No change or Missed.');
    return;
  }
  if (blanks.length) {
    const r = await ask(
      'Some readings blank',
      `<p>${blanks.map(g => g.n).join(', ')} left blank. Save without ${blanks.length > 1 ? 'them' : 'it'}?</p>`,
      [{ l: 'Go back' }, { l: 'Save anyway', v: 1, c: 'pri' }],
    );
    if (!r) return;
  }
  const c2 = curCtx(),
    inf2 = runInfo(c2.run);
  if (!inf2.pending.length) return;
  saveReading(c2, inf2.pending[0], { vals: Object.assign({}, d.vals), lod: Object.assign({}, d.lod) });
  afterEntry(c2);
};
A.rnc = () => {
  const c = curCtx(),
    inf = runInfo(c.run);
  if (!inf.pending.length) return;
  const k = inf.pending[0],
    p = prevFilled(c.run, k);
  if (!p) return;
  saveReading(c, k, { vals: Object.assign({}, p.vals), lod: Object.assign({}, p.lod || {}), nc: true });
  afterEntry(c);
};
A.rskip = () => {
  const c = curCtx(),
    inf = runInfo(c.run);
  if (!inf.pending.length) return;
  saveReading(c, inf.pending[0], { skip: true, vals: {} });
  afterEntry(c);
};
A.rcatch = () => {
  const c = curCtx(),
    inf = runInfo(c.run);
  inf.pending.slice(0, -1).forEach(k => saveReading(c, k, { skip: true, vals: {} }));
  afterEntry(c);
};
A.editr = async el => {
  const c = curCtx(),
    k = +el.dataset.k,
    x = c.run.r[k];
  const res = await ask(
    `Correct ${k === 0 && kindOf(c.run) === 'gas' ? 'ambient' : 'reading ' + mmss(x.t)}`,
    `<div class="ggrid" style="grid-template-columns:repeat(2,minmax(0,1fr))">${runFields(c.run)
      .map(
        g =>
          `<label class="f">${g.n} <small>${g.u}</small><input class="n" inputmode="decimal" data-m="${g.k}" value="${esc(x.skip ? '' : (x.vals[g.k] ?? ''))}"></label>`,
      )
      .join('')}</div><p class="hint">Leave all blank to mark as missed.</p>`,
    [{ l: 'Cancel' }, { l: 'Save', v: 1, c: 'pri' }],
  );
  if (!res) return;
  const vals = {};
  let any = false;
  for (const g of runFields(c.run)) {
    vals[g.k] = (res.vals[g.k] || '').trim();
    if (has(vals[g.k])) any = true;
  }
  const lod = {};
  for (const g of runFields(c.run)) lod[g.k] = num(vals[g.k]) === 0;
  c.run.r[k] = Object.assign(
    {},
    x,
    any ? { vals, lod, skip: false, nc: false, edited: true } : { vals: {}, skip: true, edited: true },
  );
  save(c.v.id);
  render();
};
