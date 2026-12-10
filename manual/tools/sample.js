// Clearly sample entries (not PARESH's real holdings) so the My money screens are not empty
const T = (id, sym, side, qty, price, date) => ({ id, sym, side, qty, price, date });
module.exports = {
  tGh: 'x', tUp: 'demo', realCap: 400000,
  mytrades: [T(1, 'SBC', 'B', 500, 68.5, '2026-12-02'), T(2, 'SONACOMS', 'B', 50, 940, '2026-12-02'), T(3, 'ACUTAAS', 'B', 10, 4100, '2026-12-02'),
             T(4, 'RPEL', 'B', 20, 1950, '2026-12-08'), T(5, 'SHILPAMED', 'B', 50, 870, '2026-12-08'), T(6, 'TITAGARH', 'B', 40, 760, '2026-11-20'), T(7, 'TITAGARH', 'S', 40, 720, '2026-12-05')],
  mypaper: [T(11, 'RADICO', 'B', 10, 4500, '2026-12-03'), T(12, 'CDSL', 'B', 30, 1400, '2026-12-04'), T(13, 'KFINTECH', 'B', 40, 990, '2026-12-04')],
  watch: ['TITAGARH', 'KFINTECH', 'ANANDRATHI', 'SHREEJISPG'],
  palerts: [{ id: 21, sym: 'KFINTECH', kind: 'above', v: 1000, done: false }],
  wealth: { monthly: 50000, goldWeek: 2000, items: [
    { id: 31, name: 'UTI Nifty 50 Index Fund - Direct Plan - Growth', code: '120716', bucket: 'funds', units: 800, cost: 120000, sip: 10000, owner: 'Me' },
    { id: 32, name: 'Parag Parikh Flexi Cap Fund - Direct Plan - Growth', code: '122639', bucket: 'funds', units: 1500, cost: 118000, sip: 10000, owner: 'Me' },
    { id: 33, name: 'HDFC Mid Cap Fund - Direct Plan - Growth Option', code: '118989', bucket: 'funds', units: 400, cost: 80000, sip: 10000, owner: 'Me' },
    { id: 34, name: 'Motilal Oswal S&P 500 Index Fund - Direct Plan - GROWTH', code: '148381', bucket: 'us', units: 2500, cost: 65000, sip: 5000, owner: 'Me' },
    { id: 35, name: 'Gold (GOLDBEES / gold fund)', code: '140088', bucket: 'gold', units: 600, cost: 50000, sip: null, owner: 'Me' } ] },
  diary: [
    { id: 41, sym: 'RPEL', kind: 'buy', src: 'system', why: 'GROWTH 10 rebalance pick', conv: 3, price: 1950, date: '2026-12-08', review: '2027-03-08', reviews: [] },
    { id: 42, sym: 'TITAGARH', kind: 'sell', src: 'own', why: 'Weekly SuperTrend turned down', conv: 4, price: 720, date: '2026-12-05', review: '2027-03-05', reviews: [] },
    { id: 43, sym: 'KFINTECH', kind: 'watch', src: 'own', why: 'Cup & handle, wait for close above 1,000', conv: 3, price: 976, date: '2026-12-09', review: '2027-01-09', reviews: [] } ],
};
