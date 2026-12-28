# NSH-4 Detail Zoom Bounds / Double-Tap Reset / Narrow Drawer Auto-Collapse Handoff (R42)

- **Wave**: `V28-IMPL-NSH4-DETAIL-ZOOM-R42`
- **Task**: `NSH-4`（缩放比例边界钳制 `0.5x..4x`、双击复位与窄屏侧栏自动收起逻辑及单测）
- **Status**: `PARTIAL`（`tsc --noEmit` 过滤零错误、静态审计零违规、`PtiloImageDetailPage.tsx` 为 `999` 行 `<= 1000` 门禁；宿主机 `nsh test --offline` 因沙箱拦截 `/Users/glow/.nsh/` 仍报 `os error 17`，未做 4-Panel `Match(<=12px) >= 95%` 像素验收）
- **Forbidden Paths Touched**: 无（未改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`）

## 代码改动清单

1. **`nsh/packages/venire-ui/src/components/detail/detail_customizer_contract.ts`**（`808` 行）
   - 新增导出 `PTILO_DETAIL_NARROW_COLLAPSE_BREAKPOINT = 720`。
   - 新增导出 `resolvePtiloDetailDoubleTapZoom(currentZoom, targetZoom = 2.0)`：当前缩放已大于 `1.01` 时复位至 `1.0`，否则放大至钳制后的 `targetZoom`（`0.5..4.0`）。
   - 新增导出 `shouldAutoCollapsePtiloDetailDrawer(viewportWidth, wideLayout)`：当 `!wideLayout`、`!Number.isFinite(viewportWidth)` 或 `viewportWidth < 720` 时返回 `true`，自动收起桌面侧栏抽屉。
   - 沿用既有 `clampPtiloDetailZoom`（`PTILO_DETAIL_ZOOM_BOUNDS: 0.5..4.0`）。

2. **`nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`**（`999` 行，`<= 1000`）
   - 新增可选 props：`onZoomChange?: (zoom: number) => void`、`viewportWidth?: number`。
   - 内部维护 `localZoom` 信号与 `effectiveZoom()`（经 `clampPtiloDetailZoom` 钳制至 `0.5..4.0`），并接入媒体容器 `formatPtiloDetailMediaA11yLabel` 无障碍播报。
   - 新增 `lastMediaTap`（`300ms` 阈值）双击检测与 `toggleDoubleTapZoom()`，直接绑定在媒体容器 `<View onPress={...}>` 实现双击放大/复位并通知 `props.onZoomChange`。
   - `VenireNonModalSideDrawer` 的 `open` 改为 `drawerOpen() && !shouldAutoCollapsePtiloDetailDrawer(props.viewportWidth ?? 1280, Boolean(props.wideLayout))`，实现窄屏自动收起。

3. **`nsh/workbench/DetailCustomizerPreviewShowcase.test.tsx`**（`506` 行）
   - 新增 `test("R42 zoom bounds clamping (0.5..4.0), double-tap reset & narrow drawer auto-collapse", ...)`：覆盖 `0.1 / 0.5 / 2.345 / 8.0 / NaN / Infinity` 缩放钳制、`1.0 -> 2.0 -> 1.0` 与 `3.5 -> 1.0` 双击切换/复位，以及 `390 / 719 / 720 / 1280 / wideLayout: false / NaN` 侧栏自动收起边界。

## 验证结果

- **TypeScript 过滤校验** (`nsh/migration/ptilo_ast/audit/node_modules/.bin/tsc --noEmit -p nsh/workbench/tsconfig.json`): `NO_R42_TSC_ERRORS`
- **静态审计** (`#[0-9a-fA-F]{3,8}|rgba\(|<svg|numberOfLines` 扫描 `PtiloImageDetailPage.tsx` 与 `detail_customizer_contract.ts`): `ZERO_VIOLATIONS`
- **行数统计**:
  - `detail_customizer_contract.ts`: `808`
  - `PtiloImageDetailPage.tsx`: `999`（仍在 `<= 1000` 门禁内）
  - `DetailCustomizerPreviewShowcase.test.tsx`: `506`

## 待办 / 阻塞项

- 在非沙箱宿主机终端（Zeron CLI）使用 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target` 运行 `nsh test --offline` 执行 `DetailCustomizerPreviewShowcase.test.tsx`。
- 注意 `PtiloImageDetailPage.tsx` 当前为 `999` 行，后续新增逻辑需继续下沉至 `detail_customizer_contract.ts` 或子组件以保持 `<= 1000` 门禁。
