// Polar data check for deck.gl 10 CustomProjectionView.
// Query parameters:
//   crs=3031|laea|ortho   target CRS of the view
//   res=<n>               view resolution (subdivision intervals around the earth)
//   clip=1                set _geographicClip on WGS84 polygon/path layers (PR #11386 build only)
//   layers=a,b,c          subset of: land,shelves,ross,ross102020,seaice,grat,stations,track
//   zoom, lon, lat, bearing
import {Deck, _CustomProjectionView as CustomProjectionView} from '@deck.gl/core';
import {GeoJsonLayer as GeoJsonLayer0, PolygonLayer, PathLayer, ScatterplotLayer, BitmapLayer} from '@deck.gl/layers';

const q = new URLSearchParams(location.search);
const CRS = {
  3031: '+proj=stere +lat_0=-90 +lat_ts=-71 +lon_0=0 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs',
  epsg3031: 'EPSG:3031',
  laea: '+proj=laea +lat_0=-90 +lon_0=0 +datum=WGS84 +units=m',
  ross: '+proj=stere +lat_0=-90 +lat_ts=-71 +lon_0=180 +datum=WGS84 +units=m'
};
const crs = CRS[q.get('crs') || '3031'];
const res = Number(q.get('res') || 0);
const clip = q.get('clip') === '1';
const want = new Set((q.get('layers') || 'land,shelves,ross,ross102020,seaice,grat,stations,track').split(','));

const ESRI_102020 = await (await fetch('data/esri102020.prj')).text();
const NSIDC_3412 =
  '+proj=stere +lat_0=-90 +lat_ts=-70 +lon_0=0 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs';

const get = f => fetch(`data/${f}`).then(r => r.json());
const [land, shelves, rossJoined, ross102020] = await Promise.all([
  get('land.json'),
  get('shelves.json'),
  get('ross_joined.json'),
  get('ross_102020.json')
]);

// Graticule in WGS84: parallels as closed full turns, meridians every 30 degrees.
const grat = [];
for (let lat = -80; lat <= -50; lat += 10) {
  const p = [];
  for (let lon = -180; lon <= 180; lon += 2) p.push([lon, lat]);
  grat.push(p);
}
for (let lon = -180; lon < 180; lon += 30) {
  grat.push([
    [lon, -50],
    [lon, -89.9]
  ]);
}

// Stations, some given with 0-360 longitudes as in many Southern Ocean files.
const stations = [
  {name: 'McMurdo', lonlat: [166.67, -77.85]},
  {name: 'Mario Zucchelli', lonlat: [164.12, -74.69]},
  {name: 'Ross Ice Shelf front (0-360)', lonlat: [195.0, -78.3]},
  {name: 'Bay of Whales (0-360)', lonlat: [195.8, -78.5]},
  {name: 'Casey', lonlat: [110.53, -66.28]},
  {name: 'Davis', lonlat: [77.97, -68.58]},
  {name: 'Mawson', lonlat: [62.87, -67.6]},
  {name: 'Rothera (0-360)', lonlat: [291.87, -67.57]},
  {name: 'South Pole', lonlat: [0, -90]}
];

const errors = [];
// poly=1: draw GeoJSON polygons with PolygonLayer, which accepts _geographicClip in PR #11386
const usePolygonLayer = q.get('poly') === '1';
function toPolygons(fc) {
  const out = [];
  for (const f of fc.features) {
    const g = f.geometry;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    for (const p of polys) out.push({polygon: p, name: f.properties && f.properties.name});
  }
  return out;
}
function GeoJsonLayer(props) {
  if (!usePolygonLayer) return new GeoJsonLayer0(props);
  const {data, ...rest} = props;
  return new PolygonLayer({...rest, data: toPolygons(data), getPolygon: d => d.polygon});
}
const clipProps = clip ? {_geographicClip: true} : {};

