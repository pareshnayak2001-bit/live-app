// node tests/list20_test.mjs : 📌 My 20 + next 10 on made-up books.
import { readFileSync } from 'node:fs'; import assert from 'node:assert/strict'; import vm from 'node:vm';
const cx = { module: {}, document: {} }; vm.createContext(cx); vm.runInContext(readFileSync(new URL('../today/list20.js', import.meta.url), 'utf8'), cx); const { list20 } = cx.module.exports;
const rows = a => a.map(sym => ({ sym })), seq = (p, n) => Array.from({ length: n }, (_, i) => p + i), good = { up: true, exit: 100, close: 130, rs: 90 };
const run = (ports, own = [], over = {}) => { const L = list20(ports, new Set(own), s => ({ ...good, ...over[s] })); return { main: [...L.main], fill: [...L.fill], next: [...L.next] }; };
const M = { id: 'mid10', pending: true, targets: seq('M', 10), rows: rows(['OLD']), stopped: ['GONE'] }, G = { id: 'growth10', pending: false, targets: [], rows: rows([...seq('G', 7), 'M0']) };
const votes = [{ id: 'vote30', rows: rows([...seq('V', 20), 'GONE', 'M1']) }, { id: 'vote10', rows: rows(['V5', 'NEAR', 'DOWN', 'BAD']) }, { id: 'new30', rows: rows(['IPO']) }, { id: 'mid10b', rows: rows(['HALFB']) }];
let L = run([M, G, ...votes], ['V9'], { NEAR: { close: 109 }, DOWN: { up: false }, BAD: { avoid: true }, V3: { rs: 99 } });
assert.equal(L.main.length, 17, 'joined once, coming list while a rebalance waits'); assert.ok(!L.main.includes('OLD'));
assert.deepEqual(L.fill, ['V9', 'V5', 'V3'], 'owned wins the tie, then votes, then RS'); assert.equal(L.next.length, 10);
for (const s of ['GONE', 'NEAR', 'DOWN', 'BAD', 'IPO', 'HALFB', 'M1']) assert.ok(![...L.fill, ...L.next].includes(s), s);
assert.ok([...run([M, G, ...votes], ['NEAR'], { NEAR: { close: 101 } }).fill].includes('NEAR'), 'an owned share stays while above its exit line');
L = run([{ ...M, pending: false }, G, ...votes]); assert.ok(L.main.includes('OLD') && !L.main.includes('M5'), 'after the rebalance: what the book holds'); assert.equal(L.main.length + L.fill.length, 20);
console.log('all passed');
