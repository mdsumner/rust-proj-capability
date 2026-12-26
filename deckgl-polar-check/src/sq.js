import {Deck, _CustomProjectionView as CustomProjectionView} from '@deck.gl/core';
import {PolygonLayer, PathLayer, ScatterplotLayer} from '@deck.gl/layers';
const q = new URLSearchParams(location.search);
const crs = q.get('crs') || '+proj=laea +lat_0=-90 +lon_0=0 +datum=WGS84 +units=m';
const res = Number(q.get('res') || 0);
const lon = Number(q.get('lon') || -68), lat = Number(q.get('lat') || -67.5);
const d = Number(q.get('d') || 1);
const sq = [[lon - d, lat - d/2], [lon + d, lat - d/2], [lon + d, lat + d/2], [lon - d, lat + d/2], [lon - d, lat - d/2]];
window.__state = {ready: false, errors: []};
const deck = new Deck({
  parent: document.getElementById('map'), deviceProps: {type: 'webgl'},
  views: new CustomProjectionView({crs, resolution: res}),
  initialViewState: {center: [lon, lat, 0], zoom: Number(q.get('zoom') || 6)},
  layers: [
    new PolygonLayer({id: 'sq', data: [{p: sq}], getPolygon: o => o.p, getFillColor: [255, 0, 0, 120], getLineColor: [255,0,0], getLineWidth: 2, lineWidthUnits: 'pixels'}),
    new PathLayer({id: 'path', data: [sq], getPath: o => o, getColor: [0, 0, 255], getWidth: 1, widthUnits: 'pixels'}),
    new ScatterplotLayer({id: 'pts', data: sq.slice(0, 4), getPosition: o => o, getRadius: 4, radiusUnits: 'pixels', getFillColor: [0, 160, 0]})
  ],
  onError: e => window.__state.errors.push(String(e)),
  onAfterRender: () => { if (deck.props.layers.every(l => l.isLoaded)) window.__state.ready = true; }
});
window.deck = deck;
