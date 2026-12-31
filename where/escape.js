/* 🚪 Escape plan (v13.3, 31 Dec 2026). PARESH, after the 2008 test: "include in my app".
   The market signals MID 10 and GROWTH 10 already follow (nse-engine core.exposure + core.crash_on), read for any other shares picked from the ratings.
   Info only: it places no orders and changes no book. Test numbers: project files stock-backtest/RESULTS.md. */
const escapeState = (rows, breadth) => {      // rows: [{date, close}] NIFTY 50 closes, oldest first; breadth: % of the 500 most-traded shares above their 200-day average
  const R = rows.filter(r => r.close > 0), n = R.length, S = { breadth, step: breadth == null ? 0 : breadth < 25 ? 1 : breadth < 40 ? .5 : 0, crash: false, left: 0, hit: null, fall5: null, trip: null, date: n ? R[n - 1].date : null };
  if (n > 5) { S.fall5 = 100 * (R[n - 1].close / R[n - 6].close - 1); S.trip = R[n - 5].close * .93; }      // trip: the next close that would make a 7% fall in 5 trading days
  for (let i = Math.max(5, n - 21); i < n; i++) if (R[i].close / R[i - 5].close - 1 <= -.07) { S.crash = true; S.hit = R[i].date; S.left = 20 - (n - 1 - i); }      // the same 21 closes the engine looks at
  S.gold = S.crash ? 1 : S.step; S.known = breadth != null && n > 5; S.on = S.gold > 0;
  S.near = [S.gold < 1 && S.fall5 != null && S.fall5 <= -5 ? 'crash' : '', S.gold === 0 && breadth != null && breadth < 45 ? 'half' : '', S.gold === .5 && breadth < 30 ? 'all' : ''].filter(Boolean); return S;      // getting close: the levels nse-engine escape_plan.py warns at
};
if (typeof module !== 'undefined') module.exports = { escapeState, peLabel: p => peLabel(p) };
const peLabel = pct => pct == null || isNaN(pct) ? null : pct < 25 ? 'Cheap' : pct <= 75 ? 'Normal' : 'Expensive';      // share of days since 31 Mar 2021 with a lower NIFTY 50 P/E; same cuts as the 🧮 drawer

const escapeNow = () => escapeState((listRows('nifty_pe.csv') || []).filter(r => r.date >= '2021-03-31').map(r => ({ date: r.date, close: +r.close })),
  D && D.mood && D.mood.n && num(D.mood.n['above_200dma_%']) != null ? num(D.mood.n['above_200dma_%']) : CRISK && CRISK.j ? num(CRISK.j.breadth200) : null);
const escapeHead = S => S.on ? (S.gold === 1 ? 'Move all of these shares to gold' : 'Move half of these shares to gold') : S.known ? 'No signal is on. Stay in shares' : 'Waiting for tonight\'s data';
const escapeWhy = S => S.crash ? `NIFTY 50 fell 7% or more in 5 trading days on ${dShort(S.hit)}. ${S.left > 0 ? `The signal stays on for ${S.left} more trading day${S.left === 1 ? '' : 's'}` : 'The signal ends at the next close'}, unless NIFTY falls like that again.${S.step ? ` Few shares are in an uptrend too, so ${S.step === 1 ? 'all' : 'half'} stays in gold after that.` : ''}`
  : S.on ? `Only ${S.breadth.toFixed(0)}% of the 500 most-traded shares are above their 200-day average. ${S.step === 1 ? 'Half goes back into shares at 25%, the rest at 40%.' : 'Go back into shares when it is 40% or more.'}` : '';
const escapeNear = S => S.near.map(k => k === 'crash' ? `NIFTY 50 is down ${Math.abs(S.fall5).toFixed(1)}% in 5 trading days. A close at or below ${f0(S.trip)} on the next trading day means all to gold.`
  : `${S.breadth.toFixed(0)}% of the 500 most-traded shares are above their 200-day average. ${k === 'half' ? 'Under 40% means half to gold.' : 'Under 25% means all to gold.'}`).join(' ');
