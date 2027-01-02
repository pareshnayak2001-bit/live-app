/* 📅 You vs the system (v14.0, 2 Jan 2027, PARESH: "yes" to a monthly report of real returns beside MID 10 + GROWTH 10).
   Every share is compared with the same rupees, on the same days, in the system: gap of a share = what it earned - what that money would have earned there.
   So the gaps of all shares add up exactly to the whole difference. Each month starts again from what you really held. All on this device; nothing is sent. */
/* One line for the real split from the books' daily values: 50% MID 10 (half A alone until half B starts) + 50% GROWTH 10. Books that have not started yet are left out. → [[date, level]] */
function sysLine(books) {      // books: [{ w, cap, nav: [[date, value]], for? }]; the first starts the line; `for` = index of a book it stands in for until that one starts
  if (!books.length || !books[0].nav.length) return [];
  const ds = [...new Set(books.flatMap(b => b.nav.map(x => x[0])))].sort().filter(d => d >= books[0].nav[0][0]), m = books.map(b => new Map(b.nav)), last = books.map(() => null), out = []; let v = 1;
  ds.forEach((d, i) => { const r = books.map((b, j) => { const x = m[j].get(d); if (x == null) return last[j] == null ? null : 0; const y = x / (last[j] ?? b.cap) - 1; last[j] = x; return y; });
    let s = 0, w = 0; books.forEach((b, j) => { if (r[j] == null) return; const k = b.w + (b.for != null && r[b.for] == null ? books[b.for].w : 0); s += k * r[j]; w += k; }); if (i && w) v *= 1 + s / w; out.push([d, v]); });
  return out;
}
const atDay = (A, d) => { let r = null; for (const x of A) { if (x[0] > d) break; r = x[1]; } return r; };      // last value on or before the day
/* trades [{date, sym, side, qty, price}] in today's shares and prices ('' = bought before the start); px(sym) = [[date, close]] or null; isSys(sym) = a real book has held it */
function vsSystem({ trades, sys, idx, px, isSys }) {
  const from = sys[0][0], to = sys[sys.length - 1][0], ends = [...new Map(sys.map(([d]) => [d.slice(0, 7), d])).values()], syms = [...new Set(trades.map(t => t.sym))], blind = [], M = [];
  const T = new Map(syms.map(s => { let q = 0; return [s, trades.filter(t => t.sym === s && (t.date || '') <= to).sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.side === 'S') - (b.side === 'S')).map(t => { const k = t.side === 'S' ? -Math.min(t.qty, q) : t.qty; q += k; return { d: t.date || '', q: k, p: t.price }; })]; }));
  const day = d => Date.parse(d) / 864e5; let a = from;
  for (const b of ends) {
    if (b === a) continue;
    const R = [], ga = (L, d) => atDay(L, b) / (atDay(L, d) ?? L[0][1]) - 1;
    for (const s of syms) {
      const X = T.get(s), q0 = X.filter(x => x.d <= a).reduce((n, x) => n + x.q, 0), F = X.filter(x => x.d > a && x.d <= b && x.q); if (q0 < 1e-6 && !F.length) continue;
      const C = px(s), q1 = q0 + F.reduce((n, x) => n + x.q, 0), ca = q0 > 1e-6 ? C && atDay(C, a) : 0, cb = q1 > 1e-6 ? C && atDay(C, b) : 0;
      if (ca == null || cb == null) { if (!blind.includes(s)) blind.push(s); continue; }
      const v0 = q0 * ca, flow = F.reduce((n, x) => n + x.q * x.p, 0), same = L => v0 * ga(L, a) + F.reduce((n, x) => n + x.q * x.p * ga(L, x.d), 0);
      R.push({ s, own: !isSys(s), you: q1 * cb - v0 - flow, sys: same(sys), idx: idx && idx.length ? same(idx) : null, money: v0 + F.reduce((n, x) => n + x.q * x.p * (day(b) - day(x.d)) / (day(b) - day(a)), 0) });
    }
    M.push({ k: b.slice(0, 7), a, b, R }); a = b;
  }
  return { from, to, M, blind };
}
function vsSum(Ms) {      // totals of one or more months; % = on the average money in shares, months joined by compounding
  const sum = (R, k) => R.reduce((n, r) => n + (r[k] || 0), 0), all = Ms.flatMap(m => m.R), pct = k => { let v = 1, ok = 0; for (const m of Ms) { const y = sum(m.R, 'money'); if (y > 0) { v *= 1 + sum(m.R, k) / y; ok = 1; } } return ok ? 100 * (v - 1) : null; };
  const S = new Map(); for (const r of all) { const o = S.get(r.s) || { s: r.s, own: r.own, you: 0, sys: 0 }; o.you += r.you; o.sys += r.sys; S.set(r.s, o); }
  const L = [...S.values()].map(o => ({ ...o, gap: o.you - o.sys })).sort((a, b) => a.gap - b.gap), part = f => L.filter(f).reduce((n, r) => n + r.gap, 0);
  return { you: sum(all, 'you'), sys: sum(all, 'sys'), idx: sum(all, 'idx'), pYou: pct('you'), pSys: pct('sys'), pIdx: all.some(r => r.idx != null) ? pct('idx') : null, L, out: part(r => r.own), inn: part(r => !r.own) };
}
if (typeof module !== 'undefined') module.exports = { sysLine, vsSystem, vsSum };

