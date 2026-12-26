// Draws one raster case from rasters/cases.json: a checker image placed by its bounds in the source CRS,
// with the image's cell lines drawn as paths in the source CRS (densified) for comparison.
// Query: case=<name>, res=<n> (view resolution, default 0), lines=0 to leave out the cell lines.
import {Deck, _CustomProjectionView as CustomProjectionView} from '@deck.gl/core';
import {BitmapLayer, PathLayer} from '@deck.gl/layers';

const q = new URLSearchParams(location.search);
const cases = await (await fetch('rasters/cases.json')).json();
const c = cases.find(d => d.name === q.get('case'));
const resolution = Number(q.get('res') || 0);
const [l, b, r, t] = c.bounds;
const lines = [];
for (let k = 0; k <= 8; k++) {
  const x = l + ((r - l) * k) / 8;
  const y = b + ((t - b) * k) / 8;
  const v = [], h = [];
  for (let i = 0; i <= 256; i++) {
    v.push([x, b + ((t - b) * i) / 256]);
    h.push([l + ((r - l) * i) / 256, y]);
  }
  lines.push(v, h);
}
const centerSource = [(l + r) / 2, (b + t) / 2];
window.__state = {ready: false, errors: [], warnings: []};
const origWarn = console.warn;
console.warn = (...args) => {
  window.__state.warnings.push(args.map(String).join(' '));
  origWarn(...args);
};
let fitted = false;
const layers = [
  new BitmapLayer({id: 'raster', coordinateSystem: c.sourceCrs, bounds: [l, b, r, t], image: 'rasters/checker.png'})
];
if (q.get('lines') !== '0') {
  layers.push(
    new PathLayer({
      id: 'cell-lines',
      coordinateSystem: c.sourceCrs,
      data: lines,
      getPath: d => d,
      getColor: [220, 0, 0],
      getWidth: 1.5,
      widthUnits: 'pixels'
    })
  );
}
const deck = new Deck({
  parent: document.getElementById('map'),
  deviceProps: {type: 'webgl'},
  views: new CustomProjectionView({crs: c.viewCrs, resolution}),
  initialViewState: {center: [0, -90, 0], zoom: 1},
  layers,
  onError: e => window.__state.errors.push(String((e && e.message) || e)),
  onAfterRender: () => {
    if (!deck.props.layers.every(layer => layer.isLoaded)) return;
    const v = deck.getViewports()[0];
    if (!fitted && c.center) {
      fitted = true;
      deck.setProps({initialViewState: {center: [...c.center, 0], zoom: c.zoom}});
      return;
    }
    if (!fitted) {
      // Fit the image: centre on its middle and scale its projected diagonal to about 560 pixels.
      fitted = true;
      const src = layers[0].state.packedCrs || null;
      const corners = [[l, b], [r, t], [l, t], [r, b]].map(p => v.project(toLngLat(p)));
      const diag = Math.max(Math.hypot(corners[0][0] - corners[1][0], corners[0][1] - corners[1][1]),
        Math.hypot(corners[2][0] - corners[3][0], corners[2][1] - corners[3][1]));
      const center = toLngLat(centerSource);
      deck.setProps({initialViewState: {center: [...center, 0], zoom: v.zoom + Math.log2(560 / diag)}});
      return;
    }
    window.__state.ready = true;
  }
});
// Source coordinates to longitude/latitude with the engine that deck.gl uses.
import {projectionEngine} from '@math.gl/geospatial/projection';
const srcCrs = c.sourceCrs === 'EPSG:4326' ? null : await projectionEngine.getCRS(c.sourceCrs);
function toLngLat(p) {
  return srcCrs ? srcCrs.converter.WGS84.to([p[0], p[1], 0]).slice(0, 2) : p;
}
