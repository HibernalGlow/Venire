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
- Report what was actually inspected and tested, plus unresolved drift or evidence gaps. Do not infer runtime wiring, visual parity, or migration completion from source inspection alone.
