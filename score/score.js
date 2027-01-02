/* 🎯 Rule score (v13.0, 30 Dec 2026, PARESH: "My emotions not attached?" → "yes" to a rule-following score).
   How many buy, sell and exit signals of the real-money books you followed on time, and what skipping the others cost or saved.
   Everything is worked out on this device from your own trades; nothing is sent anywhere. */
const RS_DAYS = 3, RS_OWN = '2026-12-18';          // on time = within 3 trading days. Own stocks: judged from the day the app first showed their SELL signals
const wdays = (a, b) => { let n = 0; const s = a <= b ? 1 : -1, d = new Date((s > 0 ? a : b) + 'T00:00:00Z'), e = s > 0 ? b : a; while (d.toISOString().slice(0, 10) < e) { d.setUTCDate(d.getUTCDate() + 1); if (d.getUTCDay() % 6) n++; } return s * n; };
/* sigs [{d, sym, side:'B'|'S', px, book, amt, own}] and trades [{date, sym, side, qty, price}] in today's shares and prices; now(sym) = price today; inBook(sym) = a real book still holds it */
function ruleScore(sigs, trades, { today, from, now, inBook }) {
  const T = trades.filter(t => t.date && t.price > 0).map(t => ({ ...t, side: t.side === 'S' ? 'S' : 'B' })), out = [], held = (s, d, eq) => T.filter(t => t.sym === s && (t.date < d || (eq && t.date === d))).reduce((a, t) => a + (t.side === 'S' ? -t.qty : t.qty), 0);
  for (const g of sigs.filter(g => g.d >= from && g.px > 0).sort((a, b) => a.d.localeCompare(b.d))) {
    const near = T.filter(t => t.sym === g.sym && t.side === g.side).map(t => ({ t, k: wdays(g.d, t.date) })), hit = near.filter(x => x.k >= -2 && x.k <= RS_DAYS).sort((a, b) => Math.abs(a.k) - Math.abs(b.k))[0], early = T.filter(t => t.sym === g.sym && wdays(g.d, t.date) < -2);
    const o = { ...g, st: '', rs: 0, on: null }; out.push(o);
    if (hit) { o.st = 'ok'; o.on = hit.t.date; continue; }
    const has = early.reduce((a, t) => a + (t.side === 'S' ? -t.qty : t.qty), 0);
    if (g.side === 'B' ? has > 1e-6 : has <= 1e-6) { o.st = 'na'; continue; }          // already owned it / nothing to sell
    if (g.side === 'S' && !g.own && inBook(g.sym)) { o.st = 'na'; continue; }           // another real book still holds it
    if (wdays(g.d, today) <= RS_DAYS) { o.st = 'open'; continue; }
    const stop = sigs.filter(x => x.sym === g.sym && x.side !== g.side && x.d > g.d).sort((a, b) => a.d.localeCompare(b.d))[0];
    const late = near.filter(x => x.k > RS_DAYS && (!stop || x.t.date < stop.d)).sort((a, b) => a.k - b.k)[0], end = g.side === 'B' && stop ? stop.px : now(g.sym);
    if (late) { o.st = 'late'; o.on = late.t.date; if (g.side === 'B') o.rs = (g.px - late.t.price) * late.t.qty; else o.rs = (late.t.price - g.px) * Math.min(late.t.qty, has); continue; }
    o.st = 'miss'; if (!(end > 0)) { o.rs = null; continue; }
    o.rs = g.side === 'B' ? (g.amt ? -g.amt * (end / g.px - 1) : null) : (end - g.px) * has;    // + = skipping it left you better off
  }
  const c = k => out.filter(o => o.st === k).length, n = c('ok') + c('late') + c('miss'), sum = f => out.filter(o => o.rs != null && f(o)).reduce((a, o) => a + o.rs, 0);
  return { out, n, ok: c('ok'), late: c('late'), miss: c('miss'), open: c('open'), pct: n ? Math.round(100 * c('ok') / n) : null, rs: sum(o => o.st === 'late' || o.st === 'miss') };
}
function downRuns(days, up, today, done) {        // days ISO, up[i] = weekly SuperTrend of that day's week → [[first week-end the trend was down, first week-end it was up again | null, day index]]
  const wk = [], key = d => { const x = new Date(d + 'T00:00:00Z'); return new Date(x - ((x.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10); };
  days.forEach((d, i) => { const k = key(d); if (!wk.length || wk[wk.length - 1].k !== k) wk.push({ k, i }); else wk[wk.length - 1].i = i; });
  if (wk.length && !done && wk[wk.length - 1].k === key(today)) wk.pop();                // the running week counts only after Friday's close
  const R = []; let on = null; for (const w of wk) { const u = up[w.i]; if (u === false && !on) { on = [days[w.i], null, w.i]; R.push(on); } else if (u === true && on) { on[1] = days[w.i]; on = null; } }
  return R;
}
if (typeof module !== 'undefined') module.exports = { ruleScore, downRuns, wdays };

const RS_PEND = new Set();
function scoreNow() {
  const from = LS.get('scoreFrom', '2026-12-01'), trades = TRA('real'), t = ist(), real = ports().filter(p => ['mid10', 'mid10b', 'growth10'].includes(p.id)), B2 = real.some(p => p.id === 'mid10b'), cap = num(LS.get('realCap', '')) || 0, sigs = [];
  const buys = trades.filter(x => x.side !== 'S' && x.date >= from).map(x => x.qty * x.price).sort((a, b) => a - b), med = buys.length ? buys[buys.length >> 1] : 0;
  for (const p of real) for (const [d, sym, side, px] of p.sigs || p.fills || []) if (sym !== 'GOLDBEES') sigs.push({ d, sym, side: side === 'B' ? 'B' : 'S', exit: side === 'X', px: px * splitF(sym, d), book: p.title, amt: cap ? cap * (p.id === 'growth10' ? .5 : B2 ? .25 : .5) / 10 : med });
  const inBook = s => real.some(p => p.rows.some(r => r.sym === s)), sys = new Set(sigs.map(g => g.sym)), H = myHoldings(true, 'real').map(h => h.sym), own = [...new Set([...H, ...trades.filter(x => x.side === 'S' && x.date >= RS_OWN).map(x => x.sym)])].filter(s => !sys.has(s) && !inBook(s) && s !== 'GOLDBEES' && bucketOfSym(s) === 'stocks');
  const need = own.map(keyOf).filter(k => k && !CC[k + '|daily'] && !RS_PEND.has(k));
  if (need.length && up()) { need.forEach(k => RS_PEND.add(k)); Promise.all(need.map(k => candles(k, 'daily'))).catch(() => {}).finally(() => { need.forEach(k => RS_PEND.delete(k)); if (view === 'my' && book === 'score') render(); }); }
  let blind = 0; const start = from > RS_OWN ? from : RS_OWN;
  for (const s of own) {
    const cc = CC[keyOf(s) + '|daily'], c = cc && cc.c; if (!c || c.length < 80) { blind++; continue; }
    const days = c.map(x => new Date(tms(x[0]) + 5.5 * 3600e3).toISOString().slice(0, 10)), st = weeklySuperTrend(c).map(x => x ? x[1] : null);
    for (const [a, z] of downRuns(days, st, t.date, t.day === 5 && t.min >= 930 || t.day % 6 === 0)) { if (z && z <= start) continue; const d = a > start ? a : start; let i = days.length - 1; while (i > 0 && days[i] > d) i--; sigs.push({ d, sym: s, side: 'S', exit: true, own: 1, px: c[i][4], book: 'Own stock' }); }
  }
  const u = universe(); return { ...ruleScore(sigs, trades, { today: t.date, from, inBook, now: s => price(s, u.get(s)).lv }), from, blind, nTr: trades.length, cap, med };
}
function renderScore() {
  const el = $('v-my'), RP = vsysHtml(), S = scoreNow(), col = S.pct == null ? 'var(--mute)' : S.pct >= 80 ? 'var(--up)' : S.pct >= 50 ? 'var(--warn)' : 'var(--dn)', cost = -S.rs;
  const L = { ok: ['On time', 'p-hold'], late: ['Late', 'p-watch'], miss: ['Skipped', 'p-below'], open: ['Still open', 'p-blue'] }, shown = S.out.filter(o => L[o.st]).sort((a, b) => ({ open: 0, miss: 1, late: 2, ok: 3 })[a.st] - ({ open: 0, miss: 1, late: 2, ok: 3 })[b.st] || b.d.localeCompare(a.d));
  const head = !S.nTr ? 'Import your Zerodha trades to get a score.' : S.n ? `You followed ${S.ok} of ${S.n} signals on time.` : 'No signal to judge yet.';
  const by = side => { const X = S.out.filter(o => o.side === side && ['ok', 'late', 'miss'].includes(o.st)); return X.length ? `${X.filter(o => o.st === 'ok').length} of ${X.length}` : '–'; };
  el.innerHTML = `${mySeg('score')}<div class="grid">${RP.h}<div class="card c12"><h3>🎯 Rule score <span class="r mute">worked out on this device only</span></h3>
    <div style="font-size:21px;font-weight:750;line-height:1.3">${head}</div>
    ${S.nTr && S.n ? `<p style="margin:6px 0 0;font-size:15px">${Math.abs(cost) < 1 ? 'Being late or skipping has cost nothing so far.' : cost > 0 ? `Being late or skipping has cost you about <b class="dn">₹${f0(cost)}</b>.` : `Being late or skipping has saved you about <b class="up">₹${f0(-cost)}</b> so far. That is luck, not a reason to skip: over 26 years the rules came out ahead.`}</p>
    <div style="height:10px;border-radius:5px;background:var(--chip);margin:14px 0 4px;overflow:hidden"><div style="height:100%;width:${S.pct}%;background:${col}"></div></div>
    <div class="kv" style="margin-top:10px"><div><div class="k">Score</div><div class="v" style="color:${col}">${S.pct}%</div><div class="s mute">aim for 100%</div></div><div><div class="k">Buys on time</div><div class="v">${by('B')}</div></div><div><div class="k">Sells and exits on time</div><div class="v">${by('S')}</div></div><div><div class="k">Late / skipped</div><div class="v">${S.late} / ${S.miss}</div></div></div>` : ''}
    ${S.nTr ? '' : `<div style="margin-top:12px">${zBtns()}</div>`}
    <div style="display:flex;gap:8px;align-items:center;margin-top:14px;flex-wrap:wrap"><label for="scfrom">Count from</label><input class="f" id="scfrom" type="date" value="${S.from}" style="width:160px;margin:0"></div></div>
  ${shown.length && S.nTr ? `<div class="card c12"><h3>Every late, skipped and on-time trade <span class="r mute">${S.open ? `${S.open} still open: act now` : ''}</span></h3><div class="wrap"><table><thead><tr><th style="text-align:left">Stock</th><th>Signal</th><th>You</th><th>Effect</th><th class="hide-s">Rule's price</th></tr></thead><tbody>
    ${shown.map(o => `<tr data-s="${esc(o.sym)}"><td style="text-align:left"><span class="symb">${esc(o.sym)}</span><small>${esc(o.book)}</small></td><td><b class="${o.side === 'S' ? 'dn' : 'up'}">${o.side === 'S' ? 'SELL' : 'BUY'}</b><small>${dShort(o.d)}</small></td><td><span class="pill ${L[o.st][1]}">${L[o.st][0]}</span>${o.on ? `<small class="mute">${dShort(o.on)}</small>` : ''}</td><td>${o.st === 'late' || o.st === 'miss' ? (o.rs == null ? '–' : rs(o.rs)) : '–'}</td><td class="hide-s">${f2(o.px)}</td></tr>`).join('')}</tbody></table></div></div>` : ''}
  <div class="card c12"><h3>How it is counted</h3><ul style="margin:0;padding-left:18px;line-height:1.6;font-size:13.5px">
    <li>Signals are the buys, sells and exits of MID 10 (both halves) and GROWTH 10, plus the weekly trend exit on your own stocks from ${dShort(RS_OWN)}.</li>
    <li>On time means within ${RS_DAYS} trading days. A buy you already owned, or a sell of something you never had, is not counted.</li>
    <li>Effect: red is what being late or skipping cost you, green is what it saved. A skipped buy is measured at ${S.cap ? 'the size your stock money gives each stock' : S.med ? 'your usual buy size (type your stock money in 🔁 Rebalance for the exact size)' : 'no size yet: type your stock money in 🔁 Rebalance'}, up to today or the day the book sold it. Tax and charges are left out.</li>
    ${S.blind ? `<li>${S.blind} of your own stocks are not judged yet because their charts have not loaded${up() ? '' : ' (add your Upstox token)'}.</li>` : ''}<li>The weekly gold buy is not part of the score.</li></ul></div></div>`;
  bindSeg(el); el.querySelectorAll('[data-rpm]').forEach(b => b.onclick = () => { rpMon = b.dataset.rpm; render(); }); $('scfrom').onchange = e => { if (e.target.value) { LS.set('scoreFrom', e.target.value); e.target.blur(); render(); } };
}
