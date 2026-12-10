const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const APP = '/home/user/live-app', ENG = '/home/user/nse-engine';
const types = { html:'text/html', js:'application/javascript', json:'application/json', webmanifest:'application/manifest+json', png:'image/png', svg:'image/svg+xml', css:'text/css', mjs:'application/javascript' };
const D = JSON.parse(fs.readFileSync(ENG + '/state/live_app.json'));
const LTP = {}; for (const r of D.ref) LTP[r[1]] = { last_price: r[2], cp: r[8], instrument_token: r[1] };
for (const p of D.ports) for (const r of p.rows) if (r.key && !LTP[r.key] && r.close) LTP[r.key] = { last_price: r.close, cp: r.close, instrument_token: r.key };
LTP['NSE_INDEX|Nifty 50'] = { last_price: 25963.35, cp: 25935.35, instrument_token: 'NSE_INDEX|Nifty 50' };
async function ctx(b, mobile, ls) {
  const opts = mobile ? { ...devices['iPhone 13'] } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 };
  const c = await b.newContext({ ...opts, serviceWorkers: 'block', timezoneId: 'Asia/Kolkata' });
  await c.route('**/*', async (route) => {
    const u = new URL(route.request().url());
    if (u.host === 'pareshnayak2001-bit.github.io') {
      let p = u.pathname.replace(/^\/live-app\/?/, ''); if (!p) p = 'index.html';
      const f = path.join(APP, p);
      if (fs.existsSync(f)) return route.fulfill({ status: 200, body: fs.readFileSync(f), contentType: types[p.split('.').pop()] || 'application/octet-stream' });
      return route.fulfill({ status: 404, body: '' });
    }
    if (u.host === 'api.github.com' && u.pathname.includes('/contents/')) {
      const p = decodeURIComponent(u.pathname.split('/contents/')[1]); const f = path.join(ENG, p);
      if (fs.existsSync(f) && fs.statSync(f).isFile()) return route.fulfill({ status: 200, body: fs.readFileSync(f), contentType: 'application/octet-stream' });
      if (fs.existsSync(f)) return route.fulfill({ status: 200, contentType:'application/json', body: JSON.stringify(fs.readdirSync(f).map(n => ({ name: n, path: p + '/' + n, type: fs.statSync(path.join(f,n)).isDirectory() ? 'dir' : 'file' }))) });
      return route.fulfill({ status: 404, body: '' });
    }
    if (u.host === 'raw.githubusercontent.com') {
      const p = u.pathname.split('/').slice(4).join('/'); const f = path.join(ENG, p);
      if (fs.existsSync(f)) return route.fulfill({ status: 200, body: fs.readFileSync(f) });
      return route.fulfill({ status: 404, body: '' });
    }
    if (u.host === 'api.upstox.com' && u.pathname.includes('market-quote/ltp')) {
      const ks = (u.searchParams.get('instrument_key') || '').split(','); const data = {};
      for (const k of ks) if (LTP[k]) data[k.replace('|', ':')] = LTP[k];
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'success', data }) });
    }
    return route.abort();
  });
  if (mobile && !process.env.SHOW_NAV) await c.addInitScript(() => { window.__hideNav = 1; });
  await c.addInitScript((ls) => { if (!sessionStorage.getItem('seeded')) { localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, JSON.stringify(v)); sessionStorage.setItem('seeded', '1'); } }, ls || {});
  await c.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '#toast{display:none!important}' + (window.__hideNav ? '#mnav{display:none!important}' : ''); document.head.appendChild(st); }); });
  return c;
}
module.exports = { chromium, ctx };
