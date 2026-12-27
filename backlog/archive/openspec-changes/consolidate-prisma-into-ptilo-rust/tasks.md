# Tasks

## 1. Rust-backed Pawchive account contract

- [ ] 1.1 Implement the observed Pawchive password-login wire flow in the Ptilo Rust core and verify form fields, redirects, session parsing, flash errors, cookie validation, and secret redaction with loopback Rust tests.
- [ ] 1.2 Expose the account operation through the existing generated FRB JSON dispatcher and verify its request/response contract with a focused bridge test; mark real-library execution as Needs Verification when required environment variables are absent.
- [ ] 1.3 Verify existing Rust creator list, creator subresource, and source-follow sync RPCs with focused Rust tests and preserve per-source credentials and session-expiry outcomes.

## 2. Ptilo account and search migration

- [ ] 2.1 Replace Ptilo imports of `module_prisma` account/error/search contracts with Ptilo-owned stable contracts and Rust client methods, then run account controller, card, and favorite-work tests.
- [ ] 2.2 Adapt existing Ptilo account, search-catalog, tool-action, and standalone boundary tests to cover retained cookie/password login, creator lists, local-only creators, import, push, and session expiry without deleting behavior checks.
- [ ] 2.3 Run focused Ptilo Flutter tests and `flutter analyze` for changed Ptilo files; record unrelated pre-existing failures separately.

## 3. App wiring and dependency retirement

- [ ] 3.1 Remove only `PrismaSourceRegistrar` imports/calls from unified and standalone Ptilo startup after confirming Rust source registration is initialized, then run focused startup/source-registry tests.
- [ ] 3.2 Search `vendor/ptilo/flutter/lib`, `vendor/ptilo/flutter/test`, `flutter/apps/unified/lib`, manifests, and workspace configuration for live Prisma package imports/registrations; remove app dependencies and root workspace membership only when all runtime and test references have replacements.
- [ ] 3.3 Update D5, add the next unused superseding ADR number, and update the ADR index; validate the ADR cross-references and `openspec validate --specs --strict`.
- [ ] 3.4 Run Pub dependency resolution for the workspace and focused Rust, FRB, and Flutter tests; report whether the Zephyr/HMR dependency conflict is removed and list any unrelated blockers.

## Out of Scope

- T1–T5 parity migration, broad migration-ledger updates, or a T6 completion claim based only on static search.
- Changes to `vendor/rossi`, Rossi's generated bindings, or Riverpod overrides.
- UI redesign or removal of Pawchive account and creator features.

## Workflow follow-up

- Keep D5/T6 marked incomplete until the dependency graph resolves and focused backend, bridge, and Flutter behavior checks pass.
- Do not claim full UI migration parity without the required original-versus-Venire screenshot evidence.