const layers = [];
if (want.has('seaice')) {
  layers.push(
    new BitmapLayer({
      id: 'seaice-3412',
      coordinateSystem: NSIDC_3412,
      bounds: [-3950000, -3950000, 3950000, 4350000],
      image: 'data/seaice.png'
    })
  );
}
if (want.has('land')) {
  layers.push(
    new GeoJsonLayer({
      id: 'land',
      data: land,
      filled: true,
      stroked: true,
      getFillColor: [200, 200, 200],
      getLineColor: [60, 60, 60],
      getLineWidth: 1,
      lineWidthUnits: 'pixels',
      ...clipProps
    })
  );
}
if (want.has('shelves')) {
  layers.push(
    new GeoJsonLayer({
      id: 'shelves',
      data: shelves,
      filled: true,
      stroked: true,
      getFillColor: [240, 240, 240],
      getLineColor: [120, 120, 120],
      getLineWidth: 1,
      lineWidthUnits: 'pixels',
      ...clipProps
    })
  );
}
if (want.has('ross102020')) {
  layers.push(
    new GeoJsonLayer({
      id: 'ross-esri102020',
      data: ross102020,
      coordinateSystem: ESRI_102020,
      filled: true,
      stroked: true,
      getFillColor: [40, 90, 200, 70],
      getLineColor: [40, 90, 200],
      getLineWidth: 5,
      lineWidthUnits: 'pixels'
    })
  );
}
if (want.has('ross')) {
  layers.push(
    new GeoJsonLayer({
      id: 'ross-joined-4326',
      data: rossJoined,
      filled: true,
      stroked: true,
      getFillColor: [220, 40, 40, 70],
      getLineColor: [220, 40, 40],
      getLineWidth: 2,
      lineWidthUnits: 'pixels',
      ...clipProps
    })
  );
}
if (want.has('grat')) {
  layers.push(
    new PathLayer({
      id: 'graticule',
      data: grat,
      getPath: d => d,
      getColor: [30, 30, 30, 140],
      getWidth: 1,
      widthUnits: 'pixels',
      ...clipProps
    })
  );
}
if (want.has('treaty')) {
  // Antarctic Treaty area boundary, 60 S, as one ring with no pole vertices
  const ring = [];
  for (let lon = -180; lon < 180; lon += 1) ring.push([lon, -60]);
  ring.push([-180, -60]);
  layers.push(
    new PolygonLayer({
      id: 'treaty-60s',
      data: [{polygon: ring}],
      getPolygon: d => d.polygon,
      getFillColor: [255, 200, 0, 60],
      getLineColor: [200, 120, 0],
      getLineWidth: 3,
      lineWidthUnits: 'pixels',
      ...(q.get('pole') === '1' ? {_geographicClip: {enclosedPole: 'south'}} : clipProps)
    })
  );
}
if (want.has('track')) {
  // Constructed ship route McMurdo -> Ross Ice Shelf front -> Bay of Whales -> Cape Colbeck, crossing 180
  layers.push(
    new PathLayer({
      id: 'track',
      data: [[[166.67, -77.6], [172, -77.9], [178, -78.1], [-176, -78.3], [-170, -78.4], [-164.2, -78.5], [-158, -77.2]]],
      getPath: d => d,
      getColor: [0, 150, 60],
      getWidth: 4,
      widthUnits: 'pixels',
      ...clipProps
    })
  );
}
if (want.has('stations')) {
  layers.push(
    new ScatterplotLayer({
      id: 'stations',
      data: stations,
      getPosition: d => d.lonlat,
      getRadius: 6,
      radiusUnits: 'pixels',
      getFillColor: [255, 140, 0],
      getLineColor: [0, 0, 0],
      stroked: true,
      lineWidthMinPixels: 1
    })
  );
}

window.__state = {ready: false, errors};
const deck = new Deck({
  parent: document.getElementById('map'),
  deviceProps: {type: 'webgl'},
  views: new CustomProjectionView({crs, resolution: res, controller: true}),
  initialViewState: {
    center: [Number(q.get('lon') || 0), Number(q.get('lat') || -90), 0],
    zoom: Number(q.get('zoom') || 1.6),
    bearing: Number(q.get('bearing') || 0)
  },
  layers,
  onViewStateChange: ({viewState}) => {
    window.__vs = viewState;
  },
  onError: e => {
    errors.push(String(e && (e.stack || e.message || e)));
    console.error('DECK_ERROR', e);
  },
  onAfterRender: () => {
    const loaded = deck.props.layers.every(l => l.isLoaded);
    if (loaded) window.__state.ready = true;
  }
});
window.deck = deck;
