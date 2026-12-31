/* ☑️ Does it pass my rules? + 🔁 What changed (v13.7, 31 Dec 2026). PARESH: "If there is any good ideas in compass then merge in our this app".
   Taken from the NSE Compass page: a plain yes / no list for any stock, and a short list of what is different since the last evening run.
   The rules are the live MID 10 and GROWTH 10 ones (nse-engine config.yaml). Info only: the engine's own lists decide the trades. */
'use strict';
const RULE_MID = { lo: 101, hi: 250 }, RULE_GR = { lo: 101, hi: 500 };
const ruleBase = o => ({ rank: ['mom'], cond: [['d200', '>', 0], ['gc', '>', 0], ['hi', '<', 25]], wild: true, ...o });
const ruleN = v => v == null || v === '' || isNaN(+v) ? null : +v;
function rulePick(T, o, pick) { const c = Object.fromEntries(T.keys.map((k, i) => [k, i + 1])); return pick(T.rows, (k, r) => r[c[k]] == null ? NaN : r[c[k]], ruleBase(o)).map(r => r[0]); }
function ruleWild(T, o) {                      // the wildest 10% are cut inside each book's own size range
  const a = T.keys.indexOf('rank') + 1, b = T.keys.indexOf('vol') + 1, v = T.rows.filter(r => r[a] >= o.lo && r[a] <= o.hi && r[b] != null).map(r => r[b]).sort((x, y) => x - y);
  if (!v.length) return Infinity; const z = .9 * (v.length - 1), l = Math.floor(z); return v[l] + (z - l) * ((v[l + 1] ?? v[l]) - v[l]);
}
/* TTM sales now against a year ago from "Dec 2024:475;Mar 2025:1221;…" (8 quarters in a row, else unknown) */
function ruleSales(h) { const v = String(h || '').split(';').map(z => ruleN(z.split(':')[1])).slice(-8); if (v.length < 8 || v.some(x => x == null)) return null; const s = a => a.reduce((x, y) => x + y, 0), a = s(v.slice(0, 4)); return a > 0 ? 100 * (s(v.slice(4)) / a - 1) : null; }
/* T = state/lab_today.json, f = fund_app row, w = weekly_st row, day = one-day value traded in ₹ Cr, age = trading days since listing. ok: true / false / null (no data) */
function ruleCheck(sym, T, pick, { f = {}, w = {}, crDay = null, age = null } = {}) {
  f ||= {}; w ||= {};
  const r = T.rows.find(x => x[0] === sym), g = k => r ? r[T.keys.indexOf(k) + 1] : null, p0 = v => Math.abs(v).toFixed(0) + '%', prom = ruleN(f.prom_chg), up = w.st_up === '1' ? true : w.st_up === '0' ? false : null;
  if (!r) return { sym, out: age != null && age < 252 ? `Listed less than a year ago (${age} trading days), so the normal checks cannot run yet. Your books judge new listings by a separate rule after about 6 months.`
    : crDay != null && crDay < 5 ? `Too thinly traded for your rules: about ₹${crDay < 10 ? crDay.toFixed(1) : crDay.toFixed(0)} Cr changes hands a day and they need ₹5 Cr. Selling fast in a fall could be hard.` : 'Not among the 500 most-traded stocks tonight, so MID 10 and GROWTH 10 do not look at it.' };
  const rank = g('rank'), vol = g('vol'), d2 = g('d200'), gc = g('gc'), hi = g('hi'), sg = ruleSales(f.qs_hist), eg = ruleN(f.eps_g), cfo = ruleN(f.cfo);
  const both = [[d2 >= 0, 'Above its 200-day average', `${p0(d2)} ${d2 < 0 ? 'below' : 'above'}`], [gc >= 0, '50-day average above the 200-day', gc < 0 ? 'no, the trend is still down' : 'yes'], [hi <= 25, 'Within 25% of its 52-week high', `${p0(hi)} below it`],
    [prom == null ? null : prom > -1, 'Promoters did not cut 1 point or more', prom == null ? 'no data' : `${prom > 0 ? '+' : ''}${prom.toFixed(1)} points last quarter`]];
  const book = (id, o, n, keep, extra) => {
    const L = rulePick(T, o, pick), at = L.indexOf(sym) + 1, wc = ruleWild(T, o), size = rank >= o.lo && rank <= o.hi;
    const C = [[size, `Size: number ${o.lo} to ${o.hi} by value traded`, `it is number ${rank}`], ...both.slice(0, 3), [vol <= wc, 'Not among the wildest 10%', `moves ${p0(vol)} a year, limit ${p0(wc)}`], both[3], ...extra];
    return { id, C, at, of: L.length, fail: C.filter(c => c[0] === false).length, n, keep };
  };
  const mid = book('MID 10', RULE_MID, 10, 20, []), gr = book('GROWTH 10', RULE_GR, 10, 20, [[cfo == null ? null : cfo >= 0, 'The business brings in cash', cfo == null ? 'no data' : `₹${Math.round(cfo).toLocaleString('en-IN')} Cr last year`]]);
  gr.fast = eg == null || sg == null ? null : eg >= 50 && sg >= 30; gr.eg = eg; gr.sg = sg;
  mid.say = mid.fail ? [`No: fails ${mid.fail} of ${mid.C.length}`, 'p-below'] : !mid.at ? ['Not ranked', 'p-watch'] : mid.at <= 10 ? [`Yes, rank ${mid.at}`, 'p-hold'] : [`Passes, but rank ${mid.at}`, 'p-watch'];
  gr.say = gr.fail ? [`No: fails ${gr.fail} of ${gr.C.length}`, 'p-below'] : !gr.at ? ['Not ranked', 'p-watch'] : gr.at > 50 ? [`Passes, but rank ${gr.at}`, 'p-watch'] : gr.fast ? [`Yes, fast grower at rank ${gr.at}`, 'p-hold'] : gr.at <= 10 ? [`Yes, rank ${gr.at}`, 'p-hold'] : [`Passes, but rank ${gr.at}`, 'p-watch'];
  return { sym, mid, gr, up, exit: ruleN(w.st_level) };
}
/* What is different between two evenings. a / b = { d, br, zone, top: [..], books: { 'MID 10': [..] }, down: [..], below: [..] } (down = weekly trend down at the last week's close, below = tonight's close under the line) */
function dayDiff(a, b) {
  const o = [], not = (x, y) => x.filter(s => !y.includes(s));
  if (a.zone !== b.zone) o.push(['rule', `The market rule changed from <b>${a.zone}</b> to <b>${b.zone}</b>.`]);
  for (const k of Object.keys(b.books)) { if (!a.books[k]) continue; const i = not(b.books[k], a.books[k]), x = not(a.books[k], b.books[k]); if (i.length) o.push(['buy', `${k} bought`, i]); if (x.length) o.push(['sell', `${k} sold`, x]); }
  const dn = not(b.down, a.down), up = a.down.filter(s => !b.down.includes(s) && b.held.includes(s)); const lo = not(b.below || [], [...(a.below || []), ...b.down]); if (dn.length) o.push(['down', 'Weekly trend turned down at the week\'s last close, the sell signal', dn]); if (lo.length) o.push(['low', 'Closed below the exit line', lo]); if (up.length) o.push(['up', 'Weekly trend turned up again', up]);
  const inn = not(b.top, a.top), out = not(a.top, b.top); if (inn.length) o.push(['in', 'New in the MID 10 top 10', inn]); if (out.length) o.push(['out', 'Left the MID 10 top 10', out]);
  if (a.br != null && b.br != null) o.push(['br', `Market reading ${a.br.toFixed(0)}% → <b>${b.br.toFixed(0)}%</b> of stocks above their 200-day average.`]);
  return o;
}
if (typeof module !== 'undefined') module.exports = { ruleCheck, rulePick, ruleSales, dayDiff, RULE_MID, RULE_GR };

