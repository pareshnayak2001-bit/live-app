import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import fs from 'node:fs';
const { planPaths, planRun, planShare, planAll } = createRequire(import.meta.url)('../plan/plan.js');
const s = fs.readFileSync(new URL('../where/data.js', import.meta.url), 'utf8'), nav = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)).nav.steady;
const g = { age: 40, retire: 60, until: 90, pot: 5e6, invest: 5e4, step: 5, spend: 1e5, pension: 0, infl: 6, style: 12, floor: 60, down: 8, costs: [] };
const near = (a, b, t) => assert.ok(Math.abs(a / b - 1) < t, `${a} vs ${b}`), flat = [new Float64Array(600)];
// no ups and downs, no way down: must equal the plain compound formula in today's rupees
let v = 5e6; const m = (1.12 / 1.06) ** (1 / 12); for (let y = 0; y < 20; y++) for (let k = 0; k < 12; k++) v = (v + 5e4 * (1.05 / 1.06) ** y) * m;
near(planRun({ ...g, floor: 100 }, flat).at, v, 1e-6);
// money that earns exactly the price rise: 240 months of spending (with the selling tax) lasts 240 months, a little less does not
const z = { ...g, age: 60, until: 80, style: 6, floor: 100, invest: 0 }; assert.equal(planRun({ ...z, pot: 1e5 * 1.08 * 240 + 1 }, flat).chance, 100); assert.equal(planRun({ ...z, pot: 1e5 * 1.08 * 239 }, flat).chance, 0);
assert.equal(planRun({ ...z, pot: 1e5 * 1.08 * 240 + 1, costs: [{ yrs: 5, amt: 1e5 }] }, flat).chance, 0);
assert.equal(planShare(g, 0), 1); assert.equal(planShare(g, 12), 1); assert.ok(Math.abs(planShare(g, 16) - .8) < 1e-9); assert.equal(planShare(g, 25), .6);
// the made-up futures keep the history's ups and downs, and their middle earns about the chosen return
const P = planPaths(nav, 1000, 600), sd = a => { const n = a.length, u = a.reduce((x, y) => x + y, 0) / n; return Math.sqrt(a.reduce((x, y) => x + (y - u) ** 2, 0) / n); }, lr = nav.slice(1).map((x, i) => Math.log(x / nav[i]));
near(sd(P.flatMap(p => [...p])), sd(lr), .03); const ends = P.map(p => p.reduce((a, b) => a + b, 0) / 50).sort((a, b) => a - b); assert.ok(Math.abs(ends[500]) < .005, 'middle future drifts ' + ends[500]);
const t0 = Date.now(), A = planAll(g, nav), ms = Date.now() - t0, more = planAll({ ...g, invest: g.invest + (A.extra || 0) }, nav), rich = planAll({ ...g, pot: 5e7 }, nav), lean = planAll({ ...g, spend: 3e5 }, nav);
assert.ok(rich.chance >= A.chance && A.chance >= lean.chance && A.careful <= A.chance && A.crash <= A.chance); assert.ok(more.chance > 75, 'extra money reaches the goal: ' + more.chance); assert.ok(lean.need > A.need); assert.ok(A.band.every(b => b[0] <= b[1] && b[1] <= b[2]));
planAll({ ...g, age: 65, retire: 65 }, nav); planAll({ ...g, pension: 2e5 }, nav);
console.log(JSON.stringify({ ms, chance: A.chance, need: A.need, at: A.at, extra: A.extra, early: A.early, crash: A.crash, stay: A.stay, stayCrash: A.stayCrash, lean: [lean.chance, lean.extra] })); console.log('all passed');
