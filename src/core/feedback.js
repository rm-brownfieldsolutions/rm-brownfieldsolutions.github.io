// ---- feedback: "Report a problem" and "Leave a review" (Settings → Feedback)
// Both open the phone's email app with the message already written, addressed to FEEDBACK_TO (set in build.py).
// Email, not GitHub issues: people on site don't have GitHub accounts. The text is also copied to the clipboard
// in case no email app opens, so it can be pasted into Teams or anywhere else.

// the last few errors, so a problem report says what actually went wrong (kept in memory only, never saved)
const recentErrors = [];
function noteErr(e) {
  const m = String((e && (e.stack || e.message)) || e)
    .split('\n')
    .slice(0, 3)
    .join(' | ');
  recentErrors.push(new Date().toTimeString().slice(0, 8) + ' ' + m.slice(0, 300));
  if (recentErrors.length > 5) recentErrors.shift();
}
addEventListener('error', ev => noteErr(ev.error || ev.message));
addEventListener('unhandledrejection', ev => noteErr(ev.reason));

// added to the bottom of every message, so nobody has to know their app version or phone model
function deviceInfo() {
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  return [
    `App: ${APP_NAME} v${APP_VERSION}`,
    `Screen: ${S.ui.v}`,
    `Phone / browser: ${navigator.userAgent}`,
    `Screen size: ${innerWidth} x ${innerHeight}`,
    `Installed as an app: ${installed ? 'yes' : 'no (in the browser)'}`,
    `Saved: ${S.sites.length} sites, ${S.visits.filter(v => !v.deleted).length} ${APPINFO.round}s`,
    recentErrors.length ? 'Recent errors:\n' + recentErrors.join('\n') : 'Recent errors: none',
  ].join('\n');
}

function sendFeedback(subject, text) {
  const body = text + '\n\n---- added by the app ----\n' + deviceInfo();
  // copy as well (not waited for: some phones ask permission first, which mustn't hold up the email)
  if (navigator.clipboard) navigator.clipboard.writeText(subject + '\n\n' + body).catch(() => {});
  // email links get cut off if they're very long, so the details are trimmed (the copied text is complete)
  const url = `mailto:${FEEDBACK_TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.slice(0, 1800))}`;
  window.__lastMail = url; // for the automatic tests
  const a = document.createElement('a');
  a.href = url;
  a.click();
  toast(
    FEEDBACK_TO
      ? 'Opening your email. If it doesn’t open, the message is copied: paste it into an email or Teams.'
      : 'Opening your email: add who it goes to. The message is also copied.',
    7000,
  );
}

const fbChips = (key, list, on) =>
  `<div class="chips">${list.map(l => `<button class="chip ${l === on ? 'on' : ''}" data-mc="${key}" data-v="${esc(l)}">${esc(l)}</button>`).join('')}</div>`;
const fbName = () =>
  `<label class="f" style="margin-top:10px">Your name <small>optional</small><input data-m="who" value="${esc(S.settings.operator || '')}" autocomplete="off"></label>`;

A.fbprob = async () => {
  const r = await ask(
    'Report a problem',
    `<p class="hint">Say what happened in your own words. The app adds its version, your phone type and any recent errors, so you don't need to. If something is missing, export a backup first (Export → Backup file) and keep it.</p>
    <label class="f">What happened?<textarea data-m="what" rows="4" placeholder="e.g. Tapped Export and nothing downloaded"></textarea></label>
    <label class="f" style="margin-top:10px">What were you doing just before? <small>optional</small><textarea data-m="before" rows="2"></textarea></label>
    <p style="font-weight:600;margin:12px 0 6px">Is your data OK?</p>${fbChips('data', ['Yes', 'Not sure', 'Something is missing'], 'Yes')}
    <p style="font-weight:600;margin:12px 0 6px">How much is it holding you up?</p>${fbChips('impact', ['Annoying', 'Slows me down', "Can't work"], 'Annoying')}
    ${fbName()}`,
    [{ l: 'Cancel' }, { l: 'Send', v: 1, c: 'pri' }],
  );
  if (!r) return;
  const x = r.vals;
  if (!(x.what || '').trim()) return toast('Write a line about what happened first');
  await sendFeedback(
    `Problem: ${APP_NAME} v${APP_VERSION}${x.impact === "Can't work" ? ' (urgent)' : ''}`,
    `What happened:\n${x.what.trim()}\n\n` +
      (x.before && x.before.trim() ? `Just before:\n${x.before.trim()}\n\n` : '') +
      `Data OK: ${x.data}\nImpact: ${x.impact}\nFrom: ${(x.who || '').trim() || 'not given'}`,
  );
};

A.fbrev = async () => {
  const r = await ask(
    'Leave a review',
    `<p class="hint">Honest views help decide what gets worked on next.</p>
    <p style="font-weight:600;margin:4px 0 6px">Overall</p>${fbChips('stars', ['★', '★★', '★★★', '★★★★', '★★★★★'], '★★★★')}
    <p style="font-weight:600;margin:12px 0 6px">Compared with how we did it before</p>${fbChips('vs', ['Worse', 'About the same', 'Better', 'Much better'], 'Better')}
    <label class="f" style="margin-top:10px">What works well? <small>optional</small><textarea data-m="good" rows="2"></textarea></label>
    <label class="f" style="margin-top:10px">What would make it better? <small>optional</small><textarea data-m="better" rows="3"></textarea></label>
    ${fbName()}`,
    [{ l: 'Cancel' }, { l: 'Send', v: 1, c: 'pri' }],
  );
  if (!r) return;
  const x = r.vals;
  await sendFeedback(
    `Review: ${APP_NAME} v${APP_VERSION} – ${x.stars.length} of 5`,
    `Overall: ${x.stars.length} of 5\nCompared with before: ${x.vs}\n\n` +
      `Works well:\n${(x.good || '').trim() || '–'}\n\nCould be better:\n${(x.better || '').trim() || '–'}\n\n` +
      `From: ${(x.who || '').trim() || 'not given'}`,
  );
};

const feedbackCard = () =>
  `<div class="card"><h2>Feedback</h2><p class="hint">Something not working, or an idea? Both open an email that's already filled in.</p><div class="row"><button class="btn" data-a="fbprob">Report a problem</button><button class="btn" data-a="fbrev">Leave a review</button></div></div>`;
