// BSL Learn: the two game modes.
//  • Quick-fire: true/false cards, swipe right for true and left for false, 60 seconds, combo multiplier.
//  • Live gas meter: a simulated gas run ticks in reading by reading. Call steady at the right moment, stop the
//    pump when water comes up the tubing, or ring the PM when it won't settle after 10 minutes (TP01).
'use strict';

// ================================================================ Quick-fire
const QF = { secs: 60, gen: ['ambient', 'stable', 'soak'] };
let Q = null;
function qfNext() {
  let q = null;
  if (Math.random() < 0.3) for (let n = 0; n < 8 && !(q && q.type === 'tf'); n++) { const d = DRILLS.find(x => x.id === pick(QF.gen)); q = d && d.make(); }
  if (!q || q.type !== 'tf') { if (!Q.deck.length) Q.deck = shuffle(Object.values(QS).filter(x => x.type === 'tf')); q = Q.deck.pop(); }
  Q.card = q; Q.k++;
}
function qfStart() {
  Q = { score: 0, combo: 0, best: 0, right: 0, wrong: 0, misses: [], deck: [], k: 0, end: Date.now() + QF.secs * 1000, last: null, over: false };
  qfNext(); go({ v: 'quick' });
  clearInterval(QF.timer);
  QF.timer = setInterval(() => {
    if (V.v !== 'quick' || !Q || Q.over) return clearInterval(QF.timer);
    const left = Math.max(0, Q.end - Date.now()), bar = app.querySelector('.qtime i'), n = app.querySelector('.qsecs');
    if (bar) bar.style.width = (left / QF.secs / 10) + '%';
    if (n) n.textContent = Math.ceil(left / 1000);
    if (!left) qfOver();
  }, 200);
}
const mult = () => Math.min(4, 1 + Math.floor(Q.combo / 3));
function qfAnswer(saysTrue) {
  if (!Q || Q.over) return;
  const q = Q.card, ok = saysTrue === q.answer, card = app.querySelector('.qcard');
  if (ok) { Q.score += 10 * mult(); Q.combo++; Q.best = Math.max(Q.best, Q.combo); Q.right++; buzz(12); Q.last = null; }
  else { Q.combo = 0; Q.wrong++; buzz([30, 50, 30]); Q.misses.push(q); Q.last = q; }
  const flyAndNext = () => { qfNext(); render(); };
  if (card && !fx.quiet()) {
    card.style.transition = 'transform .22s ease-in, opacity .22s';
    card.style.transform = `translateX(${saysTrue ? 130 : -130}%) rotate(${saysTrue ? 18 : -18}deg)`; card.style.opacity = '0';
    app.querySelector('.qstage').classList.add(ok ? 'flash-ok' : 'flash-no');
    if (ok && Q.combo % 3 === 0) fx.burst(app.querySelector('.qmult') || card, '');
    setTimeout(flyAndNext, 200);
  } else flyAndNext();
}
function qfOver() {
  Q.over = true; clearInterval(QF.timer);
  const gain = Math.max(5, Math.round(Q.score / 10)), before = todayXp();
  const newBest = Q.score > (P.quick || 0);
  P.quick = Math.max(P.quick || 0, Q.score); P.xp += gain; P.days[today()] = before + gain; save();
  Q.gain = gain; Q.newBest = newBest; render(); if (newBest && Q.score) fx.confetti();
}
VIEWS.quick = () => {
  if (Q.over) return `<main class="end"><div class="big" aria-hidden="true">${Q.newBest && Q.score ? '🏆' : '⚡'}</div><h1>${Q.newBest && Q.score ? 'New best!' : 'Time!'}</h1>
    <div class="tiles"><div class="glass"><b>${Q.score}</b><span>score</span></div><div class="glass"><b>${Q.right}/${Q.right + Q.wrong}</b><span>right</span></div><div class="glass"><b>×${Math.min(4, 1 + Math.floor(Q.best / 3))}</b><span>top combo</span></div></div>
    <p class="mut">+${Q.gain} XP · best ${P.quick}</p>
    ${Q.misses.length ? `<h2>Worth another look</h2><div class="lines glass">${Q.misses.map(q => `<div class="line">${md(q.q)}${q.table ? table(q.table) : ''}<small class="${q.answer ? 'yes' : 'no'}">${q.answer ? 'True' : 'False'}${q.why ? ': ' + md(q.why) : ''}</small></div>`).join('')}</div>` : ''}
    <button class="btn go" data-a="quick">Play again</button><button class="btn alt" data-a="home">Done</button></main>`;
  const q = Q.card, left = Math.max(0, Q.end - Date.now());
  return `<header class="top glass lesson"><button class="ico" data-a="qquit" aria-label="Stop">✕</button>
    <span class="bar big qtime"><i style="width:${left / QF.secs / 10}%"></i></span><span class="qsecs stat">${Math.ceil(left / 1000)}</span></header>
    <main class="quickm"><div class="qscore"><b>${Q.score}</b>${mult() > 1 ? `<span class="qmult combo">×${mult()}</span>` : '<span class="qmult"></span>'}</div>
    <div class="qstage"><div class="qcard glass" data-k="${Q.k}" tabindex="0" aria-describedby="qhelp">
      <span class="kicker">${esc(q.lesson ? q.lesson.course.code + ' · ' + q.lesson.course.title : 'Practice')}</span><p>${md(q.q)}</p>${q.table ? table(q.table) : ''}</div></div>
    <p class="qlast">${Q.last ? `<b>${Q.last.answer ? 'True' : 'False'}</b>: ${md(Q.last.why || '')}` : '&nbsp;'}</p>
    <div class="qbtns"><button class="qb no" data-a="qno" aria-label="False">✕<span>False</span></button><button class="qb yes" data-a="qyes" aria-label="True">✓<span>True</span></button></div>
    <p id="qhelp" class="mut small center">Swipe the card, tap a button, or use ← →</p></main>`;
};
Object.assign(A, {
  quick: () => qfStart(),
  qyes: () => qfAnswer(true),
  qno: () => qfAnswer(false),
  qquit: () => { clearInterval(QF.timer); if (Q) Q.over = true; go({ v: 'home' }); },
});
// dragging the card: it follows the finger, tilts and tints; let go past the line to answer
(() => {
  let d = null;
  app.addEventListener('pointerdown', e => { const c = e.target.closest('.qcard'); if (!c || !Q || Q.over) return; d = { c, x: e.clientX, y: e.clientY, id: e.pointerId }; c.setPointerCapture(e.pointerId); c.style.transition = 'none'; });
  app.addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x;
    d.c.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
    d.c.style.setProperty('--tint', dx > 0 ? 'var(--ok)' : 'var(--no)'); d.c.style.setProperty('--tintA', Math.min(1, Math.abs(dx) / 110));
  });
  const up = e => {
    if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x, c = d.c; d = null;
    if (Math.abs(dx) > 90) return qfAnswer(dx > 0);
    c.style.transition = 'transform .25s cubic-bezier(.2,.9,.3,1.3)'; c.style.transform = ''; c.style.setProperty('--tintA', 0);
  };
  app.addEventListener('pointerup', up); app.addEventListener('pointercancel', up);
  document.addEventListener('keydown', e => { if (V.v === 'quick' && Q && !Q.over && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); qfAnswer(e.key === 'ArrowRight'); } });
})();

