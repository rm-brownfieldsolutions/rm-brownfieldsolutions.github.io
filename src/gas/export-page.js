// Export screen in the Gas app: Excel per round, other CSVs, backup.

// Export page for Gas Monitoring: CMR 21 Excel per round, other CSVs, backup.
function vExportGas(v) {
  const gasRounds = v
    ? [v]
    : S.visits
        .filter(x => !x.deleted && vType(x) === 'gas' && site(x.siteId))
        .sort((a, b) => b.date.localeCompare(a.date));
  const xl = gasRounds.length
    ? `<div class="card"><h2>CMR 21 record sheet (Excel)</h2><p class="hint">A Summary sheet, then one record sheet per hole, laid out like the CMR 21 form. The Summary looks up each hole's sheet from the name in its Location column.</p>${gasRounds
        .slice(0, 30)
        .map(
          x =>
            `<div class="row" style="margin-top:10px"><button class="btn pri ${v ? 'big' : ''}" data-a="xlsx" data-id="${x.id}">⬇ Excel${v ? '' : ': ' + esc(site(x.siteId).name) + ', ' + esc(dstr(x.date))}</button></div>`,
        )
        .join('')}<p class="hint" style="margin-top:8px">Saves as “${esc(cmrName(gasRounds[0]))}”.</p></div>`
    : '';
  return `<h1>Export & backup</h1>${v ? '<p class="hint">Showing the gas round you came from. <button class="btn sm" data-a="exall">Switch to all rounds</button></p>' : ''}${xl}
  <div class="card"><h2>${v ? 'Other formats' : 'Other formats (all rounds)'}</h2>
  <div class="row" style="margin-top:8px"><button class="btn" data-a="ex" data-k="sheet">Site sheet CSV</button><button class="btn wrap" data-a="ex" data-k="sum">Summary CSV (one row per borehole)</button><button class="btn" data-a="ex" data-k="rd">All readings CSV</button><button class="btn" data-a="ex" data-k="dips">Dips CSV</button></div></div>
  ${backupCard()}
  <div id="exout"></div>`;
}

A.xlsx = el => {
  const v = visit(el.dataset.id);
  if (v) exportCmr(v);
};
