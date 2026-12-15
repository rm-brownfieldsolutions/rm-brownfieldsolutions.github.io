// Gas CSV exports: site sheet, one-row-per-hole summary, all readings.

function exSheet() {
  const G = gases(),
    rows = [];
  const dmy = d => (d ? d.split('-').reverse().join('/') : '');
  const plain = t => String(t).replace(/[₀-₉]/g, c => String(c.charCodeAt(0) - 0x2080));
  const u = (l, g) => plain(`${l} (${g})`);
  for (const v of exVisits()) {
    const s = site(v.siteId);
    if (!s) continue;
    for (const b of holesOf(s)) {
      const r = v.holes[b.id] || newRec(),
        e = r.env,
        pv = prevVisit(v, b.id),
        pu = pidUsed(v, r);
      if (rows.length) rows.push([]);
      const time = ['Time:', hhmm(r.start), 'Borehole:', b.name];
      if (r.notMon) time.push('Not monitored', r.notMon.reason + (r.notMon.note ? ': ' + r.notMon.note : ''));
      rows.push(['Site:', s.name, 'Job No:', s.ref || '']);
      rows.push(['Date:', dmy(v.date), 'Engineer:', v.operator || '']);
      rows.push(time);
      rows.push(['State of ground', e.ground || '']);
      rows.push(['Wind', e.wind || '']);
      rows.push(['Cloud cover', e.cloud || '']);
      rows.push(['Precipitation', e.precip || '']);
      rows.push([
        'Barometric Pressure:',
        outv(e.atm),
        'Local Pressure System:',
        e.trend || '',
        'Air temperature (°C):',
        outv(e.temp),
      ]);
      rows.push(['Relative Pressure (Pa):', outv(paOf(r)), 'Relative Well Pressure (mb):', dpMb(r)]);
      const ld = lastDip(v, b.id);
      rows.push([
        u('Response zone top', 'm'),
        outv(b.rzTop),
        u('Response zone bottom', 'm'),
        outv(b.rzBase),
        u('GW at previous visit', 'm'),
        ld ? (ld.dry ? 'Dry' : outv(ld.gw)) : '',
      ]);
      if (hasCo(b)) rows.push(['Easting:', outv(b.e), 'Northing:', outv(b.n), 'Level (mAOD):', outv(b.aod)]);
      rows.push(['Time (s)', 'Gas flow (l/hr)', ...G.map(g => u(g.n, g.u)), 'Note']);
      // flow run and gas run share the time column, lined up by seconds
      const fr = r.frun ? readingsOf(r.frun, true) : [],
        gr = r.run ? readingsOf(r.run, true) : [];
      const times = [...new Set([...fr.map(x => x.t), ...gr.map(x => x.t)])].sort((a, b) => a - b);
      const lastF = fr.length ? fr[fr.length - 1] : null,
        lastG = gr.length ? gr[gr.length - 1] : null;
      const endTxt = { 'steady 5': `End: ${STEADY_N} identical`, '10 minutes': 'End: 10 min' };
      for (const t of times) {
        const f = fr.find(x => x.t === t),
          g = gr.find(x => x.t === t);
        const note = [];
        if (f) {
          if (f.skip) note.push('Flow missed');
          else if (f.nc) note.push('Flow no change');
          if (f === lastF && r.frun.autoEnd === 'flow 0') note.push('Flow 0');
          if (f === lastF && r.frun.autoEnd === 'flow 0 twice') note.push('Flow 0 twice');
          if (f === lastF && r.frun.autoEnd === 'flow 0 at start') note.push('No flow at start');
        }
        if (g) {
          if (g.k === 0) note.push('Ambient');
          if (g.skip) note.push('Missed');
          if (g.nc) note.push('No change');
          if (g.late && !g.skip) note.push('Late');
          if (g.edited) note.push('Edited');
          if (g === lastG && endTxt[r.run.autoEnd]) note.push(endTxt[r.run.autoEnd]);
        }
        const flowV = f
          ? f.skip
            ? ''
            : outv(f.vals.flow, f.lod && f.lod.flow)
          : g && !g.skip && g.k > 0 && has(g.vals.flow)
            ? outv(g.vals.flow)
            : '';
        rows.push([
          t,
          flowV,
          ...G.map(c => (g && !g.skip ? outv(g.vals[c.k], g.lod && g.lod[c.k]) : '')),
          note.join(', '),
        ]);
      }
      rows.push([
        u('Depth GW', 'm'),
        r.dips.gwDry ? 'Dry' : outv(r.dips.gw),
        u('Depth base', 'm'),
        outv(r.dips.base),
        u('PID peak', 'ppm'),
        pu ? outv(r.pid.max) : 'Not used',
        u('PID steady', 'ppm'),
        pu ? outv(r.pid.stable) : 'Not used',
        'PID time (s)',
        pu && r.pid.sw ? Math.round(swEl(r.pid.sw) / 1000) : '',
      ]);
      {
        const nt = holeNotes(v, b, r);
        rows.push(['Notes:', nt.user]);
        rows.push(['Recorded:', nt.auto]);
      }
    }
  }
  return csv(rows);
}
const dpMb = r => {
  const x = num(paOf(r));
  return isNaN(x) ? '' : +(x / 100).toFixed(4);
};
function exSummary() {
  const G = gases();
  const head = [
    'Site',
    'Job ref',
    'Visit date',
    'Operator',
    'Gas analyser',
    'PID',
    'Calibration',
    'Borehole',
    'Status',
    'Not monitored reason',
    'Start time',
    'Barometric pressure (mb)',
    'Local pressure system',
    'State of ground',
    'Wind',
    'Cloud cover',
    'Precipitation',
    'Air temp (C)',
    'Relative pressure (Pa)',
    'Relative well pressure (mb)',
    'Flow peak (l/hr)',
    'Flow stable (l/hr)',
    'PID used',
    'PID max (ppm)',
    'PID stable (ppm)',
    'PID time (s)',
  ];
  G.forEach(g =>
    head.push(
      `${g.n} ambient (${g.u})`,
      `${g.n} ${g.k === 'o2' ? 'lowest' : 'peak'} (${g.u})`,
      `${g.n} steady (${g.u})`,
    ),
  );
  head.push(
    'Run duration (s)',
    'Readings',
    'Missed',
    'Late',
    'GW level (m)',
    'Base depth (m)',
    'GSV CH4 (l/hr)',
    'GSV CO2 (l/hr)',
    'Situation (indicative)',
    'Cover',
    'Tap',
    'Flags',
    'Notes',
    'Easting',
    'Northing',
    'Level (mAOD)',
    'GW level (mAOD)',
  );
  const rows = [head];
  for (const v of exVisits()) {
    const s = site(v.siteId);
    if (!s) continue;
    for (const b of holesOf(s)) {
      const r = v.holes[b.id],
        st = status(v, b);
      if (!r) {
        rows.push([s.name, s.ref, v.date, v.operator, v.analyser, v.pidId, v.cal, b.name, st.l]);
        continue;
      }
      const sm = summary(v, r),
        pu = pidUsed(v, r);
      const row = [
        s.name,
        s.ref,
        v.date,
        v.operator,
        v.analyser,
        v.pidId,
        v.cal,
        b.name,
        st.l,
        r.notMon ? r.notMon.reason + (r.notMon.note ? ': ' + r.notMon.note : '') : '',
        hhmm(r.start),
        outv(r.env.atm),
        r.env.trend,
        r.env.ground,
        r.env.wind,
        r.env.cloud,
        r.env.precip,
        outv(r.env.temp),
        outv(paOf(r)),
        dpMb(r),
        isNaN(sm.flowPeak) ? '' : sm.flowPeak,
        isNaN(sm.flowSteady) ? '' : sm.flowSteady,
        pu ? 'Yes' : 'No',
        pu ? outv(r.pid.max) : '',
        pu ? outv(r.pid.stable) : '',
        pu && r.pid.sw ? Math.round(swEl(r.pid.sw) / 1000) : '',
      ];
      G.forEach(g => row.push(sm.amb[g.k], sm.peak[g.k], sm.steady[g.k]));
      row.push(
        sm.dur ? Math.round(sm.dur) : '',
        sm.n || '',
        sm.missed || '',
        sm.late || '',
        r.dips.gwDry ? 'Dry' : outv(r.dips.gw),
        outv(r.dips.base),
        isNaN(sm.gsvCH4) ? '' : +sm.gsvCH4.toPrecision(3),
        isNaN(sm.gsvCO2) ? '' : +sm.gsvCO2.toPrecision(3),
        sm.cs,
        r.cond.cover,
        r.cond.tap,
        flags(v, r, b)
          .filter(f => f.sev !== 'info')
          .map(f => f.t)
          .join(' | '),
        (nt => [nt.user, nt.auto].filter(Boolean).join(' · '))(holeNotes(v, b, r)),
        b.e || '',
        b.n || '',
        b.aod || '',
        gwAod(b, dipOf(v, r)),
      );
      rows.push(row);
    }
  }
  return csv(rows);
}
function exReadings() {
  const G = gases();
  const rows = [
    [
      'Site',
      'Visit date',
      'Borehole',
      'Reading',
      'Nominal time (s)',
      'Actual time (s)',
      'Clock time',
      'Type',
      'Gas flow (l/hr)',
      ...G.map(g => `${g.n} (${g.u})`),
      'No change',
      'Missed',
      'Late',
      'Edited',
    ],
  ];
  for (const v of exVisits()) {
    const s = site(v.siteId);
    if (!s) continue;
    for (const b of holesOf(s)) {
      const r = v.holes[b.id];
      if (!r || (!r.run && !r.frun)) continue;
      if (r.frun)
        for (const x of readingsOf(r.frun, true))
          rows.push([
            s.name,
            v.date,
            b.name,
            x.k,
            x.t,
            x.at !== undefined ? Math.round(x.at) : '',
            x.ts ? new Date(x.ts).toLocaleTimeString('en-GB') : '',
            'Flow',
            x.skip ? '' : outv(x.vals.flow, x.lod && x.lod.flow),
            ...G.map(() => ''),
            x.nc ? 'Y' : '',
            x.skip ? 'Y' : '',
            x.late ? 'Y' : '',
            x.edited ? 'Y' : '',
          ]);
      if (r.run)
        for (const x of readingsOf(r.run, true))
          rows.push([
            s.name,
            v.date,
            b.name,
            x.k,
            x.t,
            x.at !== undefined ? Math.round(x.at) : '',
            x.ts ? new Date(x.ts).toLocaleTimeString('en-GB') : '',
            x.k === 0 ? 'Ambient' : 'Borehole',
            x.skip || x.k === 0 ? '' : outv(x.vals.flow, x.lod && x.lod.flow),
            ...G.map(g => (x.skip ? '' : outv(x.vals[g.k], x.lod && x.lod[g.k]))),
            x.nc ? 'Y' : '',
            x.skip ? 'Y' : '',
            x.late ? 'Y' : '',
            x.edited ? 'Y' : '',
          ]);
    }
  }
  return csv(rows);
}
