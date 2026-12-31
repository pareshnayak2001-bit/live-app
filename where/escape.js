/* 🚪 Escape plan (v13.3, 31 Dec 2026). PARESH, after the 2008 test: "include in my app".
   The market signals MID 10 and GROWTH 10 already follow (nse-engine core.exposure + core.crash_on), read for any other shares picked from the ratings.
   Info only: it places no orders and changes no book. Test numbers: project files stock-backtest/RESULTS.md. */
const escapeState = (rows, breadth) => {      // rows: [{date, close}] NIFTY 50 closes, oldest first; breadth: % of the 500 most-traded shares above their 200-day average
  const R = rows.filter(r => r.close > 0), n = R.length, S = { breadth, step: breadth == null ? 0 : breadth < 25 ? 1 : breadth < 40 ? .5 : 0, crash: false, left: 0, hit: null, fall5: null, trip: null, date: n ? R[n - 1].date : null };
  if (n > 5) { S.fall5 = 100 * (R[n - 1].close / R[n - 6].close - 1); S.trip = R[n - 5].close * .93; }      // trip: the next close that would make a 7% fall in 5 trading days
  for (let i = Math.max(5, n - 21); i < n; i++) if (R[i].close / R[i - 5].close - 1 <= -.07) { S.crash = true; S.hit = R[i].date; S.left = 20 - (n - 1 - i); }      // the same 21 closes the engine looks at
  S.gold = S.crash ? 1 : S.step; S.known = breadth != null && n > 5; S.on = S.gold > 0; return S;
};
if (typeof module !== 'undefined') module.exports = { escapeState };

const escapeNow = () => escapeState((listRows('nifty_pe.csv') || []).filter(r => r.date >= '2021-03-31').map(r => ({ date: r.date, close: +r.close })),
  D && D.mood && D.mood.n && num(D.mood.n['above_200dma_%']) != null ? num(D.mood.n['above_200dma_%']) : CRISK && CRISK.j ? num(CRISK.j.breadth200) : null);
const escapeHead = S => S.on ? (S.gold === 1 ? 'Move all of these shares to gold' : 'Move half of these shares to gold') : S.known ? 'No signal is on. Stay in shares' : 'Waiting for tonight\'s data';
const escapeWhy = S => S.crash ? `NIFTY 50 fell 7% or more in 5 trading days on ${dShort(S.hit)}. ${S.left > 0 ? `The signal stays on for ${S.left} more trading day${S.left === 1 ? '' : 's'}` : 'The signal ends at the next close'}, unless NIFTY falls like that again.${S.step ? ` Few shares are in an uptrend too, so ${S.step === 1 ? 'all' : 'half'} stays in gold after that.` : ''}`
  : S.on ? `Only ${S.breadth.toFixed(0)}% of the 500 most-traded shares are above their 200-day average. ${S.step === 1 ? 'Half goes back into shares at 25%, the rest at 40%.' : 'Go back into shares when it is 40% or more.'}` : '';
