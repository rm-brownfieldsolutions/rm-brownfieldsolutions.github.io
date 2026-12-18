// Taps, typing and keys: one listener sends every button press to its handler in A,
// and typed values are saved to the right place.

A.uisize = el => {
  S.settings.ui = el.dataset.v;
  save('meta');
  setAppH();
  render();
};
A.tapbuzz = el => {
  S.settings.tapBuzz = el.dataset.v === '1';
  save('meta');
  buzz();
  render();
};
// export
A.exall = () => {
  S.ui = { v: 'export' };
  render();
};
A.ex = el => {
  const k = el.dataset.k,
    b = fileBase();
  if (IS_GAS && ['sheet', 'sum', 'rd'].includes(k)) {
    if (k === 'sheet') deliver(b + '_site-sheet.csv', exSheet());
    else if (k === 'sum') deliver(b + '_summary.csv', exSummary());
    else deliver(b + '_readings.csv', exReadings());
  } else if (k === 'dipsheet') {
    const v = visit(el.dataset.id || S.ui.visit);
    if (v) {
      const c = exDipsSheet(v);
      if (!c.trim()) toast('No holes dipped on this round yet');
      else deliver(dipsName(v), c);
    }
  } else if (k === 'dips') deliver(b + '_dips.csv', exDips());
  else
    deliver(
      APPINFO.slug + '-backup_' + today() + '.json',
      JSON.stringify(
        {
          app: APPINFO.slug,
          appVersion: APP_VERSION,
          exported: new Date().toISOString(),
          sites: S.sites,
          visits: S.visits,
          settings: S.settings,
        },
        null,
        1,
      ),
    );
};

document.addEventListener('click', e => {
  armBack();
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const f = A[el.dataset.a];
  if (f) {
    e.preventDefault();
    f(el, e);
  }
});
document.addEventListener('input', e => {
  const el = e.target,
    d = el.dataset;
  // engineer initials are always capitals
  if (d.caps !== undefined && el.value !== el.value.toUpperCase()) {
    const at = el.selectionStart;
    el.value = el.value.toUpperCase();
    try {
      el.setSelectionRange(at, at);
    } catch (err) {}
  }
  if (IS_GAS && d.s) {
    const o = scopeObj(d.s);
    if (!o) return;
    o[d.p] = el.value;
    const c = curCtx();
    touchStart(c.r);
    if (d.s === 'draft' && c.run.draft.lod[d.p]) {
      c.run.draft.lod[d.p] = false;
      const b = el.parentElement.querySelector('[data-a=glod]');
      if (b) b.classList.remove('dark');
    }
    el.classList.toggle('bad', el.inputMode === 'decimal' && badNum(el.value));
    save(c.v.id);
  } else if (d.vf) {
    const v = visit(S.ui.visit);
    v[d.vf] = el.value;
    save(v.id);
    if (d.vf === 'date') topbar();
    if (d.vf === 'operator') {
      S.settings.operator = el.value;
      save('meta');
    }
  } else if (d.sf) {
    const s = site(S.ui.site);
    s[d.sf] = el.value;
    s.updated = now();
    save('meta');
    if (d.sf === 'name') topbar();
  } else if (d.bf) {
    const s = site(S.ui.site),
      b = s.holes.find(h => h.id === d.id);
    b[d.bf] = el.value;
    s.updated = now();
    save('meta');
  } else if (d.st) {
    S.settings[d.st] = ['interval', 'target'].includes(d.st)
      ? Math.max(5, parseInt(el.value) || 0)
      : el.value;
    save('meta');
  } else if (d.gs) {
    const g = S.settings.gases[+d.i];
    g[d.gs] = el.value;
    save('meta');
  }
});
// number boxes in a pop-up that are already filled in (e.g. ambient air): tapping one selects the value,
// so typing replaces it instead of adding to it
document.addEventListener('focusin', e => {
  const el = e.target;
  if (el.tagName === 'INPUT' && el.classList.contains('n') && el.closest('.dlg') && el.value)
    setTimeout(() => {
      try {
        el.select();
      } catch (err) {}
    }, 0);
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'imp') {
    const f = el.files[0];
    if (!f) return;
    f.text().then(t => {
      try {
        const [ns, nv, sk] = importData(JSON.parse(t));
        saveNow();
        render();
        toast(
          `Restored: ${ns} site(s), ${nv} round(s) added or updated` +
            (sk ? ` · ${sk} round(s) from another app skipped – restore those in that app` : ''),
          sk ? 6000 : undefined,
        );
      } catch (err) {
        toast('Could not read that file: ' + err.message);
      }
    });
    return;
  }
  if (el.dataset.st && el.tagName === 'SELECT') {
    S.settings[el.dataset.st] = el.value;
    save('meta');
    return;
  }
});
document.addEventListener('keydown', e => {
  const el = e.target;
  if (el.closest && el.closest('.dlg')) {
    if (
      e.key === 'Enter' &&
      (el.tagName === 'INPUT' || ((e.ctrlKey || e.metaKey) && el.tagName === 'TEXTAREA'))
    ) {
      e.preventDefault();
      const b = el.closest('.dlg').querySelector('.btn.pri');
      if (b) b.click();
    }
    return;
  }
  if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return;
  if (IS_DIPS && S.ui.v === 'visit' && S.ui.bh && ddraft && !document.querySelector('.dlg')) {
    const dk = /^[0-9.]$/.test(e.key)
      ? e.key
      : { Backspace: 'bs', Enter: 'next', Delete: 'clr', ',': '.' }[e.key];
    if (e.key === 'Escape') {
      dClose();
      return;
    }
    if (dk) {
      e.preventDefault();
      A.dkp({ dataset: { k: dk } });
    }
    return;
  }
  if (S.ui.v !== 'hole' || !S.ui.af || document.querySelector('.dlg')) return;
  const map = { Backspace: 'bs', Enter: 'next', Tab: 'next', Delete: 'clr', '-': 'pm', ',': '.', '.': '.' };
  const k = /^[0-9]$/.test(e.key) ? e.key : map[e.key];
  if (!k) return;
  e.preventDefault();
  const btn = document.createElement('button');
  btn.dataset.k = k;
  A.kp(btn);
});
window.addEventListener('beforeunload', e => {
  saveNow();
  if (liveRun()) {
    e.preventDefault();
    e.returnValue = '';
  }
});
