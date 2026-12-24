# Tasks: Shared Tag Categories for Embedded Skwir

- [x] Reuse `vendor/ptilo/rust/crates/ptilo-dictionary` in `tools/skwir/prepare.py`, `tools/skwir/view/Cargo.toml`, and `tools/skwir/workspace.patch` (keeping `--locked` compatibility).
- [x] Implement background read-only SQLite + CSV/JSON category loader in `tools/skwir/view/src/tag_categories.rs` and wire into `init_skwir_app`.
- [x] Create decoupled patch `tools/skwir/tag_categories.patch` covering:
  - [x] `skwir_core::tag_categories` packed snapshot, prefix/`general:` upgrade logic, color/rank/localized display name mapping.
  - [x] UI & sidebar pill coloring (`crates/ui/src/tags.rs`, `crates/plugins/tags/src/sidebar.rs`, `crates/ui/src/sidebar.rs`).
  - [x] Sidebar category grouping with compact colored-dot sub-headers (`crates/ui/src/sidebar.rs`).
  - [x] Category filtering via `cat:<category>` query term, `tag_category` facet chip, and Quick Filters bar (`crates/plugins/query/src/{lang.rs,facets.rs}`, `crates/ui/src/quick_filters.rs`).
- [x] Verify `python3 tools/skwir/prepare.py` applies all patches cleanly with `-p1 -F0`.
- [x] Verify `cargo test --locked` on `skwir-core`, `ptilo-dictionary`, `skwir-plugin-query` (`facets`), `skwir-ui` (compile), and `skwir-macos-view` (`tag_categories`).
- [x] Confirm `git submodule status --recursive` has zero drift in `vendor/ptilo` and `vendor/rossi`.
