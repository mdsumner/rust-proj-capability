// Screenshots each raster case with the PR build at resolution 0 and 72, and records the console warnings.
const {chromium} = require('playwright');
const fs = require('fs');
const [,, base] = process.argv;
const cases = JSON.parse(fs.readFileSync('rasters/cases.json'));
(async () => {
  const browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
  const page = await browser.newPage({viewport: {width: 600, height: 600}});
  fs.mkdirSync('out/rasters', {recursive: true});
  const results = [];
  let consoleWarnings = [];
  page.on('console', m => { if (m.type() === 'warning') consoleWarnings.push(m.text()); });
  for (const c of cases) {
    for (const res of [0, 72]) {
      consoleWarnings = [];
      await page.goto(`${base}raster-pr.html?case=${c.name}&res=${res}`);
      let timeout = false;
      try { await page.waitForFunction(() => window.__state && window.__state.ready, null, {timeout: 30000}); } catch (e) { timeout = true; }
      await page.waitForTimeout(500);
      await page.screenshot({path: `out/rasters/${c.name}.res${res}.png`});
      const st = await page.evaluate(() => window.__state);
      st.warnings = consoleWarnings.filter(w => !w.includes('GL Driver'));
      const warned = st.warnings.some(w => w.includes('bends this image'));
      results.push({case: c.name, resolution: res, warned, warnings: st.warnings, errors: st.errors, timeout});
      console.log(c.name, res, 'warned=' + warned, JSON.stringify(st.errors).slice(0, 160), timeout ? 'TIMEOUT' : '');
    }
  }
  fs.writeFileSync('out/rasters/results.json', JSON.stringify(results, null, 1));
  await browser.close();
})();
