// node tests/score_test.mjs : 🎯 Rule score counting, on made-up trades.
import { createRequire } from 'node:module'; import assert from 'node:assert/strict';
const { ruleScore, downRuns, wdays } = createRequire(import.meta.url)('../score/score.js');
const g = (sym, side, d, px, o = {}) => ({ sym, side, d, px, amt: 10000, book: 'MID 10', ...o }), t = (sym, side, date, qty, price) => ({ sym, side, date, qty, price });
const run = (S, T, o = {}) => ruleScore(S, T, { today: '2026-12-30', from: '2026-12-01', now: () => 120, inBook: () => false, ...o }), one = (...a) => run(...a).out[0];
assert.equal(wdays('2026-12-18', '2026-12-21'), 1); assert.equal(wdays('2026-12-21', '2026-12-18'), -1);
assert.equal(one([g('A', 'B', '2026-12-02', 100)], [t('A', 'B', '2026-12-07', 5, 101)]).st, 'ok', '3 trading days, over a weekend');
let x = one([g('A', 'B', '2026-12-02', 100)], [t('A', 'B', '2026-12-08', 10, 110)]); assert.deepEqual([x.st, x.rs], ['late', -100], 'late buy: 10 shares, 10 rupees dearer');
x = one([g('A', 'B', '2026-12-02', 100)], []); assert.equal(x.st, 'miss'); assert.ok(Math.abs(x.rs + 2000) < 1e-6, 'skipped a buy that rose 20%');
assert.ok(Math.abs(run([g('A', 'B', '2026-12-02', 100), g('A', 'S', '2026-12-10', 90)], []).out[0].rs - 1000) < 1e-6, 'skipped buy ends at the price where the book sold');
assert.equal(run([g('A', 'B', '2026-12-02', 100), g('A', 'S', '2026-12-10', 90)], []).out[1].st, 'na', 'nothing to sell is not counted');
assert.equal(one([g('A', 'B', '2026-12-16', 100)], [t('A', 'B', '2026-12-02', 5, 90)]).st, 'na', 'already owned');
x = one([g('A', 'S', '2026-12-10', 150)], [t('A', 'B', '2026-11-02', 10, 90)]); assert.deepEqual([x.st, x.rs], ['miss', -300], 'kept 10 shares from 150 to 120');
x = one([g('A', 'S', '2026-12-10', 100)], [t('A', 'B', '2026-11-02', 10, 90), t('A', 'S', '2026-12-28', 10, 105)]); assert.deepEqual([x.st, x.rs], ['late', 50]);
assert.equal(one([g('A', 'S', '2026-12-10', 100)], [t('A', 'B', '2026-11-02', 10, 90)], { inBook: () => true }).st, 'na', 'another real book still holds it');
assert.equal(one([g('A', 'B', '2026-12-29', 100)], []).st, 'open'); assert.equal(run([g('A', 'B', '2026-11-20', 100)], []).out.length, 0, 'before the start date');
const r = run([g('A', 'B', '2026-12-02', 100), g('B', 'B', '2026-12-02', 100), g('C', 'B', '2026-12-29', 100)], [t('A', 'B', '2026-12-02', 5, 100)]); assert.deepEqual([r.pct, r.n, r.ok, r.miss, r.open], [50, 2, 1, 1, 1]);
const days = ['2026-12-10', '2026-12-11', '2026-12-17', '2026-12-18', '2026-12-24', '2026-12-28', '2026-12-29'], up = [true, true, false, false, true, false, false];
assert.deepEqual(downRuns(days, up, '2026-12-29', false), [['2026-12-18', '2026-12-24', 3]], 'the running week does not count yet'); console.log('all passed');
