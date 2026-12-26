# Independent expected images for the polygon cases: pyproj + shapely + matplotlib.
# Edges follow the shortest longitude step; a step of exactly 360 degrees is a full turn.
# Each edge is densified in longitude/latitude, then projected. Equal Earth rings are cut at 180.
import json, math
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.path import Path
from matplotlib.patches import PathPatch
from pyproj import Transformer
from shapely.geometry import Polygon, box
from shapely import affinity

cases = json.load(open('polygons/cases.json'))
frames = {r['case']: r['frame'] for r in json.load(open('out/polygons/results.json')) if r['run'] == 'deck-pr' and r['frame']}

def unroll(ring):
    out = [list(ring[0])]
    for p, q in zip(ring[:-1], ring[1:]):
        d = q[0] - p[0]
        if abs(d) != 360:
            d = (d + 180) % 360 - 180
        out.append([out[-1][0] + d, q[1]])
    return out

def densify(ring, step=0.25):
    out = []
    for p, q in zip(ring[:-1], ring[1:]):
        n = max(1, int(math.ceil(max(abs(q[0] - p[0]), abs(q[1] - p[1])) / step)))
        for i in range(n):
            t = i / n
            out.append([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t])
    out.append(list(ring[-1]))
    return out

for c in cases:
    f = frames[c['name']]
    tr = Transformer.from_crs('EPSG:4326', c['crs'], always_xy=True)
    cx, cy = f['center'][0], f['center'][1]
    mpp, a, W, H = f['metersPerPixel'], f['angle'], f['width'], f['height']
    ex, ey = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a))
    def to_px(lonlat):
        xs, ys = tr.transform([p[0] for p in lonlat], [p[1] for p in lonlat])
        xs, ys = np.array(xs) - cx, np.array(ys) - cy
        return np.column_stack([(xs * ex[0] + ys * ex[1]) / mpp + W / 2, H / 2 - (xs * ey[0] + ys * ey[1]) / mpp])
    g = json.load(open('polygons/' + c['file']))['features'][0]['geometry']
    fig = plt.figure(figsize=(W / 100, H / 100), dpi=100)
    ax = fig.add_axes([0, 0, 1, 1]); ax.set_xlim(0, W); ax.set_ylim(H, 0); ax.axis('off')
    north = c['center'][1] > 0
    s = 1 if north else -1
    for lat in range(10, 81, 10):
        p = to_px([[lon, s * lat] for lon in np.arange(-180, 180.01, 0.5)]); ax.plot(p[:, 0], p[:, 1], color=(0.31, 0.31, 0.31, 0.47), lw=1)
    for lon in range(-180, 180, 30):
        p = to_px([[lon, s * lat] for lat in np.arange(0, 89.01, 0.5)]); ax.plot(p[:, 0], p[:, 1], color=(0.31, 0.31, 0.31, 0.47), lw=1)
    fill = (40 / 255, 110 / 255, 200 / 255, 140 / 255)
    if g['type'] == 'LineString':
        p = to_px(densify(unroll(g['coordinates']))); ax.plot(p[:, 0], p[:, 1], color='black', lw=2)
    else:
        rings = [unroll(r) for r in g['coordinates']]
        parts = []
        if c['crs'].startswith('+proj=eqearth'):
            poly = Polygon(rings[0], rings[1:])
            for shift in (-360, 0, 360):
                piece = affinity.translate(poly, shift).intersection(box(-180, -90, 180, 90))
                for pg in getattr(piece, 'geoms', [piece]):
                    if not pg.is_empty and pg.geom_type == 'Polygon':
                        parts.append([list(pg.exterior.coords)] + [list(i.coords) for i in pg.interiors])
        else:
            parts = [rings]
        for part in parts:
            verts, codes = [], []
            for r in part:
                p = to_px(densify(r))
                verts += p.tolist(); codes += [Path.MOVETO] + [Path.LINETO] * (len(p) - 1)
            ax.add_patch(PathPatch(Path(verts, codes), facecolor=fill, edgecolor='black', lw=1.5))
    fig.savefig(f"out/polygons/{c['name']}.expected.png", dpi=100)
    plt.close(fig)
    print('ok', c['name'])
