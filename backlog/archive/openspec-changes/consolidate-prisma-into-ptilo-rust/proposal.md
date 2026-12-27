# Proposal

## Why

Ptilo still imports `module_prisma` for source registration, Pawchive account contracts, and search/creator helpers even though Rust already exposes those site operations through the generated FRB JSON RPC path. This keeps an obsolete Riverpod dependency in the shared Pub workspace and blocks Ptilo hot reload and macOS builds.

## What Changes

- **INTEGRATION / ARCHITECTURE**: Route Ptilo external-site registration, search, creator, and account operations through the Ptilo Rust backend and stable shared contracts.
- Keep the existing Pawchive account and creator UI, including cookie login, password login, local creator preservation, and remote favorite synchronization.
- Remove remaining Ptilo imports of `module_prisma` after equivalent Rust/client contracts and regression tests exist.
- Remove obsolete Prisma registrar calls and app dependencies, then remove `module_prisma` from the root Pub workspace only after a complete live-reference sweep.
- Record the superseding architecture decision. ADR-0028 is already assigned, so use the next available ADR number.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `module-integration`: Replace Prisma's external-site registration role with Ptilo's Rust-backed source registry and keep cross-module access behind stable contracts.

## Impact

- Affected code includes `vendor/ptilo/rust`, generated FRB dispatch/client code, `vendor/ptilo/flutter`, unified app wiring, and Pub workspace manifests.
- Affected architecture records include D5 in `docs/design/external-sites-pixiv-parity.md`, the relevant ADR index and a new superseding ADR.
- Account behavior remains user-facing and must retain focused Rust, bridge, and Flutter regression coverage.

## Out of Scope

- Replacing or restyling Ptilo account and creator screens.
- Editing `vendor/rossi`, changing Rossi's FRB version, or applying Riverpod overrides.
- Completing unrelated T1–T5 parity work or claiming T6 complete based only on source searches.
- Generating or updating unrelated capability specifications or migration-ledger entries.
