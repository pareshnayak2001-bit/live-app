/* Smart Edge PRO v2, moved from PARESH's Pine v6 script (project files tradingview/SmartEdgePRO_v2_indicator.pine).
   Same modules, defaults and order of steps: A SmartTrend · B FVG retest · C VCP · COMBO · trade plan · verdict. */
(function (root) {
  'use strict';
  const T = root.TA || require('./ta.js'), ok = T.ok;
  const DEF = { st: true, fvg: true, vcp: true, combo: true, plan: true, smas: true, longOnly: true, comboWin: 5,
    stAtr: 10, stMult: 3, mf: 12, ms: 26, mg: 9, adxLen: 14, adxMin: 20, rsiLen: 14, rsiBull: 55, rsiBear: 45, s1: 20, s2: 50, s3: 200, flt200: true, minScore: 3,
    rsLen: 125, rsHi: 63, rsFlt: true, emaB: 50, volMult: 1.5, reqVol: false, reqSweep: false, distMax: .08, fvgMin: .25, fvgAge: 30, fvgKeep: 6,
    pivL: 10, pivR: 3, minSwg: 2, maxBars: 150, maxFirst: 35, maxLast: 12, tight: 80, hiTol: 3, dry: .8, boVol: 1.4, tt: true,
    planSig: 'any', atrLen: 14, slMult: 2, vcpSl: true, tgtR: 2, trail: 'atr', trailAtr: 3, trailPct: 20, capital: 1000000, riskPct: 1, maxPos: 20 };

  // ctx: { bench: index bars on the same timeframe, htf: bars of the higher timeframe, htfBy: groups a time into that timeframe, intraday }
  function calc(b, opt, ctx) {
    const p = { ...DEF, ...(opt || {}) }, n = b.length, c = b.map(x => x.close), h = b.map(x => x.high), l = b.map(x => x.low), v = b.map(x => x.volume || 0);
    ctx = ctx || {}; const intraday = !!ctx.intraday;
    const atr = T.atr(b, p.atrLen), st = T.supertrend(b, p.stMult, p.stAtr), mc = T.macd(c, p.mf, p.ms, p.mg), dm = T.dmi(b, p.adxLen, p.adxLen), rsi = T.rsi(c, p.rsiLen);
    const m1 = T.sma(c, p.s1), m2 = T.sma(c, p.s2), m3 = T.sma(c, p.s3), m50 = T.sma(c, 50), m150 = T.sma(c, 150);
    const rs = T.mansfield(b, ctx.bench || [], p.rsLen), rsHH = T.highest(rs.line.map(x => ok(x) ? x : -Infinity), p.rsHi);
    const emaB = T.ema(c, p.emaB), av20 = T.sma(v, 20), lo5 = T.lowest(l, 5), hi5 = T.highest(h, 5), v50 = T.sma(v, 50), v10 = T.sma(v, 10), hi52 = T.highest(h, 252), lo52 = T.lowest(l, 252);
    // higher timeframe: the last CLOSED bar only, so nothing changes afterwards
    const by = ctx.htfBy || T.weekNo, H = ctx.htf && ctx.htf.length ? ctx.htf : T.group(b, by), He = T.ema(H.map(x => x.close), p.emaB), Hg = H.map(x => by(x.timestamp)); let hj = -1;
    const S = [], ev = [], bull = [], bear = [], boxes = [], zz = [];
    const last = {}, since = k => last[k] == null ? Infinity : last[k]; let pr = null, trade = null; const trades = [];
    for (let i = 0; i < n; i++) {
      for (const k in last) last[k]++;
      const x = b[i], g = by(x.timestamp); while (hj + 1 < H.length && Hg[hj + 1] < g) hj++;
      // ── A
      const sB = st.dir[i] < 0, sR = st.dir[i] > 0, mB = mc.line[i] > mc.sig[i] && mc.hist[i] > 0, mR = mc.line[i] < mc.sig[i] && mc.hist[i] < 0;
      const trending = dm.adx[i] >= p.adxMin, aB = trending && dm.plus[i] > dm.minus[i], aR = trending && dm.minus[i] > dm.plus[i], rB = rsi[i] >= p.rsiBull, rR = rsi[i] <= p.rsiBear;
      const mrs = rs.mrs[i], rsKnown = ok(mrs), rsOkL = p.rsFlt ? (rsKnown ? mrs > 0 : true) : true, rsOkS = p.rsFlt ? (rsKnown ? mrs < 0 : true) : true, rsHigh = ok(rs.line[i]) && i >= p.rsHi - 1 && rs.line[i] >= rsHH[i];
      const perf3 = i >= 63 && rs.bc[i - 63] > 0 && c[i - 63] > 0 ? ((c[i] / c[i - 63]) / (rs.bc[i] / rs.bc[i - 63]) - 1) * 100 : NaN;
      const bs = sB + mB + aB + rB, rsc = sR + mR + aR + rR, conflict = bs >= p.minScore && rsc >= p.minScore;
      const inBull = p.st && bs >= p.minScore && !conflict && (p.flt200 ? c[i] > m3[i] : true) && rsOkL, inBear = p.st && rsc >= p.minScore && !conflict && (p.flt200 ? c[i] < m3[i] : true) && rsOkS;
      const buyA = inBull && !(pr && pr.inBull), sellA = inBear && !(pr && pr.inBear) && !p.longOnly, exitA = p.st && sR && !!pr && pr.sB;
      // ── B
      const hv = hj >= 0, htfB = hv && H[hj].close > He[hj], htfR = hv && H[hj].close < He[hj], upB = c[i] > emaB[i] && htfB, dnB = c[i] < emaB[i] && htfR, dist = Math.abs(c[i] - emaB[i]) / emaB[i], near = dist < p.distMax;
      const spike = v[i] > av20[i] * p.volMult, swL = i > 0 && l[i] < lo5[i - 1], swH = i > 0 && h[i] > hi5[i - 1], mins = T.minOfDay(x.timestamp), sess = intraday ? mins >= 555 && mins < 915 : true;
      const add = (A, lo, hi, side) => { const z = { lo, hi, b: i, i0: i - 2, i1: i + 1, side, broken: false }; A.push(z); boxes.push(z); if (A.length > p.fvgKeep) A.shift(); };
      if (p.fvg && i >= 2) {
        if (l[i] > h[i - 2] && c[i - 1] > h[i - 2] && l[i] - h[i - 2] >= p.fvgMin * atr[i]) add(bull, h[i - 2], l[i], 1);
        if (h[i] < l[i - 2] && c[i - 1] < l[i - 2] && l[i - 2] - h[i] >= p.fvgMin * atr[i]) add(bear, h[i], l[i - 2], -1);
      }
      let tB = false, tR = false;
      const sweep = (A, side) => { for (let k = A.length - 1; k >= 0; k--) { const z = A[k], old = i - z.b > p.fvgAge, broken = side > 0 ? c[i] < z.lo : c[i] > z.hi;
        const touch = i > z.b && (side > 0 ? l[i] <= z.hi && c[i] > z.lo && c[i] > x.open : h[i] >= z.lo && c[i] < z.hi && c[i] < x.open);
        if (touch) { if (side > 0) tB = true; else tR = true; }
        if (old || broken || touch) { z.i1 = i; z.broken = broken; A.splice(k, 1); } else z.i1 = i + 1; } };
      if (p.fvg) { sweep(bull, 1); sweep(bear, -1); }
      const longB = p.fvg && tB && upB && near && sess && rsOkL && (p.reqVol ? spike : true) && (p.reqSweep ? swL : true);
      const shortB = p.fvg && !p.longOnly && tR && dnB && near && sess && rsOkS && (p.reqVol ? spike : true) && (p.reqSweep ? swH : true);
      // ── C: swing points, then walk back while every older pullback is deeper
      const q = i - p.pivR;
      if (q - p.pivL >= 0) {
        let ph = true, pl = true; for (let k = q - p.pivL; k <= i; k++) { if (k === q) continue; if (k < q ? h[k] > h[q] : h[k] >= h[q]) ph = false; if (k < q ? l[k] < l[q] : l[k] <= l[q]) pl = false; }
        const put = (val, t) => { const e = zz[zz.length - 1]; if (e && e.t === t) { if ((val - e.v) * t > 0) { e.v = val; e.b = q; } } else zz.push({ v: val, b: q, t }); };
        if (ph) put(h[q], 1); if (pl) put(l[q], -1); if (zz.length > 30) zz.shift();
      }
      const V = { cnt: 0, first: NaN, last: NaN, pivot: NaN, low: NaN, start: null, path: [] };
      if (p.vcp && zz.length >= 2 && zz[zz.length - 1].t === -1) { let nd = NaN, nh = NaN;
        for (let k = zz.length - 2; k >= 0; k -= 2) { const sh = zz[k].v, sl = zz[k + 1].v, d = sh > 0 ? (sh - sl) / sh * 100 : 0, tighter = !ok(nd) || (nd <= d * p.tight / 100 && nh <= sh * (1 + p.hiTol / 100));
          if (!(i - zz[k].b <= p.maxBars && d > 0 && d <= p.maxFirst && tighter)) break;
          V.cnt++; if (!ok(V.last)) { V.last = d; V.pivot = sh; V.low = sl; } V.first = d; V.start = zz[k].b; V.path.unshift(d); nd = d; nh = sh; } }
      const tt = (c[i] > m150[i] && c[i] > m3[i]) + (m150[i] > m3[i]) + (i >= 20 && m3[i] > m3[i - 20]) + (m50[i] > m150[i] && m50[i] > m3[i]) + (c[i] > m50[i]) + (c[i] >= lo52[i] * 1.3) + (c[i] >= hi52[i] * .75) + (rsKnown ? mrs > 0 : true), ttOk = tt === 8;
      const hasVol = v50[i] > 0, dry = hasVol ? v10[i] <= v50[i] * p.dry : true, shape = V.cnt >= p.minSwg && V.last <= p.maxLast, inBase = c[i] <= V.pivot && c[i] >= V.low;
      const ready = p.vcp && shape && (p.tt ? ttOk : true) && rsOkL && inBase && dry;
      const bo = p.vcp && !!pr && pr.ready && c[i] > pr.V.pivot && (hasVol ? v[i] >= v50[i] * p.boVol : true), fresh = ready && !(pr && pr.ready);
      // ── COMBO
      if (buyA) last.a = 0; if (longB) last.b = 0; if (bo) last.c = 0; if (sellA) last.s = 0; if (shortB) last.t = 0;
      const cl = p.combo && inBull && since('a') <= p.comboWin && (since('b') <= p.comboWin || since('c') <= p.comboWin), cs = p.combo && !p.longOnly && inBear && since('s') <= p.comboWin && since('t') <= p.comboWin;
      const comboL = cl && !(pr && pr.cl), comboS = cs && !(pr && pr.cs), any = buyA || longB || bo || comboL;
      const entry = { combo: comboL, vcp: bo, st: buyA, fvg: longB }[p.planSig], enter = p.planSig === 'any' ? any : entry;
      const slA = c[i] - p.slMult * atr[i], slV = bo ? pr.V.low * .995 : NaN, stop = p.vcpSl && slV > slA && slV < c[i] ? slV : slA;
      const sig = comboL ? 'COMBO' : bo ? 'VCP breakout' : buyA ? 'SmartTrend BUY' : longB ? 'FVG retest' : '-';
      // ── plan
      if (trade && i > trade.bar) { const eff = ok(trade.trail) ? Math.max(trade.stop, trade.trail) : trade.stop;
        if (l[i] <= eff) { const px = Math.min(x.open, eff), r = (px - trade.entry) / trade.risk; ev.push({ i, k: 'exit', r, px }); trades.push({ ...trade, out: px, outBar: i, r }); trade = null; }
        else { trade.hh = Math.max(trade.hh, h[i]); const tn = p.trail === 'atr' ? trade.hh - p.trailAtr * atr[i] : p.trail === 'pct' ? trade.hh * (1 - p.trailPct / 100) : NaN;
          if (ok(tn)) trade.trail = ok(trade.trail) ? Math.max(trade.trail, tn) : tn; if (h[i] >= trade.tgt && !trade.hit) { trade.hit = true; ev.push({ i, k: 'tgt', r: p.tgtR }); } } }
      if (enter && !trade && stop < c[i]) { const risk = c[i] - stop;
        trade = { bar: i, sig, entry: c[i], stop, risk, tgt: c[i] + p.tgtR * risk, hh: h[i], trail: NaN, hit: false, qty: Math.floor(Math.min(p.capital * p.riskPct / 100 / risk, p.capital * p.maxPos / 100 / c[i])) }; }
      if (comboL) ev.push({ i, k: 'combo', s: bs, rs: rsHigh }); if (comboS) ev.push({ i, k: 'comboS', s: rsc }); if (buyA && !comboL) ev.push({ i, k: 'buy', s: bs }); if (sellA && !comboS) ev.push({ i, k: 'sell', s: rsc });
      if (bo && !comboL) ev.push({ i, k: 'vcp' }); if (longB && !comboL) ev.push({ i, k: 'fvgL' }); if (shortB && !comboS) ev.push({ i, k: 'fvgS' }); if (p.longOnly && exitA) ev.push({ i, k: 'exitA' });
      const cur = { htfB, htfR, inBull, inBear, sB, sR, mB, mR, aB, aR, rB, rR, adx: dm.adx[i], rsi: rsi[i], mrs, rsKnown, rsHigh, perf3, tt, ttOk, upB, dnB, near, dist, longB, shortB, V, shape, inBase, dry, ready, fresh, bo, cl, cs, buyA, exitA, above: c[i] > m3[i], below: c[i] < m3[i], bs, rsc, close: c[i], zB: bull.length, zR: bear.length };
      S.push({ stUp: p.st && sB && trending ? st.line[i] : NaN, stDn: p.st && sR && trending ? st.line[i] : NaN, s1: p.st && p.smas ? m1[i] : NaN, s2: p.st && p.smas ? m2[i] : NaN, s3: p.st && p.smas ? m3[i] : NaN, ema: p.fvg ? emaB[i] : NaN,
        pe: p.plan && trade ? trade.entry : NaN, ps: p.plan && trade ? trade.stop : NaN, pt: p.plan && trade ? trade.tgt : NaN, pl: p.plan && trade ? trade.trail : NaN });
      pr = cur;
    }
    return { series: S, events: ev, boxes, state: pr, trade, trades, verdict: pr ? verdict(pr, p) : null, bias: pr ? bias(pr) : null, opt: p };
  }
  function verdict(s, p) {            // [text, tone, rank for sorting a scan]
    if (s.cl) return ['A+ long setup', 'gold', 9]; if (s.bo) return ['VCP breakout', 'warn', 8]; if (s.ready) return ['VCP ready: buy above ' + s.V.pivot.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), 'warn', 7];
    if (s.cs) return ['Short setup', 'gold', 0]; if (s.inBull && s.mrs > 0) return ['Lean long (leader)', 'up', 6]; if (s.inBull) return ['Lean long', 'up', 5];
    if (s.sR && (p.longOnly || !s.inBear)) return ['Avoid / exit', 'dn', 1]; if (s.inBear) return ['Lean short', 'dn', 1]; return ['Wait, no setup', 'mute', 3];
  }
  function bias(s) { const u = s.sB * 2 + s.mB + s.aB + s.rB + s.above, d = s.sR * 2 + s.mR + s.aR + s.rR + s.below; return u >= 5 ? ['Strong bull', 'up'] : u >= 3 ? ['Lean bull', 'up'] : d >= 5 ? ['Strong bear', 'dn'] : d >= 3 ? ['Lean bear', 'dn'] : ['Mixed, wait', 'mute']; }
  root.SmartEdge = { DEF, calc };
  if (typeof module !== 'undefined') module.exports = root.SmartEdge;
})(typeof globalThis !== 'undefined' ? globalThis : this);
