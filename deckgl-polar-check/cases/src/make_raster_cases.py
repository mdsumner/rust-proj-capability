# Raster cases: a checker image placed by its bounds in a source CRS, drawn in a view CRS.
# For each case: the BitmapLayer bend metric of #11908 (edge midpoints of the two drawn triangles,
# as a fraction of the longer projected diagonal) and the largest true error of the one-quad mesh
# (dense interior sampling), as a fraction of the diagonal and in pixels when the image fills 600 px.
import json, math
import numpy as np
from PIL import Image, ImageDraw
from pyproj import Transformer

N = 512
im = Image.new('RGBA', (N, N)); d = ImageDraw.Draw(im)
for i in range(8):
    for j in range(8):
        d.rectangle([i * 64, j * 64, i * 64 + 63, j * 64 + 63], fill=(250, 200, 80, 200) if (i + j) % 2 else (90, 160, 230, 200))
for k in range(0, N + 1, 64):
    d.line([(k, 0), (k, N)], fill=(0, 0, 0, 255), width=3); d.line([(0, k), (N, k)], fill=(0, 0, 0, 255), width=3)
im.save('rasters/checker.png')

S3031 = '+proj=stere +lat_0=-90 +lat_ts=-71 +lon_0=0 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs'
# The NSIDC south polar grid on WGS 84. EPSG:3412 is the same projection on the Hughes 1980 ellipsoid.
S3976 = '+proj=stere +lat_0=-90 +lat_ts=-70 +lon_0=0 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs'
LAEA_S = '+proj=laea +lat_0=-90 +lon_0=0 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs'
UTM58S = '+proj=utm +zone=58 +south +datum=WGS84 +units=m +no_defs'
LL = 'EPSG:4326'

def tile3976(x0, y0, size):
    return [x0, y0, x0 + size, y0 + size]
cases = [
 ('nsidc-grid-in-3031', 'EPSG:3976 full grid (7900 x 8300 km) in an EPSG:3031 view', S3976, S3031, [-3950000, -3950000, 3950000, 4350000]),
 ('nsidc-grid-in-laea', 'EPSG:3976 full grid in a south polar LAEA view', S3976, LAEA_S, [-3950000, -3950000, 3950000, 4350000]),
 ('nsidc-1600km-in-laea', 'EPSG:3976 tile 1600 km (Ross Sea) in a south polar LAEA view', S3976, LAEA_S, tile3976(-800000, -2000000, 1600000)),
 ('nsidc-400km-in-laea', 'EPSG:3976 tile 400 km (Ross Sea) in a south polar LAEA view', S3976, LAEA_S, tile3976(-200000, -1400000, 400000)),
 ('lonlat-cap-in-3031', 'Longitude/latitude grid -180..180, -90..-60 in an EPSG:3031 view', LL, S3031, [-180, -90, 180, -60]),
 ('lonlat-10x5deg-in-3031', 'Longitude/latitude tile 160..170 E, 75..70 S in an EPSG:3031 view', LL, S3031, [160, -75, 170, -70]),
 ('lonlat-1x1deg-in-3031', 'Longitude/latitude tile 166..167 E, 78..77 S in an EPSG:3031 view', LL, S3031, [166, -78, 167, -77]),
 ('utm58s-100km-in-3031', 'UTM 58 S tile 100 km near McMurdo in an EPSG:3031 view', UTM58S, S3031, [500000, 1300000, 600000, 1400000]),
 ('3031-tile-in-3031', 'EPSG:3031 tile in an EPSG:3031 view (same CRS)', S3031, S3031, [-500000, -1500000, 500000, -500000]),
]
def mid(a, b): return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
out = []
for name, desc, src, view, (l, b, r, t) in cases:
    tr = Transformer.from_crs(src, view, always_xy=True)
    P = lambda p: np.array(tr.transform(p[0], p[1]))
    corners = [[l, b], [l, t], [r, t], [r, b]]  # deck order: bottom-left, top-left, top-right, bottom-right
    C = [P(p) for p in corners]
    size = max(np.hypot(*(C[0] - C[2])), np.hypot(*(C[1] - C[3])))
    bend = 0.0
    for i, j in [(0, 1), (1, 2), (2, 3), (3, 0), (0, 2)]:
        bend = max(bend, np.hypot(*(P(mid(corners[i], corners[j])) - (C[i] + C[j]) / 2)))
    bend = bend / size if size > 0 else 0.0
    # true error of the two triangles (0,1,2) and (0,2,3) over a 101 x 101 grid
    err = 0.0
    for u in np.linspace(0, 1, 101):
        for v in np.linspace(0, 1, 101):
            x, y = l + u * (r - l), b + v * (t - b)
            # barycentric in source space for triangle split along corner 0 - corner 2 (bl - tr)
            if v >= u:  # triangle bl, tl, tr
                q = C[0] + v * (C[1] - C[0]) + u * (C[2] - C[1])
            else:       # triangle bl, tr, br
                q = C[0] + u * (C[3] - C[0]) + v * (C[2] - C[3])
            e = np.hypot(*(P([x, y]) - q))
            if np.isfinite(e): err = max(err, e)
    rel = err / size if size > 0 else 0.0
    out.append({'name': name, 'description': desc, 'sourceCrs': src, 'viewCrs': view, 'bounds': [l, b, r, t],
                'bend': round(bend, 6), 'warns_expected_by_threshold': bool(bend > 0.005), 'maxErrorFraction': round(rel, 6),
                'maxErrorPixelsAt600': round(rel * 600 * math.sqrt(2), 2), 'maxError_m': round(err, 1)})
for o in out:
    if o['name'] == 'lonlat-cap-in-3031':
        o['center'] = [0, -90]; o['zoom'] = 2.6
json.dump(out, open('rasters/cases.json', 'w'), indent=1)
for o in out:
    print(f"{o['name']:26s} bend={o['bend']:.5f} err={o['maxErrorFraction']:.5f} px600={o['maxErrorPixelsAt600']:7.2f} err_m={o['maxError_m']}")
