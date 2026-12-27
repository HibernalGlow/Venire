---
name: flutter-to-nsh-migration
description: Drive Rust-first, atomic component-first Flutter-to-NSH UI, shape-system, and motion migration for Venire (Rossi and Ptilo) using single-source NSH theme.json, official NSH skills (nsh + nsh-design-guides), mandatory OpenSpec/DESIGN reading, local ~/.freya real user defaults, real-app baselines in flutter_latest/ptilo/{desktop,mobile}/, 4-panel >=95% pixel-parity composites, keyframe filmstrip motion verification, Backlog.md (backlog/ NSH-*) + append-only nsh/migration/handoffs/ multi-group coordination, Zeron-first local execution (Paseo secondary fallback), and shared Rust/JVM backend reuse without extra QuickJS/codegen. Use when migrating Flutter components or pages to NSH, auditing visual/motion parity, building @venire/ui primitives, or coordinating parallel component rewrite waves.
---
# Flutter to NSH Migration

Replicate Ptilo and Rossi Flutter components and pages into `Venire/nsh/` under a **Rust-first, atomic component-first, TSX-replaceable** architecture: read the relevant OpenSpec and DESIGN specs first, load real user ordering/settings from `~/.freya/` as defaults for customizable components, coordinate parallel groups via `backlog/` (`Backlog.md`) and `nsh/migration/handoffs/`, decompose directly from latest Dart source, verify every component across its full state/shape/theme matrix against **real-app** timestamp-checked Flutter baselines (`>= 95%` parity), verify animations via Motion Inventory + Keyframe Filmstrips, reuse Rust/JVM kernels untouched, and run locally via Zeron CLI.

## Architecture & Tooling Rules

1. **Rust-first, TSX-replaceable, zero extra QuickJS/codegen**: Core business logic, storage, and media processing stay in Rust (`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`). NSH 0.11 + TSX is the UI layer; stable `@venire/ui` primitives graduate to Rust (`rossi-ui`/`venire-ui`) gradually without rewriting core logic or theme tokens.
2. **Single-source `nsh/theme.json`**: Shared by TSX (`token()` / Tailwind) and Rust (`theme()`). Rossi and Ptilo share `theme.json`, `@venire/ui`, data contracts, and suitable Rust core modules while keeping product pages decoupled.
3. **Official NSH Skills + MCP First**: Pair this skill with `longbridge/nsh` official skills (`nsh` + `nsh-design-guides`) and NSH MCP (`nsh.dev/docs/mcp/`). Avoid generic React/Flutter skills that hallucinate DOM/Node APIs unsupported by NSH.
4. **Local Runner Priority**: Always use **Zeron CLI** (`/Users/glow/.local/zeron-cli/zeron mcp`) as primary local runner for NSH tests/builds/screenshots; use **Paseo** strictly as secondary fallback. Run Python Pillow scripts (`compare_parity.py`) with local managed `python3` if Zeron's system python lacks Pillow.

## Multi-Group Collaboration (`Backlog.md` + `nsh/migration/handoffs/`)

When multiple independent agent chats (Gemini App, Codex, Gemini CLI, Claude) migrate groups in parallel without direct agent-to-agent messaging:

1. **Task Board (`backlog/`)**: Track wave milestones (`M1-Batch1-Parity`, `M2-Ptilo-Pages-Shell`, `M3-Rossi-NSH`), dependencies, assignees (`@group-a`, `@group-b`, ...), and acceptance criteria in `backlog/tasks/nsh-*.md` (`auto_commit: false`, `remote_operations: false`). Each group reads its assigned `NSH-*` card before starting and updates checklist/status upon completion.
2. **Append-Only File Mailbox (`nsh/migration/handoffs/`)**: Never overwrite another group's report or handoff. Create a new file per message named `YYYYMMDD-HHMM_<from>-to-<to>_<slug>.md` following `nsh/migration/handoffs/TEMPLATE.md` (see `nsh/migration/handoffs/README.md` for group IDs and copyable dispatch prompts). Move resolved handoffs to `nsh/migration/handoffs/archive/`.
3. **Shared Hotspot Ownership (Prevent Merge Collisions)**:
   - Group chats edit **only** their own component/page directory and their claimed `backlog/tasks/nsh-*.md` card.
   - Shared hotspot files (`nsh/theme.json`, `nsh/packages/venire-ui/src/index.ts`, `nsh/migration/ledger/`) are updated **only by `coordinator`**; other groups submit a `shared-file-request` handoff instead of editing them concurrently.
