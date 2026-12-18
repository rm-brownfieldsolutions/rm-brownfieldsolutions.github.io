// Settings screen (display size, key buzz, and the gas settings in the Gas app).

function vSettings() {
  const st = S.settings;
  return `<h1>Settings</h1>
  <div class="card"><h2>Display</h2><p style="font-weight:600;margin:10px 0 6px">Text and button size</p><div class="chips">${[
    ['auto', 'Match phone'],
    ['n', 'Normal'],
    ['l', 'Large'],
    ['xl', 'Extra large'],
  ]
    .map(
      ([k, l]) =>
        `<button class="chip ${(st.ui || 'auto') === k ? 'on' : ''}" data-a="uisize" data-v="${k}">${l}</button>`,
    )
    .join(
      '',
    )}</div><p class="hint">Match phone follows your iPhone's Text Size (Settings → Display &amp; Brightness, or the Text Size button in Control Center). Bigger is easier with gloves or in the rain. On small phones it grows as far as the screens still fit.</p>
  <p style="font-weight:600;margin:14px 0 6px">Buzz on each key press</p><div class="chips"><button class="chip ${st.tapBuzz !== false ? 'on' : ''}" data-a="tapbuzz" data-v="1">On</button><button class="chip ${st.tapBuzz === false ? 'on' : ''}" data-a="tapbuzz" data-v="0">Off</button></div><p class="hint">A short vibration so you can feel each tap (Android, and iPhones on iOS 18 or later).</p></div>
  ${
    IS_GAS
      ? `<div class="card"><h2>Gas run</h2><div class="grid" style="margin-top:10px"><label class="f">Reading interval <small>seconds</small><input id="st-int" class="n" inputmode="numeric" data-st="interval" value="${st.interval}"></label><label class="f">Target duration <small>seconds</small><input id="st-tg" class="n" inputmode="numeric" data-st="target" value="${st.target}"></label></div>
  <p style="font-weight:600;margin:14px 0 6px">Gas readings</p><div class="chips"><button class="chip ${st.gasTiming !== 'interval' ? 'on' : ''}" data-a="gastiming" data-v="tp01">TP01 – 0:00, 0:30, 1:00, then every minute</button><button class="chip ${st.gasTiming === 'interval' ? 'on' : ''}" data-a="gastiming" data-v="interval">Every ${st.interval} s</button></div><p class="hint">Flow is always read every ${st.interval} s (TP01: every 30 s until steady). TP01 applies to the fixed clock.</p>
  <p style="font-weight:600;margin:14px 0 6px">Clock</p><div class="chips"><button class="chip ${st.pace !== 'paced' ? 'on' : ''}" data-a="pace" data-v="fixed">Fixed – a prompt every ${st.interval} s regardless</button><button class="chip ${st.pace === 'paced' ? 'on' : ''}" data-a="pace" data-v="paced">Paced – next prompt ${st.interval} s after each entry</button></div>
  <p class="hint">Fixed matches the analyser's own clock; late readings are flagged with their real time. Paced never builds a queue, which helps when you're on your own.</p>
  <p style="font-weight:600;margin:14px 0 6px">Prompt sound / vibration</p><div class="chips"><button class="chip ${st.beep ? 'on' : ''}" data-a="beep" data-v="1">On</button><button class="chip ${!st.beep ? 'on' : ''}" data-a="beep" data-v="0">Off</button></div></div>
  <div class="card"><h2>Gases</h2><p class="hint">Order here is the entry order. Flag thresholds show warnings on site; set them to your project's criteria.</p><div class="scroll"><table><thead><tr><th>Key</th><th>Name</th><th>Unit</th><th>Flag if ≥</th><th>Flag if below</th><th></th></tr></thead><tbody>${st.gases.map((g, i) => `<tr><td>${esc(g.k)}</td><td><input id="gs-n-${i}" data-gs="n" data-i="${i}" value="${esc(g.n)}" style="width:110px"></td><td><input id="gs-u-${i}" data-gs="u" data-i="${i}" value="${esc(g.u)}" style="width:90px"></td><td><input id="gs-h-${i}" class="n" inputmode="decimal" data-gs="hi" data-i="${i}" value="${esc(g.hi ?? '')}" style="width:100px"></td><td><input id="gs-l-${i}" class="n" inputmode="decimal" data-gs="lo" data-i="${i}" value="${esc(g.lo ?? '')}" style="width:100px"></td><td><div class="row" style="flex-wrap:nowrap"><button class="btn sm" data-a="gup" data-i="${i}" ${i ? '' : 'disabled'}>↑</button><button class="btn sm warn" data-a="gdel" data-i="${i}">Remove</button></div></td></tr>`).join('')}</tbody></table></div>
  <div class="row" style="margin-top:10px"><input id="gs-new" placeholder="e.g. H₂" style="max-width:160px"><input id="gs-newu" placeholder="ppm" style="max-width:110px"><button class="btn dark" data-a="gadd">Add gas</button><button class="btn sm" data-a="gpreset" data-v="h2">+ H₂ ppm</button><button class="btn sm" data-a="gpreset" data-v="lel">+ CH₄ %LEL</button><button class="btn sm" data-a="gpreset" data-v="bal">+ Balance %</button></div><p class="hint">Removing a gas only hides it from new entries; old readings keep their values in the backup.</p></div>
  <div class="card"><h2>Defaults & reporting</h2><div class="grid" style="margin-top:10px"><label class="f">Default operator<input id="st-op" data-st="operator" data-caps autocapitalize="characters" value="${esc(st.operator)}"></label><label class="f">Default gas analyser<input id="st-an" data-st="analyser" value="${esc(st.analyser)}"></label><label class="f">Flow used for GSV when none detected <small>l/hr</small><input id="st-fl" class="n" inputmode="decimal" data-st="flowLod" value="${esc(st.flowLod)}"></label><label class="f">Write "0" entries in exports as<select id="st-lod" data-st="lodExport"><option ${st.lodExport === '0' ? 'selected' : ''}>0</option><option ${st.lodExport === '<LOD' ? 'selected' : ''}>&lt;LOD</option></select></label></div>
  <p class="hint">GSV = peak concentration (%) × highest positive flow (l/hr) ÷ 100, with Characteristic Situation bands from CIRIA C665 / BS 8485. It's a screening indication per borehole for your own checking, not the site assessment.</p></div>`
      : `<div class="card"><h2>Defaults</h2><div class="grid" style="margin-top:10px"><label class="f">Default engineer<input id="st-op" data-st="operator" data-caps autocapitalize="characters" value="${esc(st.operator)}"></label></div></div>`
  }
  ${IS_PHOTO ? photoSettingsCard() : ''}
  ${storageCard()}
  ${feedbackCard()}<div class="card"><h2>Help &amp; guides</h2><p class="hint">How to use the app, saving and backups, and background on the site work.</p><div class="row"><a class="btn" href="${HELP_URL}${APPINFO.help}" target="_blank" rel="noopener">How to use ${APP_NAME}</a><a class="btn" href="${HELP_URL}" target="_blank" rel="noopener">All guides</a><a class="btn" href="${HELP_URL}whats-new.html" target="_blank" rel="noopener">What's new</a></div></div><div class="card"><h2>About</h2><p><b>${APP_NAME} v${APP_VERSION}</b></p><p class="hint">${APPINFO.about}</p>${APP_SUMMARY ? `<p class="hint"><b>New in v${APP_VERSION}:</b> ${esc(APP_SUMMARY)}</p>` : ''}</div>`;
}

