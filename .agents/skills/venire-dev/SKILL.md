---
name: venire-dev
description: Apply Venire repository architecture, integration, validation, and documentation conventions while working in this repository. Load for code, UI, build, migration, localization, Git, or specification changes.
---

# Venire Development

Use this skill for work in the Venire repository. Keep discovery proportional to the task. Read the relevant reference below before making changes, then verify against the linked source of truth such as an ADR, OpenSpec, `venire.DESIGN`, or the migration ledger. Do not load unrelated references.

## References by task

- Repository layers, shared Rust core, generated bindings, submodules, Ptilo UI, reusable components, and shared-player boundaries: [architecture-and-modules.md](references/architecture-and-modules.md).
- Source-file size, build caches, verification gates, and Ptilo migration-ledger claims: [build-and-migration.md](references/build-and-migration.md).
- Flutter slang setup and localization conventions: [flutter-i18n.md](references/flutter-i18n.md).
- Commit scope, identity, submodule branch and gitlink workflow: [git-and-submodules.md](references/git-and-submodules.md).
- Product and behavior specifications, OpenSpec lifecycle, visual design contracts, completion reporting: [spec-maintenance.md](references/spec-maintenance.md).
- Adding or relocating skills within this repository: [skill-storage.md](references/skill-storage.md).

## Working conventions

- Preserve existing workspace changes and inspect repository and submodule status before editing or running commands that may alter generated files.
- **Skwir** lives in Wulfperl’s `vendor/skwir` submodule on `HibernalGlow/skwir:venire`. Prefer plugins there and fix missing hooks directly on that branch. Merge upstream there. Never recreate the downstream patch series or edit the build cache. See `tools/skwir/README.md` for local development and pinning. Record paths and symbols in both OpenSpec changes and Wulfperl provenance.
- For other upstream projects including Rossi and Ptilo, prefer extensions, adapters or isolated patches. Edit upstream only where these cannot reach. Record file, symbol and patch boundaries in OpenSpec and sync to the dedicated repository.
- Treat project rules as constraints on implementation. When current code, docs, or migration state may have drifted, verify the current source of truth instead of assuming this guidance describes live status.
- **Keep `nsh/workbench/App.tsx` thin and modular**: `App.tsx` is strictly top-level shell assembly (route dispatch + theme provider + platform shell wiring). Do NOT dump page UI, detail sidebar containers, fallback fixtures, editors, or business state machines into `App.tsx`. Extract reusable UI into `nsh/packages/venire-ui/` in **TSX** (built on locked `nsh-m3 0.3.3` + `nsh-base` templates; never hand-roll parallel generic M3 widgets), and page-specific logic into `nsh/workbench/pages/` or `nsh/workbench/src/`. Target `<= 600` lines (hard cap `<= 1000`).
- **Generated files discipline (`.gen.tsx` & `.gen.ts`)**: After rewriting any `bulk_emit.py` `*.gen.tsx` stub into functional NSH TSX, rename it to `*.tsx` (dropping `.gen`) and update imports. Generated `*.gen.ts` Rust RPC bindings (`rpc_catalog.py` / `rpc_codegen.dart`) should also be audited by agents for type safety, error handling, and contract completeness — refine via generator updates or thin typed adapters rather than leaving rough script output unreviewed.
- **Crux unified state & Rust-First logic boundary**: NSH MUST reuse `core/venire_state_core` (Crux: `Event → Model → Effect → ViewModel`, ADR-0028) — **never build parallel or fragmented business state stores in TSX**. Keep rendering, layout, animations, ephemeral visual state, and hot-reloadable UI in **TSX** (`nsh/packages/venire-ui/`). Put ALL business state, frontend-backend interaction logic, bubble state machines, sync/merge rules, search parsing, pagination cursors, gesture recognition, and capture orchestration in **framework-agnostic Rust cores** so any future UI engine (or legacy Flutter) reuses them without rewriting.
- **Crux composition and wire contracts (NSH-124)**. Read [the child app and contract checklist](references/architecture-and-modules.md#crux-子应用与状态契约) for state changes. Register each shared slice once in `compose!`, keep domain effects in the child, coordinate dependent projections at the root, and use scoped reads or delta cursors. Generate the read-only TS payloads and initial snapshot from Rust. Run `npm --prefix tools/state-contracts run check` to catch drift. NSH still generates the native function declarations.
- **NSH host execution (NSH-125)**. Use the [host and contract checklist](references/architecture-and-modules.md#crux-子应用与状态契约). Keep facade methods thin, use `SessionRegistry<T>` for handle lifetimes, and encode snapshots after releasing the runtime lock. Route Rossi sync and backups through one worker. Report execution outcomes only from that worker and use `Delegated` for shell-owned effects. Generate both sides of Rossi queries and test the real Breeze library against temporary storage.
- Report what was actually inspected and tested, plus unresolved drift or evidence gaps. Do not infer runtime wiring, visual parity, or migration completion from source inspection alone.
