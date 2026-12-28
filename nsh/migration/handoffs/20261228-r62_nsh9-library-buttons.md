# Handoff: `[V28-R62-NSH9-FIX-LIBRARY-BUTTONS]`

- **任务**: 修复 `nsh/workbench/pages/PtiloLibraryPage.tsx:535,544,547,602,605` 缺失 `onPress` 的 5 处 `IconButton`，接入真实侧栏/快捷设置/多窗口/设置导航回调并补齐契约单测
- **状态**: `PARTIAL`（源码修复、壳层回调接入、契约单测与静态检查已完成；`nsh test --offline` / `nsh check --offline` 在当前沙箱内报 `error File exists (os error 17)`，且 Zeron IPC 未监听 `127.0.0.1:27654`，缺动态测试实跑与四联图，故未标 `VERIFIED`）
- **Git 提交**: 未执行 `git commit`
- **红线核对**: 未修改 `vendor/`；`App.tsx` 保持 434 行（`<= 600`）；`PtiloLibraryPage.tsx` 987 行（`<= 1000`）；继续复用 `nsh-m3 0.3.3` + `nsh-base`

## 1. 改动清单

1. `nsh/workbench/pages/PtiloLibraryPage.tsx`（987 行）
   - 在 `PtiloLibraryPageProps` 新增可选回调：
     - `onNavigateTab?: (tab: string) => void`
     - `onOpenSettings?: () => void`
     - `onOpenQuickSettings?: () => void`
     - `onToggleSidebarExpanded?: () => void`
     - `onOpenMultiWindow?: () => void`
   - 修复全部 5 处缺失 `onPress` 的 `IconButton` 并补齐 `testID` 与空回调 `disabled` 保护：
     - 原 L535（现 L533）侧栏导航项（`recommend` / `discover` / `ranking` / `search` / `me` / `settings`）：`testID={`lib-rail-${it.id}`}`，`settings` 走 `onOpenSettings ?? onNavigateTab("settings")`，其余走 `onNavigateTab(it.id)`
     - 原 L544（现 L543）快捷设置：`testID="lib-rail-quick-settings"`，走 `onOpenQuickSettings ?? onOpenSettings ?? onNavigateTab("settings")`
     - 原 L547（现 L546）展开侧栏：`testID="lib-rail-expand-sidebar"`，走 `onToggleSidebarExpanded`
     - 原 L602（现 L601）移动端顶栏设置：`testID="lib-header-settings-btn"`，走 `onOpenSettings ?? onNavigateTab("settings")`
     - 原 L605（现 L604）移动端顶栏多窗口：`testID="lib-header-multiwindow-btn"`，走 `onOpenMultiWindow`
2. `nsh/workbench/src/AppWorkspacePages.tsx`（192 行）
   - `AppWorkspacePagesProps` 新增可选 `onToggleSidebarExpanded` 与 `onOpenMultiWindow`
   - 在 `<PtiloLibraryPage />` 接入 `onNavigateTab`、`onOpenSettings`、`onOpenQuickSettings={props.onOpenTopBarCustomizer}`、`onToggleSidebarExpanded`（含 `sharedStore.setSidebarExpanded` 回退）、`onOpenMultiWindow`
3. `nsh/workbench/App.tsx`（434 行）
   - `workspacePagesCommonProps` 透传 `onToggleSidebarExpanded: handleToggleSidebarExpanded` 与 `onOpenMultiWindow: () => switcherOpen.update((v) => !v)`
4. `nsh/workbench/PtiloLibraryButtons.test.tsx`（新建，130 行）
   - 覆盖桌面独立侧栏 6 个导航按钮 + 快捷设置 + 展开侧栏真实回调触发
   - 覆盖移动端顶栏设置 + 多窗口真实回调触发
   - 覆盖 `onOpenSettings` / `onOpenQuickSettings` 缺省回退至 `onNavigateTab("settings")`
   - 覆盖全缺省回调下 5 类按钮安全挂载不抛错

## 2. 验证命令与结果

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running (pid 47117), IPC `not listening on 127.0.0.1:27654` |
| `python3` 静态契约检查（扫描 `PtiloLibraryPage.tsx` 全部 `<IconButton` 的 `onPress=` 及行数） | `0` | `IconButton missing onPress=0`, `CONTRACT_STATIC_CHECK: PASS` |
| `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/.nsh/bin/nsh test --offline PtiloLibraryButtons.test.tsx` | `1` | 阻塞：`error File exists (os error 17)`（`-v` 显示 `offline: no vendored sources in ./.nsh/vendor, Cargo's caches only`） |
| `/Users/glow/.nsh/bin/nsh check --offline` | `1` | 阻塞：`error File exists (os error 17)`（stdout 经 `tail` 管道返回 0） |

## 3. 剩余步骤（待宿主终端补跑）

1. 在非沙箱宿主终端执行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh check --offline
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh test --offline PtiloLibraryButtons.test.tsx
   ```
2. 按需采集桌面（`1920×1209`）与移动端（`585×1209`）真实 Flutter 与 NSH 截图并用 `nsh/migration/tools/compare_parity.py` 生成四联图，补齐 `MAE` 与 `Match(<=12)` 后再标为 `VERIFIED`。
