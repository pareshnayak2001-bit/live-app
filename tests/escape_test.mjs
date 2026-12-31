// node tests/escape_test.mjs : 🚪 Escape plan signals on made-up NIFTY paths, and against the engine's own rule on real closes when nse-engine is beside this repo.
import { readFileSync, existsSync } from 'node:fs'; import assert from 'node:assert/strict'; import vm from 'node:vm';
const cx = { module: {}, document: {} }; vm.createContext(cx); vm.runInContext(readFileSync(new URL('../where/escape.js', import.meta.url), 'utf8'), cx);
const f = cx.module.exports.escapeState, rows = C => C.map((close, i) => ({ date: 'd' + i, close })), up = Array.from({ length: 300 }, (_, i) => 100 + i * .05), last = up[299];
let s = f(rows(up), 53); assert.deepEqual([s.on, s.gold, s.crash], [false, 0, false]); assert.ok(Math.abs(s.trip - up[295] * .93) < 1e-9);
assert.equal(f(rows([...up, s.trip * .9999]), 53).crash, true, 'a close at the shown level turns it on'); assert.equal(f(rows([...up, s.trip * 1.0001]), 53).crash, false);
assert.equal(f(rows(up), 40).gold, 0); assert.equal(f(rows(up), 39.9).gold, .5); assert.equal(f(rows(up), 25).gold, .5); assert.equal(f(rows(up), 24.9).gold, 1);
const hit = [...up, last * .9]; assert.equal(f(rows(hit), 60).left, 20); assert.equal(f(rows(hit), 60).gold, 1);
const later = k => f(rows([...hit, ...Array(k).fill(last * .9)]), 60);   // the flat closes keep firing for 4 more days, because the 5-day window still holds the old level
assert.equal(later(24).crash, true); assert.equal(later(24).left, 0); assert.equal(later(25).crash, false, 'off once the engine would be back in shares');
assert.deepEqual([...f(rows(up), 53).near], []); assert.deepEqual([...f(rows(up), 44).near], ['half']); assert.deepEqual([...f(rows(up), 29).near], ['all']); assert.deepEqual([...f(rows(up), 20).near], []);
assert.deepEqual([...f(rows([...up, last * .945]), 53).near], ['crash']); assert.deepEqual([...f(rows(hit), 53).near], [], 'no "getting close" once all is in gold');
const pe = cx.module.exports.peLabel; assert.deepEqual([12, 25, 75, 76, null].map(pe), ['Cheap', 'Normal', 'Normal', 'Expensive', null]);
s = f([], null); assert.deepEqual([s.on, s.known], [false, false]); assert.equal(f(rows(up), null).known, false);
const E = new URL('../../nse-engine/state/nifty_pe.csv', import.meta.url);
if (existsSync(E)) { const [h, ...L] = readFileSync(E, 'utf8').trim().split('\n').map(l => l.split(',')), R = L.filter(r => r[0] >= '2021-03-31').map(r => ({ date: r[0], close: +r[1] }));
  let n = 0; for (let i = 30; i <= R.length; i++) { const c = R.slice(0, i).map(r => r.close), w = c.map((v, j) => j >= 5 ? v / c[j - 5] - 1 : 0).slice(-21), eng = w.some(v => v <= -.07); assert.equal(f(R.slice(0, i), 60).crash, eng); n++; } console.log('same as the engine rule on', n, 'real days'); }
console.log('all passed');