// market open and NIFTY 50 already at or below the level that turns the 7% signal on
const escapeLive = (S, x) => { const t = ist(); return !S.crash && S.trip && S.date && S.date < t.date && Date.parse(t.date) - Date.parse(S.date) < 6 * 864e5 && inMarket() && x && x.ltp > 0 && x.ltp <= S.trip ? `NIFTY 50 is at ${f0(x.ltp)}, at or below ${f0(S.trip)}. If it closes there today, the crash signal turns on: all to gold on the next trading day. The close decides.` : ''; };
const escapeN50 = () => { const i = D && D.indices && D.indices.find(i => i.name === 'NIFTY 50'); return i ? P[i.key] : null; };
// one app alert when the evening reading changes; the live one is sent by alerts()
function notifyEscape() { const S = escapeNow(); if (!S.known) return; const o = LS.get('escSeen', null) || { gold: 0, near: [] }; if (o.d === S.date) return; const fresh = S.near.filter(k => !o.near.includes(k));
  LS.set('escSeen', { d: S.date, gold: S.gold, near: S.near });
  if (S.gold !== o.gold) pushAlerts([S.gold > o.gold ? `🚪 Escape plan: move ${S.gold === 1 ? 'all' : 'half'} of the shares you picked yourself to gold on the next trading day.` : S.gold ? '🚪 Escape plan: half can go back into shares on the next trading day.' : '🚪 Escape plan is off: you can go back into shares on the next trading day.']);
  else if (fresh.length) pushAlerts([`🚪 Escape plan is getting close. ${escapeNear({ ...S, near: fresh })}`]); }
