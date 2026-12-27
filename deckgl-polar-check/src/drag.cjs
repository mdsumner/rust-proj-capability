const {chromium} = require('playwright');
(async () => {
  const b = await chromium.launch({args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p = await b.newPage({viewport: {width: 900, height: 900}});
  await p.goto(process.argv[2]);
  await p.waitForFunction(() => window.__state && window.__state.ready, null, {timeout: 60000});
  const vs = () => p.evaluate(() => window.__vs && {c: window.__vs.center, z: window.__vs.zoom, b: window.__vs.bearing});
  const proj = () => p.evaluate(() => { const v = deck.getViewports()[0]; return {pole: v.project([0, -90]), mcm: v.project([166.67, -77.85])}; });
  console.log('start', JSON.stringify(await proj()));
  // drag downwards in 4 steps of 100 px: moves the view centre towards and across the pole
  for (let i = 0; i < 6; i++) {
    await p.mouse.move(450, 600); await p.mouse.down(); await p.mouse.move(450, 500, {steps: 8}); await p.mouse.up();
    await p.waitForTimeout(400);
    console.log('pan', i, JSON.stringify(await vs()), JSON.stringify(await proj()));
  }
  // rotate: ctrl+drag horizontally
  await p.keyboard.down('Control');
  await p.mouse.move(300, 450); await p.mouse.down(); await p.mouse.move(600, 450, {steps: 10}); await p.mouse.up();
  await p.keyboard.up('Control');
  await p.waitForTimeout(500);
  console.log('rotate', JSON.stringify(await vs()), JSON.stringify(await proj()));
  await p.screenshot({path: process.argv[3]});
  await b.close();
})();
