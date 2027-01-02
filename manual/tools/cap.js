const { chromium, ctx } = require('./lib'); const S = require('./sample');
const fs = require('fs'); fs.mkdirSync('out', { recursive: true });
const mobile = process.argv[2] === 'phone'; const only = process.argv[3];
const SCREENS = [
  ['today', [['[data-v=today]']]],
  ['explore', [['[data-v=lists]']]],
  ['heat', [['[data-v=lists]'], ['[data-gov=heat]']]],
  ...['mid10','mid10b','growth10','growth20','growth30','q10','q30','midsmall','main','nitin9','real'].map(id => ['paper_' + id, [['[data-v=paper]'], [`[data-psel="${id}"]`]]]),
  ...[['mine',['daily','imp','stocks','watch','all','rate']],['qual',['multi','strong','growth','brands','smart','qual']],['ideas',['themes','tight','nitin','verdict','epspe','setups','top','ipo']]]
     .flatMap(([g, ls]) => ls.map(l => ['list_' + l, [['[data-v=lists]'], [`[data-sel="${l}"]`]]])),
  ['risk', [['[data-v=lists]'], ['[data-gov=risk]']]],
  ...['real','score','paper','wealth','funds','rebal','diary'].map(k => ['my_' + k, [['[data-v=my]'], [`[data-book="${k}"]`]]]),
  ['more', [['[data-v=lists]'], ['[data-gov=more]']]],
];
(async () => {
  const b = await chromium.launch();
  const c = await ctx(b, mobile, S);
  const p = await c.newPage();
  await p.clock.install({ time: new Date('2026-12-10T15:30:00Z') });
  await p.goto('https://pareshnayak2001-bit.github.io/live-app/');
  await p.waitForTimeout(6000);
  // close settings if open
  for (const t of ['Close']) { const x = p.getByRole('button', { name: t, exact: true }); if (await x.count() && await x.first().isVisible()) await x.first().click().catch(()=>{}); }
  if (!mobile) await p.evaluate(() => { localStorage.setItem('full', 'false'); });
  for (const [name, steps] of SCREENS) {
    if (only && !name.startsWith(only)) continue;
    try {
      for (const [sel] of steps) { const n = await p.evaluate(sel => { const e = document.querySelector(sel); if (!e) return 0; e.click(); return 1; }, sel); if (!n) throw new Error('missing ' + sel); await p.waitForTimeout(900); }
      await p.waitForTimeout(2500); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300);
      const h = await p.evaluate(() => document.documentElement.scrollHeight);
      const vw = p.viewportSize(); const maxH = mobile ? 2400 : 2600;
      await p.screenshot({ path: `out/${mobile ? 'phone' : 'mac'}_${name}.png`, fullPage: true, clip: { x: 0, y: 0, width: vw.width, height: Math.min(h, maxH) } });
      console.log('ok', name, h);
    } catch (e) { console.log('FAIL', name, e.message.split('\n')[0]); }
  }
  await b.close();
})();
