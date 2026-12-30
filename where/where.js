/* 🛡 Where to be (v13.0, 30 Dec 2026). PARESH: "when to be in cash and free stocks and mutual funds and move to alternate assets".
   Shows where the whole portfolio belongs today and why. Tested numbers: where/data.js (made by nse-engine backtest/lab/export_where.py).
   Info only: the stock books' own rules decide the stock part, and the targets come from the engine's wealth plan. */
const whereRules = (C, breadth, pb) => {           // today's reading of each tested exit rule from NIFTY closes (oldest first): out = share it would move out
  const n = C.length, c = C[n - 1], avg = (k, e = n) => { const a = C.slice(Math.max(0, e - k), e); return a.reduce((x, y) => x + y, 0) / a.length; }, ago = k => n > k ? C[n - 1 - k] : null, R = {}, p = v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1) + '%';
  if (n > 260) {
    const m = avg(210); R.avg = { out: c < m ? 1 : 0, now: `${p(100 * (c / m - 1))} from the average` };
    R.yr = { out: c < ago(252) ? 1 : 0, now: `${p(100 * (c / ago(252) - 1))} in 12 months` };
    const b = [1, 3, 6, 9, 12].filter(k => c < ago(21 * k)).length; R.blend = { out: b / 5, now: `${b} of 5 periods down` };
    let hit = 0; for (let i = n - 20; i < n; i++) if (C[i] / C[i - 5] - 1 <= -.07) hit = 1; R.crash = { out: hit, now: `${p(100 * (c / ago(5) - 1))} in 5 days` };
    let hold = 1, pk = 0; for (let i = 0; i < n; i++) { if (hold) { pk = Math.max(pk, C[i]); if (C[i] <= .9 * pk) hold = 0; } else if (i >= 200 && C[i] > avg(200, i + 1)) { hold = 1; pk = C[i]; } }
    R.dd = { out: hold ? 0 : 1, now: hold ? `${p(100 * (c / pk - 1))} from its high` : 'waiting for the 200-day average' };
    const r = C.slice(-22).map((v, i, a) => i ? v / a[i - 1] - 1 : 0).slice(1), mu = r.reduce((a, v) => a + v, 0) / 21, vol = 100 * Math.sqrt(252 * r.reduce((a, v) => a + (v - mu) ** 2, 0) / 20);
    R.vol = { out: Math.max(0, 1 - 15 / vol), now: `${vol.toFixed(0)}% a year` };
  }
  if (breadth != null) R.br = { out: breadth < 25 ? 1 : breadth < 40 ? .5 : 0, now: `${breadth.toFixed(0)}% are above it` };
  if (pb != null) R.pb = { out: pb > WHERE.pb80 ? .5 : 0, now: `P/B ${pb.toFixed(2)}, line ${WHERE.pb80}` };
  return R;
};
if (typeof module !== 'undefined') module.exports = { whereRules };

