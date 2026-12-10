const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 760, height: 900 }, deviceScaleFactor: 1.5 });
  const fs = require('fs'), path = require('path');
  await p.route('**/*', r => { const u = r.request().url(); if (!u.startsWith('file:')) return r.abort(); const f = decodeURIComponent(u.slice(7));
    if (fs.existsSync(f)) return r.continue(); const d = path.dirname(f), n = path.basename(f);
    for (const c of ['chart_' + n, n === 'chart.png' ? 'market_chart.png' : '', '/home/user/nse-engine/state/chart_' + n]) { const g = c.startsWith('/') ? c : path.join(d, c); if (c && fs.existsSync(g)) return r.fulfill({ body: fs.readFileSync(g), contentType: 'image/png' }); }
    return r.abort(); });
  for (const [f, o] of [['/mnt/project-files/email-preview/daily_email_preview_29Nov.html', 'out/mac_email_daily.png'], ['/mnt/project-files/morning-news/preview_mood_1Dec.html', 'out/mac_email_news.png'], ['/mnt/project-files/wealth-plan/email_wealth_section_preview.html', 'out/mac_email_wealth.png']]) {
    await p.goto('file://' + f); await p.waitForTimeout(800); const h = await p.evaluate(() => document.documentElement.scrollHeight);
    await p.screenshot({ path: o, clip: { x: 0, y: 0, width: 760, height: Math.min(h, 2600) } }); console.log(o, h); }
  await b.close(); })();
