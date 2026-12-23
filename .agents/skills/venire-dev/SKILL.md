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
- **Upstream decoupling & extension-first rule**: When adding features or fixes targeting upstream codebases (`skwir`, `rossi`, `ptilo`, etc.), prefer an extension/plugin, adapter layer, or decoupled patch (`tools/skwir/*.patch`) over directly editing upstream source trees; only edit upstream source directly when extension/patch mechanisms are genuinely infeasible. Always record exact modification locations and patch boundaries in OpenSpec (`openspec/changes/...`) and sync decoupled patches/specs to the corresponding dedicated repository (e.g., `Wulfperl`, `Rossi`, `Ptilo`) so upstream merges remain clean.
- Treat project rules as constraints on implementation. When current code, docs, or migration state may have drifted, verify the current source of truth instead of assuming this guidance describes live status.
- Report what was actually inspected and tested, plus unresolved drift or evidence gaps. Do not infer runtime wiring, visual parity, or migration completion from source inspection alone.
