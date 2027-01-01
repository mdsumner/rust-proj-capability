# PROJ ports and rewrites: a benchmark

There are several ports and rewrites of PROJ, in Rust, JavaScript and
WebAssembly. This repository runs them all on the same inputs and compares
each result with PROJ's, using the same judging code for all of them. It
reruns every night against PROJ master. [Approach](docs/approach.md) explains how
the work is organised and what has been decided.

<!-- cards:start -->
<div class="cards" markdown="1">

<div class="card" markdown="1">

**[Projections](results/projections/README.md)**

12 engines on 54 projection setups, judged against PROJ 9.10.0, with a page and a map for each.

proj4rs main: **38 of 40** exact

</div>

<div class="card" markdown="1">

**[PROJ watch](results/tracker/README.md)**

Recent PROJ commits by projection, and whether proj4rs has each one. 38 of 167 PROJ projections are in proj4rs.

**6** ported projections changed upstream in the last 180 days

</div>

<div class="card" markdown="1">

**[CRS study](crs-study.md)**

Which Rust crate can take a CRS and run the transformation: 93 fixtures, 15 columns, PROJ 9.9.0.

best pure Rust: **projicio, 86 of 93** (libproj through proj-sys: 88)

</div>

<div class="card" markdown="1">

**[Approach](docs/approach.md)**

Benchmark first, drafted proj4rs ports second, occasional throwaway spikes third.

proj4rs stays the model

</div>

</div>
<!-- cards:end -->

Engines in the projections suite: proj4rs (the crates.io release, main, and
main as wasm), proj-core, wbprojection, terrio-crs (with its fallback),
xeibe-reproject, projicio (native and as wasm), geodesy, proj4js and
math.gl. To add one, see [engines/README.md](engines/README.md); to add a
projection, see [suites/projections/README.md](suites/projections/README.md).

## Findings so far

- **projicio, a Rust port of PROJ 9.9.0 announced in December 2026, was
  added 2026-12-09** ([docs/projicio.md](docs/projicio.md)). Natively it is
  exact on 53 of the 54 projection setups and close on the last (eqearth,
  where every engine is close); as wasm, also close on wag4 at a pole, as
  proj4rs-wasm is. It is exact on 86 of 93 CRS-study
  fixtures, the same count as the libproj `proj` crate. Two differences
  from PROJ 9.9.0: `+sweep=y` is lost when geos comes from a PROJ string
  CRS (3.19 km), and from OGC:CRS84 it picks an ESRI NAD83 operation PROJ
  does not list (0.815 m). Its wasm module is 9.0 MB (2.4 MB gzipped),
  against 192 KB for proj4rs.

As of 2026-10-21, 54 projection setups:

- **proj4rs main matches PROJ to the millimetre on 36 of the 40 setups it
  supports**, natively and as wasm. On ellipsoidal setups it is within about
  5 nm forward and 3e-11 deg inverse, since main adopted PROJ's newer
  meridional distance and authalic latitude series. Its latest crates.io
  release (0.2.1) supports 29 setups and is only "close" on laea and cea;
  ortho, gnom, omerc, tpers, nsper, cass, eqdc, robin, eqearth, poly and
  sinu are on main only.
- **proj4rs had not followed two PROJ fixes to spherical tmerc.** With `+R`
  and a non-zero `lat_0`, the inverse returned the wrong sign of latitude
  north of lat_0 (fixed in PROJ in 2020,
  [bc0c9f3e](https://github.com/OSGeo/PROJ/commit/bc0c9f3e96dc4a9829f1f3d1e1307b4dd5dd10de));
  the forward was unstable at the equator (PROJ
  [ca23885d](https://github.com/OSGeo/PROJ/commit/ca23885da621269333eb00c5010e2ff2ac3423f0),
  2026-02). Both are offered upstream in
  [3liz/proj4rs#61](https://github.com/3liz/proj4rs/pull/61)
  ([tmerc-sphere](results/projections/pages/tmerc-sphere.md)).
- **math.gl and proj4js agree with each other and differ from PROJ on
  ellipsoidal ortho by 33.7 km** ([ortho](results/projections/pages/ortho.md));
  both compute it on a sphere. math.gl 5.0.0-alpha.18 matches PROJ on 29
  setups.
- **PROJ itself has a short list of concerns**
  ([PROJ concerns](results/projections/proj-concerns.md)), from its own
  round trip and from ports that agree with each other against it. Each has
  a status from suspected to fixed; none has been sent to PROJ yet. Fixes
  are drafted for two ellipsoidal ortho inverse failures (with k_0 or alpha,
  and at a visible pole). Five are confirmed: moll's forward x at the poles is
  112.5 m instead of 0; wintri without `lat_1` uses a different default
  as a CRS (0) than as an operation (about 50.46 deg); igh and its relatives
  cannot invert the south pole; bipc's forward is up to 351 km off where its
  cones meet; and s2 accepts points on the far side of a face.

## How it runs

A nightly workflow (`.github/workflows/benchmark.yml`) builds PROJ master,
recomputes the projections reference, follows proj4rs main, reruns every
engine, and commits the regenerated pages. To run it locally (python3 with
pyproj, cargo, node, and wasm-pack for the proj4rs-wasm column):

```
engines/js/build-proj4rs-wasm.sh       # proj4rs main as a Node wasm module
ORACLE=1 ./run-projections.sh          # PROJ reference with the installed pyproj, every engine, pages
oracle/build-proj.sh master            # optional: PROJ and pyproj built from a PROJ ref, as the nightly does
tracker/checkout.sh && python3 tracker/watch.py --proj tracker/.cache/PROJ --proj4rs tracker/.cache/proj4rs
```

The CRS study has its own instructions in [crs-study.md](crs-study.md#reproduce).
