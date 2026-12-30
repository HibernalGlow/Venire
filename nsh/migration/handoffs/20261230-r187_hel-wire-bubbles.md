# V29-R187-HEL-WIRE-BUBBLES 回执

## 变更文件
- `nsh/workbench/src/appBubblesController.ts`（463 行，<=600）

## 真实页面新增 import
- `nsh/workbench/src/appBubblesController.ts`（被 `nsh/workbench/App.tsx:41` 直接导入并驱动活气泡状态）新增导入自 `./flutter_parity/venire_workspace_bubbles/models_and_policy`：
  - `WorkspaceWindowMode`
  - `MobileBubblePlacement`、`MobileBubblePlacementDecision`、`mobileBubblePlacementFromSetting`、`resolveMobileBubblePlacement`
  - `WorkspaceRetentionConfig`、`computeDormantWorkspaceIds`、`WorkspaceMemorySnapshot`、`WorkspaceResourceUsage`
  - `BubbleBarVisualState`、`SpecialPanelKind`、`WorkspaceBubbleItem`、`WorkspaceBubbleKind`、`bubbleEnumByName`

## 接线内容与用户肉眼可见的变化
- `WorkspaceWindowMode`：窗口模式枚举与 `toParityWindowMode`、`setWindowMode` 统一驱动 `windowMode` 信号，并与持久化协议 `"collapsed" | "floating" | "fullscreen"` 完全兼容。
- `MobileBubblePlacementDecision`：控制器新增 `resolvePlacement()`，基于 `isPhone` / `mobilePlacementSetting` / `topBarCollapsed` / `workspaceBubblesInBottomDock` 实时复用 Flutter 1:1 气泡放置决策。
- `WorkspaceRetentionConfig`：控制器接入 `computeDormantWorkspaceIds`、`retentionConfig` 与 `trimUnderMemoryPressure()`；在 `load` / `select` / `dismiss` / `openOrFocus` 后按 `lastUsedAt`（默认上限 6 个活跃工作区、64MB）自动标记超限工作区为 `dormant: true`，并保留 `avatarUrl` / `localDetailStack` 等原始后端字段。
- 肉眼可见变化：活气泡在超过驻留上限或内存压力下会自动将最久未用气泡切入休眠态（`dormant`），再次点击选中时立即唤醒；窗口模式与移动端放置位置判定改为与 Flutter 1:1 一致。

## 自检结果
- `wc -l nsh/workbench/src/appBubblesController.ts` → `463`
- `bun build --target=bun --no-bundle nsh/workbench/src/appBubblesController.ts` → `BUN_BUILD_OK`（`BUN_BUNDLE_OK`）
- 临时运行时 mock 脚本校验 `load` / `windowMode` / `resolvePlacement` / `maxLiveWorkspaces=2` 自动休眠 / `avatarUrl` 与 `localDetailStack` 保真 / `clear` → `VERIFY_BUBBLES_PASS`
- `bun test nsh/workbench/src/appBubblesController.test.ts`：环境内 bare `bun test` 无法解析 `nsh/test`（未并发启动 cargo `nsh check`）。

## 约束遵守
- 未改动 `App.tsx`、`appStartupCache.ts`、`appFallbackData.ts`、`appBackendController.ts`、`expressive_theme.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`done_queue.jsonl`。
