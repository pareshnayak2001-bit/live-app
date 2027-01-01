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
  const k = Math.max(0, 20 - main.length); return { main, fill: rest.slice(0, k), next: rest.slice(k, k + 10), votes: n };
};
if (typeof module !== 'undefined') module.exports = { list20 };

let ST20 = typeof LS !== 'undefined' ? LS.get('st20', null) : null;      // weekly exit line of the shares on any list or owned (state/weekly_st.csv has all 2,600)
async function loadSt20(force) { if (!gh() || !D || (!force && ST20 && Date.now() - ST20.at < 3 * 3600e3)) return;
  try { const r = await fetch(`https://api.github.com/repos/${REPO}/contents/state/weekly_st.csv`, { headers: { Authorization: 'Bearer ' + gh(), Accept: 'application/vnd.github.raw+json' }, cache: 'no-store' }); if (!r.ok) return;
    const want = new Set([...ports().flatMap(p => [...(p.targets || []), ...(p.rows || []).map(x => x.sym)]), ...myHoldings(true).map(h => h.sym)]), s = {};
    for (const x of csvParse(await r.text())) if (want.has(x.symbol)) s[x.symbol] = [x.st_up === '1' ? 1 : 0, num(x.st_level), num(x.close)];
    if (Object.keys(s).length) { ST20 = { at: Date.now(), s }; LS.set('st20', ST20); if (view === 'today') render(); } } catch (e) {} }
function list20Html() {
  const wrap = h => `<div class="card c12" id="list20"><h3>📌 My 20 + next 10 <span class="r mute">${D.date ? 'from the evening of ' + dShort(D.date) : ''}</span></h3>${h}</div>`;
  if (!ST20) return wrap('<div class="mute">Loading the list…</div>');
  const have = myHoldings(true), own = new Set(have.map(h => h.sym)), book = {}, V = new Map((listRows('verdicts.csv') || []).map(r => [r.symbol, r.verdict]));
  for (const p of ports()) if (/^(mid10|growth10)/.test(p.id)) for (const r of p.rows) if (r.exit > 0) book[r.sym] = r.exit;
  const info = s => { const t = ST20.s[s] || []; return { up: !!t[0], exit: book[s] || (t[0] ? t[1] : null), close: t[2], rs: num((boardOf(s) || {}).rs), avoid: V.get(s) === 'AVOID' }; };
  const L = list20(ports(), own, info), E = escapeNow(), gold = Math.max(E.gold, ...ports().filter(p => /^(mid10|growth10)$/.test(p.id)).map(p => 1 - ((p.pending ? p.pend_exposure : p.exposure) ?? 1)));
  const pill = (c, t) => `<span class="pill p-${c}" style="white-space:nowrap">${t}</span>`;
  const row = (s, i, spare) => { const v = live(s), px = v.lv || (ST20.s[s] || [])[2], x = info(s).exit, gap = px && x ? 100 * (px / x - 1) : null, low = gap != null && gap < 0;
    return `<tr data-s="${s}" style="cursor:pointer"><td class="mute">${i}</td><td style="text-align:left"><span class="symb">${s}</span></td><td>${low ? pill('below', own.has(s) ? 'Below exit' : 'Wait') : own.has(s) ? pill('hold', 'Own') : spare ? '<span class="mute">Spare</span>' : gold > 0 ? pill('watch', 'Wait') : '<b style="color:var(--acc)">Buy</b>'}</td>
      <td>${px ? f2(px) : '–'}<small style="display:block">${v.c == null ? '' : pc(v.c)}</small></td><td>${x ? f2(x) : '–'}<small class="${low ? 'dn' : 'mute'}" style="display:block">${gap == null ? '' : low ? Math.abs(gap).toFixed(0) + '% below' : gap.toFixed(0) + '% away'}</small></td></tr>`; };
  const table = (t, a, from, spare) => `<div><div style="font-weight:700;margin-bottom:4px">${t}</div><table><thead><tr><th>#</th><th style="text-align:left">Share</th><th>You</th><th>Price</th><th>Exit line</th></tr></thead><tbody>${a.map((s, i) => row(s, from + i, spare)).join('')}</tbody></table></div>`;
  const all = [...L.main, ...L.fill], on = new Set([...all, ...L.next]), out = have.map(h => h.sym).filter(s => !on.has(s) && s !== 'GOLDBEES'), sell = out.filter(s => ST20.s[s] && !ST20.s[s][0]);
  return wrap(`<style>#list20 .two { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:16px 28px; align-items:start; } #list20 table { width:100%; } @media (max-width:900px) { #list20 .two { grid-template-columns:minmax(0,1fr); } }</style>
    ${gold > 0 ? `<p style="margin:0 0 10px"><b class="warn">The market rule says ${gold >= 1 ? 'all' : 'half'} in gold now, so do not buy from this list yet.</b></p>` : ''}
    <div class="two">${table(`Hold these ${all.length}`, all, 1)}<div>${table(`Next ${L.next.length}: spares`, L.next, all.length + 1, true)}
      <div style="margin-top:14px;font-size:13.5px;line-height:1.55"><b>How to use it</b><br>1. Put about the same amount in each of the ${all.length}.<br>2. On Friday, sell any share that closes below its exit line.<br>3. Buy the first spare you don't own with that money.
      ${sell.length ? `<div style="margin-top:8px"><b class="dn">Sell:</b> ${sell.join(', ')}. You own ${sell.length > 1 ? 'them, they are' : 'it, it is'} not on the list and the weekly trend is down.</div>` : ''}
      ${have.length ? '' : '<div class="warn" style="margin-top:8px">Your own shares are not saved on this device, so nothing shows as Own.</div>'}</div></div></div>
    <p class="hint">${L.main.length} ${L.main.length === 1 ? 'is' : 'are'} your MID 10 and GROWTH 10 shares. ${L.fill.length ? `Numbers ${L.main.length + 1} to ${all.length} and the` : 'The'} spares are on the most paper lists. Updates after each evening run. This exact mix of ${all.length} was not backtested.</p>`);
}
