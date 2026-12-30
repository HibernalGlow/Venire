# R166-NEON-WULFPERL-WIRE Handoff

- **Date**: 2026-12-30
- **Task**: Wulfperl 缩略图调度与文案辅助模块抽取（零修改 `WulfperlSkwirTabView.tsx`）
- **Status**: READY_FOR_HOST_VERIFY

## Delivered
- **Created** `nsh/workbench/src/wulfperlTabViewHelpers.ts` (pure TypeScript, zero `node:*` imports, zero hardcoded English status leaks):
  - **Thumb prefetch & cache integration** (`./wulfperlThumbCacheController`): `resolveWulfperlThumbSide`, `computeWulfperlThumbPrefetchWindow`, `planWulfperlVisibleThumbnails`, plus controller factory/type re-exports.
  - **Localized card/status formatting & filtering** (`./wulfperlLabels`): `resolveWulfperlEntryBadgeKind`, `getWulfperlEntryBadgeMeta`, `formatWulfperlCardTitle`, `formatWulfperlEntryStatus`, `formatWulfperlListTrailingStatus`, `formatWulfperlSidebarTagStatus`, `formatWulfperlDirectoryStatus`, `formatWulfperlNativeFailureBanner` (maps blank/`unknown` to `未知原因`), `formatWulfperlTagChipText`, `formatWulfperlBytes`, `filterWulfperlEntries`.
  - **Safe URL normalization**: `normalizeWulfperlSafeUrl` & `isSafeWulfperlPreviewUri` (normalizes POSIX/`file://`/`https://`/`http://` and base64 raster `data:image/*`; rejects control chars, `javascript:`, `vbscript:`, SVG/HTML `data:`, and malformed schemes).
  - **Localized a11y label builders**: `buildWulfperlModeSwitchA11yLabel`, `buildWulfperlRootItemA11yLabel`, `buildWulfperlTagFacetA11yLabel`, `buildWulfperlClearTagFilterA11yLabel`, `buildWulfperlViewSwitchA11yLabel`, `buildWulfperlThemeToggleA11yLabel`, `buildWulfperlEntryCardA11yLabel`, `buildWulfperlOpenDirAsComicA11yLabel`, `buildWulfperlToolbarActionA11yLabel`.

## Guardrails Checked
- Untouched: `WulfperlSkwirTabView.tsx`, `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88`, `done_queue.jsonl`.
- Imports strictly verified against `./wulfperlThumbCacheController`, `./wulfperlLabels`, and type-only `./wulfperlBackend`.
- No shell/compile/test commands executed (delegated to host AGY).

## Next Step
- Wire `WulfperlSkwirTabView.tsx` to `wulfperlTabViewHelpers.ts` to slim the view below 850 lines and add unit tests for prefetch window, URL normalization, and localized status/a11y helpers.
