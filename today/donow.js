/* ✅ Do this now (v14.0, 2 Jan 2027, PARESH: "yes" to one card that says what to sell, what to buy, how many and by when; otherwise "Nothing to do today").
   It adds no rule. Order sizes come from rbPlan (🔁 Rebalance), exits from the real books (MID 10, MID 10 B, GROWTH 10), your shares from the trades on this device.
   The weekly GOLDBEES buy is not here: PARESH's wife makes it. */
const DN_LATE = 3;      // trading days after a list day on which missed orders are still shown as "do it now" (same as 🎯 Rule score)
/* When is the next thing due? pend: signal dates of books that wait for their buy day; lastBuy: last day a real book bought; open(d): is d a trading day.
   → { exit: day for any leftover sale, list: { k: 'on' | 'late', day, due } | null }   day = the day to place the orders */
function dnWhen({ today, min, pend, lastBuy, open }) {
  const add = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }, next = d => { do d = add(d, 1); while (!open(d)); return d; };
  const exit = open(today) && min <= 930 ? today : next(today);
  const since = d => { let n = 0; while (d < today) { d = add(d, 1); if (open(d)) n++; } return n; };
  if (pend.length) { const due = next([...pend].sort()[0]); return { exit, list: due >= exit ? { k: 'on', day: due, due } : { k: 'late', day: exit, due } }; }
  return { exit, list: lastBuy && since(lastBuy) + (exit > today ? 1 : 0) <= DN_LATE ? { k: 'late', day: exit, due: lastBuy } : null };
}
/* Shares you still own although the real books sold them: the newest signal since `from` is a sale, no real book holds them and no new list wants them. */
function dnLeft(sigs, own, inBook, from) {
  const last = new Map(); for (const g of [...sigs].sort((a, b) => a[0].localeCompare(b[0]))) if (g[0] >= from) last.set(g[1], g);
  return [...last.values()].filter(g => g[2] !== 'B' && own.has(g[1]) && !inBook(g[1]));
}
if (typeof module !== 'undefined') module.exports = { dnWhen, dnLeft };

