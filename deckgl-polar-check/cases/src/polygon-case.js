// Draws one polygon or path case from polygons/cases.json in a CustomProjectionView.
// Query: case=<name>, clip=0 to leave out _geographicClip, res=<n> to override the resolution.
import {Deck, _CustomProjectionView as CustomProjectionView} from '@deck.gl/core';
import {GeoJsonLayer, PathLayer} from '@deck.gl/layers';

const q = new URLSearchParams(location.search);
const cases = await (await fetch('polygons/cases.json')).json();
const c = cases.find(d => d.name === q.get('case'));
const data = await (await fetch(`polygons/${c.file}`)).json();
const resolution = q.has('res') ? Number(q.get('res')) : c.resolution;
const clip = q.get('clip') === '0' ? {} : {_geographicClip: q.get('cliptrue') === '1' ? true : c.geographicClip};

// Graticule, drawn without clipping: parallels every 10 degrees and meridians every 30 degrees.
const north = c.center[1] > 0;
const graticule = [];
for (let lat = 10; lat <= 80; lat += 10) {
  const p = [];
  for (let lon = -180; lon <= 180; lon += 2) p.push([lon, north ? lat : -lat]);
  graticule.push(p);
}
for (let lon = -180; lon < 180; lon += 30) {
  const p = [];
  for (let lat = 0; lat <= 89; lat += 1) p.push([lon, north ? lat : -lat]);
  graticule.push(p);
}

window.__state = {ready: false, errors: [], warnings: []};
const origWarn = console.warn;
console.warn = (...args) => {
  window.__state.warnings.push(args.map(String).join(' '));
  origWarn(...args);
};
const deck = new Deck({
  parent: document.getElementById('map'),
  deviceProps: {type: 'webgl'},
  views: new CustomProjectionView({crs: c.crs, resolution}),
  initialViewState: {center: [...c.center, 0], zoom: c.zoom},
  layers: [
    new PathLayer({
      id: 'graticule',
      data: graticule,
      getPath: d => d,
      getColor: [80, 80, 80, 120],
      getWidth: 1,
      widthUnits: 'pixels'
    }),
    new GeoJsonLayer({
      id: 'case',
      data,
      filled: true,
      stroked: true,
      getFillColor: [40, 110, 200, 140],
      getLineColor: [0, 0, 0],
      getLineWidth: 2,
      lineWidthUnits: 'pixels',
      ...clip
    })
  ],
  onError: e => window.__state.errors.push(String((e && e.message) || e)),
  onAfterRender: () => {
    if (!deck.props.layers.every(l => l.isLoaded)) return;
    const v = deck.getViewports()[0];
    const from = v.crs.converter.WGS84.from;
    const center = from([...c.center, 0]);
    const a = from([...v.unproject([v.width / 2 - 50, v.height / 2]), 0]);
    const b = from([...v.unproject([v.width / 2 + 50, v.height / 2]), 0]);
    const metersPerPixel = Math.hypot(b[0] - a[0], b[1] - a[1]) / 100;
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    window.__state.frame = {center, metersPerPixel, angle, width: v.width, height: v.height};
    window.__state.ready = true;
  }
});