/* ───────── screens ───────── */
let RCOPEN = false;
const ruleNeed = () => { for (const n of ['fund_app.csv', 'weekly_st.csv']) if (!listRows(n) && !ruleNeed[n]) { ruleNeed[n] = 1; loadCsv(n).then(() => { if (drawerSym) drawDrawer(); }); } if (!jx('state/lab_today.json') && !ruleNeed.lab) { ruleNeed.lab = 1; loadJson('state/lab_today.json').then(() => { if (drawerSym) drawDrawer(); }); } };
function rulesCard(sym) {                      // stock page: ☑️ Does it pass my rules?
  ruleNeed(); const T = jx('state/lab_today.json'); if (!T || !T.rows) return '';
  const b = boardOf(sym) || {}, gl = (byS('growth_list.csv') || new Map()).get(sym) || {}, R = ruleCheck(sym, T, labPick, { f: (byS('fund_app.csv') || new Map()).get(sym), w: (byS('weekly_st.csv') || new Map()).get(sym), crDay: ruleN(b.cr_day) ?? ruleN(gl.cr_day), age: ruleN(b.age) });
  const pill = ([t, c]) => `<span class="pill ${c}">${esc(t)}</span>`, li = ([ok, l, v]) => `<div style="display:flex;gap:10px;padding:6px 0;font-size:13.5px;border-bottom:1px solid var(--line)"><b class="${ok === false ? 'dn' : ok ? 'up' : 'mute'}" style="width:14px">${ok === false ? '✕' : ok ? '✓' : '?'}</b><span style="flex:1">${esc(l)}</span><span class="mute" style="text-align:right;font-size:12.5px;max-width:44%">${esc(v)}</span></div>`;
  const head = `<h3>☑️ Does it pass my rules? <span class="r mute">close of ${esc(T.date)}</span></h3>`;
  if (R.out) return `<div class="card" style="margin-top:14px">${head}<div><span class="pill p-below">No</span></div><p class="hint">${esc(R.out)}</p></div>`;
  const only = R.gr.C.filter(c => /Size|wildest|cash/.test(c[1])), G = R.gr, gx = G.eg == null || G.sg == null ? '' : `Fast growers in the top 50 go first: this needs profit per share +50% and sales +30% in a year. It has ${G.eg > 0 ? '+' : ''}${G.eg.toFixed(0)}% and ${G.sg > 0 ? '+' : ''}${G.sg.toFixed(0)}%.`;
  return `<div class="card" style="margin-top:14px">${head}
    <div style="display:flex;gap:8px 18px;flex-wrap:wrap;font-size:13.5px"><span>MID 10 ${pill(R.mid.say)}</span><span>GROWTH 10 ${pill(G.say)}</span>${R.up == null ? '' : `<span>Weekly trend ${pill(R.up ? ['Up', 'p-hold'] : ['Down', 'p-below'])}</span>`}</div>
    <details data-rc ${RCOPEN ? 'open' : ''} style="margin-top:10px"><summary style="cursor:pointer;font-weight:600;font-size:13px">See every check</summary>
      ${R.mid.C.map(li).join('')}
      <div style="font-weight:650;font-size:13px;margin-top:12px">Different for GROWTH 10</div>${only.map(li).join('')}
      <p class="hint">${gx} Both books buy the best 10 and keep a stock while it is in the best 20. They act once a month, and sell on a Friday close with the weekly trend down${R.exit ? ` (line ₹${f2(R.exit)})` : ''}. New listings follow their own rule, so the engine's rank can differ by a place or two.</p></details></div>`;
}
document.addEventListener('toggle', e => { if (e.target.matches && e.target.matches('details[data-rc]')) RCOPEN = e.target.open; }, true);

