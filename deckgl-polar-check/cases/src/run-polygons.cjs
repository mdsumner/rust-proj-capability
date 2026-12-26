// Screenshots every polygon case with deck.gl 10.0.0 and with the PR build; writes out/polygons/*.png and results.json.
const {chromium} = require('playwright');
const fs = require('fs');
const [,, base] = process.argv;
const cases = JSON.parse(fs.readFileSync('polygons/cases.json'));
(async () => {
  const browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
  const page = await browser.newPage({viewport: {width: 600, height: 600}});
  fs.mkdirSync('out/polygons', {recursive: true});
  const results = [];
  const runs = [];
  for (const c of cases) {
    runs.push({c, tag: 'deck-10.0.0', url: `polygon-npm.html?case=${c.name}`});
    runs.push({c, tag: 'deck-pr', url: `polygon-pr.html?case=${c.name}`});
    if (typeof c.geographicClip === 'object') runs.push({c, tag: 'deck-pr-clip-true', url: `polygon-pr.html?case=${c.name}&clip=true`, clipTrue: true});
  }
  for (const r of runs) {
    let url = base + r.url;
    if (r.clipTrue) url = url.replace('&clip=true', '');
    await page.goto(r.clipTrue ? url + '&cliptrue=1' : url);
    let timeout = false;
    try { await page.waitForFunction(() => window.__state && window.__state.ready, null, {timeout: 30000}); } catch (e) { timeout = true; }
    await page.waitForTimeout(500);
    await page.screenshot({path: `out/polygons/${r.c.name}.${r.tag}.png`});
    const st = await page.evaluate(() => window.__state);
    results.push({case: r.c.name, run: r.tag, errors: st.errors, warnings: st.warnings, frame: st.frame, timeout});
    console.log(r.c.name, r.tag, JSON.stringify(st.errors).slice(0, 200));
  }
  fs.writeFileSync('out/polygons/results.json', JSON.stringify(results, null, 1));
  await browser.close();
})();
