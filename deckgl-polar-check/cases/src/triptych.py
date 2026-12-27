import json, sys
from PIL import Image, ImageDraw
cases = json.load(open('polygons/cases.json'))
for c in cases:
    names = [('deck-10.0.0', 'deck.gl 10.0.0'), ('deck-pr', 'PR build (#11907 + #11908)'), ('expected', 'expected (pyproj, shapely)')]
    ims = [Image.open(f"out/polygons/{c['name']}.{n}.png").convert('RGB') for n, _ in names]
    W = Image.new('RGB', (600 * 3, 600 + 48), 'white'); d = ImageDraw.Draw(W)
    d.text((8, 4), f"{c['name']}: {c['description']}   resolution {c['resolution']}, _geographicClip {json.dumps(c['geographicClip'])}", fill='black')
    for i, (im, (_, t)) in enumerate(zip(ims, names)):
        W.paste(im, (600 * i, 48)); d.text((600 * i + 8, 28), t, fill='black')
    W.save(f"out/polygons/{c['name']}.compare.png")