const RP_PEND = new Set(); let rpMon = null;
const monName = k => new Date(k + '-01T00:00:00Z').toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const rpBooks = () => [['mid10', .25, 1], ['mid10b', .25], ['growth10', .5]].map(([id, w, f]) => { const p = ports().find(q => q.id === id); return { title: p ? p.title : id, w, for: f, cap: p ? p.capital : 1, nav: ((p && p.nav) || []).map(x => [x[0], x[1]]) }; });
function rpPx(sym, key) {      // daily closes in today's shares: a split Upstox has not worked into its old candles yet is taken out here
  const c = CC[key + '|daily']; if (!c || !c.c || !c.c.length) return null; const A = c.c.map(x => [new Date(tms(x[0]) + 5.5 * 3600e3).toISOString().slice(0, 10), x[4]]), t = ist().date;
  for (const [, d, f] of splitsOf(sym)) { const i = A.findIndex(x => x[0] >= d); if (d > t || i < 1) continue; const r = A[i][1] / A[i - 1][1]; if (Math.abs(Math.log(r / f)) < Math.abs(Math.log(r))) for (let j = 0; j < i; j++) A[j][1] *= f; }
  return A;
}
function reportNow() {
  const books = rpBooks(), sys = sysLine(books); if (sys.length < 2) return { wait: 1 };
  const T = TRA('real').filter(t => bucketOfSym(t.sym) === 'stocks' && t.price > 0), held = new Map(), key = s => keyOf(s) || (T.find(t => t.sym === s && t.key) || {}).key;
  for (const t of T) { const h = held.get(t.sym) || { q: 0, late: 0 }; if ((t.date || '') <= sys[0][0]) h.q += t.side === 'S' ? -t.qty : t.qty; else h.late = 1; held.set(t.sym, h); }
  const need = [...held].filter(([, h]) => h.late || h.q > 1e-6).map(([s]) => s), n5k = (D.indices.find(i => i.name === 'NIFTY 500') || {}).key, ks = [n5k, ...need.map(key)].filter(Boolean), miss = ks.filter(k => !CC[k + '|daily'] && !RP_PEND.has(k));
  if (miss.length && up()) { miss.forEach(k => RP_PEND.add(k)); Promise.all(miss.map(k => candles(k, 'daily'))).catch(() => {}).finally(() => { miss.forEach(k => RP_PEND.delete(k)); if (view === 'my' && book === 'score') render(); }); }
  const load = ks.filter(k => RP_PEND.has(k)).length, real = ports().filter(p => isFinal(p)), S = new Set(real.flatMap(p => [...(p.sigs || p.fills || []).map(f => f[1]), ...p.rows.map(r => r.sym)]));
  const R = vsSystem({ trades: T.filter(t => need.includes(t.sym)), sys, idx: n5k && rpPx('', n5k), px: s => rpPx(s, key(s)), isSys: s => S.has(s) });
  return { ...R, books, load, n: need.length, undated: T.filter(t => !t.date).length };
}
// the last finished month, until its report has been opened on this device
const lastMonth = () => { const t = ist(), d = new Date(Date.UTC(t.y, t.m - 1, 1)).toISOString().slice(0, 7), A = rpBooks()[0].nav; return A.length > 1 && A[0][0].slice(0, 7) <= d && A[A.length - 1][0].slice(0, 7) >= d ? d : null; };
const reportReady = () => { const k = lastMonth(); return k && TR('real').length && LS.get('repSeen', '') < k ? monName(k).split(' ')[0] : ''; };
function vsysHtml() {
  if (!TR('real').length) return { h: '', k: null };
  const R = reportNow(), card = h => `<div class="card c12" id="vsys"><h3>📅 You vs the system <span class="r mute">worked out on this device only</span></h3>${h}</div>`;
  if (R.wait) return { h: card('<div class="mute">This starts once the system has two evenings of data.</div>'), k: null };
  if (!up()) return { h: card('<div class="warn">Add your Upstox token in ⚙︎ Settings. The report needs past prices.</div>'), k: null };
  if (R.load) return { h: card(`<div class="mute">Loading past prices of your shares…</div>`), k: null };
  const ks = R.M.map(m => m.k), k = ks.includes(rpMon) || rpMon === 'all' ? rpMon : ks.includes(lastMonth()) ? lastMonth() : ks[ks.length - 1], Ms = k === 'all' ? R.M : R.M.filter(m => m.k === k), S = vsSum(Ms); if (!Ms.length) return { h: card('<div class="mute">Not enough days yet.</div>'), k };
  if (k === lastMonth() && LS.get('repSeen', '') < k) LS.set('repSeen', k);
  const a = Ms[0].a, b = Ms[Ms.length - 1].b, gap = S.you - S.sys, name = k === 'all' ? `Since ${dShort(R.from)}` : `In ${monName(k).split(' ')[0]}`, open = k !== 'all' && k === ist().date.slice(0, 7), bk = R.books.map(x => { const n = x.nav.filter(z => z[0] <= b); if (!n.length) return ''; const v0 = atDay(x.nav, a) ?? x.cap; return `${x.title} ${pc(100 * (n[n.length - 1][1] / v0 - 1))}`; }).filter(Boolean).join(' · ');
  const bar = (l, v, sub) => { const mx = Math.max(Math.abs(S.out), Math.abs(S.inn), 1); return `<div class="vsb"><div>${l}<small class="mute">${sub}</small></div><div class="t"><i style="width:${(100 * Math.abs(v) / mx).toFixed(1)}%;background:var(--${v >= 0 ? 'up' : 'dn'})"></i></div><b>${rs(v)}</b></div>`; };
  const row = r => `<tr data-s="${esc(r.s)}"><td style="text-align:left"><span class="symb">${esc(r.s)}</span><small>${r.own ? 'not on the lists' : 'on the lists'}</small></td><td>${rs(r.you)}</td><td>${rs(r.sys)}</td><td><b>${rs(r.gap)}</b></td></tr>`, big = S.L.filter(r => Math.abs(r.gap) >= 1), show = big.length > 8 ? [...big.slice(0, 5), ...big.slice(-3)] : big, hid = big.filter(r => !show.includes(r));
  const table = L => `<div class="wrap"><table><thead><tr><th style="text-align:left">Share</th><th>You earned</th><th>Same money in the system</th><th>Difference</th></tr></thead><tbody>${L.map(row).join('')}</tbody></table></div>`;
  const box = (t, v, p, c) => `<div><div class="k">${t}</div><div class="v">${rs(v)}</div><div class="s">${pc(p)}${c ? ` <span class="mute">${c}</span>` : ''}</div></div>`;
  return { k, a, b, h: `<style>#vsys .vsb { display:grid; grid-template-columns:minmax(0,1.3fr) minmax(0,1.5fr) 110px; gap:12px; align-items:center; padding:8px 0; border-bottom:1px solid var(--line); font-size:13.5px; } #vsys .vsb small { display:block; font-size:12px; } #vsys .vsb b { text-align:right; } #vsys .t { height:10px; background:var(--chip); border-radius:5px; overflow:hidden; } #vsys .t i { display:block; height:100%; border-radius:5px; } #vsys h4 { margin:18px 0 4px; font-size:14px; }
    @media (max-width:760px) { #vsys .vsb { grid-template-columns:1fr auto; gap:6px 12px; } #vsys .vsb .t { grid-column:1 / -1; grid-row:2; } #vsys th { white-space:normal; } }</style>${card(`
    <div class="chips">${[...ks.map(x => [x, monName(x) + (x === ist().date.slice(0, 7) ? ' so far' : '')]).reverse(), ...(ks.length > 1 ? [['all', 'All months']] : [])].map(([x, l]) => `<button data-rpm="${x}" class="${x === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div style="font-size:21px;font-weight:750;line-height:1.3">${Math.abs(gap) < 1 ? `${name} you matched the system.` : `${name}${open ? ' so far' : ''} you ${open || k === 'all' ? 'are' : 'were'} <span class="${gap > 0 ? 'up' : 'dn'}">₹${f0(Math.abs(gap))} ${gap > 0 ? 'ahead of' : 'behind'}</span> the system.`}</div>
    <div class="kv" style="margin-top:12px">${box('Your shares', S.you, S.pYou)}${box('Same money in the system', S.sys, S.pSys)}${S.pIdx == null ? '' : box('Same money in NIFTY 500', S.idx, S.pIdx)}</div>
    <h4>Where the difference came from</h4>${bar('Shares outside the lists', S.out, 'your own picks')}${bar('Shares on the lists', S.inn, 'bought late, a different size, or some not bought')}
    ${big.length ? `<h4>Share by share</h4>${table(show)}${hid.length ? `<details data-rpd ${rpOpen ? 'open' : ''} style="margin-top:6px"><summary style="cursor:pointer;color:var(--acc);font-weight:600;font-size:13px">${hid.length} more in between</summary>${table(hid)}</details>` : ''}` : ''}
    <p class="hint">${dShort(a)} to ${dShort(b)}, closing prices. Each share is compared with the same rupees, on the same days, in 50% MID 10 + 50% GROWTH 10. On their own: ${bk}. The system's figures include trading costs; yours leave out charges, tax and dividends. Gold, funds and money lying idle are not counted. One month is mostly luck, so judge it at the April and October reviews.${R.undated ? ` ${R.undated} buys have no date and count as owned from the start. Import the Console tradebook for exact dates.` : ''}${R.blind.length ? ` No past price for ${R.blind.map(esc).join(', ')}, so ${R.blind.length > 1 ? 'they are' : 'it is'} left out.` : ''}</p>`)}` };
}
let rpOpen = false; typeof document !== 'undefined' && document.addEventListener && document.addEventListener('toggle', e => { if (e.target.matches && e.target.matches('details[data-rpd]')) rpOpen = e.target.open; }, true);