// ================================================================ Live gas meter
const LIVE = { runs: 5, tick: 1600 };
const CLOCK = ['0:00', '0:30', '1:00', '2:00', '3:00', '4:00', '5:00', '6:00', '7:00', '8:00', '9:00', '10:00', '11:00', '12:00'];
let M = null;
function liveRun() {
  const kind = pick(['steady', 'steady', 'steady', 'never', 'water']);
  if (kind === 'never') { // keeps creeping up: TP01 says call the PM or a senior if it isn't steady after 10 minutes
    let co2 = r1(rnd(3, 6)), o2 = r1(rnd(14, 18)); const ch4 = Math.random() < 0.5 ? 0 : r1(rnd(0.5, 3)), rows = [];
    for (let i = 0; i < CLOCK.length; i++) { rows.push({ t: CLOCK[i], co2, o2, ch4 }); co2 = r1(co2 + rnd(0.2, 0.45)); o2 = r1(Math.max(0, o2 - rnd(0.2, 0.4))); }
    return { kind, rows, key: 11 };
  }
  const g = gasRun(), rows = g.rows.slice();
  for (let i = 0; i < 3; i++) rows.push(Object.assign({}, rows[rows.length - 1], { t: CLOCK[rows.length] }));
  if (kind === 'water') { const w = rint(2, g.p + 1); rows[w] = Object.assign({}, rows[w], { co2: r1(rows[w].co2 + rnd(2, 4)), ch4: rows[w].ch4 ? r1(rows[w].ch4 + rnd(1, 3)) : 0, water: true }); return { kind, rows: rows.slice(0, w + 2), key: w }; }
  return { kind, rows, key: g.p + 2 };
}
function liveStart() { M = { n: 0, score: 0, log: [] }; liveNext(); go({ v: 'live' }); }
function liveNext() {
  clearInterval(LIVE.timer);
  Object.assign(M, liveRun(), { shown: 1, done: null, n: M.n + 1 });
  LIVE.timer = setInterval(() => { if (V.v !== 'live' || !M || M.done) return clearInterval(LIVE.timer); liveTick(); }, LIVE.tick);
}
function liveTick() {
  if (M.done) return;
  const r = M.rows[M.shown - 1];
  if (M.kind === 'water' && r.water) return liveEnd(false, 'The water reached the meter. As soon as the pump note rises and you see water in the clear tubing: pump off and disconnect, straight away.');
  if (M.shown >= M.rows.length) {
    return liveEnd(false, M.kind === 'never' ? 'Still not steady at 10 minutes: that\'s the moment to call the PM or a senior.'
      : `You let it run on. It was steady at ${M.rows[M.key].t} (3 the same in a row), so you could have stopped there.`);
  }
  M.shown++; render();
  const b = app.querySelector('.lcd'); if (b && !fx.quiet()) { b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }
}
function liveAct(what) {
  if (!M || M.done) return;
  const i = M.shown - 1, t = M.rows[i].t;
  if (what === 'stop') return M.kind === 'water' && M.rows[i].water ? liveEnd(true, 'Good reflexes. Pump off and disconnected before water reached the meter. Next: record the readings, note it, check the filter and clear the tubing.')
    : liveEnd(false, 'No sign of water: the pump note was normal and the tubing clear. Stopping lost the run.');
  if (what === 'pm') return M.kind === 'never' && i >= M.key ? liveEnd(true, `Right call. ${t} and still climbing: over 10 minutes without settling means ringing the PM or a senior straight away.`)
    : liveEnd(false, M.kind === 'never' ? `Too soon: it's only ${t}. Readings still moving under 10 minutes is normal. Keep reading every minute.`
      : 'No need: this run was settling normally.');
  if (M.kind === 'water' && M.rows[i].water) return liveEnd(false, 'Those numbers jumped because water was coming up the tubing. Stop the pump first.');
  if (M.kind === 'never') return liveEnd(false, `Not steady: CO₂ changed at every reading. Look for 3 the same in a row.`);
  if (i === M.key) return liveEnd(true, `Spot on. ${M.rows[i - 2].t}, ${M.rows[i - 1].t} and ${t} are the same: steady.`);
  if (i === M.key + 1) return liveEnd(true, `Steady, though you could have stopped one reading earlier, at ${M.rows[M.key].t}.`, 0.5);
  if (i > M.key) return liveEnd(false, `Steady since ${M.rows[M.key].t}. Stop at the third identical reading.`);
  return liveEnd(false, i >= 2 && M.rows[i].co2 === M.rows[i - 1].co2 ? 'Only 2 the same so far. It takes 3 in a row.' : 'Still changing. It takes 3 identical readings in a row.');
}
function liveEnd(ok, why, pts = 1) {
  clearInterval(LIVE.timer); M.done = { ok, why }; if (ok) M.score += pts; M.log.push(ok);
  if (M.n >= LIVE.runs) { const gain = Math.round(M.score * 4) + 5, before = todayXp(); P.xp += gain; P.days[today()] = before + gain; P.live = Math.max(P.live || 0, Math.floor(M.score)); save(); M.gain = gain; }
  buzz(ok ? 15 : [30, 50, 30]); render();
  if (ok) fx.burst(app.querySelector('.lcd'), pts === 1 ? '+4' : '+2');
  if (M.n >= LIVE.runs && M.score >= 4) fx.confetti();
}
VIEWS.live = () => {
  const vis = M.rows.slice(0, M.shown), r = vis[vis.length - 1], over = M.done && M.n >= LIVE.runs;
  const cell = (k, l, u) => `<div><span>${l}</span><b>${r[k].toFixed(1)}</b><small>${u}</small></div>`;
  return `<header class="top glass lesson"><button class="ico" data-a="home" aria-label="Stop">✕</button>
    <span class="dots">${Array.from({ length: LIVE.runs }, (_, i) => `<i class="${M.log[i] === true ? 'ok' : M.log[i] === false ? 'no' : i === M.n - 1 ? 'now' : ''}"></i>`).join('')}</span>
    <span class="stat">BH${String(M.n).padStart(2, '0')}</span></header>
    <main class="livem"><div class="lcd ${r.water && !M.done ? 'alarm' : ''}" role="status" aria-live="polite">
      <div class="lhead"><span>⏱ ${r.t}</span><span>${M.done ? '■ stopped' : '● pump on'}</span></div>
      <div class="lgas">${cell('ch4', 'CH₄', '%')}${cell('co2', 'CO₂', '%')}${cell('o2', 'O₂', '%')}</div>
      ${r.water && !M.done ? '<p class="lwarn">🔊 Pump note rising… water in the clear tubing!</p>' : ''}</div>
    ${M.done ? `<div class="debrief glass ${M.done.ok ? 'good' : 'bad'}"><b>${M.done.ok ? 'Good call' : 'Not quite'}</b><p>${md(M.done.why)}</p></div>
      ${over ? `<div class="tiles"><div class="glass"><b>${String(M.score).replace('.5', '½')}/${LIVE.runs}</b><span>runs right</span></div><div class="glass"><b>+${M.gain}</b><span>XP</span></div><div class="glass"><b>${P.live}</b><span>best</span></div></div>
        <button class="btn go" data-a="live">Play again</button><button class="btn alt" data-a="home">Done</button>`
        : '<button class="btn go" data-a="lnext">Next borehole ▸</button>'}` : `<div class="lacts">
      <button class="lb steady" data-a="lsteady">✅ Steady: record it</button>
      <button class="lb stop" data-a="lstop">⏹ Stop pump</button><button class="lb pm" data-a="lpm">📞 Call the PM</button>
      <button class="lnk" data-a="ltick">Next reading now ▸</button></div>`}
    <div class="sheet glass"><table><thead><tr><th>Time</th><th>CH₄ %</th><th>CO₂ %</th><th>O₂ %</th></tr></thead><tbody>
      ${vis.map((x, i) => `<tr class="${M.done && i === M.key && M.kind === 'steady' ? 'ok' : ''} ${i === vis.length - 1 ? 'latest' : ''}"><td>${x.t}</td><td>${x.ch4.toFixed(1)}</td><td>${x.co2.toFixed(1)}</td><td>${x.o2.toFixed(1)}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="mut small">Readings at 0:00, 0:30, 1:00, then every minute. Steady = 3 the same in a row. Not settled after 10 minutes: call the PM.</p></main>`;
};
Object.assign(A, {
  live: () => liveStart(),
  lnext: () => { liveNext(); render(); window.scrollTo(0, 0); },
  lsteady: () => liveAct('steady'), lstop: () => liveAct('stop'), lpm: () => liveAct('pm'),
  ltick: () => liveTick(),
});
document.addEventListener('visibilitychange', () => { if (document.hidden && V.v === 'live' && M && !M.done) clearInterval(LIVE.timer); else if (!document.hidden && V.v === 'live' && M && !M.done) { clearInterval(LIVE.timer); LIVE.timer = setInterval(() => { if (V.v !== 'live' || !M || M.done) return clearInterval(LIVE.timer); liveTick(); }, LIVE.tick); } });
window.__learn.play = { get Q() { return Q; }, get M() { return M; }, qfAnswer, liveAct, liveTick, LIVE, QF };
