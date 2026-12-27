const {chromium} = require('playwright');
const [,, url, expr] = process.argv;
(async () => {
  const b = await chromium.launch({args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p = await b.newPage({viewport: {width: 900, height: 900}});
  await p.goto(url);
  await p.waitForFunction(() => window.__state && window.__state.ready, null, {timeout: 60000});
  console.log(JSON.stringify(await p.evaluate(expr)));
  await b.close();
})();
