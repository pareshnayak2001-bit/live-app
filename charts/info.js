/* Key information and the ready-made checklist for the stock on screen. Numbers come from the evening engine files; the price is live. */
'use strict';
const Info = (() => {
  const FILES = { F: 'fund_app', B: 'universe_board', W: 'weekly_st', G: 'badges', K: 'quality_score', V: 'verdicts', U: 'guidance', L: 'pledge' };
  const T = {}, M = { sig: null }; let state = 'new', bad = [];
  function parse(t) {                    // CSV with quoted fields
    const out = []; let r = [], f = '', q = false;
    for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; } else if (c === '"') q = true; else if (c === ',') { r.push(f); f = ''; } else if (c === '\n') { r.push(f.replace(/\r$/, '')); out.push(r); r = []; f = ''; } else f += c; }
    if (f || r.length) { r.push(f); out.push(r); } const h = out.shift() || [], m = new Map(), s = h.indexOf('symbol'); for (const x of out) if (x[s]) m.set(x[s], Object.fromEntries(h.map((k, i) => [k, x[i] ?? '']))); return m;
  }
  async function load() {
    if (state === 'loading') return; state = 'loading'; bad = [];
    await Promise.all([...Object.entries(FILES).filter(([k]) => !T[k]).map(async ([k, f]) => { try { const r = await fetch(RAW + f + '.csv', { cache: 'no-cache' }); if (!r.ok) throw 0; T[k] = parse(await r.text()); } catch (e) { bad.push(f); } }), getJson('market_signal.json').then(j => M.sig = j).catch(() => bad.push('market_signal'))]);
    state = bad.length ? 'part' : 'ok'; paintInfo();
  }
  const n = v => v == null || v === '' || isNaN(v) ? null : +v, one = x => x.toLocaleString('en-IN', { maximumFractionDigits: Math.abs(x) < 10 ? 1 : 0 }), day = d => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '';
  const cr = v => v >= 1e5 ? `₹${(v / 1e5).toFixed(2)} lakh Cr` : `₹${f0(v)} Cr`, sg = (v, d = 0) => `<span class="${cls(v)}">${pct(v, d)}</span>`;
  const med = memoPe();
  function memoPe() { let m; return ind => { if (!T.F) return null; if (!m) { m = {}; for (const r of T.F.values()) if (n(r.pe) > 0 && r.ind) (m[r.ind] = m[r.ind] || []).push(+r.pe); } const a = m[ind]; if (!a || a.length < 5) return null; a.sort((x, y) => x - y); return a.length % 2 ? a[a.length >> 1] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2; }; }
  // one set of facts, used by both tabs. px = latest price, d = daily candles when the chart has them
  function facts(s, px, d) {
    const g = k => (T[k] && T[k].get(s)) || {}, F = g('F'), B = g('B'), W = g('W'), G = g('G'), K = g('K'), V = g('V'), U = g('U'), L = g('L'), c = n(B.close) && n(B.close) * splitF(s, B.date), avg = k => c && n(B[k]) != null ? c / (1 + B[k] / 100) : null, sma = m => d.length >= m ? d.slice(-m).reduce((a, x) => a + x.close, 0) / m : null;
    const m50 = avg('vs50') || sma(50), m200 = avg('vs200') || sma(200), y = d.slice(-252), hi = Math.max(c && n(B.off_high) != null ? c / (1 + B.off_high / 100) : 0, y.length > 20 ? Math.max(...y.map(x => x.high)) : 0, px || 0), st = n(W.st_level) && n(W.st_level) * splitF(s, W.date);
    const q = h => (h || '').split(';').filter(Boolean).map(x => { const i = x.lastIndexOf(':'); return [x.slice(0, i), n(x.slice(i + 1))]; }).filter(x => x[1] != null);
    return { F, B, W, G, K, V, U, L, px, vs50: px && m50 ? 100 * (px / m50 - 1) : null, vs200: px && m200 ? 100 * (px / m200 - 1) : null, up200: n(B.up200) ?? (d.length > 220 ? 100 * (sma(200) / (d.slice(-220, -20).reduce((a, x) => a + x.close, 0) / 200) - 1) : null), off: px && (c || y.length > 20) ? 100 * (px / hi - 1) : null, hi, lo: y.length > 200 ? Math.min(...y.map(x => x.low)) : null, st, stGap: st && px ? 100 * (st / px - 1) : null, stUp: W.st_up === '1' ? true : W.st_up === '0' ? false : null, rs: n(B.rs) ?? n(F.rs), crDay: n(B.cr_day), lender: K.lender === '1', noProm: /no promoter/.test(K.checks || ''), news: (/bad filing: ([^·]*)/.exec(V.why || '') || [])[1] || '', qs: q(F.qs_hist), qp: q(F.qp_hist), date: B.date || V.date || G.date || '' };
  }
  const resDays = G => { const m = /results (\d+) (\w+)/.exec(G.results || ''); if (!m) return null; const t = ist().date, y = +t.slice(0, 4); let x = Date.parse(`${m[1]} ${m[2]} ${y} UTC`); if (x < Date.parse(t) - 60 * 864e5) x = Date.parse(`${m[1]} ${m[2]} ${y + 1} UTC`); return Math.round((x - Date.parse(t)) / 864e5); };
  // [group, what to check, (facts) => [1 pass / .5 partly / 0 fail / null no data, detail, true when it does not apply]]
  const hiB = (v, a, b) => v == null ? null : v >= a ? 1 : v >= b ? .5 : 0, loB = (v, a, b) => v == null ? null : v <= a ? 1 : v <= b ? .5 : 0, P = (v, d = 0) => v == null ? '' : pct(v, d);
  const LIST = [
    ['Market', 'Market is healthy', () => { const v = n(((M.sig || {}).numbers || {})['above_200dma_%']) ?? n((((D || {}).mood || {}).n || {})['above_200dma_%']); return [hiB(v, 40, 25), v == null ? '' : `${v.toFixed(0)}% above 200-day`]; }, '40% or more of all stocks are above their 200-day average. MID 10 uses the same line.'],
    ['Trend', 'Above 50 and 200-day average', f => [f.vs50 == null || f.vs200 == null ? null : ((f.vs50 > 0) + (f.vs200 > 0)) / 2, f.vs200 == null ? '' : `${P(f.vs50)}, ${P(f.vs200)}`], 'Partly when it is above only one of them.'],
    ['Trend', '200-day average is rising', f => [f.up200 == null ? null : f.up200 > 0 ? 1 : 0, f.up200 == null ? '' : `${P(f.up200, 1)} in a month`], 'Compared with about a month ago.'],
    ['Trend', 'Weekly SuperTrend is up', f => [f.stUp == null ? null : !f.stUp ? 0 : f.px && f.px < f.st ? .5 : 1, f.stUp == null ? '' : !f.stUp ? 'down' : f.px && f.px < f.st ? 'now under its line' : 'up'], 'The exit rule of MID 10 and GROWTH 10. Partly when today’s price is under the line and the week has not closed.'],
    ['Trend', 'Near its 52-week high', f => [hiB(f.off, -15, -25), f.off == null ? '' : f.off > -.05 ? 'at the high' : `${P(f.off)} from high`], 'Within 15%. Partly within 25%.'],
    ['Trend', 'Stronger than most stocks', f => [hiB(f.rs, 80, 60), f.rs == null ? '' : `RS ${f.rs.toFixed(0)} of 99`], 'RS rating 80 or more. Partly from 60.'],
    ['Business', 'Sales growing', f => [hiB(n(f.F.qs_g), 15, 8), n(f.F.qs_g) == null ? '' : `${P(n(f.F.qs_g))} last quarter`], '15% or more over the same quarter last year. Partly from 8%.'],
    ['Business', 'Profit growing', f => [hiB(n(f.F.qp_g), 20, 10), n(f.F.qp_g) == null ? '' : `${P(n(f.F.qp_g))} last quarter`], '20% or more over the same quarter last year. Partly from 10%.'],
    ['Business', 'Full-year EPS growing', f => [hiB(n(f.F.eps_g), 20, 10), n(f.F.eps_g) == null ? '' : `${P(n(f.F.eps_g))} in 12 months`], '20% or more. Partly from 10%.'],
    ['Business', 'Good return on capital', f => { const v = n(f.lender ? f.F.roe : f.F.roce); return [f.lender ? hiB(v, 15, 12) : hiB(v, 18, 12), v == null ? '' : `${f.lender ? 'ROE' : 'ROCE'} ${v.toFixed(0)}%`]; }, 'ROCE 18% or more, partly from 12%. For banks and lenders, ROE 15%.'],
    ['Business', 'Low debt', f => f.lender ? [null, 'not used for lenders', true] : [loB(n(f.F.de), .5, 1), n(f.F.de) == null ? '' : `${(+f.F.de).toFixed(2)} × equity`], 'Debt up to half of equity. Partly up to equal.'],
    ['Business', 'Good business quality', f => [hiB(n(f.K.score), 70, 55), n(f.K.score) == null ? '' : `${f.K.score} of 100${f.K.prov === '1' ? ', early' : ''}`], 'The quality score from the Live market app, 70 or more. Partly from 55.'],
    ['Safety', 'No bad news in filings', f => [f.V.symbol ? f.news ? 0 : 1 : null, f.V.symbol ? f.news ? 'read it in Key info' : 'none found' : ''], 'Recent NSE filings, read by AI each evening. It can miss things, so check the news before a big buy.'],
    ['Safety', 'Promoters are not selling', f => { const v = n(f.F.prom_chg); return f.noProm ? [null, 'has no promoter', true] : [hiB(v, -.2, -.99), v == null ? '' : `${Math.abs(v) < .05 ? 'no change' : (v > 0 ? '+' : '−') + Math.abs(v).toFixed(1) + ' pts'}`]; }, 'Change in promoter holding last quarter. A fall of 1 point or more fails, as in MID 10. New shares can also lower it.'],
    ['Safety', 'Little or no pledge', f => { const v = n(f.L.pledge); return f.noProm ? [null, 'has no promoter', true] : [loB(v, 5, 20), v == null ? '' : `${v.toFixed(0)}% pledged`]; }, 'Up to 5% of promoter shares pledged. Partly up to 20%.'],
    ['Safety', 'Easy to buy and sell', f => [hiB(f.crDay, 10, 5), f.crDay == null ? '' : `₹${one(f.crDay)} Cr a day`], 'Trades ₹10 Cr or more a day. Partly from ₹5 Cr.'],
    ['Safety', 'Not on the exchange watch list', f => [f.G.symbol ? f.G.asm ? 0 : 1 : null, f.G.symbol ? f.G.asm || 'clear' : ''], 'NSE extra surveillance (ASM).'],
    ['Safety', 'No results in the next 7 days', f => { const r = f.G.symbol ? resDays(f.G) : null; return [!f.G.symbol ? null : r != null && r >= 0 && r <= 7 ? 0 : 1, !f.G.symbol ? '' : r != null && r >= 0 ? f.G.results.replace('results ', 'due ') : 'no date announced']; }, 'Prices can jump either way on results day.'],
    ['Plan', 'Exit line is not too far', f => [f.stGap == null || !f.stUp ? null : loB(-f.stGap, 20, 30), f.stGap == null || !f.stUp ? '' : `${f2(f.st)}, ${P(f.stGap)}`], 'The weekly SuperTrend line within 20% of the price. Partly within 30%. The further it is, the smaller the position should be.'],
  ];
  const run = f => LIST.map(([g, t, fn, why]) => { const [v, d, na] = fn(f); return { g, t, v, d, na, why }; });
  const score = L => ({ ok: L.filter(x => x.v === 1).length, half: L.filter(x => x.v === .5).length, no: L.filter(x => x.v === 0).length, nd: L.filter(x => x.v == null && !x.na).length, of: L.filter(x => !x.na).length });
  const isStock = s => !IDX[s] && (!T.F || ['F', 'B', 'G'].some(k => T[k] && T[k].has(s)));
  function bars(t, a, g) {
    if (a.length < 2) return ''; const mx = Math.max(...a.map(x => Math.abs(x[1]))) || 1, l = a[a.length - 1];
    return `<div class="qb"><div><b>${t}</b><span>₹${f0(l[1])} Cr${g != null ? ' ' + sg(g) : ''}</span></div><div class="qbs">${a.map(([q, v]) => `<i class="${v < 0 ? 'neg' : ''}" style="height:${Math.max(4, 100 * Math.abs(v) / mx)}%" title="${esc(q)}: ₹${f0(v)} Cr"></i>`).join('')}</div><div class="qbl"><span>${esc(a[0][0])}</span><span>${esc(l[0])}</span></div></div>`;
  }
  function key(f, mine) {
    const { F, G, K, V, U, L } = f, row = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '', p1 = (k, d = 0) => n(F[k]) == null ? '' : `${(+F[k]).toFixed(d)}%`, own = k => n(F[k]) == null ? '' : `${(+F[k]).toFixed(1)}%${n(F[k + '_chg']) != null ? ` <span class="${cls(n(F[k + '_chg']))}">${(F[k + '_chg'] > 0 ? '+' : F[k + '_chg'] < 0 ? '−' : '') + Math.abs(F[k + '_chg']).toFixed(1)}</span>` : ''}`, pe = n(F.pe), m = pe > 0 ? med(F.ind) : null, flags = [G.results, G.asm && G.asm + ' watch list', G.band, G.sast, G.insider, G.deal].filter(Boolean);
    const v = V.verdict ? { BUY: ['up', 'Buy zone'], WATCH: ['warn', 'Watch'], AVOID: ['dn', 'Avoid'] }[V.verdict] || ['mute', V.verdict] : null; if (v && V.held && V.verdict === 'AVOID') { v[0] = 'warn'; v[1] = f.news ? 'Hold, check news' : 'Hold, check exit'; }
    return `${mine}${F.symbol ? '' : `<p>${T.F ? 'No company numbers for this one. The evening run covers about 970 shares.' : ''}</p>`}
      ${v ? `<h4><span>Engine view</span><span class="${v[0]}">${esc(v[1])}</span></h4>${V.verdict === 'AVOID' && V.why ? `<p class="ink">${esc(V.why[0].toUpperCase() + V.why.slice(1))}</p>` : ''}${V.timing ? `<p>${esc(V.timing[0].toUpperCase() + V.timing.slice(1))}</p>` : ''}${V.missing ? `<p>Missing: ${esc(V.missing)}</p>` : ''}` : ''}
      ${f.qs.length > 1 ? `<h4><span>Last ${f.qs.length} quarters</span></h4><div class="qbg">${bars('Sales', f.qs, n(F.qs_g))}${bars('Profit', f.qp, n(F.qp_g))}</div>` : ''}
      ${F.symbol ? `<h4><span>Business</span><span class="mute">${esc(F.ind)}</span></h4><dl>${row('Market value', n(F.mcap) ? cr(+F.mcap) : '')}${row('P/E', pe > 0 ? pe.toFixed(0) + (m ? ` <span class="mute">industry ${m.toFixed(0)}</span>` : '') : '')}${f.lender ? row('ROE', p1('roe')) : row('ROCE', p1('roce')) + row('Debt to equity', n(F.de) == null ? '' : (+F.de).toFixed(2))}${row('Sales growth, 3 years', n(F.sg3) == null ? '' : `${sg(+F.sg3)} a year`)}${row('Profit growth, 3 years', n(F.pg3) == null ? '' : `${sg(+F.pg3)} a year`)}${row('Quality score', n(K.score) == null ? '' : `${K.score} of 100, ${esc(K.band)}`)}</dl>` : ''}
      ${F.symbol ? `<h4><span>Who owns it</span><span class="mute">change last quarter</span></h4><dl>${row('Promoters', own('prom'))}${row('Foreign funds', own('fii'))}${row('Indian funds', own('dii'))}${row('Pledged', n(L.pledge) == null ? '' : (+L.pledge).toFixed(0) + '%')}</dl>` : ''}
      <h4><span>Price</span></h4><dl>${row('52-week high', f.off == null ? '' : `${f2(f.hi)} <span class="mute">${f.off > -.05 ? 'at the high' : pct(f.off, 0)}</span>`)}${row('52-week low', f.lo == null ? '' : f2(f.lo))}${row('vs 50-day average', f.vs50 == null ? '' : sg(f.vs50, 1))}${row('vs 200-day average', f.vs200 == null ? '' : sg(f.vs200, 1))}${row('Weekly exit line', f.st ? `${f2(f.st)} <span class="${f.stUp ? 'up' : 'dn'}">${f.stUp ? 'up' : 'down'}</span>` : '')}${row('RS rating', f.rs == null ? '' : `${f.rs.toFixed(0)} of 99`)}${row('Traded a day', f.crDay == null ? '' : `₹${one(f.crDay)} Cr`)}</dl>
      ${flags.length ? `<h4><span>Watch out for</span></h4><p class="ink">${flags.map(esc).join('<br>')}</p>` : ''}
      ${U.outlook ? `<h4><span>Management says</span><span class="mute">${esc(U.call)}</span></h4><p>${esc(U.outlook)}</p>` : ''}
      ${F.about ? `<h4><span>What it does</span></h4><p>${esc(F.about)}</p>` : ''}${f.date ? `<p class="asof">Company numbers from the ${day(f.date)} evening run. Price is the latest.</p>` : ''}`;
  }
  function check(f, L) {
    const c = score(L); let g = ''; const ic = x => x.na ? ['na', '–', 'does not apply'] : x.v === 1 ? ['up', '✓', 'pass'] : x.v === .5 ? ['warn', '½', 'partly'] : x.v === 0 ? ['dn', '✕', 'fail'] : ['mute', '?', 'no data'];
    return `<div class="cks"><b>${c.ok} of ${c.of} pass</b><span class="mute">${[c.half && c.half + ' partly', c.no && c.no + ' fail', c.nd && c.nd + ' no data'].filter(Boolean).join(', ')}</span></div><div class="ckb">${['ok', 'half', 'no', 'nd'].map(k => c[k] ? `<i class="${k}" style="flex:${c[k]}"></i>` : '').join('')}</div>
      ${L.map((x, i) => { const [k, m, w] = ic(x), h = x.g !== g ? `<h4><span>${g = x.g}</span></h4>` : ''; return `${h}<button class="ck" data-ck="${i}" aria-expanded="${open === i}"><i class="${k}" role="img" aria-label="${w}">${m}</i><span>${x.t}</span><em>${esc(x.d || 'no data')}</em></button>${open === i ? `<p class="ckw">${esc(x.why)}</p>` : ''}`; }).join('')}
      <p class="asof">Tap a line to see its pass mark. ${f.date ? `Filled from the ${day(f.date)} evening run and the latest price. ` : ''}These are common rules of thumb and were not backtested. MID 10 and GROWTH 10 follow their own rules.</p>`;
  }
  let open = -1;
  return { load, parse, facts, run, score, key, check, isStock, tap: i => { open = open === i ? -1 : i; }, reset: () => { open = -1; }, get state() { return state; }, get bad() { return bad; } };
})();
