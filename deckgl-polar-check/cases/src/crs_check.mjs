import {projectionEngine} from '@math.gl/geospatial/projection';
import fs from 'fs';
const cases = JSON.parse(fs.readFileSync(process.argv[2]));
const rows = [];
for (const c of cases) {
  for (const [form, def] of Object.entries(c.defs)) {
    let status, maxErr = null, invErr = null;
    try {
      const crs = await projectionEngine.getCRS(def);
      const conv = crs.converter.WGS84;
      maxErr = 0; invErr = 0;
      c.points.forEach((p, i) => {
        const xy = conv.from([p[0], p[1], 0]);
        const e = c.expected[i];
        const d = Math.hypot(xy[0] - e[0], xy[1] - e[1]);
        maxErr = Math.max(maxErr, Number.isFinite(d) ? d : Infinity);
        const ll = conv.to([e[0], e[1], 0]);
        let dl = Math.abs(((ll[0] - p[0] + 540) % 360) - 180);
        if (Math.abs(p[1]) > 89) dl = 0;
        invErr = Math.max(invErr, Number.isFinite(dl) ? Math.max(dl, Math.abs(ll[1] - p[1])) : Infinity);
      });
      status = maxErr < 0.01 && invErr < 1e-7 ? 'ok' : 'WRONG';
    } catch (err) {
      status = 'FAIL: ' + String(err.message || err).split('\n')[0].slice(0, 90);
    }
    rows.push({crs: c.name, form, status, maxErr_m: maxErr === null ? null : Number(maxErr.toPrecision(3)), invErr_deg: invErr === null ? null : Number(invErr.toPrecision(3))});
  }
}
fs.writeFileSync(process.argv[3], JSON.stringify(rows, null, 1));
for (const r of rows) console.log([r.crs, r.form, r.status, r.maxErr_m, r.invErr_deg].join('\t'));
