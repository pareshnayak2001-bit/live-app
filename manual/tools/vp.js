const { chromium, ctx } = require('./lib'); const S = require('./sample');
(async () => { const b = await chromium.launch(); const c = await ctx(b, true, S); const p = await c.newPage();
  await p.clock.install({ time: new Date('2026-12-10T15:30:00Z') });
  await p.goto('https://pareshnayak2001-bit.github.io/live-app/'); await p.waitForTimeout(6000);
  await p.screenshot({ path: 'out/phone_today_vp.png' }); await b.close(); })();
