# Spec: Skwir Sidecar Provenance & View Enhancements

## ADDED Requirements

### Requirement: Generic AI vs Manual Tag Provenance Classification

Skwir MUST classify each TagSpaces sidecar tag entry into `Manual` or `Ai` provenance using tool-agnostic JSON fields without hardcoding external producer names.

#### Scenario: Classifying AI-generated tag entries
- **WHEN** a `.ts/*.json` or `.ts/tsm.json` sidecar contains a tag object with a non-empty `generatedBy` string, OR with a numeric `score` whose `source` is not in the protected manual/canonical set (`manual`, `eh`, `eh-dump`, `canonical`, `filename`, `work-sync`, `komi`)
- **THEN** Skwir classifies that tag as `Ai` provenance with its optional confidence `score`
- **AND** Skwir preserves all original JSON fields (`source`, `generatedBy`, `score`, `pages`, etc.) verbatim on subsequent sidecar writes.

#### Scenario: Classifying manual and canonical tag entries
- **WHEN** a tag object has no `generatedBy` and no `score`, OR its `source` is in the protected manual/canonical set
- **THEN** Skwir classifies that tag as `Manual` provenance
- **AND** user-created tags written by Skwir set `"source": "manual"` without `generatedBy`.

### Requirement: AI Tag Promotion and Persistent Rejection

Skwir MUST allow promoting an AI tag to a manual tag and rejecting an AI tag persistently in the sidecar JSON so future offline or Rust tagger runs do not re-add rejected predictions.

#### Scenario: Promoting an AI tag to manual
- **WHEN** the user invokes `promote_tag` on an AI tag entry in a sidecar
- **THEN** Skwir updates that entry's `source` to `"manual"` and removes its `generatedBy` field
- **AND** removes any matching normalized title from `rejectedAiTags` if present.

#### Scenario: Rejecting an AI tag persistently
- **WHEN** the user invokes `reject_ai_tag` on an AI tag entry in a sidecar
- **THEN** Skwir removes the AI tag entry from `tags[]`
- **AND** appends its normalized lowercase title to the top-level `rejectedAiTags` array (deduplicated)
- **AND** hides any matching AI tag if encountered on read.

#### Scenario: Re-adding a previously rejected tag manually
- **WHEN** the user manually adds a tag whose normalized title exists in `rejectedAiTags`
- **THEN** Skwir inserts the tag with `"source": "manual"`
- **AND** removes that title from `rejectedAiTags`.

### Requirement: Read-Only Aesthetic Score Consumption

Skwir MUST parse optional `aesthetic.percentile` from `.ts/*.json` and `.ts/tsm.json` sidecars as a read-only numeric metadata value (`0.0..=100.0`) without mutating or removing the `aesthetic` object during sidecar edits.

#### Scenario: Parsing normalized and percentage aesthetic scores
- **WHEN** a sidecar contains `aesthetic.percentile` as a finite number in `0.0..=1.0` or `0.0..=100.0`
- **THEN** Skwir normalizes values in `(0.0, 1.0]` to percentage scale `0.0..=100.0` when appropriate or preserves `0.0..=100.0` values consistently
- **AND** exposes it to query evaluation (`aesthetic:>=80`, `aesthetic:60..90`) and sorting without modifying `aesthetic` on write.

### Requirement: Provenance-Aware Query Terms

Skwir's query language MUST support provenance-aware tag queries and aesthetic filtering while keeping existing `tag:` queries backward-compatible.

#### Scenario: Querying by manual, AI, or untagged-manual status
- **WHEN** a user runs `tag:<name>`
- **THEN** Skwir matches files having `<name>` in either `Manual` or `Ai` tags (excluding `rejectedAiTags`).
- **WHEN** a user runs `manual:<name>` or `ai:<name>`
- **THEN** Skwir matches only tags of the requested provenance.
- **WHEN** a user runs `untagged:manual`
- **THEN** Skwir matches files that have zero `Manual` tags regardless of whether `Ai` tags exist.

### Requirement: Ephemeral View-Only Filename Stacking

Skwir MUST provide an ephemeral per-folder filename stacking toggle in the grid view that never writes to `.ts/` sidecars or mutates files on disk.

#### Scenario: Conservative stacking activation
- **WHEN** the user enables Stack mode in a regular folder view
- **THEN** Skwir evaluates built-in sequential filename grouping rules and collapses matching image series into a single tile with a count badge only when the rule matches the folder conservatively and produces at least 2 distinct groups
- **AND** navigating to another folder resets Stack mode without persisting group IDs to `.ts/` metadata.

### Requirement: Ephemeral Current-Folder Dominant Color Filter

Skwir MUST provide an on-the-fly dominant color filter for the active folder using cached thumbnails without maintaining a persistent global color index.

#### Scenario: Filtering current folder by dominant color
- **WHEN** the user selects a target color and tolerance slider in the active folder filter bar
- **THEN** Skwir computes dominant colors lazily from cached thumbnails (or archive cover thumbnails) and filters the visible grid
- **AND** discards the ephemeral color cache upon leaving the folder.
