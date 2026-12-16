// Photo settings: your own quick descriptions (added to the list when describing a photo).
// sets that are safely exported (PowerPoint and zip, nothing changed since) and older than a month
const FILED_DAYS = 30;
const filedOld = () => {
  const cut = new Date(Date.now() - FILED_DAYS * 864e5).toISOString().slice(0, 10);
  return S.visits.filter(v => !v.deleted && (v.date || '') < cut && setFiled(v));
};
function photoSettingsCard() {
  const all = S.visits.filter(v => !v.deleted),
    n = all.reduce((t, v) => t + (v.photos || []).length, 0),
    waiting = all.filter(v => (v.photos || []).length && !setFiled(v)).length,
    old = filedOld();
  return `<div class="card"><h2>Free up space</h2><p class="hint">${n} photo${n === 1 ? '' : 's'} on this phone in ${all.length} set${all.length === 1 ? '' : 's'}.${
    waiting
      ? ` <b>${waiting} set${waiting === 1 ? ' has' : 's have'} not been fully exported</b> (PowerPoint and zip).`
      : ''
  } A set counts as exported once both files are made and nothing has changed since.</p>${
    old.length
      ? `<div class="row"><button class="btn dark" data-a="phclearold">Delete ${old.length} exported set${old.length === 1 ? '' : 's'} older than ${FILED_DAYS} days…</button></div>`
      : `<p class="hint">Nothing to clear: no exported sets older than ${FILED_DAYS} days.</p>`
  }</div>
  <div class="card"><h2>My quick descriptions</h2><p class="hint">One per line. They're added to the list when you describe a photo.</p><textarea id="ps-tags" data-ps="customTags" rows="4">${esc((S.settings.customTags || []).join('\n'))}</textarea></div>`;
}
document.addEventListener('input', e => {
  const el = e.target;
  if (!el.dataset || !el.dataset.ps) return;
  if (el.dataset.ps === 'customTags')
    S.settings.customTags = el.value
      .split('\n')
      .map(x => x.trim())
      .filter(Boolean);
  save('meta');
});

A.phclearold = async () => {
  const old = filedOld(),
    n = old.reduce((t, v) => t + v.photos.length, 0);
  if (!old.length) return;
  const r = await ask(
    'Delete exported sets?',
    `<p>This deletes <b>${old.length} set${old.length === 1 ? '' : 's'} (${n} photos)</b> from this phone. Each one was exported as a PowerPoint and a photos zip and hasn't changed since.</p>
    <p class="hint">Only go ahead if those files are saved in the job folders. This can't be undone.</p>`,
    [{ l: 'Keep them' }, { l: 'Delete', v: 1, c: 'warn' }],
  );
  if (!r) return;
  for (const v of old) for (const p of v.photos) await delPhoto(p.id).catch(() => {});
  const gone = new Set(old);
  S.visits = S.visits.filter(x => !gone.has(x));
  save('meta');
  saveNow(true);
  render();
  toast(`Deleted ${old.length} set${old.length === 1 ? '' : 's'}`);
};