const whereGold = () => {    // share of the real-money stock books that their own rules want in gold now
  const by = id => ports().find(p => p.id === id), A = by('mid10'), B = by('mid10b'), G = by('growth10'), L = [[A, B ? 25 : 50], [B, 25], [G, 50]].filter(x => x[0]); let g = 0, t = 0;
  for (const [p, w] of L) { t += w; g += w * (1 - (p.pend_exposure ?? p.exposure ?? 1)); } return t ? g / t : 0;
};
function renderWhere() {
  loadWstat(); loadNavs(false); loadCsv('nifty_pe.csv'); loadJson('state/nifty_pe.json');
  const el = $('v-my'), W = wealthNow(), w = W.w, nm = newMoneySplit(W, +w.monthly || 0), rows = (listRows('nifty_pe.csv') || []).filter(r => r.date >= '2021-03-31').map(r => +r.close).filter(v => v > 0);
  const breadth = D && D.mood && D.mood.n ? num(D.mood.n['above_200dma_%']) : null, pj = jx('state/nifty_pe.json'), R = whereRules(rows, breadth, pj ? num(pj.pb) : null), g = whereGold(), gp = Math.round(100 * g);
  const mix = WHERE.mixes.find(m => m.id === LS.get('whereMix', 'steady')) || WHERE.mixes[1], cur = WHERE.mixes.find(m => m.w[1] === WB.funds[1] && m.w[3] === WB.gold[1]), k5 = rows.length > 6 ? 100 * (rows[rows.length - 1] / rows[rows.length - 6] - 1) : null;
  const pill = (t, c) => `<span class="pill ${c}">${t}</span>`, rs = v => '₹' + f0(v), sg = v => `${v < 0 ? '−' : '+'}${Math.abs(v)}%`;
  const DO = { stocks: g ? [`${gp}% of it in gold`, 'p-watch', 'The stock books moved this part to GOLDBEES by their own market rule. Follow 🔁 Rebalance.'] : ['Stay in stocks', 'p-hold', 'MID 10 and GROWTH 10 move to gold by themselves when the market rule says so. It says stay.'],
    funds: ['Keep, SIPs on', 'p-hold', 'Never sell funds on a market signal: every rule tested earned less than staying.'], us: usWait(W) ? ['Waiting', 'p-watch', 'You hold no US yet, so its share of new money goes to stocks, funds and gold in the plan ratio.'] : W.tot.us > 0 ? ['Keep', 'p-hold', 'Same as funds.'] : ['Start buying', 'p-blue', 'Reach the target with new money, a little each month.'], gold: ['Always hold', 'p-hold', 'This is the protection. It has to be there before a crash, not after.'] };
  const ln = k => WHERE.nav[k].map((v, i) => [+new Date(WHERE.months[i]), Math.log10(v * 1e5)]), money = v => { const x = 10 ** v; return x >= 1e7 ? '₹' + (x / 1e7).toFixed(1) + ' Cr' : '₹' + (x / 1e5).toFixed(x < 1e6 ? 1 : 0) + ' L'; };
  const nOut = WHERE.rules.filter(r => R[r.id] && R[r.id].out >= .5).length, nRead = WHERE.rules.filter(r => R[r.id]).length;
  el.innerHTML = `<style>.whk { display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:10px; margin-top:12px; } .whk > div { border:1px solid var(--line); border-radius:12px; padding:10px 12px; background:var(--card2); } .whk .v { font-size:20px; font-weight:700; } .whl { white-space:normal !important; text-align:left !important; min-width:110px; } .whn { white-space:normal !important; } .whn small { max-width:120px; margin-left:auto; }</style>${mySeg('where')}<div class="grid">
  <div class="card c12"><h3>🛡 Where your money should be today <span class="r mute">evening data ${esc(D && D.date || '')}</span></h3>
    <div style="font-size:21px;font-weight:750;line-height:1.3">${g ? `Move ${gp}% of the stock-system money to gold. Keep everything else.` : 'Stay invested. Nothing needs to move to cash or gold today.'}</div>
    <div class="wrap" style="margin-top:12px"><table><thead><tr><th style="text-align:left">Part</th><th>Do now</th><th>Now / target</th><th class="hide-s" style="text-align:left">Why</th></tr></thead><tbody>${Object.keys(WB).map(k => `<tr><td style="text-align:left"><b style="color:${WB[k][2]}">${k === 'stocks' ? 'Stock systems' : WB[k][0]}</b></td><td>${pill(DO[k][0], DO[k][1])}</td><td>${W.total ? `${W.pct[k].toFixed(0)} / <b>${WB[k][1]}%</b><small class="mute">${rs(W.tot[k])}</small>` : `<b>${WB[k][1]}%</b>`}</td><td class="hide-s mute whl" style="font-size:12.5px">${DO[k][2]}</td></tr>`).join('')}
      <tr><td style="text-align:left"><b>Cash</b></td><td>${pill('Emergency only', 'p-blue')}</td><td>–</td><td class="hide-s mute whl" style="font-size:12.5px">Cash waiting for a fall cost about 1 point a year. Keep only what the family may need soon.</td></tr></tbody></table></div>
    ${W.total && +w.monthly ? `<p style="margin:12px 0 0"><b>This month's ${rs(+w.monthly)}:</b> ${Object.keys(WB).filter(k => nm[k] >= 1).map(k => `${rs(nm[k])} to ${k === 'stocks' ? 'stocks' : k === 'us' ? 'US' : WB[k][0].toLowerCase()}`).join(', ')}. This moves you to the targets without selling or paying tax.${usWait(W) ? ' US is waiting, so its share goes to the other three parts.' : ''}</p>${usBtn(W)}` : `<p class="hint">Add your funds in 💰 Wealth to see your own split and where this month's money should go.</p>`}</div>
  <div class="card c12"><h3>What would change this</h3><div class="whk">
    <div><div class="k">Stocks above their 200-day average</div><div class="v">${breadth == null ? '–' : breadth.toFixed(0) + '%'}</div><small class="mute">under 40%: half the stock books go to gold; under 25%: all of it</small></div>
    <div><div class="k">NIFTY over 5 days</div><div class="v ${k5 < 0 ? 'dn' : ''}">${k5 == null ? '–' : (k5 >= 0 ? '+' : '−') + Math.abs(k5).toFixed(1) + '%'}</div><small class="mute">at −7%: stock books go to gold for 20 trading days</small></div>
    <div><div class="k">Each stock's weekly trend</div><div class="v">Fridays</div><small class="mute">a stock is sold when its weekly SuperTrend turns down</small></div></div>
    <p class="hint">These rules work inside the stock books because those trade every month anyway. You get a Telegram message when one fires.</p></div>
  <div class="card c12"><h3>How much gold? Three mixes over 26 years <span class="r mute">after tax and costs, 2000 to 2026</span></h3>
    <div class="seg" style="flex-wrap:wrap">${WHERE.mixes.map(m => `<button data-wmix="${m.id}" class="${m === mix ? 'on' : ''}">${m.name}${m === cur && m.id !== 'plan' ? ' (yours)' : ''}</button>`).join('')}</div>
    <div class="whk"><div><div class="k">Stocks / funds / US / gold</div><div class="v">${mix.w.join(' / ')}</div><small class="mute">${m0(mix, cur)}</small></div>
      <div><div class="k">Return a year</div><div class="v">${mix.ret.toFixed(1)}%</div><small class="mute">${mix.stress.toFixed(1)}% if the stock books earn 8 points less</small></div>
      <div><div class="k">Worst fall</div><div class="v dn">${sg(mix.fall)}</div><small class="mute">${W.total ? `about ${rs(-W.total * mix.fall / 100)} on your ${rs(W.total)}` : `15% gold plan ${sg(WHERE.mixes[0].fall)}`}</small></div>
      <div><div class="k">Worst year</div><div class="v dn">${sg(mix.year)}</div><small class="mute">15% gold plan ${sg(WHERE.mixes[0].year)}</small></div></div>
    <div style="margin-top:14px;font-size:12.5px"><span style="margin-right:14px"><b style="color:var(--acc)">━</b> ${mix.name}</span><span style="margin-right:14px"><b style="color:var(--warn)">━</b> Leaving funds for cash when the market is weak</span><span style="margin-right:14px"><b class="mute">━</b> NIFTY 50</span><span class="mute">₹1 lakh put in at the start of 2000</span></div>
    ${lineChart([{ pts: ln('nifty'), color: 'var(--mute)', w: 1.4 }, { pts: ln('switch'), color: 'var(--warn)', w: 1.6 }, { pts: ln(mix.id), color: 'var(--acc)', w: 2.2 }], { h: 230, xfmt: x => new Date(x).getFullYear(), yfmt: money })}
    <p class="hint">Extra gold did not raise returns. It made falls smaller. If gold had earned 4 points a year less, this mix would have made ${mix.gold4.toFixed(1)}% a year. Real results will be lower than any backtest: plan on 13 to 15%.</p></div>
  <div class="card c12"><h3>What happened in past falls</h3><div class="wrap"><table><thead><tr><th style="text-align:left">Fall</th><th>NIFTY 50</th><th>${mix.name}</th>${mix.id === 'plan' ? '' : '<th>15% gold</th>'}<th>Leaving for cash</th></tr></thead><tbody>${WHERE.falls.map(f => `<tr><td style="text-align:left">${f.n}</td><td>${sg(f.nifty)}</td><td><b>${sg(f[mix.id])}</b></td>${mix.id === 'plan' ? '' : `<td>${sg(f.plan)}</td>`}<td>${sg(f.switch)}</td></tr>`).join('')}</tbody></table></div>
    <p class="hint">Leaving for cash helped in 2001, 2008 and 2020, and did worse than the 15% gold plan in 2010 to 2011, 2015 to 2016 and the last two falls. It also missed part of each rebound, so it ended lower.</p></div>
  <div class="card c12"><h3>Exit rules, tested on funds and US money <span class="r mute">${nRead ? `${nOut} of ${nRead} say leave today` : ''}</span></h3>
    <div class="wrap"><table><thead><tr><th style="text-align:left">Leave when</th><th>Today</th><th>A year</th><th>Worst</th><th class="hide-s">Countries where it beat staying</th></tr></thead><tbody>
      <tr><td class="whl"><b>Never: keep a fixed mix (15% gold)</b></td><td>–</td><td><b>${WHERE.mixes[0].ret.toFixed(1)}%</b></td><td>${sg(WHERE.mixes[0].fall)}</td><td class="hide-s">–</td></tr>
      ${WHERE.rules.map(r => { const x = R[r.id]; return `<tr><td class="whl">${r.name}</td><td class="whn">${x ? `${pill(x.out >= .99 ? 'Leave' : x.out >= .1 ? `Move ${Math.round(100 * x.out)}%` : 'Stay', x.out >= .5 ? 'p-below' : x.out >= .1 ? 'p-watch' : 'p-hold')}<small class="mute">${x.now}</small>` : '–'}</td><td>${r.ret.toFixed(1)}%</td><td>${sg(r.fall)}</td><td class="hide-s">${r.world == null ? 'India only' : `${r.world} of 16`}</td></tr>`; }).join('')}</tbody></table></div>
    <p class="hint">None beat staying, so none is used on your funds, even on days when several say leave. Money moved to gold in these tests, with fund tax and exit loads paid.</p></div>
  <div class="card c12"><h3>Is this luck?</h3><ul style="margin:0;padding-left:18px;line-height:1.6">
    <li><b>The momentum idea passes.</b> Every month for 26 years, across about 400 mid and small stocks, stronger stocks did better next month. The score is 3.1; 3 is the strict pass mark. It was weaker in 2000 to 2012.</li>
    <li><b>POWER 8's extra idea does not pass yet</b> (2.3), so it stays on paper.</li>
    <li><b>Exit rules fail for a reason, not by bad luck.</b> The same rules were tried on 16 countries, with nothing adjusted. The best one beat staying in 4 of them.</li>
    <li><b>Clever sizing lost too.</b> Risk parity, Kelly, best past Sharpe and holding the two strongest assets made 13 to 16% a year, against 18% for the fixed plan.</li></ul>
    <p class="hint">Fund returns before 2007 are estimated from the 500 most-traded stocks. The stock part is MID 10 alone, because GROWTH 10 cannot be tested that far back.</p></div></div>`;
  bindSeg(el); bindUs(el); el.querySelectorAll('[data-wmix]').forEach(b => b.onclick = () => { LS.set('whereMix', b.dataset.wmix); render(); });
}
const m0 = (m, cur) => m === cur ? 'your target now' : m.id === 'plan' ? 'your target until 30 December' : `gold ${m.w[3]}% instead of ${WHERE.mixes[0].w[3]}%, taken from funds`;
