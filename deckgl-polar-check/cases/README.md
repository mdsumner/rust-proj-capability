# Polar and antimeridian cases for deck.gl CustomProjectionView

Date: 2026-12-26. Builds tested:

- deck.gl 10.0.0 from npm.
- PR build: visgl/deck.gl#11907 at c8df3f5 (includes #11386 at 522ad99) merged with #11908 at beebaa5;
  `@deck.gl/core` and `@deck.gl/layers` built from source with esbuild. math.gl 5.0.7.

Each case has a small file, the CRS string (in `polygons/cases.json`, `rasters/cases.json`,
`crs/crs_cases.json`) and an image. Views are 600 x 600 px, headless Chromium with SwiftShader WebGL.

## Polygons and paths

Drawn with `GeoJsonLayer` (WGS84 source) at view `resolution: 72`, with the `_geographicClip` value shown.
Each image shows deck.gl 10.0.0, the PR build, and an expected image. Expected images
(`polygons/expected/`) are made with pyproj, shapely and matplotlib: each edge follows the shortest
longitude step, a step of exactly 360 degrees is a full turn, edges are densified in longitude and
latitude and then projected, and Equal Earth rings are cut at 180.

| case | description | view CRS | `_geographicClip` | deck.gl 10.0.0 | PR build |
|---|---|---|---|---|---|
| [antarctica-ne110m](polygons/compare/antarctica-ne110m.png) | Natural Earth 1:110m Antarctica, closed along -90 (pole vertices) | EPSG:3031 | `true` | as expected | as expected |
| [ring-60s-no-pole-vertices](polygons/compare/ring-60s-no-pole-vertices.png) | Ring at 60 S, 1 degree steps, no pole vertices | EPSG:3031 | `{"enclosedPole": "south"}` | no fill | as expected; with `true` it throws "requires enclosedPole" |
| [cap-60s-360-steps](polygons/compare/cap-60s-360-steps.png) | Cap south of 60 S: corners at +-180, steps of exactly 360 degrees along 60 S and -90 | EPSG:3031 | `true` | as expected | as expected |
| [band-60s-70s-360-steps](polygons/compare/band-60s-70s-360-steps.png) | Band 60 S to 70 S as one ring with steps of exactly 360 degrees, no pole vertices | EPSG:3031 | `true` | as expected | as expected |
| [sector-across-180-to-pole](polygons/compare/sector-across-180-to-pole.png) | Sector 160 E to 160 W, 70 S to the pole (pole vertices, short pole edge) | EPSG:3031 | `true` | fills the other 320 degrees | as expected |
| [ross-sea-across-180](polygons/compare/ross-sea-across-180.png) | Natural Earth 1:10m Ross Sea joined into one ring across 180 | EPSG:3031 | `true` | drawn the long way round | as expected |
| [annulus-60s-hole-70s](polygons/compare/annulus-60s-hole-70s.png) | Ring at 60 S with a hole at 70 S, no pole vertices | EPSG:3031 | `{"enclosedPole": "south"}` | no fill | as expected; with `true` it throws "requires enclosedPole" |
| [arctic-ring-70n](polygons/compare/arctic-ring-70n.png) | Ring at 70 N, 1 degree steps, no pole vertices, EPSG:3413 view | EPSG:3413 | `{"enclosedPole": "north"}` | no fill | as expected; with `true` it throws "requires enclosedPole" |
| [ross-sea-equal-earth](polygons/compare/ross-sea-equal-earth.png) | Ross Sea ring across 180 in Equal Earth (lon_0=0), seam at 180 | Equal Earth | `true` | strip across the whole map | as expected |
| [track-across-180](polygons/compare/track-across-180.png) | LineString McMurdo to Cape Colbeck across 180 | EPSG:3031 | `true` | full circle round the pole | as expected |

The stroke from the pole along 180 in `antarctica-ne110m`, `cap-60s-360-steps` and `band-60s-70s-360-steps`
is an edge of the source ring.

## Rasters in a CRS that differs from the view

`BitmapLayer` with `coordinateSystem` set to the source CRS and `bounds` in source units, image `rasters/checker.png`.
The red lines are the image's cell lines drawn as `PathLayer` paths in the source CRS, densified to 256 segments,
so the black cell lines of the image should lie on them. Each image shows `resolution: 0` and `resolution: 72` (PR build).

- bend: the #11908 metric (edge midpoints of the two drawn triangles, as a fraction of the longer projected diagonal),
  computed with pyproj in `src/make_raster_cases.py`. The warning threshold is 0.005.
- one-quad error: the largest distance between the true position and the two-triangle interpolation over a
  101 x 101 grid of the image, in metres, and in pixels when the image's diagonal is 600 x sqrt(2) px.
- warning: whether the "bends this image" warning reached the browser console at `resolution: 0`.
  No case warns at `resolution: 72`.

