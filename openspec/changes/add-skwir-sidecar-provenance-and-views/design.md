# Design: Skwir Sidecar Provenance & View Enhancements

## Decisions

### D1. File-Format Protocol Decoupling (Zero External Runtime Coupling)
- **Decision**: Define `.ts/<file>.json` and `.ts/tsm.json` extended fields (`source`, `generatedBy`, `score`, `rejectedAiTags`, `aesthetic`, `waitPageIndex`) as an open, tool-agnostic JSON sidecar convention.
- **Rationale**: Keeps `tools/skwir/*.patch` clean and upstream-friendly without coupling Rust/GPUI to external Python scripts. Both current offline batch workers (`wait-media-archive`) and any future Venire Rust ONNX tagger (`core/venire_model_runtime`) interoperate strictly through disk sidecars.

### D2. Non-Destructive Sidecar Round-Trip in `crates/plugins/tagspaces`
- **Decision**: Extend `skwir_core::notes::Notes` (or companion provenance map on `Notes`) so `tagspaces::edit()` updates `tags[]` in place by normalized title rather than recreating bare `{"title": ...}` objects, preserving `source`, `generatedBy`, `score`, `pages`, and any unknown keys.
- **Rationale**: Prevents Skwir manual edits (such as adding a star rating or a single manual tag) from stripping AI confidence scores or page counts written by batch taggers.

### D3. Persistent AI Tag Rejection via `rejectedAiTags`
- **Decision**: Store user-rejected AI tag titles in a deduplicated top-level string array `rejectedAiTags` (normalized lowercase).
- **Rationale**: Mirrors mImageViewer's per-item AI tag exclusion without requiring a separate private SQLite database that breaks on folder moves. Any sidecar-merging producer only needs a 5-line check against `rejectedAiTags` before appending AI predictions.

### D4. Ephemeral Views for Stack & Dominant Color
- **Decision**: Implement Stack (adapted from MIT-licensed `vendor/mimageviewer/src/filename_stack.rs`) and Dominant Color filtering as ephemeral, per-folder UI/view-layer states.
- **Rationale**: Avoids polluting `.ts/` tags with heuristic grouping IDs and avoids heavy persistent color-index disk overhead on 16 GB RAM Macs.
