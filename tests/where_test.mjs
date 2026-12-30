// node tests/where_test.mjs : 🛡 Where to be, today's rule readings on made-up NIFTY paths.
import { readFileSync } from 'node:fs'; import assert from 'node:assert/strict'; import vm from 'node:vm';
const load = f => readFileSync(new URL('../where/' + f, import.meta.url), 'utf8'), cx = { module: {} }; vm.createContext(cx); vm.runInContext(load('data.js') + load('where.js') + ';this.WHERE = WHERE;', cx);
const rules = cx.module.exports.whereRules, W = cx.WHERE, up = Array.from({ length: 600 }, (_, i) => 100 * 1.0005 ** i), out = (C, b = 60, p = 3) => Object.fromEntries(Object.entries(rules(C, b, p)).map(([k, v]) => [k, v.out]));
assert.deepEqual(out(up), { avg: 0, yr: 0, blend: 0, crash: 0, dd: 0, vol: 0, br: 0, pb: 0 }, 'a steady rise: every rule stays');
const drop = [...up, ...[.97, .94, .91, .88, .85].map(k => up[599] * k)], d = out(drop); assert.ok(d.avg && d.crash && d.dd && d.vol > .3, 'a 15% fall in 5 days fires the rules');
assert.equal(out([...drop, ...Array(25).fill(drop[604])]).crash, 0, 'the crash rule ends after 20 days');
assert.equal(out(up, 39).br, .5); assert.equal(out(up, 24).br, 1); assert.equal(out(up, 40).br, 0); assert.equal(out(up, 60, 99).pb, .5);
assert.deepEqual(Object.keys(rules(up.slice(0, 50), null, null)), [], 'too little history: no readings');
const p = W.mixes[0]; for (const m of W.mixes) assert.equal(m.w.reduce((a, b) => a + b, 0), 100); assert.ok(W.rules.every(r => r.ret < p.ret), 'the screen says no exit rule beat the plan'); assert.equal(Math.max(...W.rules.map(r => r.world || 0)), 4);
for (const k of Object.keys(W.nav)) assert.equal(W.nav[k].length, W.months.length); console.log('all passed');
