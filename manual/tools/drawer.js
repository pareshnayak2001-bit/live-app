const { chromium, ctx } = require('./lib'); const S = require('./sample');
const mobile = process.argv[2] === 'phone'; const sym = process.argv[3] || 'SONACOMS';
const click = (p, sel) => p.evaluate(sel => { const e = document.querySelector(sel); if (!e) return 0; e.click(); return 1; }, sel);
(async () => {
  const b = await chromium.launch(); const c = await ctx(b, mobile, S); const p = await c.newPage();
  await p.clock.install({ time: new Date('2026-12-09T15:30:00Z') });
  await p.goto('https://pareshnayak2001-bit.github.io/live-app/'); await p.waitForTimeout(6000);
  const vw = p.viewportSize(); await p.setViewportSize({ width: vw.width, height: 5000 });
  await p.evaluate(s => { window.__s = s; }, sym);
  await click(p, '[data-v=lists]'); await p.waitForTimeout(800); await click(p, '[data-lgrp="mine"]'); await click(p, '[data-lsel="all"]'); await p.waitForTimeout(2000);
  const n = await click(p, `[data-s="${sym}"]`); console.log('clicked', n); await p.waitForTimeout(4000);
  const h = await p.evaluate(() => { const d = document.getElementById('drawer'); const kids = [...d.querySelectorAll('*')]; return Math.max(...kids.map(k => k.getBoundingClientRect().bottom)); });
  console.log('h', h);
  await p.screenshot({ path: `out/${mobile ? 'phone' : 'mac'}_drawer_${sym}.png`, clip: mobile ? { x: 0, y: 0, width: vw.width, height: Math.min(h + 20, 5000) } : { x: 1440 - 560, y: 0, width: 560, height: Math.min(h + 20, 5000) } });
  await b.close();
})();
