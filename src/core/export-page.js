// Export & backup screen: picks the Gas or GW version, plus the backup box both share.

// Export & backup page. Each app has its own version of the page:
// vExportGas in src/gas/export-page.js, vExportDips in src/dips/export-page.js.
function vExport() {
  const v = S.ui.visit && visit(S.ui.visit);
  return IS_GAS ? vExportGas(v) : IS_DIPS ? vExportDips(v) : IS_SOAK ? vExportSoak(v) : vExportPhoto(v);
}
const backupCard = () =>
  `<div class="card"><h2>Full backup</h2><p class="hint">Everything in this app: sites, boreholes, ${APPINFO.round}s${IS_GAS ? ', every reading and cancelled runs' : ''}. Restore it on another phone or tablet, or keep it with the job file. Old Borehole Monitor backups work too; only the ${IS_GAS ? 'gas' : 'dips'} rounds come in.</p><div class="row"><button class="btn dark" data-a="ex" data-k="json">Backup file (.json)</button><label class="btn">Restore from backup…<input type="file" id="imp" accept=".json,application/json" hidden></label></div></div>`;
