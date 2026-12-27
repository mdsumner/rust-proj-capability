# deck.gl CustomProjectionView: polar data check

Date: 2026-12-25. Tested deck.gl 10.0.0 (npm) and visgl/deck.gl#11386 at 14939b8.
Context: visgl/deck.gl#10739.

## Cases (2026-12-26)

`cases/` holds small polar and antimeridian cases (polygons, paths, rasters in another CRS, CRS loading)
run against deck.gl 10.0.0 and visgl/deck.gl#11907 + #11908. See `cases/README.md`.

## Data

- Natural Earth 50m land and Antarctic ice shelves, south of 60 S (`data/land.json`, `data/shelves.json`). Public domain.
- Natural Earth 10m Ross Sea, joined into one ring across 180 (`data/ross_joined.json`), and the
  Natural Earth (split at 180) version in [ESRI:102020](https://spatialreference.org/ref/esri/102020/)
  metres (`data/ross_102020.json`) with the ESRI WKT1 text (`data/esri102020.prj`).
- AMSR2 ASI sea ice concentration, 2026-12-24, 6.25 km, [EPSG:3412](https://spatialreference.org/ref/epsg/3412/)
  (University of Bremen, https://data.seaice.uni-bremen.de/; Spreen, Kaleschke and Heygster 2008,
  doi:10.1029/2005JC003384), rendered to `data/seaice.png` (15-100 percent). Bounds -3950000 -3950000 3950000 4350000.

`src/prep.py` remakes `data/` from the downloads listed at its top.

## Figures

- `figures/fig0-overview.png`: all layers, 10.0.0, [EPSG:3031](https://spatialreference.org/ref/epsg/3031/) view, resolution 0.
- `figures/fig1-ross-across-180.png`: Ross Sea in WGS84 (red), Ross Sea in ESRI:102020 (blue), path across 180 (green).
  10.0.0 resolution 0, 10.0.0 resolution 72, #11386 resolution 72 with `_geographicClip: true`.
- `figures/fig2-60S-ring.png`: 60 S ring with no pole vertices. 10.0.0 resolution 0, 10.0.0 resolution 72,
  #11386 resolution 72 with `_geographicClip: {enclosedPole: 'south'}`.
- `figures/fig3-raster-3412-in-laea.png`: EPSG:3412 raster in a south polar LAEA view, resolution 0 and 72.

## Run

```
npm install
npx esbuild src/app.js --bundle --format=esm --outfile=dist/npm.js
python3 -m http.server 8765
# open http://localhost:8765/npm.html?res=72&zoom=4.2&lon=180&lat=-79
```

Query parameters (see the top of `src/app.js`): `crs` (3031, laea, ross = EPSG:3031 with lon_0=180),
`res` (view resolution), `clip=1` (`_geographicClip: true`), `poly=1` (draw GeoJSON with PolygonLayer),
`pole=1` (`enclosedPole: 'south'` on the 60 S ring), `layers`
(land,shelves,ross,ross102020,seaice,grat,stations,track,treaty), `zoom`, `lon`, `lat`, `bearing`.

Build against #11386 (core and layers from the PR checkout; aliasing only layers gives a shader module name collision):

```
git clone https://github.com/visgl/deck.gl pr && git -C pr fetch origin pull/11386/head && git -C pr checkout FETCH_HEAD
NODE_PATH=node_modules npx esbuild src/app.js --bundle --format=esm --outfile=dist/pr.js \
  --alias:@deck.gl/layers=./pr/modules/layers/src --alias:@deck.gl/core=./pr/modules/core/src \
  --resolve-extensions=.ts,.js,.tsx --define:__VERSION__='"pr11386"'
# open pr.html
```

Screenshots (Playwright, headless Chromium with SwiftShader WebGL):

```
node src/shot.cjs http://localhost:8765/ out "ross-res72=npm.html?res=72&zoom=4.2&lon=180&lat=-79"
node src/drag.cjs "http://localhost:8765/npm.html?res=0&zoom=3&lon=0&lat=-75" out/drag.png
```

`src/sq.js` (`sq.html`) is a small check that polygon, path and point positions agree in the LAEA view.

## Raster offset numbers

McMurdo 104 km and Rothera 189 km: EPSG:3412 to LAEA exactly (pyproj), compared with linear
interpolation inside the two triangles of the EPSG:3412 bounds quad (the `resolution: 0` mesh).
