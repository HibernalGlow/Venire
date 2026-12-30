# V29-R177-HEL-SPLIT-TAGGRP Receipt

- **Date**: 2026-12-30
- **Task**: Split `PtiloDetailTagGroups.tsx` into two cohesive modules (main file < 450 lines), preserving all existing exports and reactivity.

## Changes
1. **Added** `nsh/packages/venire-ui/src/components/detail/PtiloDetailTagGroupsParts.tsx`:
   - Moved tag types, constants (`TAG_GROUP_ORDER`, `TAG_GROUP_LABELS`), and pure helpers (`normalizeTagKey`, `cleanTagText`, `classifyTagCategory`, `resolveTagDisplayLabel`, `toggleSelectedTag`, `toggleGroupCollapsed`, `groupDetailTags`).
   - Extracted `categoryIconName` and subcomponents: `DetailTagChip`, `DetailTagCopyToast`, `DetailTagGroupSectionCard`, `DetailTagSelectionBar`.
2. **Updated** `nsh/packages/venire-ui/src/components/detail/PtiloDetailTagGroups.tsx` (~313 lines, well under 450 target):
   - Re-exported all moved values and types (`TAG_GROUP_LABELS`, `TAG_GROUP_ORDER`, `classifyTagCategory`, `cleanTagText`, `groupDetailTags`, `normalizeTagKey`, `resolveTagDisplayLabel`, `toggleGroupCollapsed`, `toggleSelectedTag`, `ClassifiedDetailTag`, `DetailTagGroupSection`, `DetailTagInput`, `TagDisplayMode`, `TagGroupCategory`, `TagHighlightKind`).
   - Kept `PtiloDetailTagGroupsProps` and `PtiloDetailTagGroups` intact, delegating rendering to `PtiloDetailTagGroupsParts.tsx` with reactive getters preserved.

## Rule Compliance
- Zero `run_command` / `grep_search` / `list_dir` calls.
- No arrow functions on `style` / `accessibilityLabel` / `accessibilityState`.
- No `numberOfLines` / `accessibilityRole` / undefined tokens (`errorContainer`, `outline`).
- Did not touch `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88`, or `done_queue.jsonl`.
