// node tests/lab_test.mjs : the 🧪 Strategy Lab engine against the Python backtest (nse-engine backtest/lab, single book, 2003-2026).
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { createRequire } from 'node:module'; import assert from 'node:assert/strict';
const L = createRequire(import.meta.url)('../lab/lab.js'), b = gunzipSync(readFileSync(new URL('../lab/history.bin.gz', import.meta.url)));
const D = L.labParse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
assert.ok(D.months.length >= 288 && D.syms.length > 1500, 'history file is complete');
const run = (id, o = {}) => { const R = L.labRun(D, { ...L.LAB_PRESETS.find(p => p.id === id), tax: true, cost: 1, ...o }), s = L.labStats(R.nav, R.dates); return { a: 100 * s.cagr, dd: 100 * s.dd }; };
const near = (x, py, tol, m) => { console.log(m.padEnd(32), 'app', x.toFixed(1), 'python', py); assert.ok(Math.abs(x - py) <= tol, m); };
const mid = run('mid10'), pow = run('power8');
near(mid.a, 27.6, 2.5, 'MID 10 return a year'); near(pow.a, 29.3, 2.5, 'POWER 8 return a year');
assert.ok(run('mid10', { cost: 2 }).a < mid.a - 3, 'double costs must hurt'); assert.ok(run('mid10', { tax: false }).a > mid.a, 'no tax must help');
const cut = L.labRun(D, { ...L.LAB_PRESETS[0], tax: true, cost: 1 }); assert.ok(cut.nav.every(v => v > 0 && Number.isFinite(v)), 'no broken values');
console.log('all passed');
