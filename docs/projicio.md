# projicio

[projicio](https://github.com/GeoLang/projicio) is a Rust port of PROJ 9.9.0
by Aaron Boxer, announced on the
[PROJ mailing list](https://lists.osgeo.org/pipermail/proj/2026-December/012244.html)
at 0.2.1. It ports PROJ's CRS model (ISO 19111), the WKT, PROJJSON and PROJ
string readers and writers, CRS identification, the operation search behind
`proj_create_crs_to_crs`, per-point operation selection as in `proj_trans`,
the projections, the datum transformations and the grid readers. The EPSG
(v13.102), ESRI, IGNF and IAU registries from PROJ 9.9.0's proj.db are
embedded. It has no C dependencies and builds for `wasm32-unknown-unknown`.
New code is MPL-2.0; code ported from PROJ stays MIT.

This page records what was checked here on 2026-12-09, against PROJ 9.9.0
built from the 9.9.0 tag (1df2be6) and against the nightly PROJ master
reference. Nothing here has been sent upstream.

| | |
|---|---|
| crates | `projicio-core` 0.2.1 (library), `projicio-cli` 0.2.1 (`projicio transform`), `projicio-epsg-format` 0.2.1; the wasm bindings (`crates/projicio-wasm`) are in the repository but not published to crates.io or npm |
| size of the port | about 93,000 lines of Rust in `projicio-core`; 179 commits since 2026-05-19 |
| Rust | edition 2024, rust-version 1.87 |

## In this benchmark

Three columns were added: `projicio` in both suites, and `projicio-wasm` in
the projections suite.

**Projections suite** (54 setups, PROJ master reference, run through
`ProjPipeline`, the same bare pipeline the oracle runs):

| engine | exact | close | off | unsupported |
|---|---|---|---|---|
| projicio 0.2.1 | 53 | 1 | 0 | 0 |
| projicio-wasm (same crate, Node) | 52 | 2 | 0 | 0 |
| proj4rs main | 37 | 2 | 1 | 14 |

The one "close" is eqearth's inverse at (-180, -90), 5.5e-8 deg, where
every engine that has eqearth is close because PROJ's own inverse is
imprecise there. The extra "close" in wasm is wag4's inverse at a pole,
8.5e-7 deg; proj4rs-wasm is close at the same point, so it comes from the
wasm math library, not from either port. projicio matches PROJ's moll x at
the poles (112.5 m, see [PROJ concerns](../results/projections/proj-concerns.md))
because it reproduces PROJ.

**CRS study** (93 fixtures, PROJ 9.9.0 oracle, `Transform::new` /
`Transform::at_epoch` on the definition as given):

| candidate | exact | close | off | refused like PROJ |
|---|---|---|---|---|
| proj-sys (libproj) | 88 | 0 | 0 | 5 |
| proj (safe API) | 86 | 1 | 1 | 5 |
| projicio | 86 | 1 | 1 | 5 |
| terrio-crs (+fallback) | 82 (85) | 1 | 1 | 5 |

It resolves every fixture, including WKT1 ESRI, PROJJSON, deprecated codes,
ESRI and IAU codes, the Mars fixture, the geocentric and epoch fixtures,
and every projection method in the study. The two differences:

- **[method-geos](../suites/crs/catalog/method-geos.md), 3.19 km.** For
  `+proj=geos +sweep=y ... +type=crs` used as a CRS, projicio returns
  PROJ's `+sweep=x` result (494618.26, -4040161.01 at 147, -42; PROJ gives
  497786.89, -4039773.46). The same string run as a pipeline
  (`ProjPipeline`) honours `+sweep=y` and matches PROJ, so the parameter is
  lost on the way from the PROJ string to the CRS's conversion.
- **[form-2264-ftus](../suites/crs/catalog/form-2264-ftus.md), 0.815 m.**
  From `OGC:CRS84` to EPSG:2264 (or to NAD83, EPSG:4269), projicio's
  candidate list starts with "OGC:CRS84 to WGS 84 + WGS_1984_(ITRF00)_To_NAD_1983",
  an ESRI operation with 0.1 m accuracy, and uses it. PROJ 9.9.0 does not
  list that operation for this pair and uses "Inverse of NAD83 to WGS 84
  (1)". From EPSG:4326 instead of OGC:CRS84, projicio's list has no ESRI
  operation and its result matches PROJ. This case is not in projicio's
  `deliberate_differences.tsv` or `known_divergences.tsv`.

## Projection coverage

Each of the 189 names `proj -l` lists in PROJ 9.9.0 was built with
`+ellps=WGS84` and the first of 22 parameter sets that PROJ accepts, and
(10 E, 20 N) was projected by `cct` and by projicio's `ProjPipeline`.
PROJ builds 173 of them this way (the other 16 are pipeline operations that
need arguments, such as `helmert` or `pipeline`), and 11 of those are
conversions rather than projections. Of the 162 projections, projicio
agrees with PROJ within 1 mm on all 162. For `tmerczoned` without `+width`,
PROJ divides by a zone width of 0 and returns x = -2.1e15, where projicio
refuses ("invalid zone width 0"); with `+width=6` they agree.

proj4rs main has 36 of these projection names; projicio has all of them.

## Proof scripts rerun

projicio's [`tools/proofs`](https://github.com/GeoLang/projicio/tree/main/tools/proofs)
compare it with PROJ 9.9.0's `projinfo`, `cs2cs` and `cct` over the whole
registry. The ten that need neither grids nor GDAL were rerun here, with
`PROJ_NETWORK=OFF` and no grids installed:

| proof | reference | result here |
|---|---|---|
| `registry` | proj.db | pass |
| `epsg-methods` | `cs2cs` | pass: 5,396 projected CRSs within 1 mm |
| `proj-strings` | `projinfo -o PROJ` | pass: 2,946 operation, 5,417 conversion and 2,453 candidate strings byte for byte, or refused by both |
| `wkt` | `projinfo` | pass: 7,468 current and 536 deprecated CRSs, every dialect byte for byte |
| `projjson` | `projinfo` | pass: 7,095 CRSs byte for byte |
| `normalize-visualization` | `projinfo --normalize-axis-order` | pass: 11,494 CRSs byte for byte, 3,897 with axes switched |
| `datum-transformations` | `cct` | pass: 1,494 operations within 1 mm |
| `identify` | `projinfo --identify` | pass: 22,988 current and 1,426 deprecated inputs over 8,004 CRSs |
| `authority-factory` | `projinfo` | pass: 19,285 objects byte for byte |
| `stripped-ids` | projicio by code | pass: 5,416 projected CRSs |

Each script counts the cases in projicio's `deliberate_differences.tsv`
(96 lines) as passing; that list was not reviewed here.

The other eight need the proj-data grids, proj-datumgrid-1.8 or GDAL 3.12
built against PROJ 9.9.0, and were not rerun.

projicio's [`tools/proj-agreement`](https://github.com/GeoLang/projicio/tree/main/tools/proj-agreement)
comparison with `cs2cs` (WGS 84 to every current EPSG CRS, and every
current EPSG operation, five points inside each area of use) was also
rerun with no grids installed: 10,411 of 10,411 cases within 1 cm or refused
by both (81 refused by both), the same as the announcement. Three more
cases are left out as known PROJ defects (`known_divergences.tsv`, ETRS89-DNK).
In its older sub-score from EPSG:4326, two cases are over 1 cm (Parametry
Zemli 1990.02, 2.47 m, and ETRS89-DNK, 0.62 m) and 21 are refused by
projicio. The refusals include EPSG method 9826 (Lambert Conic Conformal,
West Orientated), which PROJ 9.9.0 refuses too (`cs2cs EPSG:4326 EPSG:2299`:
"No inverse operation").

## WebAssembly

| build | bytes | gzip -9 |
|---|---|---|
| projicio-wasm (the repository's bindings, `wasm-pack build --release --target web`) | 9,037,438 | 2,390,908 |
| of which data section (embedded registry and name tables) | 6,101,483 | |
| of which code section | 2,929,637 | |
| this benchmark's pipeline-only wrapper (`engines/projicio-wasm`) | 8,156,914 | |
| proj4rs main (wasm-opt -O3) | 191,988 | 81,365 |
| for comparison: PROJ 9.9.0's `proj.db` alone | 10,551,296 | 1,905,493 |

The registry is linked in unconditionally: a build that only runs PROJ
strings as pipelines is still 8.2 MB. There is no feature to leave it out.

In headless Chromium 158, with the repository's `transform_coordinates`:

| step | time |
|---|---|
| `init()` (fetch and instantiate) | 146 ms |
| first transform for a new CRS pair | 26 to 103 ms |
| later new pairs | about 1 ms |
| 10,000 points, EPSG:4326 to EPSG:3857, one call | 8 ms |

Results for EPSG:4326 to [EPSG:3857](https://spatialreference.org/ref/epsg/3857/),
[EPSG:27700](https://spatialreference.org/ref/epsg/27700/) and
[EPSG:3031](https://spatialreference.org/ref/epsg/3031/),
[EPSG:4283](https://spatialreference.org/ref/epsg/4283/) to
[EPSG:7844](https://spatialreference.org/ref/epsg/7844/),
[ESRI:54052](https://spatialreference.org/ref/esri/54052/) and an ellipsoidal
oblique ortho were the same as cs2cs or cct 9.9.0 to the printed precision
(9 decimals); OGC:CRS84 to
[EPSG:2264](https://spatialreference.org/ref/epsg/2264/) differed as above.

Notes on the wasm API at 0.2.1: `transform_coordinates(from, to, xy)` takes a
flat array of x, y pairs, longitude first for geographic CRSs; one point
that fails raises an error for the whole call; geocentric and vertical
targets are refused (x, y only); grids are registered from bytes with
`register_grid`. There is no pipeline or single-CRS-projection entry
point in the bindings, which is why this benchmark builds its own small
wrapper around `ProjPipeline`.

## Gaps the announcement lists

| gap | checked here |
|---|---|
| topocentric CRSs from PROJ strings | confirmed: `UnsupportedCrs("PROJ string: a topocentric CRS from a PROJ string is not ported")` |
| `+exact` | Helmert `+exact` with `+convention=position_vector` agreed with cct in the one case tried; where `+exact` is still missing was not found |
| public geodesic API | confirmed: no geodesic functions are exported |
| network grid fetching | confirmed: grids are registered by the caller from a path or from bytes |
| command line tools | `projicio transform` only; no `projinfo`, `cct`, `gie` or `projsync` equivalents |

## What this means for proj4rs and wasm deployment

- On accuracy and coverage, projicio is ahead of every other engine in both
  suites. It covers every PROJ projection, the CRS layer, the operation
  search and grids, which proj4rs does not attempt.
- On size it is not a replacement for proj4rs in the browser: 9.0 MB
  (2.4 MB gzipped) against 192 KB (81 KB gzipped), because the registry is
  always linked in. For a page that only needs a handful of projections
  from PROJ strings, proj4rs remains about 30 times smaller. For a page that
  needs EPSG codes, WKT or datum transformations, projicio is the only pure
  Rust option measured here that matches PROJ, and its size is close to
  PROJ's proj.db alone.
- The "alternatives catching up" signal in [Approach](approach.md) has
  tripped again, by a wider margin than on 2026-10-26. The decision recorded
  there is not changed by this page.
