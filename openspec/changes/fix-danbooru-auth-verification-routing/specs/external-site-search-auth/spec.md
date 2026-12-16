# Spec Delta

## Purpose

Defines how Ptilo verifies credentials for external sites supported by its Rust site API.

## ADDED Requirements

### Requirement: External Site Credential Verification Routing
Ptilo SHALL verify credentials for a site supported by its Rust external-site API through that API and SHALL save credentials only after verification succeeds.

#### Scenario: Danbooru login in a Rust-only host
- **WHEN** a user submits a valid Danbooru username and API key while the Danbooru Rust engine is available
- **THEN** Ptilo verifies the credentials through its Rust external-site API and saves them after success
- **AND** a successful official-site credential response is accepted
