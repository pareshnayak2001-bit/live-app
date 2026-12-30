/* Indicator maths. Plain functions on arrays, NaN = "no value yet". Smoothing and seeding follow TradingView's Pine
   (rma/ema start from a simple average), so the numbers match the ones PARESH is used to. Runs in the browser and in Node (tests). */
(function (root) {
  'use strict';
  const N = NaN, ok = x => x === x && x != null, fill = (n, v = N) => new Array(n).fill(v);
  function sma(a, n) {
    const o = fill(a.length); let s = 0, bad = 0;
    for (let i = 0; i < a.length; i++) {
      if (ok(a[i])) s += a[i]; else bad++;
      if (i >= n) { if (ok(a[i - n])) s -= a[i - n]; else bad--; }
      if (i >= n - 1 && !bad) o[i] = s / n;
    }
    return o;
  }
  function smooth(a, n, k) {          // first value = average of the first n numbers, then exponential
    const o = fill(a.length); let v = N, s = 0, c = 0;
    for (let i = 0; i < a.length; i++) {
      if (!ok(a[i])) { continue; }
      if (!ok(v)) { s += a[i]; if (++c === n) v = s / n; } else v += k * (a[i] - v);
      o[i] = v;
    }
    return o;
  }
  const ema = (a, n) => smooth(a, n, 2 / (n + 1)), rma = (a, n) => smooth(a, n, 1 / n);
  function stdev(a, n) { const m = sma(a, n); return a.map((_, i) => { if (!ok(m[i])) return N; let s = 0; for (let j = i - n + 1; j <= i; j++) s += (a[j] - m[i]) ** 2; return Math.sqrt(s / n); }); }
  function extreme(a, n, sign) {      // rolling highest (sign 1) / lowest (sign -1), needs a full window
    const o = fill(a.length), q = [];
    for (let i = 0; i < a.length; i++) {
      while (q.length && (a[q[q.length - 1]] - a[i]) * sign <= 0) q.pop(); q.push(i);
      if (q[0] <= i - n) q.shift(); if (i >= n - 1) o[i] = a[q[0]];
    }
    return o;
  }
  const highest = (a, n) => extreme(a, n, 1), lowest = (a, n) => extreme(a, n, -1);
  const tr = (b, first = true) => b.map((x, i) => i ? Math.max(x.high - x.low, Math.abs(x.high - b[i - 1].close), Math.abs(x.low - b[i - 1].close)) : first ? x.high - x.low : N);
  const atr = (b, n) => rma(tr(b), n);
  function supertrend(b, mult, n) {   // dir -1 = up-trend (Pine's convention)
    const a = atr(b, n), line = fill(b.length), dir = fill(b.length); let lo = 0, up = 0, prevUp = false;
    for (let i = 0; i < b.length; i++) {
      if (!ok(a[i])) continue;
      const m = (b[i].high + b[i].low) / 2, pc = i ? b[i - 1].close : N; let l = m - mult * a[i], u = m + mult * a[i];
      const first = !ok(a[i - 1]);
      if (!first) { if (!(l > lo || pc < lo)) l = lo; if (!(u < up || pc > up)) u = up; }
      const d = first ? 1 : prevUp ? (b[i].close > u ? -1 : 1) : (b[i].close < l ? 1 : -1);
      dir[i] = d; line[i] = d < 0 ? l : u; prevUp = d > 0; lo = l; up = u;
    }
    return { line, dir };
  }
  function macd(c, f, s, g) {
    const a = ema(c, f), b = ema(c, s), line = c.map((_, i) => a[i] - b[i]), sig = ema(line, g);
    return { line, sig, hist: line.map((x, i) => x - sig[i]) };
  }
  function rsi(c, n) {
    const ch = c.map((x, i) => i ? x - c[i - 1] : N), u = rma(ch.map(x => ok(x) ? Math.max(x, 0) : N), n), d = rma(ch.map(x => ok(x) ? Math.max(-x, 0) : N), n);
    return u.map((x, i) => !ok(x) ? N : d[i] === 0 ? 100 : x === 0 ? 0 : 100 - 100 / (1 + x / d[i]));
  }
  function dmi(b, n, sm) {
    const up = b.map((x, i) => i ? x.high - b[i - 1].high : N), dn = b.map((x, i) => i ? b[i - 1].low - x.low : N), t = rma(tr(b, false), n);
    const p0 = rma(up.map((x, i) => !ok(x) ? N : x > dn[i] && x > 0 ? x : 0), n), m0 = rma(dn.map((x, i) => !ok(x) ? N : x > up[i] && x > 0 ? x : 0), n);
    const plus = p0.map((x, i) => 100 * x / t[i]), minus = m0.map((x, i) => 100 * x / t[i]);
    const adx = rma(plus.map((x, i) => { const s = x + minus[i]; return Math.abs(x - minus[i]) / (s === 0 ? 1 : s); }), sm).map(x => 100 * x);
    return { plus, minus, adx };
  }
  const IST = 5.5 * 3600e3, dayNo = t => Math.floor((t + IST) / 864e5);
  const weekNo = t => Math.floor((dayNo(t) + 3) / 7);                              // weeks start on Monday
  const monthNo = t => { const d = new Date(t + IST); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
  const minOfDay = t => Math.floor(((t + IST) % 864e5) / 6e4);
  function group(b, by) {             // daily bars -> weekly / monthly bars (or minute bars -> daily)
    const o = []; let k = null, x = null;
    for (const c of b) { const g = by(c.timestamp); if (g !== k) { x = { ...c }; o.push(x); k = g; } else { x.high = Math.max(x.high, c.high); x.low = Math.min(x.low, c.low); x.close = c.close; x.volume = (x.volume || 0) + (c.volume || 0); } }
    return o;
  }
  function heikin(b) { let po = N, pc = N; return b.map(x => { const c = (x.open + x.high + x.low + x.close) / 4, o = ok(po) ? (po + pc) / 2 : (x.open + x.close) / 2; po = o; pc = c; return { ...x, open: o, close: c, high: Math.max(x.high, o, c), low: Math.min(x.low, o, c) }; }); }
  function align(b, bench) {          // benchmark close at (or just before) each bar
    let j = -1; return b.map(x => { while (j + 1 < bench.length && bench[j + 1].timestamp <= x.timestamp) j++; return j < 0 ? N : bench[j].close; });
  }
  function mansfield(b, bench, n) {
    const bc = align(b, bench), line = b.map((x, i) => bc[i] > 0 ? x.close / bc[i] : N), base = sma(line, n);
    return { bc, line, mrs: line.map((x, i) => base[i] > 0 ? (x / base[i] - 1) * 100 : N) };
  }
  root.TA = { N, ok, fill, sma, ema, rma, stdev, highest, lowest, tr, atr, supertrend, macd, rsi, dmi, dayNo, weekNo, monthNo, minOfDay, group, heikin, align, mansfield };
  if (typeof module !== 'undefined') module.exports = root.TA;
})(typeof globalThis !== 'undefined' ? globalThis : this);