const dnDay = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
function dnPlan(PF) {
  const t = ist(), real = ports().filter(p => isFinal(p)), P0 = rbPlan(PF), H = new Map(myHoldings().filter(h => h.qty > 0 && bucketOfSym(h.sym) === 'stocks').map(h => [h.sym, h])), u = universe();
  const lists = new Set(real.flatMap(p => p.pending && (p.targets || []).length ? p.targets : p.rows.map(r => r.sym))), rows = PF.filter(p => real.some(q => q.id === p.id)).flatMap(p => p.rows.map(r => ({ ...r, book: p.title })));
  const buys = real.flatMap(p => (p.sigs || p.fills || []).filter(f => f[2] === 'B').map(f => f[0])).sort(), W = dnWhen({ today: t.date, min: t.min, open: d => ![0, 6].includes(new Date(d + 'T00:00:00Z').getUTCDay()) && !isHoli(d),
    pend: real.filter(p => p.pending && p.signal_date).map(p => p.signal_date), lastBuy: buys[buys.length - 1] });
  const all = s => { const h = H.get(s); return { sym: s, side: 'S', d: -h.qty, have: h.qty, want: 0, lv: h.lv }; };
  const fri = rows.filter(r => r.st.k === 'sell' && H.has(r.sym) && !rows.some(o => o.sym === r.sym && o.st.k !== 'sell')), X = new Map();      // Friday's exit
  for (const r of fri) X.set(r.sym, { ...all(r.sym), why: `below its exit line (${r.book})` });
  for (const g of dnLeft(real.flatMap(p => p.sigs || p.fills || []), H, s => lists.has(s), LS.get('scoreFrom', '2026-12-01'))) if (!X.has(g[1])) X.set(g[1], { ...all(g[1]), why: g[2] === 'X' ? `the rule sold it on ${dShort(g[0])}` : `left the list on ${dShort(g[0])}` });
  // each book acts on its own day: on the day of MID 10 and GROWTH 10, half B's shares are left alone
  const due = W.list ? real.filter(p => W.list.due && (p.pending ? 1 : (p.sigs || p.fills || []).some(f => f[2] === 'B' && f[0] === W.list.due))) : [], fresh = new Set(due.flatMap(p => p.pending && (p.targets || []).length ? p.targets : p.rows.map(r => r.sym)));
  const L = P0.L.filter(x => x.side !== 'ok' && !X.has(x.sym) && (x.w <= 0 || fresh.has(x.sym))).map(x => ({ ...x, why: x.side === 'S' ? x.w > 0 ? 'too big, trim it' : x.act[0] || 'off the list' : `${x.flag === 'BOTH' ? 'on both lists' : x.flag} · ${x.have ? 'top up' : 'new'}` })).sort((a, b) => (a.have > 0) - (b.have > 0) || b.w - a.w);
  const names = P0.cap ? [] : P0.L.filter(x => x.w > 0 && !x.have && fresh.has(x.sym)).map(x => x.sym);      // no stock money typed yet: names without numbers
  const G = [], ex = [...X.values()], on = W.list && (L.length || names.length);
  if (ex.length && !(on && W.list.day === W.exit)) G.push({ day: W.exit, k: 'exit', O: ex });
  if (on) G.push({ ...W.list, O: [...(W.list.day === W.exit ? ex : []), ...L.filter(x => x.side === 'S'), ...L.filter(x => x.side === 'B')], names });
  const miss = P0.L.filter(x => x.w > 0 && !x.have && !(on && fresh.has(x.sym))).map(x => x.sym), below = [...new Set(rows.filter(r => r.st.k === 'below' && H.has(r.sym)).map(r => r.sym))].filter(s => !X.has(s) && !G.some(g => g.O.some(o => o.sym === s && o.side === 'S')));
  const inPlan = new Set([...P0.L.map(x => x.sym), ...X.keys()]), own = [...H.keys()].filter(s => !inPlan.has(s) && ST20 && ST20.s[s] && !ST20.s[s][0]);
  return { G: G.sort((a, b) => a.day.localeCompare(b.day)), miss, below, own, cap: P0.cap, gold: P0.gold, none: !H.size, today: t.date, next: rbDates()[0] };
}
function doNowHtml(PF) {
  const S = dnPlan(PF), t = ist(), tk = x => `${t.date}|${x.sym}|${x.side}`, ticks = LS.get('rbTicks', {}), g0 = S.G[0], act = g0 && g0.day === S.today, sum = (O, s) => O.filter(x => x.side === s).reduce((a, x) => a + Math.abs(x.d) * (x.lv || 0), 0);
  const line = (x, live) => `<div class="dnr${ticks[tk(x)] && live ? ' done' : ''}">${live ? `<input type="checkbox" data-dnt="${tk(x)}" ${ticks[tk(x)] ? 'checked' : ''} aria-label="Done: ${esc(x.sym)}">` : ''}<span class="pill ${x.side === 'S' ? 'p-sell' : 'p-hold'}">${x.side === 'S' ? 'SELL' : 'BUY'} ${f0(Math.abs(x.d))}</span>
      <span class="n"><b data-s="${esc(x.sym)}" style="cursor:pointer">${esc(x.sym)}</b><small class="mute">${esc(x.why || '')}</small></span><span class="a">${x.lv ? '₹' + f0(Math.abs(x.d) * x.lv) : '–'}<small class="mute">${x.lv ? 'at ₹' + f2(x.lv) : 'no price'}</small></span></div>`;
  const group = (g, live) => { const sells = g.O.filter(x => x.side === 'S'), buys = g.O.filter(x => x.side === 'B'), sv = sum(g.O, 'S'), bv = sum(g.O, 'B'), gap = bv - sv, left = g.O.filter(x => !ticks[tk(x)]);
    return `${g.k === 'late' ? `<p class="dnp">The buy day was ${dShort(g.due)}. These are still open.</p>` : ''}
      <div class="dng">${sells.length ? `<div><h4>${buys.length ? '1. Sell first' : 'Sell'} <span class="mute">about ₹${f0(sv)}</span></h4>${sells.map(x => line(x, live)).join('')}</div>` : ''}${buys.length ? `<div><h4>${sells.length ? '2. Then buy' : 'Buy'} <span class="mute">about ₹${f0(bv)}</span></h4>${buys.map(x => line(x, live)).join('')}</div>` : ''}</div>
      ${buys.length && gap > bv * .05 ? `<p class="dnp">The buys need about ₹${f0(gap)} more than the sales bring in. If you don't have it, buy from the top. Shares you don't own yet come first.</p>` : ''}
      ${g.names && g.names.length ? `<p class="dnp"><b>Buy:</b> ${g.names.map(esc).join(', ')}</p>` : ''}
      ${live && g.O.length ? `<div class="dnb"><button class="btn pri" id="dnkite" ${left.length ? '' : 'disabled'}>Send to Kite</button><button class="btn" id="dnsave" ${left.length < g.O.length ? '' : 'disabled'}>Save ticked trades</button></div>` : ''}`; };
  const when = d => `between 3:20 and 3:29 PM${d === S.today ? '' : ' on ' + dnDay(d)}`, cnt = g => { const s = g.O.filter(x => x.side === 'S').length, b = g.O.filter(x => x.side === 'B').length + (g.names || []).length; return [s && `sell ${s}`, b && `buy ${b}`].filter(Boolean).join(', '); };
  const rest = S.G.slice(act ? 1 : 0), list = a => a.map(s => `<b data-s="${esc(s)}" style="cursor:pointer">${esc(s)}</b>`).join(', '), P = [];
  if (S.below.length) P.push(`${list(S.below)} ${S.below.length > 1 ? 'are below their exit lines' : 'is below its exit line'}. Sell only if it is still below at Friday's close.`);
  if (S.miss.length) P.push(`The system also holds ${list(S.miss)}, and you don't. <a href="#" data-dngo="rebal">See how many to buy ›</a>`);
  if (S.own.length) P.push(`Not on the lists, and the weekly trend is down: ${list(S.own)}. The exit rule says sell. <a href="#" data-dngo="decide">See them in Decide ›</a>`);
  if (S.gold > .5 && S.cap) P.push(`The market rule puts ${S.gold.toFixed(0)}% of your stock money, about ₹${f0(S.cap * S.gold / 100)}, in gold (GOLDBEES).`);
  const rep = reportReady();
  return `<style>#donow .hd { font-size:22px; font-weight:750; line-height:1.25; letter-spacing:-.01em; } #donow .dnp { margin:8px 0 0; font-size:13.5px; line-height:1.5; } #donow h4 { margin:14px 0 2px; font-size:13.5px; } #donow h4 span { font-weight:500; } #donow .dng { display:grid; grid-template-columns:1fr 1fr; gap:0 32px; }
    #donow .dnr { display:flex; align-items:center; gap:10px; padding:8px 0; border-bottom:1px solid var(--line); } #donow .dnr:last-child { border-bottom:0; } #donow .dnr input { width:22px; height:22px; flex:none; margin:0; accent-color:var(--acc); } #donow .dnr .pill { min-width:86px; text-align:center; flex:none; } #donow .dnr .n { flex:1; min-width:0; } #donow .dnr small { display:block; font-size:12px; } #donow .dnr .a { text-align:right; white-space:nowrap; font-variant-numeric:tabular-nums; } #donow .dnr.done { opacity:.45; } #donow .dnb { display:flex; gap:8px; flex-wrap:wrap; margin-top:12px; } #donow a { color:var(--acc); text-decoration:none; } #donow button:disabled { opacity:.45; cursor:default; }
    @media (max-width:760px) { #donow .dng { grid-template-columns:1fr; } #donow .hd { font-size:20px; } }</style>
  <div class="card c12" id="donow" style="border-left:5px solid ${act ? 'var(--acc)' : 'var(--up)'}"><h3>Do this now <span class="r"><a href="#" data-dngo="rebal" style="font-weight:600">All orders ›</a></span></h3>
    <div class="hd">${act ? `Today: ${cnt(g0)}` : 'Nothing to do today'}</div>${act ? `<p class="dnp">Place the orders ${when(g0.day)}. ${g0.k === 'exit' && !g0.O.some(x => /below/.test(x.why)) ? 'The system has already sold these.' : ''}</p>${group(g0, true)}` : ''}
    ${rest.map(g => `<p class="dnp" style="font-size:15px;margin-top:${act ? 18 : 8}px"><b>Next: ${dnDay(g.day)}</b>, ${cnt(g)}. Place the orders between 3:20 and 3:29 PM.</p>${group(g, false)}`).join('')}
    ${!S.G.length && S.next ? `<p class="dnp">Next list day: <b>${dnDay(S.next.buy)}</b>, ${esc(S.next.who)}. Every Friday, this card also shows any share that must be sold.</p>` : ''}
    ${S.cap ? '' : `<p class="dnp"><label for="dncap">Type your stock money to see how many of each:</label> <span style="white-space:nowrap">₹ <input class="f" id="dncap" type="number" inputmode="numeric" placeholder="e.g. 1000000" style="width:150px;margin:0;display:inline-block"></span></p>`}
    ${S.none ? '<p class="dnp warn">Your own shares are not saved on this device, so this assumes you have none. Import them in My money.</p>' : ''}
    ${P.length ? `<div style="border-top:1px solid var(--line);margin-top:14px;padding-top:4px">${P.map(x => `<p class="dnp">${x}</p>`).join('')}</div>` : ''}
    ${rep ? `<div style="border-top:1px solid var(--line);margin-top:14px;padding-top:4px"><p class="dnp"><a href="#" data-dngo="score"><b>Your ${rep} report is ready:</b> you vs the system ›</a></p></div>` : ''}</div>`;
}
function bindDoNow(PF) {
  const el = $('donow'); if (!el) return; const S = dnPlan(PF), O = (S.G[0] && S.G[0].day === S.today ? S.G[0].O : []), on = x => LS.get('rbTicks', {})[`${S.today}|${x.sym}|${x.side}`];
  el.querySelectorAll('[data-dngo]').forEach(a => a.onclick = e => { e.preventDefault(); view = 'my'; book = a.dataset.dngo; LS.set('book', book); LS.set('view3', view); render(); window.scrollTo(0, 0); });
  el.querySelectorAll('[data-dnt]').forEach(c => c.onchange = () => { rbTick(c.dataset.dnt, c.checked); render(); });
  const c = $('dncap'); if (c) c.onchange = () => { LS.set('realCap', c.value.replace(/[^0-9.]/g, '')); c.blur(); render(); };
  const k = $('dnkite'), s = $('dnsave'); if (k) k.onclick = () => kiteSend(O.filter(x => !on(x))); if (s) s.onclick = () => rbSaveTrades(O.filter(on));
}
