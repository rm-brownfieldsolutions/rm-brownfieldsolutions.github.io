// Gas settings: reading pace, beep, the list of gases (add, remove, reorder, presets).

A.gastiming = el => {
  S.settings.gasTiming = el.dataset.v;
  save('meta');
  render();
};
A.pace = el => {
  S.settings.pace = el.dataset.v;
  save('meta');
  render();
};
A.beep = el => {
  S.settings.beep = el.dataset.v === '1';
  if (S.settings.beep) {
    unlockAudio();
    beep();
  }
  save('meta');
  render();
};
A.gup = el => {
  const i = +el.dataset.i,
    g = S.settings.gases;
  [g[i - 1], g[i]] = [g[i], g[i - 1]];
  save('meta');
  render();
};
A.gdel = async el => {
  const g = S.settings.gases[+el.dataset.i];
  const r = await ask(
    'Remove ' + g.n + '?',
    '<p>It will no longer be asked for. Past readings keep their values in the backup file.</p>',
    [{ l: 'Keep' }, { l: 'Remove', v: 1, c: 'warn' }],
  );
  if (!r) return;
  S.settings.gases.splice(+el.dataset.i, 1);
  save('meta');
  render();
};
A.gadd = () => {
  const n = document.getElementById('gs-new').value.trim(),
    u = document.getElementById('gs-newu').value.trim();
  if (!n) return;
  addGas({ k: n.toLowerCase().replace(/[^a-z0-9]+/g, '') || uid(), n, u });
};
A.gpreset = el =>
  addGas(
    {
      h2: { k: 'h2', n: 'H₂', u: 'ppm' },
      lel: { k: 'ch4lel', n: 'CH₄', u: '%LEL', hi: 20 },
      bal: { k: 'bal', n: 'Balance', u: '%' },
    }[el.dataset.v],
  );
function addGas(g) {
  if (S.settings.gases.some(x => x.k === g.k)) {
    toast('Already in the list');
    return;
  }
  S.settings.gases.push(g);
  save('meta');
  render();
}
