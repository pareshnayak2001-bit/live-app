const { chromium, ctx } = require('./lib'); const S = require('./sample');
const mobile = process.argv[2] === 'phone';
const click = (p, sel) => p.evaluate(sel => { const e = document.querySelector(sel); if (!e) return 0; e.click(); return 1; }, sel);
(async () => {
  const b = await chromium.launch(); const c = await ctx(b, mobile, S); const p = await c.newPage();
  await p.clock.install({ time: new Date('2026-12-10T15:30:00Z') });
  await p.goto('https://pareshnayak2001-bit.github.io/live-app/'); await p.waitForTimeout(6000);
  const pre = mobile ? 'phone' : 'mac', vw = p.viewportSize();
  const shot = async (n, full, maxH) => { await p.waitForTimeout(1500); const h = await p.evaluate(() => document.documentElement.scrollHeight);
    await p.screenshot({ path: `out/${pre}_${n}.png`, fullPage: !!full, ...(full ? { clip: { x: 0, y: 0, width: vw.width, height: Math.min(h, maxH || 2600) } } : {}) }); console.log('ok', n); };
  // settings
  await click(p, '#gear'); await shot('settings', false);
  await p.getByRole('button', { name: 'Close', exact: true }).first().click().catch(() => {});
  // stock card from MID 10
  await click(p, '[data-v=paper]'); await p.waitForTimeout(800); await click(p, '[data-psel="mid10"]'); await p.waitForTimeout(1200);
  await click(p, 'tr[data-s="SONACOMS"], [data-s="SONACOMS"]'); await p.waitForTimeout(3000); await shot('drawer', false);
  // drawer scrolled: screenshot drawer element full
  const dr = await p.evaluate(() => { const d = document.querySelector('#drawer, .drawer, aside'); return d ? (d.id || d.className) : null; }); console.log('drawer el', dr);
  for (let i = 1; i <= 3; i++) { await p.evaluate(() => { const d = [...document.querySelectorAll('*')].find(e => e.scrollHeight > e.clientHeight + 50 && getComputedStyle(e).overflowY.match(/auto|scroll/) && e.getBoundingClientRect().width > 300 && e.offsetParent); if (d) d.scrollTop += d.clientHeight * 0.9; }); await shot('drawer' + (i + 1), false); }
  await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  // detail mode (⋯) on Today
  await click(p, '[data-v=today]'); await click(p, '#detail'); await shot('today_full', true, mobile ? 2400 : 2600); await click(p, '#detail');
  // hidden lists
  await click(p, '[data-v=lists]');
  for (const l of ['qual', 'top', 'ipo']) { await click(p, '[data-v=lists]'); await p.waitForTimeout(500); await click(p, `[data-sel="${l}"]`); await p.waitForTimeout(2000); await p.evaluate(() => scrollTo(0,0)); await shot('list_' + l, true, 2400); }
  // risk: open stress detail + breadth
  await click(p, '[data-v=lists]'); await p.waitForTimeout(500); await click(p, '[data-gov=risk]'); await p.waitForTimeout(1500);
  const opened = await p.evaluate(() => { const s = [...document.querySelectorAll('summary, [data-rk], .card h3, button')].filter(e => /Stress score in detail|Market breadth/.test(e.textContent)); s.slice(0,2).forEach(e => e.click()); return s.length; }); console.log('risk opened', opened);
  await shot('risk_open', true, 4000);
  await b.close();
})();
