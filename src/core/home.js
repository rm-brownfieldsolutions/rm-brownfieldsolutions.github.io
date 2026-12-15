// Home screen: sites with their 'Start round' button, recent rounds.

function vHome() {
  const L = liveRun();
  const vs = S.visits
    .filter(v => !v.deleted)
    .sort((a, b) => (b.date + b.created).localeCompare(a.date + a.created));
  let h = `<div class="row"><h1 class="sp">${APP_NAME}</h1><button class="btn pri" data-a="newsite">+ New site</button></div>`;
  if (!lsOK)
    h += `<div class="flag red">This phone isn't saving (storage full, blocked or private browsing). Readings won't be kept if the app closes. Export a backup now.</div>`;
  if (!S.sites.length) {
    h += `<div class="empty" style="margin-top:18px"><h2>No sites yet</h2><p>Add a site and its boreholes, then start a monitoring visit.</p><div class="row" style="justify-content:center;margin-top:12px"><button class="btn pri" data-a="newsite">+ Add a site</button><button class="btn" data-a="demo">Load a practice site</button></div></div>`;
    return h + verTag();
  }
  h +=
    `<h2 style="margin:22px 0 10px">Sites</h2><div class="list">` +
    S.sites
      .filter(s => !s.deleted)
      .map(s => {
        const n = s.holes.filter(x => !x.deleted).length,
          last = vs.find(v => v.siteId === s.id);
        return `<div class="li" style="cursor:default"><span class="nm">${esc(s.name)}</span><span class="meta"><span class="tag">${n} ${APPINFO.holes}${n === 1 ? '' : 's'}</span>${s.ref ? `<span class="tag">${esc(s.ref)}</span>` : ''}${last ? `<span class="mut sm-t">Last visit ${esc(dstr(last.date))}</span>` : ''}</span><span class="sacts"><button class="btn sm" data-a="opensite" data-id="${s.id}">Boreholes</button><button class="btn sm pri" data-a="${APPINFO.newAct}" data-id="${s.id}" ${n ? '' : 'disabled'}>${APPINFO.start}</button></span></div>`;
      })
      .join('') +
    `</div>`;
  h += `<h2 style="margin:26px 0 10px">Rounds</h2>`;
  if (!vs.length)
    h += `<div class="empty">No ${APPINFO.round}s yet. Press <b>${APPINFO.start}</b> on a site.</div>`;
  else
    h +=
      `<div class="list">` +
      vs
        .slice(0, 40)
        .map(v => {
          const s = site(v.siteId);
          if (!s) return '';
          const hs = holesOf(s);
          if (IS_DIPS) {
            const d = hs.filter(b => dDone(v.holes[b.id])).length;
            return `<button class="li" data-a="openvisit" data-id="${v.id}"><span class="nm">${esc(dstr(v.date))}</span><span class="meta"><b>${esc(s.name)}</b><span class="tag">Dips</span>${v.operator ? `<span class="mut sm-t">${esc(v.operator)}</span>` : ''}<span class="tag ${d === hs.length ? 'ok' : ''}">${d}/${hs.length} done</span></span><span>›</span></button>`;
          }
          if (IS_SOAK) return soakHomeRow(v, s);
          if (IS_PHOTO) return photoHomeRow(v, s);
          const sts = hs.map(b => status(v, b).k);
          const c = k => sts.filter(x => x === k).length;
          return `<button class="li" data-a="openvisit" data-id="${v.id}"><span class="nm">${esc(dstr(v.date))}</span><span class="meta"><b>${esc(s.name)}</b><span class="tag">Gas</span>${v.operator ? `<span class="mut sm-t">${esc(v.operator)}</span>` : ''}<span class="tag ok">${c('done')} complete</span>${c('later') ? `<span class="tag amb">${c('later')} to finish</span>` : ''}${c('live') ? `<span class="tag or">gas run live</span>` : ''}${c('nm') ? `<span class="tag">${c('nm')} not monitored</span>` : ''}<span class="tag">${c('todo') + c('part')} to do</span></span><span>›</span></button>`;
        })
        .join('') +
      `</div>`;
  h +=
    `<div class="row" style="margin-top:22px"><button class="btn" data-a="nav" data-v="export">Export / backup all data</button></div>` +
    verTag();
  if (L) h += '';
  return h;
}
