#!/usr/bin/env bash
# Build projicio-core's pipeline (engines/projicio-wasm) for Node into
# engines/js/projicio-pkg/. Extra wasm-pack flags go in WASM_PACK_ARGS.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here/../projicio-wasm"
# shellcheck disable=SC2086
wasm-pack build --release --target nodejs --out-dir "$here/projicio-pkg" ${WASM_PACK_ARGS:-}
grep -A1 'name = "projicio-core"' Cargo.lock | sed -n 's/version = "\(.*\)"/\1/p' > "$here/projicio-pkg/REV"
cat "$here/projicio-pkg/REV"
