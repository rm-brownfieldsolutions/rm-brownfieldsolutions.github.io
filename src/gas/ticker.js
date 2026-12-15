// The run clock: every half second updates the timer, prompts when a reading is due.

function tick(force) {
  const swn = document.querySelector('[data-tick=pidsw]');
  if (swn) {
    const v = visit(S.ui.visit),
      r = v && v.holes[S.ui.bh];
    if (r && r.pid.sw) swn.textContent = mmss(swEl(r.pid.sw) / 1000);
  }
  const L = liveRun();
  if (!L) return;
  const run = L.run,
    inf = runInfo(run);
  if (run.state === 'running' && inf.pending.length > lastPending) beep();
  const changed = inf.pending.length !== lastPending;
  lastPending = inf.pending.length;
  const sameHole = S.ui.v === 'hole' && S.ui.bh === L.id && S.ui.visit === L.v.id;
  const onIt = sameHole && STEPS[stepIdx()].k === (L.key === 'frun' ? 'flow' : 'gas');
  if (sameHole && !onIt) {
    const pl = document.querySelector('[data-tick=pill]');
    if (pl) pl.textContent = mmss(inf.t);
    return;
  }
  if (onIt) {
    if (changed || force) {
      rerunPanel();
      return;
    }
    const t = document.querySelector('[data-tick=rt]');
    if (t) t.textContent = mmss(inf.t);
    const st = document.querySelector('[data-tick=st]');
    if (st && !inf.pending.length && run.state === 'running') st.textContent = `Next ${mmss(inf.nextIn)}`;
    const pl = document.querySelector('[data-tick=pill]');
    if (pl) pl.textContent = mmss(inf.t);
    const b = document.querySelector('[data-tick=bar]');
    if (b && run.state === 'running' && inf.nextIn !== null)
      b.style.width = Math.min(100, 100 * (1 - inf.nextIn / run.interval)) + '%';
  } else {
    const b = document.querySelector('[data-tick=bn]');
    if (b) b.textContent = mmss(inf.t);
    if (changed) banner();
  }
}
