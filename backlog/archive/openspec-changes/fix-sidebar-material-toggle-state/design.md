# Design

## Context

See proposal.md for the failure. The customization dialog receives its footer as a widget value, while its route remains mounted independently of rebuilds in the application beneath it. The repository already provides `VenireSwitchListTile` and the Ptilo settings store publishes optimistic updates.

## Goals / Non-Goals

**Goals:** Keep the existing shared switch component and settings key while giving the open dialog an immediate local value update.

**Non-Goals:** Change the native material application, persistence contract, or visual design.

## Decisions

- Wrap the material footer in Flutter `StatefulBuilder` and update its local value before writing to `PtiloSettingsStore`. This keeps state scoped to the dialog lifetime and avoids adding another shared control abstraction.
- Extend the existing widget test to assert both the rendered switch value and stored value through enabled → disabled transitions. A test that only observes the first write cannot detect the stale-value defect.

## Risks / Trade-offs

- A failed settings write can leave the optimistic state visible until the dialog is reopened → The existing settings store already reports write errors and maintains optimistic semantics for setting controls.

## Out of scope

No changes to `venire.DESIGN`, native window effects, or other settings rows.
