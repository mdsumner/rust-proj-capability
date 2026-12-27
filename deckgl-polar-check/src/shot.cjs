const {chromium} = require('playwright');
const [,, base, outdir, ...cases] = process.argv;
(async () => {
  const browser = await chromium.launch({args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const page = await browser.newPage({viewport: {width: 900, height: 900}});
  const logs = [];
  page.on('console', m => { if (m.type()==='error' || m.type()==='warning') logs.push(m.text().slice(0,400)); });
  page.on('pageerror', e => logs.push('PAGEERROR ' + e.message.slice(0,400)));
  for (const c of cases) {
    const i = c.indexOf('='); const name = c.slice(0, i), path = c.slice(i + 1);
    logs.length = 0;
    await page.goto(base + path);
    try { await page.waitForFunction(() => window.__state && window.__state.ready, null, {timeout: 60000}); } catch (e) { logs.push('TIMEOUT waiting ready'); }
    await page.waitForTimeout(1500);
    await page.screenshot({path: `${outdir}/${name}.png`});
    const st = await page.evaluate(() => window.__state && window.__state.errors);
    console.log(`== ${name}: errors=${JSON.stringify(st)}\n   ${logs.join('\n   ')}`);
  }
  await browser.close();
})();
