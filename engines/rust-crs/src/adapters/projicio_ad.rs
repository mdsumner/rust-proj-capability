//! projicio-core 0.2.1 (GeoLang): a Rust port of PROJ 9.9.0, with the CRS model,
//! createFromUserInput, the operation search of proj_create_crs_to_crs and
//! per-point selection as in proj_trans. EPSG v13.102 registry embedded. No
//! grids are registered here, so grid-based operations run as PROJ does with
//! no grids installed.

use projicio_core::{Coord3d, Transform};

use crate::fixture::Fixture;
use crate::judge::Outcome;
use crate::util;

fn build(src: &str, dst: &str, epoch: Option<f64>) -> Result<Transform, String> {
    // the definition as given: authority codes, names, URNs, WKT, PROJ strings, PROJJSON
    match epoch {
        Some(t) => Transform::at_epoch(src, dst, t),
        None => Transform::new(src, dst),
    }
    .map_err(|e| e.to_string())
}

pub fn run(fx: &Fixture) -> Outcome {
    let (src, dst) = (fx.src.as_str(), fx.dst());
    let mut o = Outcome { fed_src: Some(src.into()), fed_dst: Some(dst.into()), ..Default::default() };
    let pt = fx.point();
    let epoch = util::has_t(&pt).then(|| pt[3]);
    let fwd_t = match build(src, dst, epoch) {
        Ok(t) => t,
        Err(e) => {
            o.resolve_error = Some(e);
            return o;
        }
    };
    o.resolved = true;
    // Transform takes and returns coordinates in the CRS's own unit, in
    // PROJ's normalizeForVisualization axis order (lon/lat first)
    match conv(&fwd_t, &pt) {
        Ok(v) => {
            o.executed = true;
            o.fwd = Some(v);
        }
        Err(e) => {
            o.exec_error = Some(e);
            return o;
        }
    }
    if let Some(f) = fx.oracle_fwd() {
        match build(dst, src, epoch).and_then(|t| conv(&t, &f)) {
            Ok(v) => o.inv = Some(v),
            Err(e) => o.inv_error = Some(e),
        }
    }
    o
}

fn conv(t: &Transform, p: &[f64]) -> Result<Vec<f64>, String> {
    let z = if util::has_z(p) { p[2] } else { 0.0 };
    let r = t.convert(Coord3d::new(p[0], p[1], z)).map_err(|e| e.to_string())?;
    if !(r.x.is_finite() && r.y.is_finite()) {
        return Err(format!("non-finite result {} {}", r.x, r.y));
    }
    Ok(util::like(p, vec![r.x, r.y, r.z]))
}
