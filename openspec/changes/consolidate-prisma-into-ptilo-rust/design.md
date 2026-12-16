# Design

## Context

Rust already exposes external-site search and Pawchive creator operations through Ptilo's JSON RPC dispatcher, and Flutter's generated FRB transport dispatches those RPCs. `PtiloWorkspaceController` registers the Rust source descriptors directly. Pawchive creator follow/list/sync RPCs also exist. The remaining account service performs login HTTP requests in Dart and its models/errors are imported from `module_prisma`.

## Goals / Non-Goals

**Goals:** Keep Ptilo account and creator behavior while routing network and remote-sync operations through the Ptilo backend. Remove the Prisma runtime dependency from Ptilo and unified app wiring after all live package imports and tests have stable replacements.

**Non-Goals:** Retire the visible account or creator UI, alter site-login protocols, edit Rossi, resolve the unrelated FRB version gap, or change visual design.

## Decisions

- Use the existing Rust source registry and FRB JSON RPC as the runtime path for external search, creator lists/posts/subresources, and remote source-follow synchronization. Retain `venire_source_contracts` as the public source/model boundary.
- Implement Pawchive password login in Rust using the observed existing wire contract: POST `/account/login` with the `username`, `password`, and `location=/artists` form fields, parse `Set-Cookie` and `Location`, reject redirects to login or encoded flash errors, then validate by requesting `/api/v1/account/favorites?type=artist`. Do not persist credentials in Rust. Return only the validated session data needed by the existing secure-store adapter.
- Keep cookie login in the Flutter account controller, with validation and favorite synchronization performed through Rust RPCs. Keep secure cookie storage in `venire_secure_store`.
- Replace Prisma-owned error and account data imports with Ptilo-owned stable client contracts. Preserve behavioral tests for login, local-only follows, merge behavior, and remote sync while adding Rust and bridge tests for the corresponding RPCs.
- Remove registrar calls from app startup only after source-registry registration is verified. Remove app dependencies and root workspace membership only after a repository-wide live-reference sweep confirms all package imports, tests, and package consumers have replacements.
- ADR-0028 already documents `venire_state_core`; record this decision under the next unused ADR number and amend D5's stale number reference.

## Risks / Trade-offs

- [Pawchive login wire behavior can drift] → Keep the observed form fields and redirect/session validation covered by a loopback HTTP test, and avoid logging submitted credentials or returned cookies.
- [The current branch has unrelated dirty Ptilo and root changes] → Apply focused patches, preserve existing hunks, and exclude `vendor/rossi` from edits.
- [Pub resolution may still fail for unrelated dependencies] → Compare resolution before and after removing Prisma and report unrelated failures separately.

## Migration Plan

1. Add/verify Rust and FRB-backed account behavior while retaining existing Ptilo screens.
2. Migrate Ptilo imports and tests to Ptilo-owned contracts and backend calls.
3. Run focused Rust, bridge, and Flutter tests, then sweep all live package references.
4. Remove Prisma registrar calls and app/workspace dependencies only after the sweep is clear, then run Pub resolution and focused analyses.

Rollback keeps `module_prisma` in the workspace and restores its wiring only if a required consumer lacks a verified replacement. Do not revert unrelated dirty work.

## Open Questions

None. The existing login wire contract and the Rust RPC path are identified.

## Out of Scope

This design does not complete T1–T5 external-site parity work, modify the migration ledger, or claim screenshot parity from source inspection.
