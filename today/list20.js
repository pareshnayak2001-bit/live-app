/* 📌 My 20 + next 10 on Today (v13.16, 1 Jan 2027). PARESH: "give 20 and also next 10 which can also be used", "bring this list in app", "in today's page".
   Worked out on the device from the evening data, so it follows every run by itself. Nothing about your own shares is sent or stored anywhere new.
   1. MID 10 + GROWTH 10 joined: the coming list while a rebalance waits, otherwise what the books hold.
   2. Filled to 20, then 10 spares, with the shares on the most paper lists. Owning a share counts as one more list and wins a tie; then the higher RS.
      Left out: no weekly uptrend, AVOID verdict, sold by a real-money book since its last rebalance, or (if you don't own it) less than 10% above its exit line.
   Info only: it changes no rule of MID 10 or GROWTH 10, and this mix of 20 was not backtested. */
const L20_VOTES = ['midsmall', 'growth20', 'growth30', 'power8', 'vote10', 'vote20', 'vote30', 'q10', 'q30', 'main'];      // paper books that pick by price trend; new listings and swing books are a different game
const list20 = (ports, own, info) => {      // own: Set of symbols; info(sym) → { up, exit, close, rs, avoid }
  const by = Object.fromEntries(ports.map(p => [p.id, p])), now = p => !p ? [] : p.pending && (p.targets || []).length ? p.targets : (p.rows || []).map(r => r.sym), rs = s => info(s).rs ?? -1;
  const real = ['mid10', 'growth10'], main = [...new Set(real.flatMap(id => [...now(by[id])].sort((a, b) => rs(b) - rs(a))))];
  const sold = new Set(real.flatMap(id => (by[id] || {}).stopped || [])), n = new Map();
  for (const id of L20_VOTES) for (const s of new Set(now(by[id]))) n.set(s, (n.get(s) || 0) + 1);
  const ok = s => { const i = info(s); return !main.includes(s) && !sold.has(s) && !i.avoid && i.up && i.exit > 0 && i.close >= i.exit * (own.has(s) ? 1 : 1.1); };
  const pts = s => n.get(s) + (own.has(s) ? 1 : 0), rest = [...n.keys()].filter(ok).sort((a, b) => pts(b) - pts(a) || own.has(b) - own.has(a) || rs(b) - rs(a) || (a < b ? -1 : 1));
  const k = Math.max(0, 20 - main.length); return { main, fill: rest.slice(0, k), next: rest.slice(k, k + 10), votes: n, mid: new Set(now(by.mid10)), gr: new Set(now(by.growth10)) };
};
if (typeof module !== 'undefined') module.exports = { list20 };

let ST20 = typeof LS !== 'undefined' ? LS.get('st20', null) : null;      // weekly exit line of the shares on any list or owned (state/weekly_st.csv has all 2,600)
async function loadSt20(force) { if (!gh() || !D || (!force && ST20 && Date.now() - ST20.at < 3 * 3600e3)) return;
  try { const r = await fetch(`https://api.github.com/repos/${REPO}/contents/state/weekly_st.csv`, { headers: { Authorization: 'Bearer ' + gh(), Accept: 'application/vnd.github.raw+json' }, cache: 'no-store' }); if (!r.ok) return;
    const want = new Set([...ports().flatMap(p => [...(p.targets || []), ...(p.rows || []).map(x => x.sym)]), ...myHoldings(true).map(h => h.sym)]), s = {};
    for (const x of csvParse(await r.text())) if (want.has(x.symbol)) s[x.symbol] = [x.st_up === '1' ? 1 : 0, num(x.st_level), num(x.close)];
    if (Object.keys(s).length) { ST20 = { at: Date.now(), s }; LS.set('st20', ST20); if (view === 'today') render(); } } catch (e) {} }
