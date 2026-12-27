# Tasks: Shared Tag Categories for Embedded Skwir

- [x] Reuse `vendor/ptilo/rust/crates/ptilo-dictionary` in `tools/skwir/prepare.py`, `tools/skwir/view/Cargo.toml`, and `tools/skwir/workspace.patch` (keeping `--locked` compatibility).
- [x] Implement Frame-1 `tag_categories::enable()` and background read-only SQLite + CSV/JSON category loader in `tools/skwir/view/src/tag_categories.rs` and wire into `init_skwir_app`.
- [x] Create decoupled core/query patch `tools/skwir/tag_categories.patch` (registered in `tools/skwir/series`):
  - [x] `skwir_core::tag_categories` packed snapshot, Frame-1 `enable()`, source-namespace stripping (`eh:`, `danbooru:`, `pixiv:`, etc.), explicit multi-segment prefix mapping (`parody:`, `category:`, `review:`, `rating:`, etc.), `general:` dictionary upgrade, and color/rank/localized display name mapping.
  - [x] Category filtering via `cat:<category>` query term, `tag_category` facet chip, and Quick Filters bar (`crates/plugins/query/src/{lang.rs,facets.rs}`, `crates/ui/src/quick_filters.rs`).
- [x] Create decoupled UI patch `tools/skwir/tag_categories_ui.patch` (registered in `tools/skwir/series`):
  - [x] `TagColors::of_or` category color precedence over `.ts/` sidecar random colors and category-ordered `TagColors::ordered()` (`crates/ui/src/tags.rs`).
  - [x] Left sidebar tag coloring and category grouping with colored-dot sub-headers (`crates/plugins/tags/src/sidebar.rs`, `crates/ui/src/sidebar.rs`).
  - [x] Right Properties / Details panel (`标注` → `标签`) category grouping with colored-dot headings and counts (`crates/ui/src/properties.rs`).
- [x] Verify `python3 tools/skwir/prepare.py --check` applies all 16 patches in `tools/skwir/series` cleanly with `-p1 -F0`.
- [x] Verify `cargo test --locked` on `skwir-core`, `skwir-plugin-query` (`facets`), `skwir-macos-view` (`tag_categories`), and `skwir-ui` (`--tests`).
- [x] Confirm all owned Venire files outside `vendor/` are `<= 1000` physical lines and `git submodule status --recursive` has zero drift in `vendor/ptilo` and `vendor/rossi`.
