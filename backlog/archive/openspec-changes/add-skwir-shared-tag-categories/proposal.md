> 当前源码在 HibernalGlow/skwir 的 `venire` 分支。本文及配套设计和任务中的补丁与旧路径只记录迁移前的实现。现行构建和维护方式见[迁移说明](../migrate-skwir-to-fork/design.md)及[文件对照表](../migrate-skwir-to-fork/migration.md)。

# Proposal: Shared Tag Categories for Embedded Skwir (Display-Layer Enhancement)

## Context

Embedded Skwir (`tools/skwir/`, pinned at upstream `skwir-org/skwir` `82bc1a359ce3c3c2abcaf068fa203c01af733bab`, v0.11.0) already shares Ptilo's dictionary files for tag translation labels, but tags stored in `.ts/` sidecars (including `general:*` tags produced by taggers and `eh:*` / `review:*` / `rating:*` multi-segment tags) were still rendered with TagSpaces random hex or hash-based colors, flat ungrouped tag strips in both the left sidebar and right-hand Properties panel (`标注` → `标签`), and no category-level filter.

Ptilo already ships a framework-independent Rust crate (`vendor/ptilo/rust/crates/ptilo-dictionary`) with canonical 18-category normalization (`canonical_category_token`, `normalize_category_tokens`) and manifest/SQLite schema (`manifest.json` + per-site `tags`/`aliases` tables).

## Scope & Guardrails

- **Display-layer enhancement only**: UI tag coloring, left sidebar & right Properties panel category grouping, category-ordered tag strips, and category-based filtering (`cat:<category>` + Quick Filters bar).
- **Zero mutation of `.ts/` sidecars**: Raw tags on disk, xattrs, Finder tags, and saved query strings are never rewritten.
- **Fork ownership** The shared loader and display hooks live on `HibernalGlow/skwir:venire`. Ptilo owns the dictionary logic.
- **Zero synchronous SQLite on GPUI render/paint**: `tag_categories::enable()` activates explicit-prefix classification synchronously on Frame 1 before spawning a background thread that loads Ptilo's shared SQLite dictionary read-only into an immutable, packed in-memory lookup snapshot in `skwir_core::tag_categories`, waking the UI via `app.wake()` once installed.

## Exact Modifications

1. **Venire Embedder (`tools/skwir/view/`)**:
   - `tools/skwir/view/src/freya_config.rs`: Expose `pub(crate) fn freya_root()`.
   - `tools/skwir/view/src/tag_categories.rs`: Calls `tag_categories::enable()` synchronously on startup, then runs background loader (`spawn_loader`, `load_categories`) reading Ptilo's shared SQLite dictionaries (`ptilo-dictionary` manifest + per-site SQLite read-only `tags`/`aliases`, skipping `*_wiki` tables) and supplementing/falling back from CSV/JSON `tags.labels` `category` columns (including Danbooru numeric codes 0/1/3/4/5).
   - `tools/skwir/view/src/lib.rs`: Spawn category loader in `init_skwir_app`.
   - `tools/skwir/view/Cargo.toml`: Add `ptilo-dictionary`, `rusqlite.workspace = true`, and dev-dep `tempfile`.
2. **Build & Workspace Wiring (`tools/skwir/`)**:
   - `tools/skwir/prepare.py`: Hash `vendor/ptilo/rust/crates/ptilo-dictionary` into the build key and copy it to `crates/ptilo-dictionary`.
   - `tools/skwir/series`: Register `tag_categories.patch` and `tag_categories_ui.patch`.
   - `tools/skwir/workspace.patch`: Register `crates/ptilo-dictionary` in workspace members, add `rusqlite` workspace dependency, and keep `Cargo.lock` synchronized for `--locked` builds.
3. **Decoupled Upstream Core/Query Patch (`tools/skwir/tag_categories.patch`)**:
   - `crates/core/src/tag_categories.rs` & `crates/core/src/lib.rs`: Lock-free fast-path global snapshot (`Categories`, `enable`, `install`, `is_active`, `revision`, `category`, `normalize_category`, `color_index`, `color_name`, `category_color_index`, `category_rank`, `display_name`, `uncategorized_name`). Strips source namespaces (`eh:`, `ehentai:`, `danbooru:`, `pixiv:`, `wd:`, etc.), resolves explicit multi-segment prefixes (`parody:` → `copyright`, `group:`/`circle:` → `artist`, `cosplayer:` → `character`, `category:doujinshi`/`manga`/`artist cg`/`game cg`/`cosplay` → mapped category, `rating:`/`review:`/`language:`/`source:`/`status:` → `meta`), and upgrades `general:`/`female:`/`male:`/`mixed:`/`other:` via dictionary lookup with `"general"` fallback.
   - `crates/plugins/query/src/lang.rs` & `crates/plugins/query/src/facets.rs`: Add `cat:<category>` query term (`Term::TagCategory`), `tag_category` facet/chip, lens merging, and metadata requirement.
   - `crates/ui/src/quick_filters.rs`: Track `tag_categories::revision()` in cache `Key`, compute per-file category counts in `offer()`, and render colored category filter pills in the Quick Filters bar.
4. **Decoupled Upstream UI Patch (`tools/skwir/tag_categories_ui.patch`)**:
   - `crates/ui/src/tags.rs`: `TagColors::of_or` prioritizes user `chosen` → `tag_lineage` chosen → `tag_categories::color_index(tag)` → file `given` (`.ts/` sidecar/Finder color) → `tag_color(tag)` so shared category coloring overrides random TagSpaces sidecar hex colors when active while preserving upstream behavior when inactive; `ordered()` sorts by `(pins.rank, category_rank, sort_key)` when active so preview headers and list row strips show artist/copyright/character first.
   - `crates/plugins/tags/src/sidebar.rs` (`Colors::of_tag`): Resolve sidebar tag place colors through `tag_categories::color_index`.
   - `crates/ui/src/sidebar.rs`: Recolor pills dynamically once async load completes and group left-sidebar tag pills by canonical category with compact colored-dot sub-headers.
   - `crates/ui/src/properties.rs` (`tag_chips`): Group tags in the right-hand Properties / Details panel (`标注` → `标签`) by canonical category (sorted by `category_rank`, uncategorized last) with a 6px colored dot + localized heading & count (`{heading} ({count})`) above each category's wrapped chip row, preserving chip IDs, click-to-refine, and context menus.