function escapeHtml(where) {
  const S = escapeNow(), col = S.gold === 1 ? 'var(--dn)' : S.on ? 'var(--warn)' : S.known ? 'var(--up)' : 'var(--mute)', pill = (on, t) => `<span class="pill ${on == null ? 'p-watch' : on ? 'p-below' : 'p-hold'}">${on == null ? 'No data' : t || (on ? 'ON' : 'Off')}</span>`;
  const b = S.breadth, sg = v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1) + '%', rows = [
    ['Under 40% of shares above their 200-day average', b == null ? '–' : `${b.toFixed(0)}% now`, pill(b == null ? null : b < 40), 'Move half to gold (GOLDBEES)', 'When it is 40% or more'],
    ['Under 25% of shares above it', b == null ? '–' : `${b.toFixed(0)}% now`, pill(b == null ? null : b < 25), 'Move all of it to gold', 'Half at 25%, the rest at 40%'],
    ['NIFTY 50 down 7% or more in 5 trading days', S.fall5 == null ? '–' : `${sg(S.fall5)} now${S.crash ? '' : `. Next close at or below ${f0(S.trip)} turns it on`}`, pill(S.fall5 == null ? null : S.crash), 'Move all of it to gold at once', S.crash ? S.left ? `after ${S.left} more trading day${S.left === 1 ? '' : 's'}` : 'after the next close' : '20 trading days after the last such fall'],
    ['A share\'s weekly SuperTrend turns down on Friday', '<button class="btn" data-goesc="decide" style="padding:3px 10px;font-size:12px">Check my shares ›</button>', '', 'Sell that share', 'Only if it comes back on a new list']];
  return `<style>.escr { display:grid; grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) minmax(0,1.25fr); gap:4px 16px; padding:11px 0; border-top:1px solid var(--line); font-size:13.5px; line-height:1.4; } .escr small { display:block; } @media (max-width:760px) { .escr { grid-template-columns:1fr; } }</style>
  <div class="card c12 escape" style="border-left:5px solid ${col}"><h3>🚪 Escape plan <span class="r mute">${S.date ? 'closes of ' + dShort(S.date) : ''}</span></h3>
    <div style="font-size:21px;font-weight:750;line-height:1.3;color:${col}">${escapeHead(S)}</div>
    <p style="margin:6px 0 12px;font-size:13.5px;line-height:1.5">${S.on ? escapeWhy(S) + ' Act on the next trading day.' : 'For shares you picked yourself or from the ratings. Check after the close, act on the next trading day.'} MID 10 and GROWTH 10 follow these rules by themselves.</p>
    ${rows.map(r => `<div class="escr"><div><b>${r[0]}</b></div><div>${r[2]} ${r[2] ? `<small class="mute" style="margin-top:3px">${r[1]}</small>` : r[1]}</div><div>${r[3]}<small class="mute">Go back: ${r[4].charAt(0).toLowerCase() + r[4].slice(1)}</small></div></div>`).join('')}
    <div style="border-top:1px solid var(--line);padding-top:11px;font-size:13.5px;line-height:1.5"><b>Mutual funds:</b> keep them and keep the SIPs on. No exit rule tested beat staying.</div>
    <details style="margin-top:10px" ${LS.get('escOpen', false) ? 'open' : ''} data-esc="1"><summary style="cursor:pointer;color:var(--acc);font-weight:600;font-size:13px">What it did in past crashes</summary>
      <div class="wrap" style="margin-top:8px"><table><thead><tr><th style="text-align:left">Worst fall</th><th>2008</th><th>2018-19</th><th>2020</th><th>2025</th><th>A year</th></tr></thead><tbody>
        <tr><td style="text-align:left">No plan</td><td class="dn">−69%</td><td>−46%</td><td>−41%</td><td>−35%</td><td>22.4%</td></tr><tr><td style="text-align:left"><b>With the plan</b></td><td><b>−31%</b></td><td><b>−40%</b></td><td><b>−14%</b></td><td><b>−22%</b></td><td><b>27.9%</b></td></tr></tbody></table></div>
      <p class="hint">Top 20 NSE shares by price trend, 2005 to 2026, after costs and tax. This is a stand-in, because the full rating cannot be rebuilt for 2008. It is insurance: it lagged in most calm years, and falls of 30% to 40% can still happen. In 2008 many small shares had no buyers, so real selling would have been harder. Acting 5 days late cost about 3 points a year. Information only, not advice.</p></details></div>`;
}
const escapeBanner = () => { const S = escapeNow(); return S.on ? `<div class="card c12" data-goesc="risk" style="cursor:pointer;border-left:5px solid ${S.gold === 1 ? 'var(--dn)' : 'var(--warn)'}"><b>🚪 Escape plan is on: ${S.gold === 1 ? 'all' : 'half'} of your stock money to gold</b><div style="font-size:13px;margin-top:4px">${escapeWhy(S)} <span style="color:var(--acc)">See the plan ›</span></div></div>` : ''; };
document.addEventListener && document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-goesc]'); if (!b) return;
  if (b.dataset.goesc === 'decide') { view = 'my'; book = 'decide'; LS.set('book', book); } else view = 'risk';
  LS.set('view3', view); render(); window.scrollTo(0, 0); });
document.addEventListener && document.addEventListener('toggle', e => { if (e.target.dataset && e.target.dataset.esc) LS.set('escOpen', e.target.open); }, true);
