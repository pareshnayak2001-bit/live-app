// node tests/donow_test.mjs : ✅ Do this now, which day and what is left to sell.
import { createRequire } from 'node:module'; import assert from 'node:assert/strict';
const { dnWhen, dnLeft } = createRequire(import.meta.url)('../today/donow.js');
const open = d => ![0, 6].includes(new Date(d + 'T00:00:00Z').getUTCDay()) && d !== '2027-01-26', w = (today, min, pend, lastBuy) => dnWhen({ today, min, pend, lastBuy, open });
assert.deepEqual(w('2027-01-02', 1200, ['2027-01-01'], '2026-12-16'), { exit: '2027-01-04', list: { k: 'on', day: '2027-01-04', due: '2027-01-04' } }, 'Saturday: the list is for Monday');
assert.deepEqual(w('2027-01-04', 600, ['2027-01-01'], '2026-12-16').list, { k: 'on', day: '2027-01-04', due: '2027-01-04' }, 'Monday before the close: today');
assert.deepEqual(w('2027-01-04', 1000, ['2027-01-01'], '2026-12-16').list, { k: 'late', day: '2027-01-05', due: '2027-01-04' }, 'Monday after the close: tomorrow, late');
assert.deepEqual(w('2027-01-05', 600, [], '2027-01-04').list, { k: 'late', day: '2027-01-05', due: '2027-01-04' }, 'the book has bought, you may not have');
assert.equal(w('2027-01-07', 600, [], '2027-01-04').list.k, 'late', 'third trading day'); assert.equal(w('2027-01-07', 1000, [], '2027-01-04').list, null, 'after its close'); assert.equal(w('2027-01-08', 600, [], '2027-01-04').list, null);
assert.equal(w('2027-01-25', 1000, [], '2027-01-04').exit, '2027-01-27', 'skips a holiday'); assert.equal(w('2027-01-25', 1200, ['2027-01-25'], null).list.day, '2027-01-27');
const S = [['2026-12-02', 'A', 'B', 1], ['2027-01-01', 'A', 'X', 1], ['2026-12-02', 'B', 'B', 1], ['2027-01-01', 'B', 'X', 1], ['2027-01-04', 'B', 'B', 1], ['2026-12-20', 'C', 'S', 1], ['2026-12-21', 'D', 'X', 1], ['2026-11-01', 'E', 'X', 1]];
assert.deepEqual(dnLeft(S, new Set(['A', 'B', 'D', 'E']), s => s === 'D', '2026-12-01').map(g => g[1]), ['A'], 'B was bought again, C is not owned, D is in another book, E is too old'); console.log('all passed');
