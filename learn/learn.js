// BSL Learn: the engine. Screens, lessons, practice drills, XP, daily goal, streak and saved progress.
// The lessons are plain data in courses/*.js; the question types are in learn-items.js; the drills (fresh numbers
// every time) are in learn-drills.js. Progress is saved on this device only.
'use strict';

const COURSES = window.COURSES || [];
const KEY = 'bsl-learn-v1';
const XP = { firstTry: 2, lesson: 10, perfect: 5 };
const ROUND = 8; // questions in a practice round

// ---------------------------------------------------------------- progress (saved on the device)
const fresh = () => ({ xp: 0, goal: 30, days: {}, done: {}, missed: {}, open: {}, last: null, drills: {}, buzz: true });
let P = load();
function load() {
  try { return Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { return fresh(); }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* private mode: progress lasts this visit */ } }
const today = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function streak() {
  let n = 0; const d = new Date();
  if (!P.days[today(d)]) d.setDate(d.getDate() - 1); // today not done yet: the streak still counts up to yesterday
  while (P.days[today(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const todayXp = () => P.days[today()] || 0;
// Mistakes come back spaced out (a Leitner box): due again after 1, then 3, then 7 days, each time you get it
// right first go. Three in a row and it's learnt. Get it wrong again and it starts over.
const GAPS = [1, 3, 7];
const inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return today(d); };
const box = id => { const m = P.missed[id]; return m && typeof m === 'object' ? m : { b: 0, due: today() }; };
const dueIds = () => Object.keys(P.missed).filter(id => QS[id] && box(id).due <= today());
function remember(q, firstTry) {
  if (!q.id || q.gen) return;
  if (!firstTry) { P.missed[q.id] = { b: 0, due: L.meta.review ? inDays(1) : today() }; return; }
  if (!P.missed[q.id]) return;
  const b = box(q.id).b + 1;
  if (b >= GAPS.length) delete P.missed[q.id]; else P.missed[q.id] = { b, due: inDays(GAPS[b]) };
}
const buzz = p => { if (P.buzz && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { /* not supported */ } };

// ---------------------------------------------------------------- course data
// Lessons carry an id in the course file. Questions get "<lesson id>#<n>"; scenario steps "<lesson id>#<n>.<step>".
// Scenarios are split into their steps here, so a lesson is just a list of items.
const QS = {};
COURSES.forEach(c => c.units.forEach(u => u.lessons.forEach(l => {
  l.course = c; l.unit = u;
  l.items = l.items.flatMap((q, i) => {
    if (q.type !== 'scenario') return [Object.assign(q, { id: l.id + '#' + i })];
    return q.steps.map((s, k) => Object.assign({}, s, { type: 'step', sc: q, k, id: l.id + '#' + i + '.' + k }));
  });
  l.items.forEach(q => { q.lesson = l; if (q.type !== 'teach') QS[q.id] = q; });
})));
const lessonsOf = c => c.units.flatMap(u => u.lessons);
const isDone = l => !!P.done[l.id];
function isOpen(l) {
  const ls = lessonsOf(l.course), i = ls.indexOf(l);
  return i === 0 || P.open[l.course.id] || isDone(l) || isDone(ls[i - 1]);
}
const courseDone = c => lessonsOf(c).filter(isDone).length;
const nextLesson = c => lessonsOf(c).find(l => !isDone(l));
const courseById = id => COURSES.find(c => c.id === id);

// ---------------------------------------------------------------- screen state
let V = { v: 'home' };
let L = null; // the lesson or practice round being played
const app = document.getElementById('app');
const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const DEPTH = { home: 0, settings: 1, course: 1, lesson: 2, quick: 2, live: 2, end: 3 };
// screen changes slide like a native app where the browser can (View Transitions); otherwise they just switch
function go(v) {
  const back = (DEPTH[v.v] || 0) < (DEPTH[V.v] || 0), swap = () => { V = v; render(); window.scrollTo(0, 0); };
  document.documentElement.classList.toggle('back', back);
  if (!document.startViewTransition || calm()) return swap();
  const h = document.documentElement; h.classList.add('vt'); // marks a slide in progress (the tests wait for it)
  const t = document.startViewTransition(swap), quiet = () => {}; // a turned phone can cancel a slide: harmless
  t.ready.catch(quiet); t.updateCallbackDone.catch(quiet); t.finished.catch(quiet).finally(() => h.classList.remove('vt'));
}
const pick = a => a[Math.floor(Math.random() * a.length)];
const RANKS = [[0, 'Site rookie'], [100, 'Trainee'], [300, 'Field technician'], [700, 'Engineer'], [1500, 'Senior engineer'], [3000, 'Principal']];
function rank(xp = P.xp) {
  let i = 0; while (i + 1 < RANKS.length && xp >= RANKS[i + 1][0]) i++;
  const nx = RANKS[i + 1];
  return { name: RANKS[i][1], next: nx && nx[1], pct: nx ? Math.round((xp - RANKS[i][0]) / (nx[0] - RANKS[i][0]) * 100) : 100, to: nx ? nx[0] - xp : 0, i };
}

// ---------------------------------------------------------------- screens
function topBar(back) {
  const t = todayXp();
  return `<header class="top glass">${back ? `<button class="ico" data-a="${back}" aria-label="Back">‹</button>` : '<b class="brand"><i></i>BSL Learn</b>'}
    <span class="stat" title="Days in a row" aria-label="${streak()} days in a row">🔥 ${streak()}</span>
    <span class="stat" title="Total XP" aria-label="${P.xp} XP">⚡ ${P.xp}</span>
    <span class="ring" role="img" aria-label="Today ${t} of ${P.goal} XP" style="--p:${Math.min(100, Math.round(t / P.goal * 100))}"><i>${t >= P.goal ? '✓' : t}</i></span></header>`;
}

function vHome() {
  const miss = Object.keys(P.missed).filter(id => QS[id]).length, due = dueIds().length;
  const c = courseById(P.last) || COURSES[0], nl = c && nextLesson(c), t = todayXp();
  return topBar() + `<main>
    <section class="hero glass">
      <span class="rank">🦺 ${rank().name}${rank().next ? ` · ${rank().to} XP to ${rank().next}` : ''}</span>
      <h1>Practise how we work on site</h1>
      <p>Short lessons, real site decisions, and drills with fresh numbers every time. A few minutes a day.</p>
      <div class="goalbar"><span class="bar"><i style="width:${Math.min(100, Math.round(t / P.goal * 100))}%"></i></span>
        <small>${t >= P.goal ? '🎯 Daily goal met. Nice work.' : `🎯 ${t} of ${P.goal} XP today`}</small></div>
      ${nl ? `<button class="btn go" data-a="start" data-l="${nl.id}">Continue: ${esc(nl.title)}</button>` : ''}
      ${due ? `<button class="btn alt review" data-a="review">🔁 ${due} mistake${due === 1 ? '' : 's'} due for review</button>` : ''}
    </section>
    <h2>Play</h2>
    <div class="playgrid">
      <button class="mode glass quick" data-a="quick"><span class="em">⚡</span><b>Quick-fire</b><span>Swipe right for true, left for false. 60 seconds, combos.</span>
        <small>${P.quick ? `Best ${P.quick}` : 'New'}</small></button>
      <button class="mode glass day" data-a="drill" data-d="siteday"><span class="em">🚐</span><b>Site day</b><span>A whole gas visit, start to finish. The numbers carry through.</span>
        <small>${P.drills.siteday ? `Best ${P.drills.siteday} right first time` : 'New'}</small></button>
      <button class="mode glass live" data-a="live"><span class="em">📟</span><b>Live gas meter</b><span>Readings tick in. Call steady, stop the pump or ring the PM.</span>
        <small>${P.live ? `Best ${P.live}/5` : 'New'}</small></button>
    </div>
    <h2>Practice gym</h2>
    <p class="mut small">New numbers every round, so you practise the thinking, not remember the answer.</p>
    <div class="gym">${DRILLS.map(d => { const c = courseById(d.course); return `
      <button class="drill glass ${c ? c.colour : ''}" data-a="drill" data-d="${d.id}"><b>${esc(d.title)}</b><span>${esc(d.about)}</span>
        <small>${c ? esc(c.code) : ''}${P.drills[d.id] ? ` · best ${P.drills[d.id]}/${ROUND}` : ''}</small></button>`; }).join('')}
      <button class="drill glass mix" data-a="drill" data-d="mix"><b>🎲 Mixed round</b><span>A bit of everything</span><small>${P.drills.mix ? `best ${P.drills.mix}/${ROUND}` : 'all drills'}</small></button>
    </div>
    <h2>Courses <small class="mut">(${COURSES.length})</small></h2>
    ${COURSES.map(c => { const n = lessonsOf(c).length, d = courseDone(c); return `
      <button class="course glass ${c.colour || ''}" data-a="course" data-c="${c.id}">
        <span class="badge">${esc(c.code)}</span><b>${esc(c.title)}</b><span class="mut">${esc(c.blurb)}</span>
        <span class="bar"><i style="width:${Math.round(d / n * 100)}%"></i></span>
        <small>${d === n ? '🏅 Complete' : `${d} of ${n} lessons`}</small></button>`; }).join('')}
    ${miss && !due ? `<button class="btn alt" data-a="review">🔁 Practise early (${miss} coming back)</button>` : ''}
    <div class="note glass"><b>Practice, not a sign-off.</b> These lessons help you learn and remember the protocols. They
      don't replace them or training on site. If the project spec, your senior or the client say something different, follow them.</div>
    <footer><button class="lnk" data-a="settings">Settings</button></footer></main>`;
}

const ZIG = [0, 2.8, 4.2, 2.8, 0, -2.8, -4.2, -2.8]; // rem: the winding path
function vCourse() {
  const c = courseById(V.c), next = nextLesson(c); let k = 0;
  return topBar('home') + `<main class="path ${c.colour || ''}"><h1>${esc(c.title)}</h1>
    <p class="mut">From <b>${esc(c.source)}</b>. ${esc(c.blurb)}</p>
    ${c.units.map(u => `<section><div class="unit"><b>${esc(u.title)}</b><span>${esc(u.about || '')}</span></div><div class="nodes">
      ${u.lessons.map(l => { const open = isOpen(l), d = P.done[l.id], sc = l.items.some(q => q.type === 'step');
        const cls = d ? (d.perfect ? 'gold' : 'done') : open ? (l === next ? 'next' : 'open') : 'locked';
        return `<button class="node ${cls}" style="--x:${ZIG[k++ % ZIG.length]}rem" data-a="start" data-l="${l.id}" ${open ? '' : 'disabled'}
          aria-label="${esc(l.title)}${d ? ', done' : open ? '' : ', locked'}"><span class="dot">${d ? '★' : open ? (sc ? '🦺' : '▶') : '🔒'}</span>
          <span class="lbl">${esc(l.title)}${sc ? '<em>Site scenario</em>' : ''}</span></button>`; }).join('')}
      </div></section>`).join('')}
    ${courseDone(c) === lessonsOf(c).length ? `<div class="goal met">🏅 Course complete. Redo any lesson to keep it fresh, or go for gold stars (no mistakes).</div>` : ''}
    ${P.open[c.id] ? '' : `<button class="lnk" data-a="unlock" data-c="${c.id}">Already know this? Unlock every lesson</button>`}
  </main>`;
}

function vSettings() {
  return topBar('home') + `<main><h1>Settings</h1>
    <div class="glass card"><label class="row">Daily goal <select data-set="goal">${[10, 20, 30, 50, 80].map(g => `<option ${P.goal === g ? 'selected' : ''} value="${g}">${g} XP</option>`).join('')}</select></label>
    <label class="row">Buzz on answers (Android) <input type="checkbox" data-set="buzz" ${P.buzz ? 'checked' : ''}></label>
    <p class="mut small">Text size follows your phone's setting (iPhone: Settings › Display &amp; Brightness › Text Size, or the Control Centre slider).</p></div>
    <p class="mut">Progress is saved on this device only, in this browser.</p>
    <button class="btn warn" data-a="reset">Start again from zero</button>
    <h2>Where the lessons come from</h2>
    ${COURSES.map(c => `<p><b>${esc(c.code)}</b> ${esc(c.source)}</p>`).join('')}</main>`;
}

// ---------------------------------------------------------------- playing a lesson or a practice round
function startLesson(items, meta) {
  const qs = items.map(q => ({ q, tries: 0 }));
  L = { meta, queue: qs, i: 0, total: qs.filter(x => x.q.type !== 'teach').length, right: 0, wrong: 0, firsts: 0, ans: null, checked: null, t0: Date.now(), enter: true, combo: 0, missedNow: new Set() };
  prep(); go({ v: 'lesson' });
}
function prep() { const it = L.queue[L.i]; if (it) { L.ans = ITEMS[it.q.type].prep(it.q); L.checked = null; } }

function vLesson() {
  const it = L.queue[L.i], q = it.q, T = ITEMS[q.type], lock = L.checked;
  const head = `<header class="top glass lesson"><button class="ico" data-a="quit" aria-label="Stop">✕</button>
    <span class="bar big" role="progressbar" aria-valuenow="${L.right}" aria-valuemax="${L.total}"><i style="width:${Math.round(L.right / Math.max(1, L.total) * 100)}%"></i></span>${L.combo >= 3 ? `<span class="combo" aria-label="${L.combo} in a row">🔥 ${L.combo}</span>` : ''}</header>`;
  const kick = (q.kick || T.kicker(q)) + (it.tries && !lock && !T.retry ? ' · again' : '');
  const body = (kick ? `<p class="kicker">${esc(kick)}</p>` : '') + (qText(q) ? `<h2 class="q">${md(qText(q))}</h2>` : '') + T.view(q, L.ans, lock);
  const enter = L.enter; L.enter = false;
  return head + `<main class="play${enter ? ' enter' : ''}">${body}</main>` + foot(q, T);
}
function foot(q, T) {
  if (!L.checked) {
    if (T.auto) return '';
    const teach = q.type === 'teach';
    return `<footer class="act glass"><div><button class="btn go" data-a="${teach ? 'next' : 'check'}" ${T.ready(q, L.ans) ? '' : 'disabled'}>${teach ? 'Got it' : 'Check'}</button></div></footer>`;
  }
  const ok = L.checked === 'ok', why = T.whyPicked ? T.whyPicked(q, L.ans) : '';
  const again = !ok && T.retry;
  return `<footer class="act glass ${ok ? 'good' : 'bad'}" role="status"><div><div class="fb"><b>${ok ? pick(['Nice!', 'Spot on.', 'Correct.', 'Good call.']) : again ? 'Not the best call.' : 'Not quite.'}</b>
    ${why ? `<p>${md(why)}</p>` : ''}${!ok && !again && q.type !== 'spot' ? `<p>Answer: <b>${md(T.answer(q))}</b></p>` : ''}${q.why && !(q.type === 'step') ? `<p>${md(q.why)}</p>` : ''}
    ${q.ref ? `<small>📄 ${esc(q.lesson ? q.lesson.course.code : '')} · ${esc(q.ref)}</small>` : ''}</div>
    <button class="btn go" data-a="${again ? 'retry' : 'next'}">${again ? 'Try again' : 'Continue'}</button></div></footer>`;
}
function check() {
  const it = L.queue[L.i], q = it.q, T = ITEMS[q.type], ok = T.right(q, L.ans);
  L.checked = ok ? 'ok' : 'no';
  if (ok) { L.right++; L.combo = (L.combo || 0) + 1; if (!it.tries) L.firsts++; if (!it.tries && !L.missedNow.has(q.id)) remember(q, true); buzz(15); }
  else {
    L.wrong++; L.combo = 0; buzz([30, 50, 30]);
    remember(q, false); L.missedNow.add(q.id);
    if (!T.retry) L.queue.push({ q, tries: it.tries + 1 }); // wrong ones come back at the end
  }
  it.tries++; save(); render();
  if (ok) fx.burst(app.querySelector('.opt.ok, .tile.good, .sheet tr.ok, .line.good, .numin input, .match') || app.querySelector('footer.act'), !it.tries || it.tries === 1 ? '+' + XP.firstTry : '');
}
function next() {
  L.i++; L.enter = true;
  if (L.i >= L.queue.length) return finish();
  prep(); render(); window.scrollTo(0, 0);
}
function finish() {
  const perfect = L.wrong === 0, gain = L.firsts * XP.firstTry + XP.lesson + (perfect ? XP.perfect : 0), before = todayXp();
  P.xp += gain; P.days[today()] = before + gain;
  const l = L.meta.lesson;
  if (l) { const prev = P.done[l.id]; P.done[l.id] = { at: today(), perfect: perfect || !!(prev && prev.perfect) }; P.last = l.course.id; }
  if (L.meta.drill) P.drills[L.meta.drill] = Math.max(P.drills[L.meta.drill] || 0, L.firsts);
  const rankUp = rank(P.xp - gain).i < rank().i;
  save();
  go({ v: 'end', rankUp, gain, perfect, goalNow: before < P.goal && P.days[today()] >= P.goal, acc: Math.round(L.firsts / Math.max(1, L.total) * 100), secs: Math.round((Date.now() - L.t0) / 1000) });
}
function vEnd() {
  const c = L.meta.lesson && L.meta.lesson.course, s = streak(), d = L.meta.drill;
  return `<main class="end"><div class="big" aria-hidden="true">${V.perfect ? '🌟' : '🎉'}</div><h1>${V.perfect ? (d ? 'Flawless round!' : 'Perfect lesson!') : d ? 'Round complete' : 'Lesson complete'}</h1>
    <div class="tiles"><div class="glass"><b>+${V.gain}</b><span>XP</span></div><div class="glass"><b>${V.acc}%</b><span>right first time</span></div>
    <div class="glass"><b>${Math.floor(V.secs / 60)}:${String(V.secs % 60).padStart(2, '0')}</b><span>time</span></div></div>
    ${V.rankUp ? `<p class="goal met rankup">🎖️ New rank: <b>${rank().name}</b></p>` : ''}${V.goalNow ? '<p class="goal met">🎯 Daily goal met!</p>' : ''}<p class="mut">🔥 ${s} day${s === 1 ? '' : 's'} in a row</p>
    ${d ? `<button class="btn go" data-a="drill" data-d="${d}">Another round</button><button class="btn alt" data-a="home">Done</button>`
      : `<button class="btn go" data-a="${c ? 'course' : 'home'}" ${c ? `data-c="${c.id}"` : ''}>Continue</button>`}</main>`;
}
function drillRound(id) {
  if (id === 'siteday') return siteDay();
  const pool = id === 'mix' ? DRILLS : DRILLS.filter(d => d.id === id);
  return Array.from({ length: ROUND }, () => Object.assign(pick(pool).make(), { gen: true }));
}

// ---------------------------------------------------------------- drawing and taps
const VIEWS = { home: vHome, course: vCourse, lesson: vLesson, end: vEnd, settings: vSettings }; // learn-play.js adds its screens
function render() {
  try { app.innerHTML = (VIEWS[V.v] || vHome)(); } catch (e) { console.error(e); V = { v: 'home' }; app.innerHTML = vHome(); }
  if (V.v === 'end') fx.confetti();
}
const A = {
  home: () => go({ v: 'home' }),
  settings: () => go({ v: 'settings' }),
  course: el => { P.last = el.dataset.c; save(); go({ v: 'course', c: el.dataset.c }); },
  unlock: el => { P.open[el.dataset.c] = true; save(); render(); },
  start: el => { const l = COURSES.flatMap(lessonsOf).find(x => x.id === el.dataset.l); startLesson(l.items, { lesson: l }); },
  drill: el => startLesson(drillRound(el.dataset.d), { drill: el.dataset.d }),
  review: () => { // the mistakes that are due, with two fresh drill questions mixed in so it never feels like a rerun
    const due = dueIds(), ids = due.length ? due : Object.keys(P.missed).filter(id => QS[id]);
    const fresh = Array.from({ length: 2 }, () => Object.assign(pick(DRILLS).make(), { gen: true }));
    startLesson(shuffle(ids.map(id => QS[id])).slice(0, 8).concat(fresh), { review: true }); },
  quit: () => { if (L.right === 0 || confirm('Stop now? Progress in this lesson will be lost.')) go(L.meta.lesson ? { v: 'course', c: L.meta.lesson.course.id } : { v: 'home' }); },
  pick: el => { if (L.checked) return; const q = L.queue[L.i].q; L.ans.pick = q.type === 'tf' ? el.dataset.v === 'true' : +el.dataset.v; render(); },
  seq: el => { L.ans.seq.push(L.ans.pool.splice(+el.dataset.k, 1)[0]); render(); },
  unseq: el => { L.ans.pool.push(L.ans.seq.splice(+el.dataset.k, 1)[0]); render(); },
  spot: el => { if (L.checked) return; const a = L.ans.on, i = +el.dataset.v; a.includes(i) ? a.splice(a.indexOf(i), 1) : a.push(i); render(); },
  mpick: el => {
    const a = L.ans, side = el.dataset.side, i = +el.dataset.v; a.bad = null;
    if (!a.sel || a.sel.side === side) { a.sel = { side, i }; return render(); }
    if (a.sel.i === i) { a.got.push(i); buzz(10); } else { a.slips++; a.bad = { [a.sel.side]: a.sel.i, [side]: i }; buzz([30, 50, 30]); }
    a.sel = null;
    if (a.got.length === L.queue[L.i].q.pairs.length) return check();
    render();
  },
  check: () => { if (ITEMS[L.queue[L.i].q.type].ready(L.queue[L.i].q, L.ans)) check(); },
  retry: () => { prep(); render(); },
  next,
  reset: () => { if (confirm('Clear all your XP, streak and lesson progress on this device?')) { P = fresh(); save(); go({ v: 'home' }); } },
};
app.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (el && !el.disabled && A[el.dataset.a]) A[el.dataset.a](el); });
app.addEventListener('input', e => {
  if (e.target.dataset.in && L) { L.ans.val = e.target.value; const b = app.querySelector('[data-a=check]'); if (b) b.disabled = !ITEMS[L.queue[L.i].q.type].ready(L.queue[L.i].q, L.ans); }
});
app.addEventListener('change', e => {
  const k = e.target.dataset.set; if (!k) return;
  if (k === 'goal') P.goal = +e.target.value; if (k === 'buzz') P.buzz = e.target.checked; save();
});
document.addEventListener('keydown', e => { // PC keyboard: Enter checks / continues, 1–9 picks an answer, Space on a table row
  if (V.v !== 'lesson' || e.target.tagName === 'SELECT') return;
  if (e.key === 'Enter' || (e.key === ' ' && e.target.dataset && e.target.dataset.a === 'pick')) {
    if (e.target.dataset && e.target.dataset.a === 'pick' && e.target.tagName === 'TR') { e.preventDefault(); return A.pick(e.target); }
    const b = app.querySelector('footer.act .btn.go'); if (b && !b.disabled) { e.preventDefault(); b.click(); }
    return;
  }
  if (/^[1-9]$/.test(e.key) && e.target.tagName !== 'INPUT' && !L.checked) {
    const opts = app.querySelectorAll('.opts .opt, .sheet tr[data-a=pick]'); const o = opts[+e.key - 1]; if (o) o.click();
  }
});
// swipes: from the left edge = back; left on a checked answer = Continue
let touch = null;
app.addEventListener('touchstart', e => { const t = e.touches[0]; touch = { x: t.clientX, y: t.clientY, t: Date.now() }; }, { passive: true });
app.addEventListener('touchend', e => {
  if (!touch || V.v === 'quick') return; const t = e.changedTouches[0], dx = t.clientX - touch.x, dy = t.clientY - touch.y, fast = Date.now() - touch.t < 600;
  if (fast && Math.abs(dx) > 70 && Math.abs(dy) < 45) {
    if (dx > 0 && touch.x < 40 && (V.v === 'course' || V.v === 'settings')) A.home();
    else if (dx < 0 && V.v === 'lesson' && L.checked) { const b = app.querySelector('footer.act .btn.go'); if (b) b.click(); }
  }
  touch = null;
}, { passive: true });
window.__learn = { get P() { return P; }, COURSES, DRILLS, QS, get L() { return L; }, A, render, VIEWS, get V() { return V; } }; // for the automatic tests
document.addEventListener('DOMContentLoaded', render);
