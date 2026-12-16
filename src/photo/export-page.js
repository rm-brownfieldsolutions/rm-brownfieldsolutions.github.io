// Export page for Photos: PowerPoint and a zip of the photo files for each set, plus backup.
function vExportPhoto(v) {
  const sets = (v ? [v] : S.visits.filter(x => !x.deleted && site(x.siteId))).sort((a, b) =>
    b.date.localeCompare(a.date),
  );
  return `<h1>Export &amp; backup</h1><div class="card"><h2>Photo sets</h2><p class="hint">PowerPoint: 4 photos per slide with descriptions, in the company layout. Zip: every photo as its own file, named by number and description.</p>${
    sets.length
      ? sets
          .slice(0, 40)
          .map(
            x =>
              `<div class="row" style="margin-top:10px"><button class="btn pri wrap" data-a="phpptx" data-id="${x.id}">⬇ PowerPoint: ${esc(site(x.siteId).name)}, ${esc(dstr(x.date))} (${(x.photos || []).length})</button><button class="btn sm" data-a="phzip" data-id="${x.id}">Photos (.zip)</button>${expTag(x)}</div>`,
          )
          .join('')
      : '<p>No photo sets yet.</p>'
  }</div>${backupCard()}<p class="hint">The backup file holds the sets and descriptions. The photos themselves go in the PowerPoint and the zip, so export those before clearing a phone.</p><div id="exout"></div>`;
}
