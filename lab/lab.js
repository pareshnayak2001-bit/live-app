/* 🧪 Strategy Lab (30 Dec 2026, PARESH: "further back testing on all the stocks ... a better powerful app").
   Tests your own rules on every month since 2003, on the device, in under a second. No AI, no server, no key.
   Data: lab/history.bin.gz (made by nse-engine backtest/lab/export_lab.py from NSE's daily price files; delisted stocks are included).
   Each month: readings of the 500 most-traded stocks on the first trading evening, bought at the next day's close, held to the next month's buying day.
   labParse / labRun are plain functions, so tests/lab_test.mjs can check them against the Python backtest. */
'use strict';
function labParse(buf) {
  const dv = new DataView(buf), hl = dv.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), n = h.off[h.off.length - 1];
  let p = 4 + hl; const u16 = () => { const a = new Uint16Array(buf.slice(p, p + 2 * n)); p += 2 * n; return a; }, i16 = () => { const a = new Int16Array(buf.slice(p, p + 2 * n)); p += 2 * n; return a; };
  const d = { ...h, n, sym: u16(), ret: i16(), rst: i16(), x: {} }; h.f.forEach(f => d.x[f.k] = i16()); d.fm = Object.fromEntries(h.f.map(f => [f.k, f]));
  return d;
}
const LAB_NA = -32768;
const labVal = (D, k, i) => { const v = D.x[k][i]; return v === LAB_NA ? NaN : v / D.fm[k].m; };
function pctRank(a) {                                        // 0..1, average for ties, NaN stays NaN
  const ix = a.map((v, i) => i).filter(i => !isNaN(a[i])).sort((i, j) => a[i] - a[j]), o = new Array(a.length).fill(NaN);
  for (let i = 0; i < ix.length;) { let j = i; while (j + 1 < ix.length && a[ix[j + 1]] === a[ix[i]]) j++; for (let k = i; k <= j; k++) o[ix[k]] = ((i + j) / 2 + 1) / ix.length; i = j + 1; }
  return o;
}
/* rows of one month that pass the rules, best first. get(k, i) reads one number; R = recipe */
function labPick(ids, get, R) {
  let u = ids.filter(i => { const r = get('rank', i); return r >= R.lo && r <= R.hi; });
  const parts = R.rank.map(k => { const [f, s] = k.startsWith('-') ? [k.slice(1), -1] : [k, 1]; return pctRank(u.map(i => s * get(f, i))); });
  const sc = u.map((_, q) => parts.reduce((a, p) => a + p[q], 0));                    // ranked against the whole size range, then filtered (as the engine does)
  let vcut = Infinity;
  if (R.wild) { const v = u.map(i => get('vol', i)).filter(x => !isNaN(x)).sort((a, b) => a - b); if (v.length) { const z = .9 * (v.length - 1), l = Math.floor(z); vcut = v[l] + (z - l) * ((v[l + 1] ?? v[l]) - v[l]); } }
  const ok = u.map((i, q) => !isNaN(sc[q]) && (!R.wild || get('vol', i) <= vcut) && R.cond.every(([k, op, val]) => { const x = get(k, i); return op === '>' ? x >= +val : x <= +val; }));
  return u.map((i, q) => [i, sc[q], ok[q]]).filter(z => z[2]).sort((a, b) => b[1] - a[1]).map(z => z[0]);
}
function labTax(fy) { return fy >= 2024 ? [.20, .125] : fy >= 2018 ? [.15, .10] : fy >= 2004 ? [.15, 0] : [.30, .10]; }
function labRun(D, R, o = {}) {
  const M = D.months.length, from = Math.max(0, D.months.findIndex(m => m >= (R.from || '2003'))), sr = (o.st ?? R.st) ? D.rst : D.ret;
  let cash = 1, pos = new Map(), nav = [1], nif = [1], dates = [D.months[from]], st = 0, lt = 0, cs = 0, cl = 0, wins = 0, sells = 0, turn = 0, held = 0, small = 0;
  for (let q = from; q < M; q++) {
    const y = +D.months[q].slice(0, 4), mo = +D.months[q].slice(5, 7), fee = (y >= 2013 ? .003 : .005) * (R.cost || 1);
    if (mo === 4 && q > from && R.tax) {                                              // tax for the year that ended in March
      let [a, b] = labTax(y - 1), s = st + cs, l = lt + cl; if (s < 0 && l > 0) { const m = Math.min(-s, l); s += m; l -= m; }
      cs = Math.min(s, 0); cl = Math.min(l, 0); cash -= Math.max(s, 0) * a + Math.max(l, 0) * b; st = lt = 0;
    }
    const ids = []; for (let i = D.off[q]; i < D.off[q + 1]; i++) ids.push(i);
    const L = labPick(ids, (k, i) => labVal(D, k, i), R), at = new Map(L.map((i, r) => [D.sym[i], [i, r]]));
    if (L.length < R.n) small++;
    const zone = [...pos.keys()].filter(s => at.has(s) && at.get(s)[1] < R.keep).sort((a, b) => at.get(a)[1] - at.get(b)[1]).slice(0, R.n), T = zone.slice();
    for (const i of L) { if (T.length >= R.n) break; if (!T.includes(D.sym[i])) T.push(D.sym[i]); }
    const [br, crash, g, nf] = D.mk[q]; let ex = 1; if (R.mkt) ex = crash ? 0 : br < 25 ? 0 : br < 40 ? .5 : 1;
    let tot = cash; pos.forEach(p => tot += p.v);
    const sell = (p, fr, m) => { const pr = p.v * fr * (1 - fee), c = p.c * fr; cash += pr; turn += p.v * fr / tot; if (q - p.q >= 12) lt += pr - c; else st += pr - c; if (fr === 1) { sells++; if (pr > c) wins++; } p.v *= 1 - fr; p.c *= 1 - fr; };
    if (R.mkt && !ex) T.length = 0;
    pos.forEach((p, s) => { if (!T.includes(s)) { sell(p, 1); pos.delete(s); } });
    const goal = tot * ex / R.n;
    for (const s of T) { const p = pos.get(s); if (p && p.v > goal * 1.25) sell(p, (p.v - goal) / p.v); }
    for (const s of T) { const p = pos.get(s), cur = p ? p.v : 0; if (goal > cur * 1.25) { const amt = Math.min(goal - cur, cash); if (amt <= 0) continue; cash -= amt; if (p) { p.v += amt * (1 - fee); p.c += amt; } else pos.set(s, { v: amt * (1 - fee), c: amt, q }); } }
    held += pos.size;
    pos.forEach((p, s) => { const r = sr[at.has(s) ? at.get(s)[0] : ids.find(i => D.sym[i] === s)]; if (r !== LAB_NA && r != null) p.v *= 1 + r / 5000; });
    const last = q === M - 1; cash *= last ? 1 : (R.mkt && ex < 1 ? 1 + g : Math.pow(1.06, 1 / 12));
    let v = cash; pos.forEach(p => v += p.v); if (last) continue;
    nav.push(v); nif.push(nif[nif.length - 1] * (1 + nf)); dates.push(D.months[q + 1]);
  }
  const months = nav.length - 1; return { nav, nif, dates, wins: sells ? wins / sells : 0, turn: turn / (months / 12), held: held / (months + 1), short: small / (months + 1) };
}
function labStats(nav, dates, a = '2003', b = '2100') {
  const i0 = dates.findIndex(d => d >= a); let i1 = dates.findIndex(d => d >= b); if (i1 < 0) i1 = nav.length - 1; if (i0 < 0 || i1 - i0 < 6) return null;
  let pk = -1, dd = 0, ddAt = ''; for (let i = i0; i <= i1; i++) { pk = Math.max(pk, nav[i]); const f = nav[i] / pk - 1; if (f < dd) { dd = f; ddAt = dates[i]; } }
  return { cagr: Math.pow(nav[i1] / nav[i0], 365.25 * 864e5 / (new Date(dates[i1]) - new Date(dates[i0]))) - 1, dd, ddAt };
}
/* v13.7 (from NSE Compass): keep a fixed share in gold beside the rule, and make the past less kind. gold = share 0..1; cutS / cutG = points a year taken off stocks / gold.
   Set back to its shares each April, with the trade cost and a rough 5% tax on what is sold, as NSE Compass does. */