// Settings → Storage: how much is used, whether the phone protects it, and tidying up old rounds
const ARCHIVE_MONTHS = 12;
const oldRounds = () => {
  const cut = new Date();
  cut.setMonth(cut.getMonth() - ARCHIVE_MONTHS);
  const c = cut.toISOString().slice(0, 10);
  return S.visits.filter(v => (v.date || '') < c && !(IS_GAS && liveRun() && liveRun().v === v));
};
function storageCard() {
  const n = S.visits.filter(v => !v.deleted).length,
    old = oldRounds(),
    pct = Math.round(spaceUsed() * 100);
  const where = !lsOK
    ? '<b style="color:var(--red)">This phone is not saving (storage full, blocked or private browsing).</b> Export a backup now.'
    : 'Everything saves on this phone as you type. Nothing is sent anywhere.';
  const used = store.db
    ? store.quota
      ? `${n} round${n === 1 ? '' : 's'} saved · using ${mb(store.usage)} of the ${mb(store.quota)} this browser allows (${pct || '<1'}%).`
      : `${n} round${n === 1 ? '' : 's'} saved.`
    : `${n} round${n === 1 ? '' : 's'} saved · ${pct}% of the space this browser allows.`;
  const safe = store.persisted
    ? "Protected: the phone won't clear this data by itself."
    : 'Not protected yet: if the phone runs very low on space it may clear website data. Installing the app on the home screen usually protects it.';
  return `<div class="card"><h2>Storage</h2><p>${where}</p><p class="hint">${used}<br>${safe}</p>
  <p class="hint">${
    IS_PHOTO
      ? '<b>Photos take space</b> (about 0.5–1 MB each). Once a set is exported (PowerPoint and photos zip) and filed, delete it from the phone: open the set → Delete set.'
      : '<b>Good habit:</b> export a backup at the end of each day and keep it with the job file. Old rounds can then be cleared from the phone at any time and restored from that file if ever needed.'
  }</p>
  <div class="row"><button class="btn" data-a="nav" data-v="export">Export / backup</button>${
    old.length && !IS_PHOTO
      ? `<button class="btn dark" data-a="archive">Clear ${old.length} round${old.length === 1 ? '' : 's'} older than ${ARCHIVE_MONTHS} months…</button>`
      : ''
  }</div></div>`;
}
// back up rounds older than ARCHIVE_MONTHS to a file, then (after a yes) remove them from the phone
A.archive = async () => {
  const old = oldRounds();
  if (!old.length) return toast('No rounds older than ' + ARCHIVE_MONTHS + ' months');
  const ids = new Set(old.map(v => v.siteId));
  const name = APPINFO.slug + '-older-' + APPINFO.round + 's_' + today() + '.json';
  await deliver(
    name,
    JSON.stringify(
      {
        app: APPINFO.slug,
        appVersion: APP_VERSION,
        exported: new Date().toISOString(),
        sites: S.sites.filter(s => ids.has(s.id)),
        visits: old,
      },
      null,
      1,
    ),
  );
  const r = await ask(
    'Clear ' + old.length + ' old round' + (old.length === 1 ? '' : 's') + '?',
    `<p>A backup of them has just been saved as <b>${esc(name)}</b>. Check it's in your downloads and keep it with the job files.</p><p>Clearing frees space on this phone. Sites and holes stay. The rounds can be brought back at any time with <b>Export / backup → Restore from backup</b> and that file.</p>`,
    [
      { l: 'Keep them', v: 0 },
      { l: 'Clear from this phone', v: 1, c: 'warn' },
    ],
  );
  if (!r || !r.v) return;
  const gone = new Set(old.map(v => v.id));
  S.visits = S.visits.filter(v => !gone.has(v.id));
  save('meta');
  saveNow(true);
  render();
  toast('Cleared ' + gone.size + ' old round' + (gone.size === 1 ? '' : 's') + ' from this phone');
};
