// Export page for Soakaway Testing: Excel (with formulas) and CSV per test, plus backup.
function vExportSoak(v) {
  const ts = (v ? [v] : S.visits.filter(x => !x.deleted && site(x.siteId))).sort((a, b) =>
    b.date.localeCompare(a.date),
  );
  return `<h1>Export &amp; backup</h1><div class="card"><h2>Soak tests</h2><p class="hint">Excel: a summary plus one sheet per fill, with the BRE 365 working as formulas and a note on every line.</p>${
    ts.length
      ? ts
          .slice(0, 40)
          .map(
            x =>
              `<div class="row" style="margin-top:10px"><button class="btn pri wrap" data-a="soakxlsx" data-id="${x.id}">⬇ Excel: ${esc(soakPit(x).name)}, ${esc(site(x.siteId).name)}, ${esc(dstr(x.date))}</button><button class="btn sm" data-a="soakcsv" data-id="${x.id}">CSV</button></div>`,
          )
          .join('')
      : '<p>No tests yet.</p>'
  }</div>${backupCard()}<div id="exout"></div>`;
}
