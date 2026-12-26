import json
S3031 = '+proj=stere +lat_0=-90 +lat_ts=-71 +lon_0=0 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs'
S3413 = '+proj=stere +lat_0=90 +lat_ts=70 +lon_0=-45 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs'
EQE = '+proj=eqearth +lon_0=0 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs'
def ring(lat, step=1):
    r = [[float(lon), lat] for lon in range(-180, 180, step)]
    return r + [r[0]]
def fc(geoms):
    return {'type': 'FeatureCollection', 'features': [{'type': 'Feature', 'properties': {}, 'geometry': g} for g in geoms]}
# ne_110m_land.geojson from https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/
ne = json.load(open('ne_110m_land.geojson'))
ant = [f['geometry'] for f in ne['features'] if min(c[1] for c in (f['geometry']['coordinates'][0] if f['geometry']['type']=='Polygon' else f['geometry']['coordinates'][0][0])) < -85][0]
ross = json.load(open('../data/ross_joined.json'))['features'][0]['geometry']
cases = [
 ('antarctica-ne110m', 'Natural Earth 1:110m Antarctica, closed along -90 (pole vertices)', S3031, ant, True, [0,-90], 1.9),
 ('ring-60s-no-pole-vertices', 'Ring at 60 S, 1 degree steps, no pole vertices', S3031, {'type':'Polygon','coordinates':[ring(-60)]}, {'enclosedPole':'south'}, [0,-90], 1.9),
 ('cap-60s-360-steps', 'Cap south of 60 S: corners at +-180, steps of exactly 360 degrees along 60 S and -90', S3031, {'type':'Polygon','coordinates':[[[-180,-60],[180,-60],[180,-90],[-180,-90],[-180,-60]]]}, True, [0,-90], 1.9),
 ('band-60s-70s-360-steps', 'Band 60 S to 70 S as one ring with steps of exactly 360 degrees, no pole vertices', S3031, {'type':'Polygon','coordinates':[[[-180,-60],[180,-60],[180,-70],[-180,-70],[-180,-60]]]}, True, [0,-90], 1.9),
 ('sector-across-180-to-pole', 'Sector 160 E to 160 W, 70 S to the pole (pole vertices, short pole edge)', S3031, {'type':'Polygon','coordinates':[[[160,-70],[-160,-70],[-160,-90],[160,-90],[160,-70]]]}, True, [180,-80], 2.8),
 ('ross-sea-across-180', 'Natural Earth 1:10m Ross Sea joined into one ring across 180', S3031, ross, True, [180,-78], 3.2),
 ('annulus-60s-hole-70s', 'Ring at 60 S with a hole at 70 S, no pole vertices', S3031, {'type':'Polygon','coordinates':[ring(-60), ring(-70)[::-1]]}, {'enclosedPole':'south'}, [0,-90], 1.9),
 ('arctic-ring-70n', 'Ring at 70 N, 1 degree steps, no pole vertices, EPSG:3413 view', S3413, {'type':'Polygon','coordinates':[ring(70)]}, {'enclosedPole':'north'}, [0,90], 1.9),
 ('ross-sea-equal-earth', 'Ross Sea ring across 180 in Equal Earth (lon_0=0), seam at 180', EQE, ross, True, [180,-70], 1.6),
 ('track-across-180', 'LineString McMurdo to Cape Colbeck across 180', S3031, {'type':'LineString','coordinates':[[166.67,-77.6],[172,-77.9],[178,-78.1],[-176,-78.3],[-170,-78.4],[-164.2,-78.5],[-158,-77.2]]}, True, [180,-79], 3.6),
]
index = []
for name, desc, crs, geom, clip, center, zoom in cases:
    json.dump(fc([geom]), open(f'polygons/{name}.geojson', 'w'))
    index.append({'name': name, 'description': desc, 'crs': crs, 'file': f'{name}.geojson', 'geographicClip': clip, 'center': center, 'zoom': zoom, 'resolution': 72})
json.dump(index, open('polygons/cases.json', 'w'), indent=1)
print(len(index))