| case | description | bend | one-quad error | error, image filling 600 px | warning at resolution 0 |
|---|---|---|---|---|---|
| [nsidc-grid-in-3031](rasters/compare/nsidc-grid-in-3031.png) | EPSG:3976 full grid (7900 x 8300 km) in an EPSG:3031 view | 0.0000 | 0.0 km | 0.0 px | not shown |
| [nsidc-grid-in-laea](rasters/compare/nsidc-grid-in-laea.png) | EPSG:3976 full grid in a south polar LAEA view | 0.0173 | 224.0 km | 17.7 px | shown |
| [nsidc-1600km-in-laea](rasters/compare/nsidc-1600km-in-laea.png) | EPSG:3976 tile 1600 km (Ross Sea) in a south polar LAEA view | 0.0048 | 11.6 km | 4.3 px | not shown |
| [nsidc-400km-in-laea](rasters/compare/nsidc-400km-in-laea.png) | EPSG:3976 tile 400 km (Ross Sea) in a south polar LAEA view | 0.0012 | 0.7 km | 1.0 px | not shown |
| [lonlat-cap-in-3031](rasters/compare/lonlat-cap-in-3031.png) | Longitude/latitude grid -180..180, -90..-60 in an EPSG:3031 view | 2.0000 | 6666.3 km | 1697.1 px | shown |
| [lonlat-10x5deg-in-3031](rasters/compare/lonlat-10x5deg-in-3031.png) | Longitude/latitude tile 160..170 E, 75..70 S in an EPSG:3031 view | 0.0387 | 25.0 km | 32.9 px | shown |
| [lonlat-1x1deg-in-3031](rasters/compare/lonlat-1x1deg-in-3031.png) | Longitude/latitude tile 166..167 E, 78..77 S in an EPSG:3031 view | 0.0043 | 0.5 km | 3.6 px | not shown |
| [utm58s-100km-in-3031](rasters/compare/utm58s-100km-in-3031.png) | UTM 58 S tile 100 km near McMurdo in an EPSG:3031 view | 0.0003 | 0.0 km | 0.2 px | not shown |
| [3031-tile-in-3031](rasters/compare/3031-tile-in-3031.png) | EPSG:3031 tile in an EPSG:3031 view (same CRS) | 0.0000 | 0.0 km | 0.0 px | not shown |

The warning appears in every case where the bend is above 0.005 and in no other case, and the bend
is within 20 percent of the true largest error. With a fixed fraction of 0.005, an image that fills a
600 px view can be off by up to about 4 px without a warning (`nsidc-1600km-in-laea`, `lonlat-1x1deg-in-3031`),
and the error in pixels grows as the view zooms in past the image size.
In `lonlat-cap-in-3031` at `resolution: 0` the image is not drawn (two corners are the pole).

`resolution: 72` does not remove the error for longitude/latitude tiles. It splits the image in steps of
360 / 72 = 5 degrees, so `lonlat-10x5deg-in-3031` becomes 2 x 1 cells: the black lines are visibly off the
red ones, by up to about 10 px in the image shown (12 km, computed for a 2 x 1 mesh with pyproj), and
nothing warns, because the check runs only without a `resolution`. `lonlat-1x1deg-in-3031` is smaller than
one step, so it stays one quad with the same largest error, 0.5 km (split along the other diagonal, so the
two images differ slightly).

The `nsidc-*` cases use the NSIDC south polar grid extent on WGS 84, which is EPSG:3976. EPSG:3412 is the
same projection on the Hughes 1980 ellipsoid; the two differ by about 34 m at 75 S.

## CRS loading and placement

`crs/results.md`: 16 polar CRSs, each given as an identifier, a PROJ string, WKT2 (2019), PROJJSON,
ESRI WKT1 and GDAL WKT1 (all from pyproj 3.x / PROJ), loaded with `projectionEngine.getCRS` from
`@math.gl/geospatial/projection` 5.0.7, which `CustomProjectionView` and layer `coordinateSystem` use.
"ok" means the forward conversion of 40 points (latitudes 50 to 89.5, every 45 degrees of longitude)
is within 1 cm of pyproj and the inverse within 1e-7 degrees (at latitude 89.5 only the inverse latitude
is checked, not the longitude). No loaded CRS placed points in the wrong place.

Load failures:

- Identifiers (`EPSG:3031` etc.) need a resolver.
- WKT2 and PROJJSON for polar Lambert azimuthal equal area with axis `MERIDIAN` annotations
  (EPSG:6931, EPSG:6932, ESRI:102020): "Axis meridians require an outward-facing polar stereographic axis".
  The PROJ string and both WKT1 forms load and are correct.
- WKT2 and PROJJSON for EPSG:3409 (EASE-Grid South, method "Lambert Azimuthal Equal Area (Spherical)", EPSG 1027):
  "Unsupported projection method". The PROJ string and both WKT1 forms load and are correct.

## Run

From this folder, with `../package.json` installed (`npm install` in the parent folder, then link or copy
its `node_modules` here) and the PR checkout at `./pr`:

```
npx esbuild src/polygon-case.js --bundle --format=esm --outfile=dist/polygon-npm.js
npx esbuild src/raster-case.js --bundle --format=esm --outfile=dist/raster-npm.js
NODE_PATH=node_modules npx esbuild src/polygon-case.js --bundle --format=esm --outfile=dist/polygon-pr.js \
  --alias:@deck.gl/layers=./pr/modules/layers/src --alias:@deck.gl/core=./pr/modules/core/src \
  --resolve-extensions=.ts,.js,.tsx --define:__VERSION__='"pr"'
# same for src/raster-case.js -> dist/raster-pr.js
python3 -m http.server 8766
# polygon-pr.html?case=ross-sea-across-180   raster-pr.html?case=nsidc-grid-in-laea&res=0
node src/run-polygons.cjs http://localhost:8766/ && python3 src/make_expected.py && python3 src/triptych.py
node src/run-rasters.cjs http://localhost:8766/ && python3 src/raster_compare.py
python3 src/make_crs_cases.py && node src/crs_check.mjs crs_cases.json crs_results.json
```

`src/make_polygon_cases.py` and `src/make_raster_cases.py` remake the case files.
The Python scripts write into `out/`; the images here were copied from there.
