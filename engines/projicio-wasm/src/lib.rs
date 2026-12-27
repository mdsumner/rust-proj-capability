use projicio_core::operation_factory::ProjPipeline;
use wasm_bindgen::prelude::*;

/// A PROJ string run as a pipeline: forward and inverse on one x, y pair.
/// Returns an empty array where projicio returns an error.
#[wasm_bindgen]
pub struct Pipeline(ProjPipeline);

#[wasm_bindgen]
impl Pipeline {
    #[wasm_bindgen(constructor)]
    pub fn new(text: &str) -> Result<Pipeline, JsError> {
        ProjPipeline::new(text).map(Pipeline).map_err(|e| JsError::new(&e.to_string()))
    }

    pub fn fwd(&self, x: f64, y: f64) -> Vec<f64> {
        self.0.forward([x, y, 0.0, 0.0]).map(|v| vec![v[0], v[1]]).unwrap_or_default()
    }

    pub fn inv(&self, x: f64, y: f64) -> Vec<f64> {
        self.0.inverse([x, y, 0.0, 0.0]).map(|v| vec![v[0], v[1]]).unwrap_or_default()
    }
}