function labMix(D, X, gold, cutS = 0, cutG = 0, cost = 1, tax = true) {
  if (!gold && !cutS) return X;
  const q0 = Math.max(0, D.months.indexOf(X.dates[0])), nav = [1], u = [1 - gold, gold];
  for (let i = 1; i < X.nav.length; i++) {
    u[0] *= X.nav[i] / X.nav[i - 1] * Math.exp(-cutS / 1200 / 1.2); u[1] *= (1 + D.mk[q0 + i - 1][2]) * Math.exp(-cutG / 1200 / 1.2); let v = u[0] + u[1];
    if (gold && X.dates[i].slice(5, 7) === '04') { const mv = Math.abs(u[0] - v * (1 - gold)) + Math.abs(u[1] - v * gold); v -= mv * .003 * cost + (tax ? mv / 2 * .05 : 0); u[0] = v * (1 - gold); u[1] = v * gold; }
    nav.push(v);
  }
  return { ...X, nav };
}
/* every start month: how often you had lost money after yrs years, and the worst case (total, not a year) */
function labHold(nav, yrs) { const k = 12 * yrs, a = []; for (let i = 0; i + k < nav.length; i++) a.push(nav[i + k] / nav[i] - 1); return a.length ? { lost: a.filter(v => v < 0).length / a.length, worst: Math.min(...a) } : null; }
const labYears = (nav, dates) => { const o = {}; dates.forEach((d, i) => { const y = d.slice(0, 4); if (i) { const p = dates[i - 1].slice(0, 4); (o[p] ??= [nav[i - 1], 0])[1] = nav[i]; } }); return Object.entries(o).map(([y, [a, b]]) => [y, b / a - 1]); };
const LAB_UP = [['d200', '>', 0], ['gc', '>', 0], ['hi', '<', 25]];
const LAB_PRESETS = [
  { id: 'mid10', name: 'MID 10 (live)', n: 10, keep: 20, lo: 101, hi: 250, rank: ['mom'], cond: LAB_UP, wild: true, mkt: true, st: true },
  { id: 'power8', name: 'POWER 8 (paper)', n: 8, keep: 24, lo: 101, hi: 500, rank: ['mom', 'vw'], cond: LAB_UP, wild: true, mkt: true, st: true },
  { id: 'high', name: 'New-high breakouts', n: 10, keep: 20, lo: 101, hi: 500, rank: ['volr'], cond: [['hi', '<', 2], ['volr', '>', 1.2]], wild: false, mkt: true, st: true },
  { id: 'dip', name: 'Buy the dip in an uptrend', n: 10, keep: 20, lo: 1, hi: 250, rank: ['-r1'], cond: [['d200', '>', 0], ['r12', '>', 20]], wild: false, mkt: false, st: false },
  { id: 'fallen', name: 'Beaten-down stocks', n: 10, keep: 20, lo: 1, hi: 500, rank: ['hi'], cond: [['hi', '>', 40]], wild: false, mkt: false, st: false },
  { id: 'calm', name: 'Calm large stocks', n: 20, keep: 40, lo: 1, hi: 100, rank: ['-vol'], cond: [['d200', '>', 0]], wild: false, mkt: false, st: false },
];
if (typeof module !== 'undefined') module.exports = { labParse, labRun, labStats, labYears, labPick, labVal, labMix, labHold, LAB_PRESETS };

