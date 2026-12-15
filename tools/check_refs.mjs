// Developer check: finds code in one app that calls something only ANOTHER app has.
// e.g. GW Monitoring calling a gas-only function would crash the GW app.
// Code inside `if (IS_GAS ...)`, `if (!IS_DIPS ...)`, `IS_SOAK ? a : b` etc. is understood
// to run only in the app(s) it names.
//
// Run:  npm install --no-save prettier   (once)   then   node tools/check_refs.mjs
let prettier;
try {
  prettier = await import('prettier');
} catch (e) {
  prettier = await import('/opt/node22/lib/node_modules/prettier/index.mjs');
}
import fs from 'fs';

const CORE = fs.readdirSync('src/core').filter(f => f.endsWith('.js')).map(f => `src/core/${f}`);
const APPS = { gas: 'src/gas', dips: 'src/dips', soak: 'src/soak', photo: 'src/photo' };
// optional shared pieces each app takes (see build.py)
const EXTRA = { gas: ['src/shared/files.js'], dips: [], soak: ['src/shared/files.js', 'src/shared/xlsx.js'], photo: ['src/shared/files.js'] };
const files = d => (fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith('.js')).map(f => `${d}/${f}`) : []);
const FLAG = { IS_GAS: 'gas', IS_DIPS: 'dips', IS_SOAK: 'soak', IS_PHOTO: 'photo' };

const cache = new Map();
async function ast(f) {
  if (!cache.has(f)) cache.set(f, (await prettier.__debug.parse(fs.readFileSync(f, 'utf8'), { parser: 'babel' })).ast);
  return cache.get(f);
}
function decls(a) {
  const s = new Set();
  for (const n of a.program.body) {
    if (n.type === 'FunctionDeclaration') s.add(n.id.name);
    if (n.type === 'VariableDeclaration') for (const d of n.declarations) if (d.id.name) s.add(d.id.name);
  }
  return s;
}
// what a test says: { app, not, exact } e.g. `!IS_DIPS` -> { app: 'dips', not: true, exact: true }
function guard(test, src) {
  const t = src.slice(test.start, test.end).trim();
  const m = t.match(/^(!?)(IS_GAS|IS_DIPS|IS_SOAK|IS_PHOTO)(\s*&&|$)/);
  if (!m) return null;
  return { app: FLAG[m[2]], not: m[1] === '!', exact: !m[3] };
}
const runsIn = (g, app) => (g.not ? g.app !== app : g.app === app); // does the guarded side run in `app`?
let APP = 'gas';
function refs(node, out, src) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) return node.forEach(x => refs(x, out, src));
  if (node.type === 'Identifier') return void out.push([node.name, src.slice(0, node.start).split('\n').length]);
  if (node.type === 'BlockStatement' || node.type === 'Program') {
    for (const st of node.body) {
      refs(st, out, src);
      // `if (!IS_X) return;` at the top of a block: the rest of the block runs only in app X
      if (st.type === 'IfStatement' && !st.alternate) {
        const g = guard(st.test, src),
          c = st.consequent;
        const returns =
          c.type === 'ReturnStatement' ||
          (c.type === 'BlockStatement' && c.body.length && c.body[c.body.length - 1].type === 'ReturnStatement');
        if (g && g.exact && returns && runsIn(g, APP)) break;
      }
    }
    return;
  }
  if (node.type === 'IfStatement' || node.type === 'ConditionalExpression') {
    const g = guard(node.test, src);
    if (g) {
      refs(node.test, out, src);
      if (runsIn(g, APP)) refs(node.consequent, out, src);
      if (node.alternate && (!g.exact || !runsIn(g, APP))) refs(node.alternate, out, src);
      return;
    }
  }
  if (node.type === 'LogicalExpression' && node.operator === '&&') {
    const g = guard(node.left, src);
    if (g && !runsIn(g, APP)) return;
  }
  for (const k of Object.keys(node)) {
    if (['loc', 'start', 'end', 'comments', 'leadingComments', 'trailingComments', 'range'].includes(k)) continue;
    if (node.type === 'MemberExpression' && k === 'property' && !node.computed) continue;
    if ((node.type === 'ObjectProperty' || node.type === 'Property') && k === 'key' && !node.computed && !node.shorthand)
      continue;
    refs(node[k], out, src);
  }
}

let bad = 0;
for (const app of Object.keys(APPS)) {
  if (!files(APPS[app]).length) continue;
  APP = app;
  const own = [...CORE, ...EXTRA[app], ...files(APPS[app])];
  const others = [...new Set(Object.keys(APPS).filter(a => a !== app).flatMap(a => [...EXTRA[a], ...files(APPS[a])]))];
  const ownNames = new Set(), otherNames = new Set();
  for (const f of own) for (const n of decls(await ast(f))) ownNames.add(n);
  for (const f of others) for (const n of decls(await ast(f))) if (!ownNames.has(n)) otherNames.add(n);
  const hits = {};
  for (const f of own) {
    const out = [];
    refs((await ast(f)).program, out, fs.readFileSync(f, 'utf8'));
    for (const [n, l] of out) if (otherNames.has(n)) (hits[n] ||= new Set()).add(`${f}:${l}`);
  }
  console.log(`== ${app} app: uses of code only other apps have`);
  if (!Object.keys(hits).length) console.log('  none – OK');
  for (const [n, w] of Object.entries(hits)) {
    bad++;
    console.log('  ' + n.padEnd(18), [...w].join(' '));
  }
}
process.exitCode = bad ? 1 : 0;