4. **Migrated Specs (`backlog/docs/specs/`)**: The former `openspec/` directory has been fully migrated into `backlog/` and removed from the repo root—the 13 long-lived specs live in `backlog/docs/specs/` (`doc-1`..`doc-13`, indexed by `backlog doc list`/`search`), and historical changes/metadata are archived in `backlog/archive/openspec-changes/` and `backlog/archive/openspec-meta/`. Keep `venire.DESIGN` and `docs/adr/` as active design/ADR references.

## Mandatory 6-Step Atomic Workflow

### 0. Read Relevant Specs, DESIGN Docs, Handoffs & Local `~/.freya/` Defaults (Before Any Code or Baseline)
- Before migrating, refactoring, or auditing **any** component or page, locate and read its corresponding specifications and active coordination state:
  - **Task & Handoffs**: Read the claimed `backlog/tasks/nsh-*.md` card and any unarchived files in `nsh/migration/handoffs/` addressed to your group or `all`.
  - **Specs**: Search `backlog/docs/specs/` (`doc-1`..`doc-13`, e.g., `venire-design-system-tactile-expressive`, `motion-tier-system`, `reactive-action-glow`, `design-integration`, `navigation`, `creator-profile-workspace`, `ptilo-artist-workspace`) via `backlog doc search`.
  - **DESIGN docs**: Read `venire.DESIGN`, `docs/design/` (e.g., `gpo-yoin-pilipaw-design-language.md`), `docs/ENERGY_DESIGN.md`, `docs/adr/0008-pluggable-design-system-themes.md`, and any matching files under `.agents/docs/designs/`.
- **Real User Defaults from `~/.freya/`**: Many Venire/Ptilo components support customization (e.g., navigation/sidebar ordering, detail module order, toolbar layout, card info style, theme/shape toggles, quick strip). When migrating or rendering baselines for customizable components, **read the user's real local settings and current ordering under `~/.freya/` (e.g. `~/.freya/projects/ptilo/`) as the default state** — never rely solely on hardcoded factory defaults or invented ordering when `~/.freya/` exists. (If sandboxed from reading `~/.freya/`, request access or note which settings file is needed before finalizing defaults.)
- Treat spec gaps or conflicts between code and OpenSpec/DESIGN as explicit issues to note and resolve—do not silently invent behavior or skip the spec.

### 1. Real-App Baseline & Timestamp Freshness Audit (Before Any Visual Work)
- **Primary Baseline Source (Preferred)**: Use the real-app captures under `nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/` (Desktop `1920×1209`, Mobile `585×1209`, captured from live `vendor/ptilo` `venire` with real `~/.freya/` customization, real artwork, real icons, and Expressive `ptiloSage` dark theme) as the **primary source of truth** for Ptilo UI migration. Do **not** fall back to older hand-stitched, placeholder, or tofu-icon (`□`) PNGs in the `flutter_latest/` root.
- Verify the target submodule branch and HEAD first (e.g., `git -C vendor/ptilo status && git -C vendor/ptilo log -1 --format="%ci %h %d %s"` on `venire`), and check `git log -1 --format="%ci %h %s"` on target Dart source files against baseline timestamps.
- **When a needed theme/state is missing from `flutter_latest/ptilo/`** (e.g., Energy Dark/Light, Expressive Light, or a newly modified page): capture fresh baselines via the same live-app capture pipeline or by mounting the **real top-level production page/widget** from `vendor/ptilo/flutter` and `flutter/packages/*` (never hand-stitched outer layouts or fake mock widgets), loading real macOS `PingFang SC` **and** `MaterialIcons-Regular.otf` at 2× Retina DPR, and keeping Expressive (`ptiloSage`) vs Energy (`energy`) presets and filenames strictly separate. Delete temporary `_tmp_*.dart` tests immediately after capture so `flutter/` and `vendor/` stay clean.
- Note any obvious live-app layout glitches (e.g., Flutter overflow stripes) and fix them cleanly in NSH rather than copying bugs 1:1.