function dayShot() {                           // tonight in a few words, kept on this device
  const T = jx('state/lab_today.json'), W = listRows('weekly_st.csv'), m = (D && D.mood && D.mood.n) || {}, br = ruleN(m['above_200dma_%']); if (!T || !T.rows || !W || !D || T.date !== D.date || W[0].date !== D.date) return null;
  const books = {}; for (const p of ports()) if (/^(mid10|mid10b|growth10)$/.test(p.id)) books[p.title] = p.rows.map(r => r.sym);
  const held = [...new Set([...Object.values(books).flat(), ...myHoldings(true).map(h => h.sym)])], w = byS('weekly_st.csv'), crash = escapeNow().crash;
  return { d: D.date, br, zone: crash || br < 25 ? 'all in gold' : br < 40 ? 'half in gold' : 'all in stocks', top: rulePick(T, RULE_MID, labPick).slice(0, 10), books, held, down: held.filter(s => (w.get(s) || {}).st_up === '0'),
    below: held.filter(s => { const r = w.get(s) || {}, c = ruleN(r.close), l = ruleN(r.st_level); return r.st_up === '1' && c != null && l != null && c < l; }) };
}
function changedHtml() {                       // Today: 🔁 What changed
  if (!listRows('weekly_st.csv') && !changedHtml.w) { changedHtml.w = 1; loadCsv('weekly_st.csv').then(() => view === 'today' && render()); } if (!jx('state/lab_today.json') && !changedHtml.l) { changedHtml.l = 1; loadJson('state/lab_today.json'); }
  let S = LS.get('dayShots', []); const n = dayShot(); if (n && (!S.length || n.d >= S[S.length - 1].d)) { const k = [...S.filter(s => s.d < n.d), n].slice(-2); if (JSON.stringify(k) !== JSON.stringify(S)) LS.set('dayShots', S = k); }
  if (S.length < 2) return '';
  const [a, b] = S, L = dayDiff(a, b), sy = s => `<span class="symb" data-s="${esc(s)}" style="cursor:pointer">${esc(s)}</span>`, ic = { rule: '🌡', buy: '🟢', sell: '🔴', down: '🔻', low: '🟠', up: '🔺', in: '➕', out: '➖', br: '🌡' };
  const quiet = !L.some(x => x[0] !== 'br');
  return `<div class="card c12"><h3>🔁 What changed <span class="r mute">${esc(dShort(a.d))} to ${esc(dShort(b.d))}</span></h3>${quiet ? '<div style="padding:4px 0">Nothing new to act on.</div>' : ''}${L.map(([k, t, s]) => `<div style="display:flex;gap:10px;padding:6px 0;font-size:13.5px"><span>${ic[k]}</span><span>${t}${s ? ': ' + s.map(sy).join(', ') : ''}</span></div>`).join('')}
    ${L.some(x => x[0] === 'low') ? '<p class="hint">The rule sells only if it is still below that line at the week\'s last close.</p>' : ''}${L.some(x => x[0] === 'in' || x[0] === 'out') ? '<p class="hint">Changes in the top 10 are acted on only at the monthly rebalance.</p>' : ''}</div>`;
}
