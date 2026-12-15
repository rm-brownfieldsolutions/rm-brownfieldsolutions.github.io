// Files out and in: CSV writing, the dips CSVs, delivering a download, and restoring a backup.

const csvc = x => {
  const s = x === undefined || x === null || (typeof x === 'number' && isNaN(x)) ? '' : String(x);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
const csv = rows =>
  '\uFEFF' +
  rows
    .map(r =>
      r
        .map(c => (typeof c === 'string' ? c.replace(/[₀-₉]/g, d => String(d.charCodeAt(0) - 0x2080)) : c))
        .map(csvc)
        .join(','),
    )
    .join('\r\n');
const outv = (raw, lod) =>
  lod && num(raw) === 0 ? S.settings.lodExport : has(raw) ? (isNaN(num(raw)) ? raw : num(raw)) : '';
function exVisits(t) {
  const one = S.ui.visit && visit(S.ui.visit);
  return (
    one
      ? [one]
      : S.visits.filter(v => !v.deleted && site(v.siteId)).sort((a, b) => a.date.localeCompare(b.date))
  ).filter(v => (t || 'gas') === 'all' || vType(v) === (t || 'gas'));
}
async function deliver(name, text) {
  // on the Export page, also show the file's contents with a Copy button
  const out = document.getElementById('exout');
  if (out) {
    out.innerHTML = `<div class="card"><h3>${esc(name)}</h3><p class="hint">${text.split('\n').length} lines</p><div class="row" style="margin:8px 0"><button class="btn sm" id="ex-copy">Copy to clipboard</button></div><pre class="out">${esc(text.slice(0, 20000))}${text.length > 20000 ? '\n…' : ''}</pre></div>`;
    document.getElementById('ex-copy').onclick = async () => {
      try {
        await navigator.clipboard.writeText(text);
        toast('Copied');
      } catch (e) {
        toast('Copy blocked here – select the text above instead');
      }
    };
  }
  if (dl) {
    try {
      await dl.save({ filename: name, data: text });
      toast('Saved ' + name);
      return;
    } catch (e) {
      if (e && e.code === 'declined') {
        toast('Download cancelled');
        return;
      }
    }
  }
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } catch (e) {}
}
function fileBase() {
  const v = S.ui.visit && visit(S.ui.visit);
  const s = v && site(v.siteId);
  return s ? s.name.replace(/[^\w-]+/g, '_') + '_' + v.date : 'gas-monitoring_' + today();
}
function exDipsSheet(v) {
  const s = site(v.siteId),
    rows = [],
    hn = v.hnotes || {};
  const dmy = v.date.split('-').reverse().join('/');
  for (const b of holesOf(s)) {
    const r = v.holes[b.id];
    if (!r || !r.saved) continue;
    const gw = r.dry ? 'Dry' : outv(r.gw),
      aod = num(b.aod),
      g = num(r.gw);
    const gwAodV = r.dry ? 'Dry' : !isNaN(aod) && !isNaN(g) ? +(aod - g).toFixed(3) : '';
    rows.push([
      rows.length ? '' : dmy,
      hhmm(r.at),
      b.name,
      outv(b.aod),
      outv(b.rzTop),
      outv(b.rzBase),
      gw,
      gwAodV,
      outv(r.base),
      hn[b.id] || '',
    ]);
  }
  if (rows.length && has(v.notes))
    rows[0][9] = [rows[0][9], 'Round: ' + v.notes.trim()].filter(Boolean).join(' | ');
  return csv(rows);
}
const dipsName = v => {
  const [y, m, d] = v.date.split('-'),
    st = site(v.siteId);
  return `${(st.ref || st.name).replace(/[\\/:*?"<>|]+/g, '-').trim()} Groundwater Monitoring Record ${d}.${m}.${y}.csv`;
};
function exDips() {
  const rows = [
    [
      'Site',
      'Job ref',
      'Date',
      'Engineer',
      'Round',
      'Hole',
      'Groundwater (m)',
      'Base (m)',
      'Status',
      'Time',
      'Easting',
      'Northing',
      'Level (mAOD)',
      'GW level (mAOD)',
      'Notes',
    ],
  ];
  for (const v of exVisits('all')) {
    const s = site(v.siteId);
    if (!s) continue;
    const dt = IS_DIPS; // each app only holds its own kind of round
    for (const b of holesOf(s)) {
      const r = v.holes[b.id],
        d = dipOf(v, r);
      let st = 'Not done';
      if (dt && r) st = r.other ? 'Logged by ' + (r.otherWho || 'other') : 'Logged';
      else if (!dt && r && r.notMon) st = 'Not monitored: ' + r.notMon.reason;
      else if (!dt && d) st = 'Logged';
      rows.push([
        s.name,
        s.ref || '',
        v.date.split('-').reverse().join('/'),
        v.operator || '',
        dt ? 'Dips' : 'Gas',
        b.name,
        d ? (d.dry ? 'Dry' : outv(d.gw)) : '',
        d ? outv(d.base) : '',
        st,
        r ? hhmm(dt ? r.at : r.start) : '',
        b.e || '',
        b.n || '',
        b.aod || '',
        gwAod(b, d),
        IS_GAS ? (nt => [nt.user, nt.auto].filter(Boolean).join(' · '))(holeNotes(v, b, r)) : v.notes || '',
      ]);
    }
  }
  return csv(rows);
}
function importData(d) {
  if (!d || !Array.isArray(d.sites) || !Array.isArray(d.visits)) throw new Error('Not a backup file');
  let ns = 0,
    nv = 0;
  const m = pickMine(d);
  d = { sites: m.sites, visits: m.visits };
  for (const s of d.sites) {
    const i = S.sites.findIndex(x => x.id === s.id);
    if (i < 0) {
      S.sites.push(s);
      ns++;
    } else if ((s.updated || 0) > (S.sites[i].updated || 0)) {
      S.sites[i] = s;
      ns++;
    }
  }
  for (const v of d.visits) {
    normVisit(v);
    const i = S.visits.findIndex(x => x.id === v.id);
    if (i < 0) {
      S.visits.push(v);
      nv++;
      markDirty(v.id);
    } else if ((v.updated || 0) > (S.visits[i].updated || 0)) {
      S.visits[i] = v;
      nv++;
      markDirty(v.id);
    }
  }
  save('meta');
  return [ns, nv, m.skipped];
}