const L20_CSS = `<style>#list20 table { width:100%; } #list20 tbody td { vertical-align:top; } #list20 .l20sys { display:inline-block; padding:0 7px; border-radius:7px; font-size:11px; line-height:18px; border:1px solid; white-space:nowrap; }
  @media (max-width:760px) { #list20 .wrap { overflow:visible; } #list20 table, #list20 thead, #list20 tbody { display:block; } #list20 thead tr { display:flex; flex-wrap:wrap; gap:2px 12px; padding-bottom:4px; } #list20 th { border:0; padding:3px 0; }
    #list20 tbody tr { display:grid; grid-template-columns:24px 1fr 1fr 1fr; gap:7px 8px; padding:11px 0; border-bottom:1px solid var(--line); } #list20 tbody td { border:0; padding:0; text-align:left; } #list20 tbody td:nth-child(2) { grid-column:2 / -1; white-space:normal; }
    #list20 td .minis { display:inline-flex !important; margin:0 0 0 4px !important; vertical-align:middle; } #list20 td .lks { display:inline-block; } #list20 .catl { max-width:none; margin-top:3px; }
    #list20 tbody td[data-l]::before { content:attr(data-l); display:block; font-size:10px; font-weight:650; letter-spacing:.03em; color:var(--mute); } #list20 tbody td:nth-child(3n) { grid-column:2; } #list20 tbody td:nth-child(9) { grid-column:2 / -1; } #list20 tbody td.l20no { display:none; } #list20 tbody td:nth-child(9) small { display:inline; margin-left:8px; } }</style>`;
document.addEventListener && document.addEventListener('click', e => { const h = e.target.closest && e.target.closest('th[data-ls^="l20|"]'); if (!h) return;
  const k = h.dataset.ls.split('|')[1], c = lSort.l20 || { k: 'i', asc: true }; lSort.l20 = c.k === k ? { k, asc: !c.asc } : { k, asc: ['i', 'sym', 'sys', 'you', 'gap'].includes(k) }; LS.set('lSort', lSort); render(); });
