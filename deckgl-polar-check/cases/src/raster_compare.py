import json
from PIL import Image, ImageDraw
cases = {c['name']: c for c in json.load(open('rasters/cases.json'))}
res = {(r['case'], r['resolution']): r for r in json.load(open('out/rasters/results.json'))}
for name, c in cases.items():
    W = Image.new('RGB', (1200, 600 + 64), 'white'); d = ImageDraw.Draw(W)
    d.text((8, 4), f"{name}: {c['description']}", fill='black')
    d.text((8, 22), f"bend {c['bend']:.4f} (warning threshold 0.005)   one-quad error {c['maxError_m']/1000:.1f} km = {c['maxErrorPixelsAt600']:.1f} px with the image filling 600 px   red: cell lines drawn as paths in the source CRS", fill='black')
    for i, rr in enumerate([0, 72]):
        r = res[(name, rr)]
        W.paste(Image.open(f'out/rasters/{name}.res{rr}.png').convert('RGB'), (600 * i, 64))
        d.text((600 * i + 8, 44), f"resolution {rr}: warning {'shown' if r['warned'] else 'not shown'}", fill='black')
    W.save(f'out/rasters/{name}.compare.png')
