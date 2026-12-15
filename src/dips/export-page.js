// Export screen in the GW app: monitoring-sheet CSV per round, detailed CSV, backup.

// Export page for GW Monitoring: one monitoring-sheet CSV per round, plus backup.
function vExportDips(v) {
  if (v)
    return `<h1>Export & backup</h1><div class="card"><h2>Dips round: ${esc(site(v.siteId).name)}, ${esc(dstr(v.date))}</h2><p class="hint"><button class="btn sm" data-a="exall">Switch to all rounds</button></p><div class="row" style="margin-top:10px"><button class="btn pri big wrap" data-a="ex" data-k="dipsheet">⬇ Dips for monitoring sheet (CSV)</button></div><p class="hint">Columns A–J, no header row, ready to paste under your monitoring sheet: date (first row only), time, hole, height of well (mAOD), response zone top and bottom, depth to water, depth to water (mAOD), depth to base, notes. Only holes you dipped on this round are included.</p><details style="margin-top:8px"><summary style="cursor:pointer;font-weight:700;min-height:40px">Other formats</summary><div class="row" style="margin-top:8px"><button class="btn" data-a="ex" data-k="dips">Detailed dips CSV</button></div></details></div><div id="exout"></div>`;
  const ds = S.visits.filter(x => !x.deleted && site(x.siteId)).sort((a, b) => b.date.localeCompare(a.date));
  return `<h1>Export & backup</h1><div class="card"><h2>Dips for monitoring sheet (CSV)</h2><p class="hint">One file per round, columns A–J with no header row, ready to paste under your monitoring sheet.</p>${
    ds.length
      ? ds
          .slice(0, 30)
          .map(
            x =>
              `<div class="row" style="margin-top:10px"><button class="btn pri" data-a="ex" data-k="dipsheet" data-id="${x.id}">⬇ ${esc(site(x.siteId).name)}, ${esc(dstr(x.date))}</button></div>`,
          )
          .join('')
      : '<p>No rounds yet.</p>'
  }</div>
<div class="card"><h2>Other formats (all rounds)</h2><div class="row" style="margin-top:8px"><button class="btn" data-a="ex" data-k="dips">Detailed dips CSV</button></div></div>${backupCard()}<div id="exout"></div>`;
}
