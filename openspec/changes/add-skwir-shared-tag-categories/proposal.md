# Proposal: Shared Tag Categories for Embedded Skwir (Display-Layer Enhancement)

## Context

Embedded Skwir (`tools/skwir/`, pinned at upstream `skwir-org/skwir` `82bc1a359ce3c3c2abcaf068fa203c01af733bab`, v0.11.0) already shares Ptilo's dictionary files for tag translation labels, but tags stored in `.ts/` sidecars (including `general:*` tags produced by taggers) were still rendered with uniform hash-based colors, flat sidebar pills, and no category-level filter.

Ptilo already ships a framework-independent Rust crate (`vendor/ptilo/rust/crates/ptilo-dictionary`) with canonical 18-category normalization (`canonical_category_token`, `normalize_category_tokens`) and manifest/SQLite schema (`manifest.json` + per-site `tags`/`aliases` tables).

## Scope & Guardrails

- **Display-layer enhancement only**: UI tag coloring, sidebar category grouping, and category-based filtering (`cat:<category>` + Quick Filters bar).
- **Zero mutation of `.ts/` sidecars**: Raw tags on disk, xattrs, Finder tags, and saved query strings are never rewritten.
- **Upstream decoupling**: Upstream Skwir changes live strictly in decoupled patches (`tools/skwir/tag_categories.patch`, `tools/skwir/workspace.patch`, applied via `patch -s -p1 -F0`). `vendor/ptilo` and `vendor/rossi` remain untouched.
- **Zero synchronous SQLite on GPUI render/paint**: A background thread loads Ptilo's shared SQLite dictionary read-only into an immutable, packed in-memory lookup snapshot in `skwir_core::tag_categories`, waking the UI via `app.wake()` once installed.

## Exact Modifications

1. **Venire Embedder (`tools/skwir/view/`)**:
   - `tools/skwir/view/src/freya_config.rs`: Expose `pub(crate) fn freya_root()`.
   - `tools/skwir/view/src/tag_categories.rs`: Background loader (`spawn_loader`, `load_categories`) reading Ptilo's shared SQLite dictionaries (`ptilo-dictionary` manifest + per-site SQLite read-only `tags`/`aliases`) and supplementing/falling back from CSV/JSON `tags.labels` `category` columns (including Danbooru numeric codes 0/1/3/4/5).
   - `tools/skwir/view/src/lib.rs`: Spawn category loader in `init_skwir_app`.
   - `tools/skwir/view/Cargo.toml`: Add `ptilo-dictionary`, `rusqlite.workspace = true`, and dev-dep `tempfile`.
2. **Build & Workspace Wiring (`tools/skwir/`)**:
   - `tools/skwir/prepare.py`: Hash `vendor/ptilo/rust/crates/ptilo-dictionary` into the build key and copy it to `crates/ptilo-dictionary`.
   - `tools/skwir/workspace.patch`: Register `crates/ptilo-dictionary` in workspace members, add `rusqlite` workspace dependency, and keep `Cargo.lock` synchronized for `--locked` builds.
3. **Decoupled Upstream Patch (`tools/skwir/tag_categories.patch`)**:
   - `crates/core/src/tag_categories.rs` & `crates/core/src/lib.rs`: Lock-free fast-path global snapshot (`Categories`, `install`, `is_active`, `revision`, `category`, `normalize_category`, `color_index`, `color_name`, `category_color_index`, `category_rank`, `display_name`, `uncategorized_name`). Upgrades `general:<name>` via dictionary lookup while respecting explicit non-`general:` prefixes (`artist:`, `character:`, `copyright:`, `series:`, `creator:`, `meta:`, `person:`, etc.).
   - `crates/ui/src/tags.rs` (`TagColors::of_or`) & `crates/plugins/tags/src/sidebar.rs` (`Colors::of_tag`): Fallback to category color before name-hash color (preserving user-chosen and file-given colors).
   - `crates/ui/src/sidebar.rs` (`wrap_pills` & pill color resolution): Recolor pills dynamically once async load completes and group sidebar tag pills by canonical category with compact colored-dot sub-headers.
   - `crates/plugins/query/src/lang.rs` & `crates/plugins/query/src/facets.rs`: Add `cat:<category>` query term (`Term::TagCategory`), `tag_category` facet/chip, lens merging, and metadata requirement.
   - `crates/ui/src/quick_filters.rs`: Track `tag_categories::revision()` in cache `Key`, compute per-file category counts in `offer()`, and render colored category filter pills in the Quick Filters bar.
