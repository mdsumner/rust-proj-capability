# Prepare the test data. Needs pyproj, shapely, rasterio, numpy, pillow.
# Inputs (download into data/):
#   Natural Earth geojson from https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/
#     ne_50m_land, ne_50m_antarctic_ice_shelves_polys, ne_10m_geography_marine_polys
#   https://data.seaice.uni-bremen.de/amsr2/asi_daygrid_swath/s6250/2026/dec/Antarctic/asi-AMSR2-s6250-20261224-v5.4.tif
import json
import numpy as np
import rasterio
from PIL import Image
from pyproj import CRS, Transformer
from pyproj.enums import WktVersion
from shapely import affinity
from shapely.geometry import Polygon
from shapely.ops import unary_union


def south(fc, lim):
    out = []
    for f in fc['features']:
        g = f['geometry']
        polys = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
        keep = [p for p in polys if min(c[1] for c in p[0]) < lim]
        if keep:
            out.append({'type': 'Feature', 'properties': {'name': f['properties'].get('name')},
                        'geometry': {'type': 'MultiPolygon', 'coordinates': keep}})
    return {'type': 'FeatureCollection', 'features': out}


json.dump(south(json.load(open('data/ne_50m_land.geojson')), -60), open('data/land.json', 'w'))
json.dump(south(json.load(open('data/ne_50m_antarctic_ice_shelves_polys.geojson')), -60), open('data/shelves.json', 'w'))

# Ross Sea: Natural Earth splits it at 180; join the two parts into one ring that crosses 180
mar = json.load(open('data/ne_10m_geography_marine_polys.geojson'))
ross = [f for f in mar['features'] if f['properties'].get('name') == 'Ross Sea'][0]
parts = [Polygon(p[0]) for p in ross['geometry']['coordinates']]
parts = [p if p.bounds[0] >= 0 else affinity.translate(p, 360) for p in parts]
u = unary_union([p.buffer(1e-3, join_style=2) for p in parts]).buffer(-1e-3, join_style=2).simplify(0.001)
ring = [[round(x - 360 if x > 180 else x, 6), round(y, 6)] for x, y in u.exterior.coords]
json.dump({'type': 'FeatureCollection', 'features': [{'type': 'Feature', 'properties': {'name': 'Ross Sea'},
           'geometry': {'type': 'Polygon', 'coordinates': [ring]}}]}, open('data/ross_joined.json', 'w'))

# The same Ross Sea (as split by Natural Earth) in ESRI:102020 metres, plus the ESRI WKT1 .prj text
t = Transformer.from_crs('EPSG:4326', 'ESRI:102020', always_xy=True)
pc = [[[list(t.transform(x, y)) for x, y in r] for r in poly] for poly in ross['geometry']['coordinates']]
json.dump({'type': 'FeatureCollection', 'features': [{'type': 'Feature', 'properties': {'name': 'Ross Sea ESRI:102020'},
           'geometry': {'type': 'MultiPolygon', 'coordinates': pc}}]}, open('data/ross_102020.json', 'w'))
open('data/esri102020.prj', 'w').write(CRS('ESRI:102020').to_wkt(WktVersion.WKT1_ESRI))

# Sea ice concentration (EPSG:3412, bounds -3950000 -3950000 3950000 4350000) to RGBA PNG, 15-100 percent
a = rasterio.open('data/asi-AMSR2-s6250-20261224-v5.4.tif').read(1)
ice = (a >= 15) & (a <= 100)
v = a.astype(np.float32) / 100
rgba = np.zeros(a.shape + (4,), np.uint8)
rgba[..., 0] = np.where(ice, 40 + 215 * v, 0)
rgba[..., 1] = np.where(ice, 80 + 175 * v, 0)
rgba[..., 2] = np.where(ice, 255, 0)
rgba[..., 3] = np.where(ice, 220, 0)
Image.fromarray(rgba).save('data/seaice.png')
