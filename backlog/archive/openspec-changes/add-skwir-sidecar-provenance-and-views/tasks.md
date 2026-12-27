# Tasks: Skwir Sidecar Provenance & View Enhancements

## Phase 0: Contract Alignment on Existing Offline Producer (`wait-media-archive`)
- [x] **0.1** Update `wait-media-archive/flows/tag_merge.py` (`merged()`) to honor `rejectedAiTags` when merging incoming AI predictions and preserve `rejectedAiTags` across refreshes.
  - Verification: `WAIT_ROOT=$(mktemp -d) WAIT_AVIF_CONTROL=$(mktemp -d) python3 -m unittest discover -s flows -p 'test_tag_worker.py' -v` -> 5/5 PASSED.

## Phase 1: Sidecar Provenance & Query Extensions (`tagspaces_provenance.patch`)
- [x] **1.1** Materialize pinned Skwir tree (`python3 tools/skwir/prepare.py`) and extend `crates/core/src/notes/mod.rs`, `crates/core/src/notes/edit.rs`, `crates/core/src/entry.rs`, `crates/plugins/tags/src/attrs.rs` & `crates/plugins/tagspaces/src/lib.rs` to preserve tag provenance (`Tag.ai`, `Tag.score`), read `aesthetic.percentile` (read-only), preserve unknown tag fields on `edit()`, and add `promote_tag` / `reject_ai_tag` + `rejectedAiTags` support.
  - Verification: Patch verified with `prepare.py --check`; host `cargo test -p skwir-core -p skwir-plugin-tagspaces -p skwir-plugin-tags -p skwir-plugin-xmp --lib` pending (sandbox lacks `~/.cargo` access).
- [x] **1.2** Extend `crates/plugins/query/src/lang.rs` with `manual:`, `ai:`, `untagged:manual`, and `aesthetic:` query terms compatible with `query_presets.patch`.
  - Verification: Patch verified with `prepare.py --check`; host `cargo test -p skwir-plugin-query --lib` pending (sandbox lacks `~/.cargo` access).
- [x] **1.3** Export `tools/skwir/tagspaces_provenance.patch`, register it in `tools/skwir/series`, and verify clean `-F0` application.
  - Verification: `python3 tools/skwir/prepare.py --check` -> `OK: 17 patches from series applied cleanly (-F0) on 82bc1a359ce3`.

## Phase 2: UI Layered AI Tags & Threshold Filter (`ui_ai_tags_layer.patch`)
- [x] **2.1** Visually differentiate AI tags from manual tags in Properties (`crates/ui/src/tags.rs`, `crates/ui/src/properties.rs`), hide AI tags from grid/list thumbnail badges by default (`crates/ui/src/views/entry.rs`), and add context-menu actions (`tags.promote`, `tags.reject_ai`) for Promote / Reject (`crates/ui/src/menu.rs`, `crates/plugins/tags/src/{lib,browse}.rs`).
- [x] **2.2** Add ephemeral aesthetic threshold filter pills (`≥80%`, `≥60%`) in `crates/ui/src/quick_filters.rs`.
  - Verification: `python3 tools/skwir/prepare.py --check` -> `OK: 20 patches from series applied cleanly (-F0) on 82bc1a359ce3`; host `cargo test` pending.

## Phase 3: View-Only Filename Stacking (`view_stack.patch`)
- [x] **3.1** Implement conservative view-only filename stacking (`crates/ui/src/stack.rs`, `list.rs`, `views/grid.rs`, `shell.rs`, `commands.rs`) with ephemeral per-folder toggle (`ui.stack_toggle`) and interactive `+N`/`−N` tile badge (never writes to `.ts/`).
  - Verification: `python3 tools/skwir/prepare.py --check` -> `OK: 21 patches from series applied cleanly (-F0) on 82bc1a359ce3`; host `cargo test -p skwir-ui --lib stack` pending (sandbox lacks `~/.cargo` access).

## Phase 4: Ephemeral Color Filter & Page-Hit Bridge (`view_color_filter.patch`)
- [x] **4.1** Add ephemeral current-folder dominant color filter (`crates/ui/src/color_filter.rs`, `thumbs.rs`, `list.rs`, `quick_filters.rs`, `shell.rs`) reusing decoded RGBA thumbnails with 8 perceptual HSV swatch pills in Quick filters (discarded on directory change).
  - Verification: `python3 tools/skwir/prepare.py --check` -> `OK: 22 patches from series applied cleanly (-F0) on 82bc1a359ce3`; host `cargo test -p skwir-ui --lib color_filter` pending.
- [ ] **4.2** Optional: Forward `waitPageIndex.byTag` hit pages from Skwir search results through `tools/skwir/embed.rs` to Rossi reader (deferred to avoid breaking `embed.rs` host callback signatures while `archive_match_cover.patch` is evolving in parallel).
