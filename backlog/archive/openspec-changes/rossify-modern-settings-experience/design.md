# Design

## Context

See `proposal.md` and the `design-integration` delta. Rossi already uses `VenireSettingsLivePreview`, `VenireSidebar`, and `VenireSettingSearchBar`. Its current stage extracts groups as settings nodes but only `appearance` and `toast` have page-specific preview scenes. `GlobalSettingPage` and `SettingBrowser` also gate the modern UI on the Calm theme.

## Goals / Non-Goals

**Goals:**

- Make Rossi's settings index reflect Rossi's own destination groups and high-value settings, including when an optional Venire workspace destination is present.
- Show distinct, relevant Rossi setting scenes with preview anchors for settings that already have embedded detail builders.
- Keep the existing setting controls as the sole editor instance, and leave route-only destinations on their current navigation path.
- Keep modern and classic UI switching persistent and available in both directions across theme presets.

**Non-Goals:**

- Changing setting values, persistence backends, route contracts, or classic setting page layouts.
- Porting Ptilo feature-specific settings into Rossi or editing Ptilo source.
- Extending `venire.DESIGN` or introducing Rossi-local visual tokens.

## Decisions

1. **Use the shared settings kit for modes and connectors.** Keep `VenireSettingsLivePreview` responsible for callout, canvas, list, and layer behavior. Build Rossi-specific preview scenes from existing destination IDs and actual `GlobalSettingCubit` state. This preserves a single shared interaction implementation while allowing comic-reader settings to preview Rossi content. A second canvas implementation was rejected because it would diverge from Ptilo and duplicate `venire_settings_kit`.
2. **Keep one owner for each settings form.** Existing `SettingGroup` and `SettingSectionCard` children remain the controls opened from a stage node. Preview widgets render only representative application surfaces and `VenirePreviewTarget` anchors. Duplicating controls inside a transformed canvas was rejected because it can create duplicate editors and platform hosts.
3. **Select featured destinations by stable Rossi IDs.** The Bento home chooses its hero destinations from available Rossi IDs rather than the first entries in the flattened group list. This avoids an optional aggregate-workspace destination displacing the appearance, reading, or library settings. Remaining destinations retain their declared group order.
4. **Decouple interface choice from theme choice.** `RossiSettingsUiController` remains the persisted owner of the user's classic/modern preference. Both the modern browser and classic page shell expose the opposite mode action regardless of theme. Calm theme restrictions on the settings shell were rejected because they make the user's saved interface choice inaccessible.

## Risks / Trade-offs

- **Some Rossi destinations open routes or sheets and have no embedded detail form.** They remain direct navigation tiles and do not receive a fake editable stage.
- **Preview scenes may only reflect fields available in `GlobalSettingCubit`.** A scene must use current state when available and otherwise present clearly labeled representative content, without claiming that unrelated fields are live-bound.
- **The shared workspace contains unrelated generated-file and file-manager edits.** Validation will isolate the target test where possible and report known unrelated compiler failures separately.

## Migration Plan

No data migration is required. Existing persisted UI selection remains at `rossi.settings.useLegacyUi`. Users retaining the classic setting continue to see it across restarts and themes. Rollback consists of selecting classic UI or reverting the Rossi submodule change.
