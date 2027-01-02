// node tests/report_test.mjs : 📅 You vs the system, on made-up prices.
import { createRequire } from 'node:module'; import assert from 'node:assert/strict';
const { sysLine, vsSystem, vsSum } = createRequire(import.meta.url)('../score/report.js'), near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, `${m}: ${a} vs ${b}`);
// half A carries half B's part until half B starts; GROWTH joins on its own day
const L = sysLine([{ w: .25, for: 1, cap: 100, nav: [['d1', 100], ['d2', 110], ['d3', 110], ['d4', 110]] }, { w: .25, cap: 100, nav: [['d4', 108]] }, { w: .5, cap: 100, nav: [['d3', 104], ['d4', 104]] }]);
near(L[0][1], 1, 'start'); near(L[1][1], 1.1, 'only half A'); near(L[2][1], 1.1 * 1.02, 'A 50, GROWTH 50'); near(L[3][1], 1.1 * 1.02 * 1.02, 'A 25, B 25, GROWTH 50');
const sys = [['2026-12-02', 1], ['2026-12-10', 1.1], ['2026-12-31', 1.2], ['2027-01-01', 1.2]], C = { A: [['2026-12-02', 100], ['2026-12-31', 90], ['2027-01-01', 99]], B: [['2026-12-10', 50], ['2026-12-31', 55], ['2027-01-01', 55]] };
const t = (sym, side, date, qty, price) => ({ sym, side, date, qty, price }), T = [t('A', 'B', '', 10, 80), t('B', 'B', '2026-12-10', 20, 50), t('X', 'B', '2026-12-05', 1, 10)];
const R = vsSystem({ trades: T, sys, idx: sys.map(x => [x[0], 1]), px: s => C[s] || null, isSys: s => s === 'B' }); assert.deepEqual(R.blind, ['X']); assert.deepEqual(R.M.map(m => m.k), ['2026-12', '2027-01']);
const dec = vsSum([R.M[0]]), all = vsSum(R.M);
near(dec.you, -100 + 100, 'A fell 10 x 10, B rose 20 x 5'); near(dec.sys, 1000 * .2 + 1000 * (1.2 / 1.1 - 1), 'same rupees, same days'); near(dec.idx, 0, 'flat index'); near(dec.out + dec.inn, dec.you - dec.sys, 'the parts add up'); near(dec.out, -100 - 200, 'own pick'); assert.equal(dec.L[0].s, 'A');
near(all.you, 90, 'months add up'); near(all.pSys / 100 + 1, 1 + dec.pSys / 100, 'flat January keeps the percent');
const sold = vsSum(vsSystem({ trades: [t('A', 'B', '', 10, 80), t('A', 'S', '2026-12-31', 15, 95)], sys, idx: null, px: s => C[s], isSys: () => false }).M); near(sold.you, -50, 'sold at 95, never more than owned'); assert.equal(sold.pIdx, null); console.log('all passed');