function list20Html(PF) {
  const wrap = h => `<div class="card c12" id="list20"><h3>📌 My 20 + next 10 <span class="r mute">${D.date ? 'from the evening of ' + dShort(D.date) : ''}</span></h3>${h}</div>`;
  if (!ST20) return wrap('<div class="mute">Loading the list…</div>');
  const have = myHoldings().filter(h => h.qty > 0), mine = new Map(have.map(h => [h.sym, h])), tot = have.reduce((a, h) => a + h.val, 0), SW = new Map(realRows(PF).map(x => [x.sym, x])), own = new Set(have.map(h => h.sym)), book = {}, V = new Map((listRows('verdicts.csv') || []).map(r => [r.symbol, r.verdict]));
  for (const p of ports()) if (/^(mid10|growth10)/.test(p.id)) for (const r of p.rows) if (r.exit > 0) book[r.sym] = r.exit;
  const info = s => { const t = ST20.s[s] || []; return { up: !!t[0], exit: book[s] || (t[0] ? t[1] : null), close: t[2], rs: num((boardOf(s) || {}).rs), avoid: V.get(s) === 'AVOID' }; };
  const L = list20(ports(), own, info), E = escapeNow(), gold = Math.max(E.gold, ...ports().filter(p => /^(mid10|growth10)$/.test(p.id)).map(p => 1 - ((p.pending ? p.pend_exposure : p.exposure) ?? 1)));
  const pill = (c, t) => `<span class="pill p-${c}" style="white-space:nowrap">${t}</span>`;
  const FC = { BOTH: 'var(--acc)', 'MID 10': 'var(--up)', 'GROWTH 10': '#8a6cff' };
  const data = (s, i, spare) => { const v = live(s), px = v.lv || (ST20.s[s] || [])[2], x = info(s).exit, gap = fallTo(px, x), low = gap != null && gap < 0, h = mine.get(s), w = SW.get(s) || {}, m = L.mid.has(s) || w.mid > 0, g = L.gr.has(s) || w.gr > 0;
    return { s, i, px, c: v.c, x, gap, low, h, w: w.tot || null, sys: m && g ? 'BOTH' : m ? 'MID 10' : g ? 'GROWTH 10' : '', n: L.votes.get(s) || 0, you: low ? (h ? 'Below exit' : 'Wait') : h ? 'Own' : spare ? 'Spare' : gold > 0 ? 'Wait' : m || g ? 'Buy' : 'Optional', pnlp: h && h.avg && px ? 100 * (px / h.avg - 1) : null }; };
  const you = r => r.you === 'Buy' ? '<b style="color:var(--acc)">Buy</b>' : r.you === 'Spare' || r.you === 'Optional' ? `<span class="mute">${r.you}</span>` : pill(r.you === 'Own' ? 'hold' : r.low ? 'below' : 'watch', r.you);
  const row = r => `<tr data-s="${r.s}" style="cursor:pointer"><td class="mute">${r.i}</td><td style="text-align:left"><span class="symb">${r.s}</span>${lk(r.s)}</td><td data-l="You">${you(r)}</td>
      <td data-l="System">${r.sys ? `<span class="l20sys" style="border-color:${FC[r.sys]};color:${FC[r.sys]}">${r.sys}</span>` : `<span class="mute">${r.n} paper list${r.n === 1 ? '' : 's'}</span>`}</td><td data-l="Weight">${r.w ? `<b>${r.w.toFixed(1)}%</b>` : r.sys ? '<span class="mute">new</span>' : '<span class="mute">–</span>'}${r.h && tot ? `<small>you ${(100 * r.h.val / tot).toFixed(1)}%</small>` : ''}</td>
      <td data-l="Price">${r.px ? f2(r.px) : '–'}</td><td data-l="Today">${pc(r.c)}</td><td data-l="Exit line">${r.x ? f2(r.x) : '–'}<small class="${r.low ? 'dn' : 'mute'}">${r.gap == null ? '' : r.low ? Math.abs(r.gap).toFixed(0) + '% below' : r.gap.toFixed(0) + '% fall'}</small></td>
      <td data-l="Your profit" class="${r.h ? '' : 'l20no'}">${r.h && r.pnlp != null ? `${rs(r.h.qty * (r.px - r.h.avg))}<small>${pc(r.pnlp)} · ${f0(r.h.qty)} @ ${f2(r.h.avg)}</small>` : '<span class="mute">–</span>'}</td></tr>`;
  const KEY = { i: r => r.i, sym: r => r.s, you: r => r.you, sys: r => r.sys || 'paper', w: r => r.w, px: r => r.px, c: r => r.c, gap: r => r.gap, pnl: r => r.pnlp };
  const table = (t, a, from, spare) => { const { so, rows } = sortRows('l20', a.map((s, i) => data(s, from + i, spare)), KEY, { k: 'i', asc: true }), th = (k, l, c) => sth('l20', so, k, l, c);
    return `<div style="font-weight:700;margin:14px 0 4px">${t}</div><div class="wrap"><table><thead><tr>${th('i', '#')}${th('sym', 'Share').replace('<th ', '<th style="text-align:left" ')}${th('you', 'You')}${th('sys', 'System')}${th('w', 'Weight')}${th('px', 'Price')}${th('c', 'Today')}${th('gap', 'Exit line')}${th('pnl', 'Your profit')}</tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div>`; };
  const all = [...L.main, ...L.fill], on = new Set([...all, ...L.next]), out = have.map(h => h.sym).filter(s => !on.has(s) && s !== 'GOLDBEES'), sell = out.filter(s => ST20.s[s] && !ST20.s[s][0]);
  return wrap(`${L20_CSS}
    ${gold > 0 ? `<p style="margin:0 0 10px"><b class="warn">The market rule says ${gold >= 1 ? 'all' : 'half'} in gold now, so do not buy from this list yet.</b></p>` : ''}
    ${table(`Hold these ${all.length}`, all, 1)}${table(`Next ${L.next.length}: spares`, L.next, all.length + 1, true)}
      <div style="margin-top:14px;font-size:13.5px;line-height:1.55"><b>How to use it</b><br>1. The card at the top says what to buy, how many and when. Shares marked Optional are not in MID 10 or GROWTH 10.<br>2. On Friday, sell any share that closes below its exit line.<br>3. Buy the first spare you don't own with that money.
      ${sell.length ? `<div style="margin-top:8px"><b class="dn">Sell:</b> ${sell.join(', ')}. You own ${sell.length > 1 ? 'them, they are' : 'it, it is'} not on the list and the weekly trend is down.</div>` : ''}
      ${have.length ? '' : '<div class="warn" style="margin-top:8px">Your own shares are not saved on this device, so nothing shows as Own.</div>'}</div>
    <p class="hint">${L.main.length} ${L.main.length === 1 ? 'is' : 'are'} your MID 10 and GROWTH 10 shares. ${L.fill.length ? `Numbers ${L.main.length + 1} to ${all.length} and the` : 'The'} spares are on the most paper lists. Updates after each evening run. New means it joins at the next buy. Weight is the share's part of MID 10 + GROWTH 10 together; "you" is its part of your own shares. This exact mix of ${all.length} was not backtested.</p>`);
}
