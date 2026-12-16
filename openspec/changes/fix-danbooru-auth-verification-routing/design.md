# Design

## Context

See `proposal.md` for the failure. The login dialog currently gates Rust verification on an unrelated backend availability flag. Rust external-site support is selected through the site engine resolver.

## Goals / Non-Goals

**Goals:**
- Use the Rust external-site API whenever a site engine is available.
- Preserve existing QuickJS and cookie-based verification for sites without a Rust engine.

**Non-Goals:**
- Changing the Rust search request contract or credential persistence.
- Introducing a new authentication protocol.

## Decisions

- Select the verification transport by Rust engine availability. The FRB API supports Rust external-site calls directly.
- Keep the existing QuickJS and cookie verification branches as fallbacks for sites without an engine. Removing these branches would break unsupported or cookie-only integrations.
- Add a regression assertion for routing selection and retain existing site login tests. A live account request remains an environment-dependent smoke check.

## Risks / Trade-offs

- **The Rust engine may be recognized while its runtime binding is unavailable** → Surface the Rust call failure as a verification error and do not save credentials.
- **Some sites rely on QuickJS-specific validation** → Limit Rust-first routing to sites with a resolved Rust engine.

## Migration Plan

No data migration is required. Existing saved credentials remain unchanged. Rollback consists of restoring the previous backend-availability guard.

## Out of Scope

- Revising the UI design contract or any other account and site APIs.
