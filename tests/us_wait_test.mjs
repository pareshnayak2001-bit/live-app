import assert from 'node:assert/strict'; import fs from 'node:fs';
const s = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8'), pick = (a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const { split, WB } = new Function(`const WB = { stocks: ['', 40], funds: ['', 25], us: ['', 10], gold: ['', 25] };${pick('const usWait', 'const usBtn')}${pick('function newMoneySplit', 'function goldWeek')}return { split: newMoneySplit, WB };`)();
const W = (tot, usOn) => ({ w: { usOn }, tot, total: Object.values(tot).reduce((a, b) => a + b, 0) }), sum = o => Object.values(o).reduce((a, b) => a + b, 0), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} vs ${b}`);
let r = split(W({ stocks: 0, funds: 0, us: 0, gold: 0 }), 900); near(r.us, 0); near(r.stocks, 400); near(r.funds, 250); near(r.gold, 250);
r = split(W({ stocks: 0, funds: 0, us: 0, gold: 0 }, true), 1000); near(r.us, 100); near(r.stocks, 400);
r = split(W({ stocks: 3e5, funds: 5e5, us: 0, gold: 1e5 }), 5e4); near(r.us, 0); near(r.funds, 0); near(sum(r), 5e4); assert.ok(r.gold > r.stocks);
r = split(W({ stocks: 3e5, funds: 5e5, us: 1, gold: 1e5 }), 5e4); assert.ok(r.us > 0); near(sum(r), 5e4);   // any US holding switches it on
r = split(W({ stocks: 4e5, funds: 2.5e5, us: 0, gold: 2.5e5 }), 9e5); near(r.us, 0); near(sum(r), 9e5);
console.log('all passed');
