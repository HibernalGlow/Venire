# 20261230-r112_hel-media-types-test

- **Task**: `V29-R112-HEL-MEDIA-TYPES-TEST`
- **Status**: Done (static self-check only; `nsh test` / `cargo build` skipped per disk constraint)
- **Branch / Commit**: Not committed (`git commit` prohibited by task)

## Scope & Changes
- **Read (unchanged)**: `nsh/packages/venire-ui/src/components/media/media_player_mpv_types.ts`
- **Added**: `nsh/workbench/MediaPlayerMpvTypes.test.ts` (pure `nsh/test` contract unit test; zero `node:*` imports, only `import { expect, test } from "nsh/test";`)
- **Added**: `nsh/migration/handoffs/20261230-r112_hel-media-types-test.md`

## Coverage Summary
1. **Scalar range & throttle constants**: `PLAYBACK_RATE_{MIN,MAX,STEP}`, `VOLUME_{MIN,MAX,BOOST_MAX}_PERCENT`, `FILTER_{MIN,MAX,NEUTRAL}`, `SUBTITLE_SIZE_{MIN,MAX}_EM`, `SUBTITLE_BG_OPACITY_{MIN,MAX}`, `SUBTITLE_BOTTOM_{MIN,MAX}_PERCENT`, `PROGRESS_THROTTLE_MS` (exact values + ordering/midpoint/step invariants).
2. **Default parameters & composite defaults**: `DEFAULT_MPV_BACKEND_ID`, `DEFAULT_PLAYBACK_RATE`, subtitle defaults, `DEFAULT_MPV_*` profile flags & buffer/timeout scalars, `DEFAULT_MEDIA_FILTER_STATE`, `DEFAULT_MEDIA_SUBTITLE_STYLE`, `DEFAULT_MPV_PROFILE`, `DEFAULT_PLAYBACK_SNAPSHOT` (exact values + range membership).
3. **Route / state enums & capabilities**: `MEDIA_ROUTE_TIERS` (3), `MEDIA_ROUTE_REASONS` (4), `NETWORK_FAILURE_KINDS` (3), `VIDEO_ENGINE_PHASES` (5), `MEDIA_LOOP_MODES` (3), plus key symmetry and boolean values for `MEDIA_BACKEND_CAPABILITIES_LIBMPV_DEFAULT` (all `true`) and `MEDIA_BACKEND_CAPABILITIES_L1_MINIMAL` (all `false`).
4. **19 transport command branches**: `MEDIA_TRANSPORT_COMMAND_TYPES` (length 19, unique, exact order), exhaustive `switch` + `never` guard over `MediaTransportCommand`, exact wire payload keys for all 19 variants, plus nullable payload checks (`setAbLoop`, `selectSubtitleTrack`, `selectAudioTrack`).

## Constraint Check
- Zero edits to `media_player_mpv_types.ts`, `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, or `done_queue.jsonl`.
- Zero `node:*` imports in `MediaPlayerMpvTypes.test.ts`.
- Did not run `nsh test`, `cargo build`, or `git commit`.

## Pending Verification
- Run `nsh test` on `nsh/workbench/MediaPlayerMpvTypes.test.ts` once disk space on internal SSD / BOX recovers.
