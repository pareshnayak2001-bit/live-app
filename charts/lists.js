/* Ready-made stock lists. The rules are the same as in the Live market app (index.html there): Screens, My screen, Strong, Multibagger and the rest. */
'use strict';
const Lists = (() => {
  const T = {}, wait = {}, MAX = 200; let all = null;
  const n = v => v == null || v === '' || isNaN(v) ? null : +v, g = (r, k) => n(r[k]), gr = (r, a, b) => g(r, a) ?? g(r, b), has = (r, k) => g(r, k) != null;
  async function get(f) {                // one engine file, read once
    if (T[f]) return T[f]; if (!wait[f]) wait[f] = (async () => { const js = f.endsWith('.json'), r = await fetch(RAW + f, { cache: 'no-cache' }); if (!r.ok) throw new Error(f + ' ' + r.status); return T[f] = js ? await r.json() : rows(await r.text()); })().finally(() => { delete wait[f]; }); return wait[f];
  }
  function rows(t) {                     // CSV with quoted fields
    const out = []; let r = [], f = '', q = false;
    for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; } else if (c === '"') q = true; else if (c === ',') { r.push(f); f = ''; } else if (c === '\n') { r.push(f.replace(/\r$/, '')); out.push(r); r = []; f = ''; } else f += c; }
    if (f || r.length) { r.push(f); out.push(r); } const h = out.shift() || [], s = h.indexOf('symbol'); return out.filter(x => x[s]).map(x => Object.fromEntries(h.map((k, i) => [k, x[i] ?? ''])));
  }
  const R = f => T[f] || [], by = f => { const t = R(f); return t._m || (t._m = new Map(t.map(r => [r.symbol, r]))); };
  const FA = 'fund_app.csv', UB = 'universe_board.csv', GL = 'growth_list.csv', SL = 'strong_list.csv', QS = 'quality_screen.csv', KS = 'quality_score.csv', GU = 'guidance.csv', VD = 'verdicts.csv', PT = 'patterns.csv', SM = 'smart_money/summary.json', AI = ['qwen_view.csv', 'gemini_view.csv', 'nemotron_view.csv'];
  const strength = s => { const b = by(UB).get(s) || {}, v = k => n(b[k]), young = v('vs200') == null && v('vs_list') != null, tv = [v('vs50'), v('vs150') ?? (young ? v('vs_list') : null), young ? v('vs_list') : v('vs200'), young ? v('up_list') : v('up200')], rs = v('rs'), hi = v('off_high'), r30 = v('r30'); return rs == null ? -1 : rs / 99 * 50 + tv.filter(x => x > 0).length * 5 + (hi == null ? 0 : Math.max(0, 1 + Math.min(0, hi) / 30) * 20) + (r30 == null ? 0 : (Math.max(-20, Math.min(30, r30)) + 20) / 5); };
  const pick = (f, test, key, asc) => { let a = R(f).filter(test); if (key) { const k = r => { const v = typeof key === 'string' ? n(r[key]) : key(r); return v == null ? (asc ? 1e12 : -1e12) : v; }; a = a.slice().sort((x, y) => asc ? k(x) - k(y) : k(y) - k(x)); } return a.map(r => r.symbol); };
  const tone = r => (by(GU).get(r.symbol) || {}).tone || '', growQ = r => (r.good_biz === '1' ? 2 : 0) + ({ positive: 2, mixed: 1, cautious: -1 }[tone(r)] || 0) + (r.bullish === '1' ? 1 : 0) + (g(r, 'rs') || 0) / 100;
  function multi(want) {                 // 10 multibagger tests, as in the Live market app
    const F = new Map(), out = []; for (const r of R(GL)) F.set(r.symbol, { ...r }); for (const r of R(FA)) F.set(r.symbol, { ...(F.get(r.symbol) || {}), ...Object.fromEntries(Object.entries(r).filter(([, v]) => v !== '' && v != null)) });
    for (const [s, r] of F) {
      const b = by(UB).get(s) || {}, g0 = k => n(r[k] !== undefined && r[k] !== '' ? r[k] : b[k]), len = (by(KS).get(s) || {}).lender === '1', q = !len ? g0 : k => k === 'de' ? 0 : k === 'cfo_np' ? 1 : k === 'roce' || k === 'roce3' ? (g0('roe') != null ? g0('roe') + 3 : null) : g0(k), z = k => q(k) ?? -99, cr = n(b.cr_day ?? r.cr_day); if (cr != null && cr < 1) continue;
      const size = q('mcap') != null && q('mcap') >= 300 && q('mcap') <= 25000, sales = z('sg3') >= 15 || z('qs_g') >= 20, eps = z('eps_g') >= 25 && z('qp_g') > 0, trend = (q('vs200') ?? -1) > 0, c = [size, sales, eps, z('pg3') >= 20, Math.max(z('roce'), z('roce3')) >= 18, q('de') != null && q('de') <= .5, z('cfo_np') >= .6, (q('prom') ?? 0) >= 35 && (q('prom_chg') ?? 0) > -1, q('pe') > 0 && q('eps_g') > 0 && q('pe') / q('eps_g') <= 2, trend].filter(Boolean).length;
      const st = size && sales && eps && trend && c >= 8 ? 'cand' : size && (sales || eps) && c >= 8 ? 'near' : ''; if (st === want) out.push(s);
    } return out.map(s => [s, strength(s)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  }
  function smart(star) { const cnt = {}, F = by(FA), G = by(GL), B = by(UB); for (const m of (T[SM] || {}).moves || []) if (m.status === 'NEW' || m.status === 'ADD') { const f = F.get(m.symbol) || G.get(m.symbol) || {}, b = B.get(m.symbol) || {}, roce = n(f.roce), de = n(f.de), eps = n(f.eps_g), v2 = n(f.vs200 ?? b.vs200); if (!star || roce != null && roce >= 20 && (de == null || de <= .5) && eps > 0 && v2 > 0) cnt[m.symbol] = (cnt[m.symbol] || 0) + 1; } return Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]); }
  const agree = () => { const c = {}; for (const f of AI) for (const r of R(f)) (c[r.symbol] = c[r.symbol] || []).push(+r.rank); return Object.keys(c).filter(s => c[s].length > 1).sort((a, b) => c[b].length - c[a].length || c[a].reduce((x, y) => x + y) / c[a].length - c[b].reduce((x, y) => x + y) / c[b].length); };
  // [group, id, name, what it holds, files, symbols]
  const F1 = 'Fundamental lists', F2 = 'Ideas', F3 = 'Chart setups', F4 = 'Retired (no edge in tests)';
  const L = [
    [F1, 'qs', 'My quality screen', 'Passes every rule of your own quality screen. Strongest first.', [QS, UB], () => pick(QS, r => r.status === 'PASS', r => strength(r.symbol))],
    [F1, 'qsnear', 'My quality screen, one rule short', 'Misses your quality screen by a single rule.', [QS, UB], () => pick(QS, r => r.status === 'NEAR', r => strength(r.symbol))],
    [F1, 'em', 'Earnings momentum', 'Last quarter: profit up 20%, sales up 15%, profit growth speeding up. RS 70 or more.', [FA], () => pick(FA, r => g(r, 'qp_g') >= 20 && g(r, 'qs_g') >= 15 && (g(r, 'qp_g') >= (g(r, 'qp_prev') ?? 1e9) || g(r, 'qp_g') >= 40) && (g(r, 'rs') ?? 0) >= 70, 'rank', 1)],
    [F1, 'qc', 'Quality compounders', 'Profit up 12% and sales up 10% a year for 5 years, ROE and ROCE 15% or more, low debt.', [FA], () => pick(FA, r => gr(r, 'pg5', 'pg3') >= 12 && gr(r, 'sg5', 'sg3') >= 10 && g(r, 'roe') >= 15 && g(r, 'roce') >= 15 && has(r, 'de') && g(r, 'de') <= .5, 'rank', 1)],
    [F1, 'gem', 'Hidden gems', 'Up to ₹10,000 Cr, ROCE 15%, ROE 12%, P/E up to 35, low debt, profit up 12% a year.', [FA], () => pick(FA, r => has(r, 'mcap') && g(r, 'mcap') <= 10000 && g(r, 'roce') >= 15 && g(r, 'roe') >= 12 && g(r, 'pe') > 0 && g(r, 'pe') <= 35 && has(r, 'de') && g(r, 'de') <= .5 && g(r, 'pg3') >= 12, 'rank', 1)],
    [F1, 'fast', 'Fast growers', 'EPS up 30% in a year and sales up 20% a year for 3 years.', [FA], () => pick(FA, r => g(r, 'eps_g') >= 30 && g(r, 'sg3') >= 20, 'rank', 1)],
    [F1, 'sbull', 'Strong business and strong chart', 'Fundamentals and technicals both 65 or more.', [FA], () => pick(FA, r => g(r, 'fund') >= 65 && g(r, 'tech') >= 65, 'rank', 1)],
    [F1, 'strong', 'Strong shares, all 8 checks', 'Passes all 8 strong-business checks. Best score first.', [SL], () => pick(SL, r => r.status === 'STRONG', 'score')],
    [F1, 'leader', 'Big leaders, L&T type', 'Large, dependable market leaders.', [SL], () => pick(SL, r => r.status === 'LEADER', 'score')],
    [F1, 'under', 'Strong business, weak price', 'Passes the business checks, but the share is lagging.', [SL], () => pick(SL, r => r.status === 'UNDER', 'score')],
    [F1, 'q80', 'Business quality 80 or more', 'Best quality scores first. Says nothing about the price.', [KS], () => pick(KS, r => r.band === 'excellent', r => n(r.score) - (r.prov === '1' ? 1000 : 0))],
    [F1, 'excel', 'Excellent businesses', 'High ROCE, low debt and steady profit growth.', [FA], () => pick(FA, r => r.excel === '1', 'rank', 1)],
    [F1, 'fstrong', 'Fundamentally strong', 'Good returns, low debt, growing profit. Strongest price trend first.', ['quality_app.csv'], () => pick('quality_app.csv', () => true)],
    [F1, 'growth', 'Growth, good business and bullish', 'Fast EPS and sales growth, good business, above the 200-day average.', [GL, GU], () => pick(GL, r => r.good_biz === '1' && r.bullish === '1' && tone(r) !== 'cautious', growQ)],
    [F1, 'guid', 'Growth with positive guidance', 'Growth stocks whose management sounded positive on the last call.', [GL, GU], () => pick(GL, r => tone(r) === 'positive', growQ)],
    [F1, 'cheap', 'Cheap growers', 'Profit up 20% or more while the P/E came down or is low for the growth.', ['cheap_growers.csv'], () => pick('cheap_growers.csv', r => r.status === 'PASS', 'to_base', 1)],
    [F1, 'multi', 'Multibagger ideas', 'Small and mid companies passing 8 or more of 10 tests, in an uptrend.', [FA, GL, UB, KS], () => multi('cand')],
    [F1, 'multinear', 'Multibagger ideas, nearly there', 'Small and mid companies that miss one of the main tests.', [FA, GL, UB, KS], () => multi('near')],
    [F1, 'smart', 'Bought by big investors, good quality', 'Added last quarter by a big investor, ROCE 20% or more, above the 200-day average.', [SM, FA, GL, UB], () => smart(1)],
    [F1, 'smartall', 'Bought by big investors', 'New or added last quarter. Most buyers first.', [SM, FA, GL, UB], () => smart(0)],
    [F1, 'brands', 'Everyday brands', 'Companies behind brands you see every day. Strongest first.', ['everyday_brands.csv', UB], () => pick('everyday_brands.csv', () => true, r => strength(r.symbol))],
    [F1, 'rate', 'Best rated', 'Half fundamentals, half price strength. Best first.', [FA], () => pick(FA, () => true, 'rank', 1)],
    [F2, 'top', 'Top 150', 'The watch list from your evening email.', ['watch150.csv'], () => pick('watch150.csv', () => true, 'rank', 1)],
    [F2, 'buybp', 'Verdict BUY, at a buy point', 'Strong chart, growing business and a buy point now.', [VD], () => pick(VD, r => r.verdict === 'BUY' && /buy point/.test(r.timing), 'score')],
    [F2, 'buy', 'Verdict BUY, all', 'Strong chart and growing business.', [VD], () => pick(VD, r => r.verdict === 'BUY', 'score')],
    [F2, 'imp', 'Improving', 'At least two signs of new strength.', ['improving.csv'], () => pick('improving.csv', r => r.level === 'YES' || r.level === 'STRONG', 'signs')],
    [F2, 'rerate', 'Re-rating after profit growth', 'P/E started to rise after earnings grew, in the last 2 months.', ['rerating.csv'], () => pick('rerating.csv', r => r.status === 'SIGNAL', r => Date.parse(r.signal_date))],
    [F2, 'ai', 'AI picks, 2 or more agree', 'On the weekly list of at least two AI models.', AI, agree],
    [F2, 'aiq', 'AI picks, Qwen', 'Weekly list of 30.', [AI[0]], () => pick(AI[0], () => true, 'rank', 1)],
    [F2, 'aig', 'AI picks, Gemini', 'Weekly list of 30.', [AI[1]], () => pick(AI[1], () => true, 'rank', 1)],
    [F2, 'ain', 'AI picks, Nemotron', 'Weekly list of 30.', [AI[2]], () => pick(AI[2], () => true, 'rank', 1)],
    [F2, 'ipos', 'Strong new listings', 'Recent IPOs that are holding up well.', ['ipo_tracker.csv'], () => pick('ipo_tracker.csv', r => +r.strong === 1, 'gain_pct')],
    [F2, 'ipo', 'All recent IPOs', 'Newest first.', ['ipo_tracker.csv'], () => pick('ipo_tracker.csv', () => true, 'days', 1)],
    [F3, 'tight', 'Tight setups, ready or triggered', 'Leaders resting quietly near the high.', ['tight_setups.csv'], () => pick('tight_setups.csv', r => r.status !== 'FORMING', 'rs')],
    [F3, 'tightf', 'Tight setups, forming', 'Not ready yet.', ['tight_setups.csv'], () => pick('tight_setups.csv', r => r.status === 'FORMING', 'rs')],
    [F3, 'vcp', 'VCP trend template', 'Above rising averages, near the high, volume drying up. RS 60 or more.', [FA], () => pick(FA, r => g(r, 'vs50') > 0 && g(r, 'vs150') > 0 && g(r, 'vs200') > 0 && g(r, 'up200') > 0 && g(r, 'off_high') >= -30 && g(r, 'from_low') >= 25 && (g(r, 'rs') ?? 0) >= 60 && has(r, 'dry') && g(r, 'dry') <= 1, 'rank', 1)],
    [F3, 'darvas', 'Darvas breakout', 'Within 10% of the high, 80% above the low, ROCE 12% or more, debt below equity.', [FA], () => pick(FA, r => g(r, 'off_high') >= -10 && g(r, 'from_low') >= 80 && g(r, 'roce') >= 12 && (g(r, 'de') ?? 9) < 1, 'rank', 1)],
    [F3, 'rs80', 'RS 80 or more', 'Stronger than 80% of stocks over the past year.', [UB], () => pick(UB, r => n(r.rs) >= 80, 'rs')],
    [F3, 'high', 'New 52-week highs', 'Made a new high on the last trading day.', [UB], () => pick(UB, r => r.h52 === '1', 'rs')],
    [F3, 'pat2', 'Two or more setups', 'On several chart setups at once.', [PT], () => pick(PT, r => +r.hits >= 2, 'hits')],
    ...[['VCP setup', 'Shrinking pullbacks in an uptrend, near the high.'], ['Volume breakout', 'Closed above its 60-day high on strong volume.'], ['Resistance breakout', 'Cleared a ceiling it had hit 3 or more times.'], ['RS high before price', 'Beating the market before its own new high.'], ['Flag / pennant', 'A fast run, then a short quiet rest.'], ['Cup & handle', 'A rounded base with a short handle.'], ['Flat base', '25 quiet days after a big run.'], ['3 weeks tight', 'Three weekly closes within 1.5%.'], ['Near resistance', 'Just under a ceiling it has hit 3 or more times.'], ['IPO setup', 'Listed within a year, near its high.'], ['Squeeze', 'Very small daily moves near the high.'], ['Accumulation', 'More volume on up days than down days.'], ['Highest volume', 'Biggest volume day of the year or quarter.']].map(([p, d]) => [F3, 'p:' + p, p, d, [PT], () => pick(PT, r => r.pattern === p)]),
    [F4, 'epspe', 'EPS up, P/E down', 'In the backtest it did no better than other stocks.', ['eps_pe.csv'], () => pick('eps_pe.csv', r => r.status === 'PASS' && n(r.vs200) > 0, 'rs')],
    [F4, 'nitin', 'Nitin 9 setups', 'The tuned version lost money in the final test.', ['nitin_setups.csv'], () => pick('nitin_setups.csv', () => true, 'rs')],
    ...['Weekly inside bar', 'NR7 / inside', 'Volume surge', 'Gap-up', 'Gap filling', 'Shakeout 200 EMA'].map(p => [F4, 'p:' + p, p, 'No better than other stocks in the backtest.', [PT], () => pick(PT, r => r.pattern === p)]),
  ].map(([grp, id, name, note, files, fn]) => ({ grp, id: 'l:' + id, name, note, files, fn }));
  const themes = () => (((T['themes.json'] || {}).groups) || []).filter(x => x.verdict === 'Improving').map(x => ({ grp: 'Improving themes', id: 'th:' + x.g, name: x.g, note: 'Strongest stocks of an industry group that is climbing.', files: ['themes.json'], fn: () => x.stocks.map(y => y.s) }));
  const find = id => L.find(x => x.id === id) || themes().find(x => x.id === id); let memo = {}, at = Date.now();
  const ready = x => x.files.every(f => T[f]), syms = x => ready(x) ? memo[x.id] || (memo[x.id] = [...new Set(x.fn().filter(Boolean))]) : null;
  return {
    get, themesIn: () => !!T['themes.json'], old: () => Date.now() - at > 3 * 3600e3, clear() { for (const k in T) delete T[k]; memo = {}; all = null; at = Date.now(); },
    MAX, OLD: { 'csv:watch150': 'l:top', 'csv:tight_setups': 'l:tight', 'csv:patterns': 'l:pat2' }, is: id => /^(l|th):/.test(id),
    defs: () => [...L.filter(x => x.grp !== F4), ...themes(), ...L.filter(x => x.grp === F4)], find, strength,
    symbols: id => { const x = find(id); return x ? (syms(x) || []).slice(0, MAX) : []; }, total: x => { const s = syms(x); return s && s.length; }, loaded: id => { const x = find(id); return !!x && ready(x); },
    async need(id) { const x = find(id); await Promise.all(x ? x.files.map(get) : id.startsWith('th:') ? [get('themes.json')] : []); },
    fund: id => { const x = find(id); return !!x && x.grp === F1; },
    facts: s => { const r = by(FA).get(s) || by(GL).get(s); if (!r) return ''; const o = [], pe = n(r.pe), c = n(r.roce), e = n(r.eps_g); if (pe > 0) o.push('P/E ' + pe.toFixed(0)); if (c != null) o.push(`ROCE ${c.toFixed(0)}%`); if (e != null) o.push('EPS ' + pct(e, 0)); return o.join(', '); },
    all: () => all || (all = Promise.allSettled([...new Set(L.flatMap(x => x.files)), 'themes.json'].map(get)).then(r => { if (r.some(x => x.status === 'rejected')) all = null; })),
  };
})();
