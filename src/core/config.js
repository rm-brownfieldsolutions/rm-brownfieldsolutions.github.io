// App-wide settings and starting data: which app this is (MODE comes from build.py),
// storage key, default gases and settings, and the round-type helpers.
//
// Short names used everywhere in the code:
//   S        everything saved: S.sites, S.visits (rounds), S.settings, S.ui (current screen)
//   A        what each button does: a button with data-a="save" runs A.save
//   v        a round (called a "visit" in the saved data)
//   b, bh    a borehole (hole) on a site;  st  a site
//   r        one hole's record in a round: v.holes[hole id]
//   run      a timed run: r.frun (flow) or r.run (gas)
//   k        a reading key: 'flow', 'ch4', 'co2', 'o2' ...
//   IS_GAS, IS_DIPS, IS_SOAK, IS_PHOTO   which app this is
//   APPINFO  the app's name, storage key, button words ... (below)

const IS_GAS = MODE === 'gas',
  IS_DIPS = MODE === 'dips',
  IS_SOAK = MODE === 'soak',
  IS_PHOTO = MODE === 'photo';
// what differs between the apps that share this code
const APPINFO = {
  gas: {
    name: 'Gas Monitoring',
    key: 'bhmon.gas.v1',
    slug: 'gas-monitoring',
    start: 'Start gas round',
    newAct: 'newvisit',
    round: 'round',
    holes: 'borehole',
    pfx: ['WS', 'CP', 'BH', 'RC', 'YGM'],
    help: 'gas-monitoring.html',
    about:
      'Gas monitoring rounds with the CMR 21 Excel record sheet. Groundwater-only rounds are in the GW Monitoring app.',
  },
  dips: {
    name: 'GW Monitoring',
    key: 'bhmon.dips.v1',
    slug: 'gw-monitoring',
    start: 'Start dips round',
    newAct: 'newdips',
    round: 'round',
    holes: 'borehole',
    pfx: ['WS', 'CP', 'BH', 'RC', 'YGM'],
    help: 'gw-monitoring.html',
    about:
      'Groundwater dips rounds with the CSV for the monitoring sheet. Gas rounds are in the Gas Monitoring app.',
  },
  soak: {
    name: 'Soakaway Testing',
    key: 'bsl.soak.v1',
    slug: 'soakaway-testing',
    start: 'Start soak test',
    newAct: 'newsoak',
    round: 'test',
    holes: 'pit',
    pfx: ['TP', 'SA', 'SK'], // trial pits first: most soakaway tests are in trial pits
    help: 'soakaway-bre365.html',
    about:
      'Soakaway tests to BRE Digest 365: readings, the infiltration rate worked out as you go, and an Excel file with every step as a formula.',
  },
  photo: {
    name: 'Site Photos',
    key: 'bsl.photo.v1',
    slug: 'site-photos',
    start: 'Take photos',
    newAct: 'newphotos',
    round: 'photo set',
    holes: 'location',
    pfx: ['TP', 'HP', 'BH', 'WS', 'CP', 'SA'],
    help: 'site-photos.html',
    about:
      "Site photos saved as they're taken, described in two taps, and exported as the company photoboard (PowerPoint) or a zip of the photos.",
  },
}[MODE];
const APP_NAME = APPINFO.name;
const WELLS = IS_GAS || IS_DIPS; // apps whose holes are monitoring wells (response zone, installed depth)
const KEY = APPINFO.key;
const OLD_KEY = 'bhmon.v1'; // the retired combined app (Borehole Monitor)
const verTag = () => `<p class="ver">${APP_NAME} v${APP_VERSION}</p>`;
const now = () => Date.now();
const uid = () => now().toString(36) + Math.random().toString(36).slice(2, 7);
const DEF_GASES = [
  { k: 'ch4', n: 'CH₄', u: '%', hi: 1 },
  { k: 'ch4lel', n: 'CH₄ LEL', u: '%LEL', hi: 20 },
  { k: 'co2', n: 'CO₂', u: '%', hi: 5 },
  { k: 'o2', n: 'O₂', u: '%', lo: 19 },
  { k: 'co', n: 'CO', u: 'ppm', hi: 20 },
  { k: 'h2s', n: 'H₂S', u: 'ppm', hi: 5 },
];
const GAS_VER = 2;
const blank = () => ({
  v: 1,
  settings: {
    gases: DEF_GASES,
    gasVer: GAS_VER,
    interval: 30,
    gasTiming: 'tp01', // gas runs: 'tp01' (0:00, 0:30, 1:00, then every minute) or 'interval' (every `interval` s)
    target: 180,
    pace: 'fixed',
    beep: true,
    operator: '',
    analyser: '',
    flowLod: 0.1,
    lodExport: '0',
    pidDefault: true,
    updated: 0,
  },
  sites: [],
  visits: [],
  ui: { v: 'home' },
});
let S = blank();
let lsOK = true;
const vType = v => v.type || ('eng' in v && !('operator' in v) ? 'dips' : 'gas');
const mine = v => vType(v) === MODE;
// rounds and sites from a combined backup that belong in this app
function pickMine(d) {
  const vs = (d.visits || []).map(normVisit),
    keep = vs.filter(mine),
    other = vs.filter(v => !mine(v));
  const used = new Set(keep.map(v => v.siteId)),
    otherOnly = new Set(other.map(v => v.siteId).filter(id => !used.has(id)));
  return { sites: (d.sites || []).filter(s => !otherOnly.has(s.id)), visits: keep, skipped: other.length };
}
function normVisit(v) {
  if (!v.type) v.type = vType(v);
  if (v.type === 'dips' && !has(v.operator) && has(v.eng)) v.operator = v.eng;
  if (!v.holes) v.holes = {};
  // fill in any parts missing from a gas hole record (older or damaged data), so screens never break
  if (v.type === 'gas')
    for (const id in v.holes) {
      const r = v.holes[id],
        d = newRec();
      if (!r || typeof r !== 'object') {
        v.holes[id] = d;
        continue;
      }
      for (const k in d)
        if (
          r[k] === undefined ||
          (d[k] !== null && typeof d[k] === 'object' && (r[k] === null || typeof r[k] !== 'object'))
        )
          r[k] = d[k];
    }
  return v;
}

const A = {};
