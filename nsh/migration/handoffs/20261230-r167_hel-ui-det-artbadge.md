# R167 HEL-UI-DET-ARTBADGE Handoff

- Task: `V29-R167-HEL-UI-DET-ARTBADGE`
- File: `nsh/packages/venire-ui/src/components/detail/ptilo_artist_and_tag_badges.tsx`
- Status: Updated (no build/test/commit executed; pending host AGY verification)

## Summary of Changes

1. **Dynamic Light/Dark Contrast & Semantic Colors**
   - `Tree_PtiloFollowMark_build`: Raised ring border contrast dynamically via `detailHexAlpha(fg(), s().isDark ? 0.36 : 0.28)`.
   - `Tree__ArtistStateMicroBadge_build`: Raised ring border contrast dynamically via `detailHexAlpha(fg(), s().isDark ? 0.34 : 0.26)`.
   - `Tree_PtiloArtistIdentityRow_build`: Added hairline border on the avatar container (`outlineVariant` with `0.45`/`0.35` dark/light alpha) for separation on light, dark, and AMOLED surfaces.
   - `Tree_PtiloFollowDecoration_build`: Fixed overlay contrast mismatch — switched text color from `onSecondaryContainer` to `onSurface` when `overlay` is true, raised overlay backdrop opacity to `0.84`/`0.88`, and added hairline border matching surface mode.
   - `Tree_PtiloTagPill_build`: Added dynamic semantic styling for `blocked` (`errorContainer` + stronger dark/light `error` border), `accent` (`tertiaryContainer` + `onTertiaryContainer` hairline border), and `favorite` (`primaryContainer` + `onPrimaryContainer` hairline border).

2. **Accessibility Labels (Chinese, zero English state leakage)**
   - `Tree_PtiloFollowMark_build`: Trims `tooltip` before falling back to `"悄悄关注"` / `"已关注"`.
   - `Tree__ArtistStateMicroBadge_build`: Tone-aware fallback labels (`"画师状态异常"` / `"画师次要状态"` / `"画师状态"`).
   - `Tree_PtiloArtistIdentityRow_build`: Appends follow state (`"，悄悄关注"` / `"，已关注"`) to both interactive `Button` and non-interactive `View` labels.
   - `Tree_PtiloFollowDecoration_build`: Adds `accessibilityLabel` combining optional trimmed label and follow state.
   - `Tree_PtiloTagPill_build`: Appends semantic state (`"，已屏蔽标签"` / `"，已收藏标签"` / `"，强调标签"` / `"，已选中标签"`) and drag hint (`"，可拖拽"`).
   - `Tree_PtiloTagPill_build_draggable`: Preserves `label`, `translatedLabel`, and `"可拖拽标签"` together in `accessibilityLabel`.

## Guardrails Checked

- All exported interfaces and component signatures preserved unchanged.
- No new imports added.
- Only `ptilo_artist_and_tag_badges.tsx` and this handoff file were modified; untouched `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88`, and `done_queue.jsonl`.
- No `run_command` / `grep_search` / `list_dir` invoked.

## Next Step (Host AGY)

- Type-check / lint / visual spot-check `ptilo_artist_and_tag_badges.tsx` in light, dark, and AMOLED themes (including `overlay` follow decoration and `blocked`/`accent`/`favorite` tag tones), then commit.