/* ───────── screen (Lists → 💡 Ideas & setups → 🧪 Strategy Lab) ───────── */
let LABD = null, labErr = '', labBusy = false; const labMemo = new Map();
const LAB_SIZE = [['1-100', 'Large (100 most traded)', 1, 100], ['101-250', 'Mid', 101, 250], ['251-500', 'Small', 251, 500], ['101-500', 'Mid + small', 101, 500], ['1-500', 'All 500', 1, 500]];
const LAB_RANK = [['mom', 'Momentum score (6 + 12 months, for its risk)'], ['vw', 'Holders in profit (price vs average buyer)'], ['res', 'Momentum beyond the market'], ['r3', '3-month return'], ['r6', '6-month return'], ['r12', '12-month return'], ['volr', 'Volume rising'], ['-hi', 'Closest to 52-week high'], ['lo', 'Furthest above 52-week low'], ['-r1', 'Biggest 1-month fall'], ['hi', 'Furthest below 52-week high'], ['-vol', 'Calmest'], ['-beta', 'Lowest beta'], ['-rank', 'Least traded']];
const labR = () => ({ tax: true, cost: 1, from: '2003', ...LAB_PRESETS[0], ...LS.get('labR', {}) });
const labKey = R => JSON.stringify([R.n, R.keep, R.lo, R.hi, R.rank, R.cond, R.wild, R.mkt, R.st, R.tax, R.cost, ...(R.gold ? [R.gold] : [])]);
async function labLoad() {
  if (LABD || labBusy) return; labBusy = true; labErr = '';
  try { const r = await fetch('lab/history.bin.gz'); if (!r.ok) throw new Error('file not found'); let b = await r.arrayBuffer(); const h = new Uint8Array(b, 0, 2);
    if (h[0] === 31 && h[1] === 139) { if (typeof DecompressionStream === 'undefined') throw new Error('this browser is too old (needs 2023 or newer)'); b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }
    LABD = labParse(b); } catch (e) { labErr = e.message || String(e); }
  labBusy = false; if (view === 'lists' && listSel === 'lab') render();
}
const LAB_SOFT = [['0', 'As tested', 0, 0], ['1', 'Stocks earn 5 points less', 5, 0], ['2', 'Stocks 8 less, gold 4 less', 8, 4]];
function labCalc(R0) { const R = { ...R0, gold: 0 }, k = labKey(R); if (!labMemo.has(k)) { if (labMemo.size > 40) labMemo.clear(); labMemo.set(k, labRun(LABD, { ...R, from: '2003' })); } return labMemo.get(k); }
function labNow(R) {                                                        // tonight's list; falls back to the last month in the history file
  const T = jx('state/lab_today.json');
  if (T && T.rows) { const c = Object.fromEntries(T.keys.map((k, i) => [k, i + 1])); return { d: T.date, L: labPick(T.rows, (k, r) => r[c[k]] == null ? NaN : r[c[k]], R).map(r => ({ s: r[0], g: k => r[c[k]] })) }; }
  const q = LABD.months.length - 1, ids = []; for (let i = LABD.off[q]; i < LABD.off[q + 1]; i++) ids.push(i);
  return { d: LABD.months[q], L: labPick(ids, (k, i) => labVal(LABD, k, i), R).map(i => ({ s: LABD.syms[LABD.sym[i]], g: k => labVal(LABD, k, i) })) };
}
const LAB_ERAS = [['2003–12', '2003', '2013'], ['2013–19', '2013', '2020'], ['2020–now', '2020', '2100']];
function labHtml() {
  if (!LABD) { labLoad(); return `<div class="card c12"><h3>🧪 Strategy Lab</h3><div class="empty">${labErr ? 'Could not open the price history: ' + esc(labErr) + '. <button class="btn" data-labretry>Try again</button>' : 'Loading 23 years of prices (2 MB, once)…'}</div></div>`; }
  const R = labR(), sf = LAB_SOFT[+LS.get('labSoft', 0)] || LAB_SOFT[0], X = labMix(LABD, labCalc(R), (R.gold || 0) / 100, sf[2], sf[3], R.cost, R.tax), B = labMix(LABD, labCalc({ ...LAB_PRESETS[0], tax: R.tax, cost: R.cost }), 0, sf[2], sf[3], R.cost, R.tax), saved = LS.get('labSaved', []);
  const p1 = (v, s) => v == null ? '–' : `${s && v > 0 ? '+' : ''}${(100 * v).toFixed(1)}%`, S = labStats(X.nav, X.dates), SB_ = labStats(B.nav, B.dates), SN = labStats(X.nif, X.dates), same = labKey(R) === labKey({ ...LAB_PRESETS[0], tax: R.tax, cost: R.cost });
  const era = LAB_ERAS.map(([l, a, b]) => [l, labStats(X.nav, X.dates, a, b), labStats(B.nav, B.dates, a, b), labStats(X.nif, X.dates, a, b)]);
  const won = era.filter(e => e[1].cagr > e[2].cagr).length, wonN = era.filter(e => e[1].cagr > e[3].cagr).length, tries = LS.get('labTries', []).length;
  const deeper = S.dd < SB_.dd - .03;
  const V = same ? ['The live MID 10 rule, for comparison', 'mute'] : S.cagr <= SN.cagr ? ['Loses to simply holding the NIFTY 50', 'dn'] : S.cagr <= SB_.cagr ? [`Beats the NIFTY 50, but not MID 10 (${p1(S.cagr)} vs ${p1(SB_.cagr)} a year)`, 'warn']
    : won < 3 ? [`Ahead of MID 10 overall, but only in ${won} of 3 periods: not steady enough`, 'warn'] : deeper ? ['Ahead of MID 10 in all 3 periods, but with a deeper worst fall', 'warn'] : ['Ahead of MID 10 in all 3 periods: worth a paper book', 'up'];
  const lg = a => a.map((v, i) => [i, Math.log10(v)]), xf = i => (X.dates[Math.round(i)] || '').slice(0, 4), yf = v => { const m = Math.pow(10, v); return '₹' + (m >= 100 ? (m / 100).toFixed(1) + ' Cr' : (m < 10 ? m.toFixed(1) : m.toFixed(0)) + ' L'); };
  const opt = (L, v) => L.map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${l}</option>`).join('');
  const sz = LAB_SIZE.find(s => s[2] === R.lo && s[3] === R.hi) || LAB_SIZE[4], fl = LABD.f.filter(f => f.k !== 'rank').map(f => [f.k, f.l]);
  const chk = (k, l, h) => `<label class="labck"><input type="checkbox" data-labck="${k}" ${(k === 'x2' ? R.cost === 2 : R[k]) ? 'checked' : ''}><span>${l}<small>${h}</small></span></label>`;
  const N = labNow(R), yr = labYears(X.nav, X.dates), yb = new Map(labYears(B.nav, B.dates)), yn = new Map(labYears(X.nif, X.dates));
  const cell = (v, w) => `<td class="${v < 0 ? 'dn' : ''}">${w ? '<b>' : ''}${p1(v)}${w ? '</b>' : ''}</td>`;
  return `<style>
    .labf { display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:10px; } .labf label.fl { font-size:12px; color:var(--mute); } .labf select.f, .labf input.f { width:100%; margin:4px 0 0; font:inherit; padding:9px; border-radius:9px; border:1px solid var(--line); background:var(--bg); color:var(--ink); }
    .labc { display:flex; gap:6px; margin-top:6px; } .labc select, .labc input { font:inherit; font-size:13px; padding:8px; border-radius:9px; border:1px solid var(--line); background:var(--bg); color:var(--ink); min-width:0; } .labc select:first-child { flex:1; } .labc input { width:74px; }
    .labck { display:flex; gap:8px; align-items:flex-start; font-size:13px; } .labck small { display:block; color:var(--mute); font-size:11.5px; } .labcks { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:10px; margin-top:14px; }
    .labk { display:inline-flex; align-items:center; gap:6px; margin-right:14px; font-size:12.5px; } .labk i { width:14px; height:3px; border-radius:2px; display:inline-block; }
    @media (max-width:760px) { .labf, .labcks { grid-template-columns:1fr 1fr; } .labf .wide { grid-column:span 2; } .labc { flex-wrap:wrap; margin-top:12px; } .labc select:first-child { flex:1 0 100%; } .labc select:nth-child(2) { flex:1; } }</style>
  <div class="grid">
  <div class="card c12"><h3>🧪 Strategy Lab <span class="r mute">2003 to ${LABD.made.slice(0, 4)} · ${LABD.syms.length.toLocaleString('en-IN')} stocks, delisted ones included</span></h3>
    <p class="hint" style="margin:0 0 10px">Pick a ready-made rule or change anything below. Each change is tested on every month since 2003, after costs and tax.</p>
    <div class="chips">${LAB_PRESETS.map(p => `<button data-labp="${p.id}" class="${labKey(R) === labKey({ ...R, ...p }) ? 'on' : ''}">${p.name}</button>`).join('')}${saved.map((p, i) => `<button data-labs="${i}" class="${labKey(R) === labKey({ ...R, ...p }) ? 'on' : ''}">★ ${esc(p.name)}</button>`).join('')}</div>
    <div class="labf"><label class="fl">Company size<select class="f" data-labsz>${opt(LAB_SIZE, sz[0])}</select></label>
      <label class="fl">Stocks held<input class="f" type="number" inputmode="numeric" min="1" max="50" data-labn="n" value="${R.n}"></label>
      <label class="fl">Keep while in top<input class="f" type="number" inputmode="numeric" min="1" max="200" data-labn="keep" value="${R.keep}"></label>
      <label class="fl wide">Rank by<select class="f" data-labrk="0">${opt(LAB_RANK, R.rank[0])}</select></label>
      <label class="fl wide">and also by (optional)<select class="f" data-labrk="1">${opt([['', '–'], ...LAB_RANK], R.rank[1] || '')}</select></label>
      <label class="fl">Always in gold<select class="f" data-labgold>${opt([0, 10, 20, 25, 30, 40, 50].map(v => [v, v ? v + '% of the money' : 'None']), R.gold || 0)}</select></label>
      <label class="fl wide">How careful<select class="f" data-labsoft>${opt(LAB_SOFT, sf[0])}</select></label></div>
    <div style="margin-top:14px;font-weight:650;font-size:13px">Only buy stocks where</div>
    ${R.cond.map(([k, o, v], i) => `<div class="labc"><select data-labc="${i}|0" aria-label="Reading">${opt(fl, k)}</select><select data-labc="${i}|1" aria-label="Compare">${opt([['>', 'at least'], ['<', 'at most']], o)}</select><input type="number" step="any" data-labc="${i}|2" value="${v}" aria-label="Value"><button class="btn" data-labx="${i}" aria-label="Remove this condition">✕</button></div>`).join('') || '<div class="hint" style="margin-top:4px">No conditions: every stock of this size can be bought.</div>'}
    <button class="btn" data-labadd style="margin-top:8px">+ Add a condition</button>
    <div class="labcks">${chk('mkt', 'Market rule', 'half or all in gold when few stocks are above their 200-day average, or after a crash')}${chk('st', 'Weekly trend exit', 'sell on a Friday when the weekly SuperTrend turns down')}${chk('wild', 'Skip the wildest 10%', 'leave out the most volatile stocks')}${chk('tax', 'After tax', 'Indian capital-gains tax, paid each April')}${chk('x2', 'Double costs', '0.6% a side instead of 0.3%')}</div>
    <div class="labc" style="margin-top:14px"><input type="text" data-labname placeholder="Name this rule" maxlength="30" style="flex:1;width:auto"><button class="btn" data-labsave>★ Save</button>${saved.some(p => labKey(R) === labKey({ ...R, ...p })) ? '<button class="btn" data-labdel>Delete</button>' : ''}</div></div>
  <div class="card c12"><h3 class="${V[1]}">${V[0]}</h3>
    <div class="cd"><div><div class="k">Return a year</div><div class="v">${p1(S.cagr)}</div><small class="mute">MID 10 ${p1(SB_.cagr)} · NIFTY ${p1(SN.cagr)}</small></div>
      <div><div class="k">Worst fall</div><div class="v dn">${p1(S.dd)}</div><small class="mute">MID 10 ${p1(SB_.dd)} · NIFTY ${p1(SN.dd)}</small></div>
      <div><div class="k">Trades that made money</div><div class="v">${(100 * X.wins).toFixed(0)}%</div><small class="mute">MID 10 ${(100 * B.wins).toFixed(0)}%</small></div>
      <div><div class="k">Stocks held on average</div><div class="v">${X.held.toFixed(1)}</div><small class="mute">${X.short > .1 ? `too few matched in ${(100 * X.short).toFixed(0)}% of months` : 'enough matches in most months'}</small></div></div>
    <div style="margin-top:14px"><span class="labk"><i style="background:var(--acc)"></i>This rule</span>${same ? '' : '<span class="labk"><i style="background:var(--warn)"></i>MID 10</span>'}<span class="labk"><i style="background:var(--mute)"></i>NIFTY 50</span><span class="mute" style="font-size:12px">₹1 lakh put in at the start of 2003</span></div>
    ${lineChart([{ pts: lg(X.nif), color: 'var(--mute)', w: 1.4 }, ...(same ? [] : [{ pts: lg(B.nav), color: 'var(--warn)', w: 1.6 }]), { pts: lg(X.nav), color: 'var(--acc)', w: 2.2 }], { h: 230, xfmt: xf, yfmt: yf })}
    <div class="wrap"><table><thead><tr><th style="text-align:left">Period</th><th>This rule</th>${same ? '' : '<th>MID 10</th>'}<th>NIFTY 50</th><th>Worst fall</th></tr></thead><tbody>
      ${era.map(([l, a, b, n]) => `<tr><td style="text-align:left">${l}</td>${cell(a.cagr, 1)}${same ? '' : cell(b.cagr)}${cell(n.cagr)}${cell(a.dd)}</tr>`).join('')}</tbody></table></div>
    <details style="margin-top:10px"><summary style="cursor:pointer;font-weight:600;font-size:13px">If you had started in any month</summary><div class="wrap"><table><thead><tr><th style="text-align:left">Held for</th><th>This rule lost money</th><th>Its worst result</th>${same ? '' : '<th>MID 10 lost money</th>'}<th>NIFTY 50 lost money</th></tr></thead><tbody>${[1, 3, 5, 10].map(y => { const a = labHold(X.nav, y), b = labHold(B.nav, y), n = labHold(X.nif, y), z = v => (100 * v.lost).toFixed(0) + '%'; return `<tr><td style="text-align:left">${y} year${y > 1 ? 's' : ''}</td><td><b>${z(a)}</b></td>${cell(a.worst)}${same ? '' : `<td>${z(b)}</td>`}<td>${z(n)}</td></tr>`; }).join('')}</tbody></table></div><p class="hint">Share of all start months since 2003 that ended below the money put in. The worst result is the total gain or loss, not a yearly rate.</p></details>
    <details style="margin-top:10px"><summary style="cursor:pointer;font-weight:600;font-size:13px">Year by year</summary><div class="wrap"><table><thead><tr><th style="text-align:left">Year</th><th>This rule</th>${same ? '' : '<th>MID 10</th>'}<th>NIFTY 50</th></tr></thead><tbody>${yr.slice().reverse().map(([y, v]) => `<tr><td style="text-align:left">${y}</td>${cell(v, 1)}${same ? '' : cell(yb.get(y))}${cell(yn.get(y))}</tr>`).join('')}</tbody></table></div></details>
    <p class="hint">${tries > 1 ? `You have tried ${tries} different rules on this device. ` : ''}The more rules you try, the more likely the best one is just lucky, so paper trade a winner for a few months before using real money. The test trades once a month at closing prices; real results will be lower. NIFTY is without dividends.</p></div>
  <div class="card c12"><h3>Stocks that match now <span class="r mute">${N.d} · ${N.L.length} match, top ${Math.min(R.n, N.L.length)} would be bought</span></h3>
    ${N.L.length ? `<div class="wrap"><table><thead><tr><th>#</th><th style="text-align:left">Stock</th><th>Price</th><th>6 months</th><th>From high</th><th class="hide-s">vs avg buyer</th></tr></thead><tbody>${N.L.slice(0, Math.max(R.n, 15)).map((r, i) => { const x = live(r.s), h = heldIn(r.s); return `<tr data-s="${esc(r.s)}" style="${i === R.n - 1 ? 'border-bottom:2px solid var(--acc)' : ''}"><td>${i + 1}</td><td style="text-align:left"><span class="symb">${esc(r.s)}</span>${h.length ? `<small>${h.slice(0, 2).map(esc).join(', ')}</small>` : ''}</td><td>${f2(x.lv ?? x.ltp)}</td><td>${pc(r.g('r6'))}</td><td>${(-r.g('hi')).toFixed(1)}%</td><td class="hide-s">${pc(r.g('vw'))}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">No stock passes all your conditions today.</div>'}
    <p class="hint">A list to study, not a buy signal. Your real-money rules stay MID 10 and GROWTH 10.</p></div></div>`;
}
function bindLab(el) {
  const put = ch => { const R = { ...labR(), ...ch }; LS.set('labR', R); if (LABD) { const t = LS.get('labTries', []), k = labKey({ ...R, tax: 1, cost: 1 }); let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) | 0; if (!t.includes(h)) { t.push(h); LS.set('labTries', t.slice(-500)); } } if (document.activeElement) document.activeElement.blur(); render(); };
  const on = (s, ev, f) => el.querySelectorAll(s).forEach(b => b['on' + ev] = e => f(b, e)), int = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v) || a)), saved = () => LS.get('labSaved', []);
  on('[data-labretry]', 'click', () => labLoad());
  on('[data-labp]', 'click', b => put(LAB_PRESETS.find(p => p.id === b.dataset.labp)));
  on('[data-labs]', 'click', b => put(saved()[+b.dataset.labs]));
  on('[data-labsz]', 'change', b => { const s = LAB_SIZE.find(z => z[0] === b.value); put({ lo: s[2], hi: s[3] }); });
  on('[data-labn]', 'change', b => { const n = b.dataset.labn, R = labR(), v = int(b.value, 1, n === 'n' ? 50 : 200); put(n === 'n' ? { n: v, keep: Math.max(v, R.keep) } : { keep: Math.max(R.n, v) }); });
  on('[data-labrk]', 'change', b => { const r = labR().rank.slice(); if (b.value) r[+b.dataset.labrk] = b.value; else r.length = 1; put({ rank: r }); });
  on('[data-labgold]', 'change', b => put({ gold: +b.value })); on('[data-labsoft]', 'change', b => { LS.set('labSoft', b.value); b.blur(); render(); });
  on('[data-labc]', 'change', b => { const [i, j] = b.dataset.labc.split('|').map(Number), c = labR().cond.map(x => x.slice()); c[i][j] = j === 2 ? +b.value || 0 : b.value; put({ cond: c }); });
  on('[data-labx]', 'click', b => put({ cond: labR().cond.filter((_, i) => i !== +b.dataset.labx) }));
  on('[data-labadd]', 'click', () => put({ cond: [...labR().cond, ['r6', '>', 20]] }));
  on('[data-labck]', 'change', b => put(b.dataset.labck === 'x2' ? { cost: b.checked ? 2 : 1 } : { [b.dataset.labck]: b.checked }));
  on('[data-labsave]', 'click', () => { const n = (el.querySelector('[data-labname]').value || '').trim(); if (!n) { toast('Give the rule a name first'); return; } const { id, ...R } = labR(); LS.set('labSaved', [...saved().filter(p => p.name !== n), { ...R, name: n }].slice(-12)); put({}); });
  on('[data-labdel]', 'click', () => { const R = labR(); LS.set('labSaved', saved().filter(p => labKey(R) !== labKey({ ...R, ...p }))); put({}); });
}