### 2. Source-First Atomic Decomposition (`@venire/ui`)
- Read the actual Dart implementation alongside its OpenSpec/DESIGN specs (constants, `EdgeInsets`, radii, `LinearGradient` stops, `M3EShapeKind` polygons, `VenireEnergyTokens`, `VenireEnergyOverlapBadge`, `AnimationController`/`SpringDescription`) — never eyeball from screenshots.
- Split complex widgets into single-responsibility atomic components in `nsh/packages/venire-ui/src/components/` (e.g. `VenireSidebar` → `WorkspaceHeader`, `GroupHeader`, `NavItem`, `WorkspaceQuickStrip`, `FooterRow`, `VenireGlyph`, `VenireWorkspaceEmblem`, `VenireEnergyOverlapBadge`).
- Enforce single-entrypoint imports (`@venire/ui` only in pages).

### 3. Full State & Mode Matrix Verification (`>= 95%` Parity Gate)
Never verify only one default state. Every component showcase (`nsh/workbench/<Component>Showcase.tsx` + `.test.tsx`) must cover all relevant states:
- **Themes**: Energy Dark + Energy Light (and Calm M3E / Expressive `ptiloSage` where applicable — keep preset & filename strictly matched).
- **Layout & Shape Modes**: Expanded + Collapsed (e.g. `220px` vs `64px` sidebar), **M3E Shape System / Background Shapes (`Overlap` / `M3EShapeKind`) ON vs OFF**, Selected / Unselected / Hover / Active.
- **4-Panel Composite (`migration/tools/compare_parity.py`)**: Generate `Flutter Latest | NSH 0.11 | 50/50 Alpha Overlay | 4× Amplified Diff Heatmap` at identical Retina dimensions.
- **Acceptance Bar**: **`Match(<=12px) >= 95%`** (visual parity; stop chasing sub-pixel macOS font-hinting noise once geometry, colors, shapes, and typography align at >=95%).

### 4. Motion Inventory & Keyframe Filmstrip Verification
- Extract a **Motion Inventory** from Dart + `openspec/specs/motion-tier-system` for every animated component: `{ trigger, property, durationMs, curveOrSpring, interruptible }`.
- Implement using NSH native transitions/springs/shaders per `nsh-design-guides`.
- **Verify motion deterministically**: Capture **Keyframe Filmstrips** at fixed timestamps (`t = 0, 40, 80, 120, 200, 300ms`) from Flutter (`tester.pump(Duration(milliseconds: t))`) and NSH animation ticks, stitch Flutter (top row) vs NSH (bottom row) into one PNG to verify exact curve/geometry alignment, and supplement with short `.mp4`/`.gif` captures for spring interruption and fluidity review.

### 5. Page Composition, Shared Backend, Handoff & Ledger Gates
- Compose pages strictly from verified `@venire/ui` components and bind directly to existing `PtiloBackendRouter` / `core/rossi_rust` contracts.
- Adapt mobile `showModalBottomSheet` to desktop Anchored Popovers / non-modal drawers; route high-res reader canvases to native Wulfperl/GPUI viewports.
- Upon finishing a group task, update the claimed `backlog/tasks/nsh-*.md` card with measured parity/motion metrics and write a handoff file to `nsh/migration/handoffs/` for `coordinator`. Mark `VERIFIED` in `nsh/migration/ledger/` only after OpenSpec/DESIGN compliance, headless tests, real-app/real-widget state-matrix 4-panel composites (`>=95%`), and motion filmstrips pass. Never `git commit` without explicit user request.

## NSH 0.11 Hard-Won Gotchas

- **JSX Signal Reactivity**: Write `class={`... ${signal()}`}` and `{signal() ? <View /> : null}` directly in JSX. **NEVER** double-wrap in `class={() => ...}` or `{() => ...}` — NSH's compiler already tracks reactive expressions, and double-wrapping passes a raw function object that silently drops styles/children.
- **2D `<Canvas>`**: Full HTML5 Canvas 2D API (`createLinearGradient`, `roundRect`, `bezierCurveTo`, `clip`, `fill`, `stroke`) works natively at Retina DPI in NSH 0.11 — use it for vector glyphs (`VenireGlyph`), M3E expressive shapes (`M3EShapeKind`), 3-stop `selectionWash` gradients, and 1+1=3 overlapping badges.
- **Repo Hygiene**: All NSH files live under `Venire/nsh/` (with migration task board under `Venire/backlog/`). Keep owned files `<= 1000` lines and leave `flutter/` and `vendor/` untouched.
