# Tasks

## 1. Shared model catalog and installation

- [x] 1.1 Add a fixed-revision Manga Light Colorizer model descriptor to `venire_media_ai` with the generator URL, byte size, verified LFS SHA-256, attribution, and CC BY-NC-SA 4.0 metadata; add catalog tests and verify with `flutter test flutter/packages/venire_media_ai/test/venire_media_ai_test.dart` (download digest verification remains Needs Verification until exercised against the pinned model).
- [x] 1.2 Implement install/remove/status operations in the injected shared model directory with atomic publication and checksum rejection; add interrupted-download and bad-digest tests, verified with the package test suite.
- [x] 1.3 Add a license/source details API and a settings-facing model status contract; verify license fields, pinned revision, and no-SAM default in package tests.

## 2. Rust inference and Lab fusion

- [x] 2.1 Inspect the pinned ONNX graph input/output names, dimensions, layout, and value range without importing the repository's GPL-3.0 inference code; record the inspected metadata and verify a model-load probe against the fixed generator weights (the pinned model-load and metadata probe passed against installed weights).
- [x] 2.2 Add an isolated Rossi Rust colorizer inference adapter using the existing ORT provider/session lifecycle, fixed 512×512 input, and no SAM encoder; verify `cargo test` covers tensor preparation and output decoding.
- [x] 2.3 Implement source-L plus weighted model-a/b Lab fusion, bounded optional model-L blending, source-sized output, and parameter clamping; verify synthetic pixel tests cover weight endpoints, grayscale preservation, highlights, and dimensions.
- [ ] 2.4 Add FRB surface and generated binding tests for model path, fusion parameters, cancellation/error propagation, and output metadata; verify the Rossi Rust and bridge test commands pass.

## 3. Rossi Reader integration

- [x] 3.1 Add persisted colorization settings for enablement, monochrome-only filtering, chroma weight, and optional luminance weight; verify settings round-trip and cache-key changes in Rossi tests.
- [ ] 3.2 Add the model status/download and tuning controls to the existing Rossi image enhancement settings surface, using existing settings components and `venire.DESIGN`; verify widget tests cover missing, downloading, installed, and failed states.
- [x] 3.3 Connect the optional colorization stage to Reader page enhancement with monochrome filtering, result caching, original-page fallback, and no source-file overwrite; verify Reader tests cover color pages, missing model, inference failure, and cache reuse.
- [x] 3.4 Validate three source pages at 2560×3615 and compare runtime output at 1:1 crops for color stability, luminance correlation, and sharpness; record macOS Apple Silicon timings and provider in the Rossi test report (numerical 800×800 crop and full-page metrics plus macOS CPU timings recorded; visual screenshot inspection is not included).

## 4. Integration and provenance

- [ ] 4.1 Run shared package, Rust core, FRB bridge, and Rossi Reader focused tests plus `openspec validate --specs --strict`; record all passing and blocked checks without changing unrelated dirty work.
- [ ] 4.2 Sync the exact implementation file/function boundaries and model provenance to the dedicated Rossi repository's OpenSpec/provenance record on its `venire` branch; verify the submodule remains on `venire` and no Venire absolute path is required. Venire-side `vendor/rossi/docs/upstream-sync.md` currently records the boundaries, license, fixed revision, and metrics, though no Rossi OpenSpec/provenance record was found.

Validation note: focused Rossi Rust tests passed (11 passed, 4 ignored), the shared model runtime tests passed (8), the shared Flutter model tests passed (9), and the manga-colorizer Reader tests passed (3). The new top-bar menu-entry test passed. The full Rossi top-bar layout suite remains red with 27 failures and 59 passes, so top-bar regression validation is still incomplete. `flutter analyze` reported no errors in the Venire app or focused colorizer widgets, with 8 info-only diagnostics in Rossi toolbar files. Focused OpenSpec change validation passed. Full `openspec validate --specs --strict` remains blocked by the `ptilo-reader-auto-save` brief-purpose warning.