function escapePe() { const j = typeof NPE !== 'undefined' && NPE && NPE.j, l = j && peLabel(j.pct); return l ? `<div style="border-top:1px solid var(--line);padding:11px 0;font-size:13.5px;line-height:1.5"><b>Market price: ${l}</b> <span class="mute">NIFTY 50 P/E ${(+j.pe).toFixed(1)}. It was lower on ${j.pct}% of days since April 2021. For information only: do not sell because of it. Selling on a high P/E earned less in our tests.</span></div>` : ''; }
function escapeHtml(where) {
  const S = escapeNow(), lv = escapeLive(S, escapeN50()), col = S.gold === 1 ? 'var(--dn)' : S.on || S.near.length || lv ? 'var(--warn)' : S.known ? 'var(--up)' : 'var(--mute)', pill = (on, t) => `<span class="pill ${on == null ? 'p-watch' : on ? 'p-below' : 'p-hold'}">${on == null ? 'No data' : t || (on ? 'ON' : 'Off')}</span>`;
  const b = S.breadth, sg = v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1) + '%', rows = [
    ['Under 40% of shares above their 200-day average', b == null ? '–' : `${b.toFixed(0)}% now`, pill(b == null ? null : b < 40), 'Move half to gold (GOLDBEES)', 'When it is 40% or more'],
    ['Under 25% of shares above it', b == null ? '–' : `${b.toFixed(0)}% now`, pill(b == null ? null : b < 25), 'Move all of it to gold', 'Half at 25%, the rest at 40%'],
    ['NIFTY 50 down 7% or more in 5 trading days', S.fall5 == null ? '–' : `${sg(S.fall5)} now${S.crash ? '' : `. Next close at or below ${f0(S.trip)} turns it on`}`, pill(S.fall5 == null ? null : S.crash), 'Move all of it to gold at once', S.crash ? S.left ? `after ${S.left} more trading day${S.left === 1 ? '' : 's'}` : 'after the next close' : '20 trading days after the last such fall'],
    ['A share\'s weekly SuperTrend turns down on Friday', '<button class="btn" data-goesc="decide" style="padding:3px 10px;font-size:12px">Check my shares ›</button>', '', 'Sell that share', 'Only if it comes back on a new list']];
  return `<style>.escr { display:grid; grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) minmax(0,1.25fr); gap:4px 16px; padding:11px 0; border-top:1px solid var(--line); font-size:13.5px; line-height:1.4; } .escr small { display:block; } @media (max-width:760px) { .escr { grid-template-columns:1fr; } }</style>
  <div class="card c12 escape" style="border-left:5px solid ${col}"><h3>🚪 Escape plan <span class="r mute">${S.date ? 'closes of ' + dShort(S.date) : ''}</span></h3>
    <div style="font-size:21px;font-weight:750;line-height:1.3;color:${col}">${S.on || !(S.near.length || lv) ? escapeHead(S) : 'Getting close. Nothing to sell yet'}</div>
    ${lv || S.near.length ? `<p style="margin:6px 0 0;font-size:13.5px;line-height:1.5"><b>${lv || escapeNear(S)}</b></p>` : ''}
    <p style="margin:6px 0 12px;font-size:13.5px;line-height:1.5">${S.on ? escapeWhy(S) + ' Act on the next trading day.' : 'For shares you picked yourself or from the ratings. Check after the close, act on the next trading day.'} MID 10 and GROWTH 10 follow these rules by themselves. Telegram tells you when a signal gets close, turns on or ends.</p>
    ${rows.map(r => `<div class="escr"><div><b>${r[0]}</b></div><div>${r[2]} ${r[2] ? `<small class="mute" style="margin-top:3px">${r[1]}</small>` : r[1]}</div><div>${r[3]}<small class="mute">Go back: ${r[4].charAt(0).toLowerCase() + r[4].slice(1)}</small></div></div>`).join('')}
    ${escapePe()}<div style="border-top:1px solid var(--line);padding-top:11px;font-size:13.5px;line-height:1.5"><b>Mutual funds:</b> keep them and keep the SIPs on. No exit rule tested beat staying.</div>
    <details style="margin-top:10px" ${LS.get('escOpen', false) ? 'open' : ''} data-esc="1"><summary style="cursor:pointer;color:var(--acc);font-weight:600;font-size:13px">What it did in past crashes</summary>
      <div class="wrap" style="margin-top:8px"><table><thead><tr><th style="text-align:left">Worst fall</th><th>2008</th><th>2018-19</th><th>2020</th><th>2025</th><th>A year</th></tr></thead><tbody>
        <tr><td style="text-align:left">No plan</td><td class="dn">−69%</td><td>−46%</td><td>−41%</td><td>−35%</td><td>22.4%</td></tr><tr><td style="text-align:left"><b>With the plan</b></td><td><b>−31%</b></td><td><b>−40%</b></td><td><b>−14%</b></td><td><b>−22%</b></td><td><b>27.9%</b></td></tr></tbody></table></div>
      <p class="hint">Top 20 NSE shares by price trend, 2005 to 2026, after costs and tax. This is a stand-in, because the full rating cannot be rebuilt for 2008. It is insurance: it lagged in most calm years, and falls of 30% to 40% can still happen. In 2008 many small shares had no buyers, so real selling would have been harder. Acting 5 days late cost about 3 points a year. Information only, not advice.</p></details></div>`;
}
const escapeBanner = () => { const S = escapeNow(), lv = escapeLive(S, escapeN50()), n = S.near.length || lv; if (!S.on && !n) return '';
  return `<div class="card c12" data-goesc="risk" style="cursor:pointer;border-left:5px solid ${S.gold === 1 ? 'var(--dn)' : 'var(--warn)'}"><b>🚪 Escape plan ${S.on ? `is on: ${S.gold === 1 ? 'all' : 'half'} of your stock money to gold` : 'is getting close. Nothing to sell yet'}</b><div style="font-size:13px;margin-top:4px">${[S.on ? escapeWhy(S) : '', lv || escapeNear(S)].filter(Boolean).join(' ')} <span style="color:var(--acc)">See the plan ›</span></div></div>`; };
document.addEventListener && document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-goesc]'); if (!b) return;
  if (b.dataset.goesc === 'decide') { view = 'my'; book = 'decide'; LS.set('book', book); } else view = 'risk';
  LS.set('view3', view); render(); window.scrollTo(0, 0); });
document.addEventListener && document.addEventListener('toggle', e => { if (e.target.dataset && e.target.dataset.esc) LS.set('escOpen', e.target.open); }, true);
