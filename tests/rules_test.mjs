// node tests/rules_test.mjs : ☑️ rule check, 🔁 what changed, and the Strategy Lab gold / careful settings. Uses nse-engine's files when it is beside this repo.
import { readFileSync, existsSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import vm from 'node:vm'; import { createRequire } from 'node:module'; import assert from 'node:assert/strict';
const L = createRequire(import.meta.url)('../lab/lab.js'), cx = { module: {}, document: { addEventListener() {} } }; vm.createContext(cx); vm.runInContext(readFileSync(new URL('../rules/rules.js', import.meta.url), 'utf8'), cx);
const { ruleCheck, rulePick, ruleSales, dayDiff, RULE_MID } = cx.module.exports, J = x => JSON.parse(JSON.stringify(x));
// 1. made-up market: ranks 1..300, momentum falls with rank
const keys = ['rank', 'hi', 'd200', 'gc', 'vol', 'mom'], T = { date: 'x', keys, rows: Array.from({ length: 300 }, (_, i) => ['S' + (i + 1), i + 1, 5, 10, 5, 20 + (i % 10), 3 - i / 100]) }, one = (s, o) => ruleCheck(s, T, L.labPick, o);
let r = one('S101', { f: { prom_chg: '0', cfo: '5', eps_g: '60', qs_hist: 'a:1;b:1;c:1;d:1;e:2;f:2;g:2;h:2' }, w: { st_up: '1', st_level: '9' } });
assert.deepEqual([r.mid.at, r.mid.fail, r.mid.say[0], r.gr.fast, r.gr.sg, r.up], [1, 0, 'Yes, rank 1', true, 100, true]);
assert.match(one('S122').mid.say[0], /^Passes, but rank/); r = one('S51'); assert.equal(r.mid.C[0][0], false); assert.equal(r.mid.fail, 1);
r = one('S101', { f: { prom_chg: '-1.0', cfo: '-3' } }); assert.deepEqual([r.mid.fail, r.gr.fail], [1, 2], 'a cut of exactly 1 point fails, negative cash fails GROWTH 10 only');
assert.match(one('NEW', { age: 100, crDay: 50 }).out, /less than a year/); assert.match(one('TINY', { crDay: 1.6, age: 900 }).out, /thinly/); assert.match(one('X').out, /500/);
assert.equal(ruleSales('a:1;b:2'), null);
// 2. what changed
const a = { d: '1', br: 54, zone: 'all in stocks', top: ['A', 'B'], books: { 'MID 10': ['A', 'B'] }, held: ['A', 'B'], down: ['B'] }, b = { d: '2', br: 38, zone: 'half in gold', top: ['A', 'C'], books: { 'MID 10': ['A', 'C'], NEW: ['Z'] }, held: ['A', 'C'], down: ['A'] };
assert.deepEqual(J(dayDiff(a, b).map(x => [x[0], x[2]])).map(x => x[0]), ['rule', 'buy', 'sell', 'down', 'in', 'out', 'br'], 'a sold stock is not "turned up", a new book is not a trade'); assert.deepEqual(J(dayDiff(a, { ...a, below: ['A', 'B'] })).map(x => [x[0], x[2]])[0], ['low', ['A']], 'one that is already down is not listed twice'); assert.deepEqual(J(dayDiff(a, a)).map(x => x[0]), ['br']);
// 3. gold and careful settings
const z = gunzipSync(readFileSync(new URL('../lab/history.bin.gz', import.meta.url))), D = L.labParse(z.buffer.slice(z.byteOffset, z.byteOffset + z.length)), X = L.labRun(D, { ...L.LAB_PRESETS[0], tax: true, cost: 1 }), st = (...o) => { const m = L.labMix(D, X, ...o); return L.labStats(m.nav, m.dates); };
assert.equal(L.labMix(D, X, 0), X); const s0 = st(0), s5 = st(0, 5), g2 = st(.2), g1 = st(.999999);
assert.ok(Math.abs(s0.cagr - s5.cagr - .05) < .006, '5 points less: ' + (s0.cagr - s5.cagr)); assert.ok(g2.dd > s0.dd && g2.cagr < s0.cagr, 'gold: smaller fall, lower return'); assert.ok(g1.cagr > .08 && g1.cagr < .18, 'gold alone ' + g1.cagr);
const pc = v => (100 * v).toFixed(1); console.log('MID 10', pc(s0.cagr), pc(s0.dd), '| +20% gold', pc(g2.cagr), pc(g2.dd), '| 5 less', pc(s5.cagr), '| gold', pc(g1.cagr), '| lost after 1y / 3y', pc(L.labHold(X.nav, 1).lost), pc(L.labHold(X.nav, 3).lost));
// 4. real evening files: every stock of the engine's own rules must agree
const E = n => new URL('../../nse-engine/state/' + n, import.meta.url);
if (existsSync(E('lab_today.json'))) { const R = JSON.parse(readFileSync(E('lab_today.json'))), top = J(rulePick(R, RULE_MID, L.labPick)); assert.ok(top.length > 20);
  for (const x of R.rows) { const c = ruleCheck(x[0], R, L.labPick); assert.equal(c.mid.C.slice(0, 5).every(q => q[0]), c.mid.at > 0, x[0]); assert.equal(c.gr.C.slice(0, 5).every(q => q[0]), c.gr.at > 0, x[0]); } console.log('MID 10 top 10 on', R.date, top.slice(0, 10).join(' ')); }
console.log('all passed');
