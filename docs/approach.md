# Approach

What this repository is for, how the work is layered, and what is decided.
Written 2026-10-21; the [front page](../README.md) has the current numbers.

## In one paragraph

PROJ has several ports and rewrites (proj4rs, proj4js, math.gl, proj-core,
wbprojection and others), and each differs from PROJ in different places.
This repository does not merge them. It runs all of them on the same inputs,
compares each result with PROJ's using one set of judging code, and repeats
that every night against PROJ master. The results are available to any of
the projects, whether or not PROJ uses them. Work on proj4rs, the port that
follows PROJ file by file, sits on top of the benchmark in two further
layers.

## Three layers

| layer | what | runs | kept? |
|---|---|---|---|
| 1. Benchmark | every engine scored against PROJ master on the projections suite, plus a watch of PROJ commits | nightly, automatically | yes, this repository |
| 2. Drafted ports | a proj4rs branch for a new or changed PROJ projection, with tests and its benchmark result | when the watch shows a change, or on request | yes, offered upstream as a PR once a person has read it |
| 3. Spikes | a throwaway branch that pre-develops a move proj4rs is likely to make later, to surface big issues early | occasionally | no, deleted once the findings are written up |

Everything that leaves this repository (a PR, an issue, a mailing list
note) is written and filed by a person. Nothing is reported to PROJ from here:
concerns about PROJ are recorded in this repository, and what to report is
tracked in [osgeo-upstream](https://github.com/mdsumner/osgeo-upstream). Fetching, building, running and
regenerating pages is automated.

## Decision: proj4rs stays the model

Decided 2026-10-21. proj4rs remains the port this work contributes to;
there is no separate port of our own. That holds while proj4rs keeps
mirroring PROJ and taking contributions, and is revisited if it stops.

Spikes (layer three) are how to look ahead without forking the effort.
Candidates: ellipsoidal `eqc` (EPSG method 1028, in PROJ since 2026-01),
and a CRS and pipeline layer above the projections. A spike is a branch in
a fork, run through the benchmark as an extra engine column, and written up
as a note to the proj4rs maintainers. It is not offered as a PR unless they
ask for that direction.

Tradeoff: a spike that is kept alive becomes a second port to maintain, so
each one is deleted once its findings are written up.

### Running a spike

1. Branch from proj4rs main in a fork.
2. Add a column for it in `engines/rust-projections/Cargo.toml`, as a git
   dependency renamed like `proj4rs-main` (for example
   `proj4rs-spike-eqc`), and register it in `src/engines.rs` with the
   `proj4rs_adapter!` macro.
3. `./run-projections.sh`, then read the grid and the pages it touches.
4. Write the findings up, then remove the column and delete the branch.

### Signals that proj4rs may stop being the right model

Planned for the benchmark; not yet tracked automatically.

- **Lag behind PROJ:** changed PROJ projections still unported, and for how long ([PROJ watch](../results/tracker/README.md)).
- **Release lag:** work on proj4rs main that is not in a crates.io release (the grid's `proj4rs` and `proj4rs-main` columns).
- **PR turnaround:** time from opening a PR to merging it, and the share that merge.
- **Accuracy trend:** exact and close counts per release, and any regression.
- **Spike friction:** how hard a spike was to fit into proj4rs's structure. A spike that keeps fighting the architecture is the earliest sign.
- **Alternatives catching up:** another column passing proj4rs on coverage or accuracy for the projections downstream users depend on.

2026-10-26: the last signal tripped. In the nightly against PROJ 9.10.0,
terrio-crs 0.1.0 (with its wbprojection fallback) was exact on 40 of 54
setups and supported 48; proj4rs main was exact on 37 and supported 40.
terrio-crs has bonne, eck6, gall, hammer, natearth2 and times, which proj4rs
lacks, and is exact on eqc and moll, where proj4rs main is off. proj4rs main
has tpers, nsper and leac, which terrio-crs lacks, and is exact on
stere-polar and ups, where terrio-crs has gaps. The decision stands:
proj4rs follows PROJ file by file and takes contributions, and terrio-crs is
followed as a second reference in both suites.

2026-12-09: the same signal, by a wider margin. projicio 0.2.1, a port of
PROJ 9.9.0 with the CRS layer, operation search and grids, is exact on 53
of 54 setups (close on the 54th) and on 86 of 93 CRS-study fixtures, and
has every PROJ projection. Its wasm module is 9.0 MB against 192 KB for
proj4rs. The measurements are in [projicio.md](projicio.md). The decision
above has not been revisited yet.

## What is where

| | page |
|---|---|
| verdict grid, a page and a map per projection | [Projections](../results/projections/README.md) |
| PROJ's own round trip | [results/projections/proj-check.md](../results/projections/proj-check.md) |
| concerns about PROJ itself, triaged | [results/projections/proj-concerns.md](../results/projections/proj-concerns.md) |
| how the projections suite is judged, and how to add a projection | [suites/projections/README.md](../suites/projections/README.md) |
| PROJ commits by projection, ported or not | [PROJ watch](../results/tracker/README.md) |
| every engine, and how to add one | [engines/README.md](../engines/README.md) |
| the 2026-10-15 CRS study (resolve and execute, Rust crates, PROJ 9.9.0) | [CRS study](../crs-study.md) |
| projicio (port of PROJ 9.9.0): checks, wasm size, differences | [projicio.md](projicio.md) |
| how the site is built | [PUBLISHING.md](../PUBLISHING.md) |
