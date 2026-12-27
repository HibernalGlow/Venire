# Proposal

## Why

Danbooru API credentials that authenticate successfully can still be rejected because the login dialog couples Rust API verification to an unrelated backend availability flag.

## What Changes

- **BUGFIX**: Route credential verification through the Rust API whenever a supported Rust site engine is available.
- Keep the existing site-specific login fields and secure credential storage behavior.

## Capabilities

### New Capabilities
- `external-site-search-auth`: Verification of site credentials through the active Rust backend.

### Modified Capabilities
- None.

## Impact

- Capability ID: `feature.ptilo.external_site_credential_verification`.
- Ptilo Flutter login dialog and its external-site API verification path in `vendor/ptilo`.
- No API contract or credential format changes.

## Out of Scope

- Changes to credential fields, keychain storage, site search behavior, or other site login flows.
- Batch generation of other capabilities or migration-ledger entries.
