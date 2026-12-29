# Handoff: V29-R135-NEON-NSH43-BUBBLES

- **Task**: `V29-R135-NEON-NSH43-BUBBLES` (`NSH-43`)
- **Date**: 2026-12-30
- **Scope**: `core/venire_bubbles_core/Cargo.toml`

## Summary of Changes

- Updated `[features]` in `core/venire_bubbles_core/Cargo.toml`:
  - Changed `default = ["frb"]` to `default = []` so `venire_bubbles_core` builds without pulling in `flutter_rust_bridge` by default (decoupling NSH / pure-Rust consumers from FRB).
  - Preserved `frb = ["dep:flutter_rust_bridge"]` as an opt-in feature for Flutter/FRB consumers.

## Constraints & Guardrails

- File-only edit (no `run_command` invoked); verification (`cargo test`, `nsh test`, `nsh check`) and commit left for host AGY.
- Untouched: `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, and `done_queue.jsonl`.

## Host Verification Checklist (AGY)

- [ ] `cargo test -p venire_bubbles_core` (default features, no FRB)
- [ ] `cargo test -p venire_bubbles_core --features frb` (optional FRB feature)
- [ ] `nsh test` / `nsh check`
