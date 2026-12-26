import json, numpy as np
from pyproj import CRS, Transformer
from pyproj.enums import WktVersion
codes = [('EPSG',3031),('EPSG',3032),('EPSG',3033),('EPSG',3412),('EPSG',3976),('EPSG',3409),('EPSG',6932),
         ('EPSG',5482),('EPSG',32761),('ESRI',102020),('EPSG',3413),('EPSG',3995),('EPSG',3411),('EPSG',6931),('EPSG',32661),('ESRI',102021)]
out = []
for auth, code in codes:
    c = CRS(f'{auth}:{code}')
    north = c.area_of_use.north > 0 and c.area_of_use.south > 0
    lats = np.array([50,60,70,80,89.5]) if north else -np.array([50,60,70,80,89.5])
    if code == 3033: lats = -np.array([60,65,70,75,80])
    lons = np.arange(-180,180,45.0)
    pts = [[float(lo), float(la)] for la in lats for lo in lons]
    t = Transformer.from_crs('EPSG:4326', c, always_xy=True)
    exp = [list(t.transform(lo, la)) for lo, la in pts]
    defs = {'id': f'{auth}:{code}', 'proj4': c.to_proj4(), 'wkt2': c.to_wkt(WktVersion.WKT2_2019), 'projjson': c.to_json_dict()}
    try:
        defs['wkt1_esri'] = c.to_wkt(WktVersion.WKT1_ESRI)
    except Exception as e:
        pass
    try:
        defs['wkt1_gdal'] = c.to_wkt(WktVersion.WKT1_GDAL)
    except Exception:
        pass
    out.append({'name': f'{auth}:{code}', 'title': c.name, 'axis': [a.direction for a in c.axis_info], 'defs': defs, 'points': pts, 'expected': exp})
json.dump(out, open('crs_cases.json','w'))
print(len(out))
