# Handoff: [V29-R230-HEL-NSH35] P0 集成验证与四联图复核

- **From**: `@group-integration`
- **To**: `@coordinator`
- **Task**: `NSH-35`（`backlog/tasks/nsh-35 - P0-集成验证-瀑布流分组顶部自定义与设置联动真实页面桌面移动端验收.md`，`ordinal: 35000`）
- **Unique Marker**: `V29-R230-HEL-NSH35`
- **Date**: `2026-12-31T04:50:00+09:00`
- **Status**: `PARTIAL` / 保持 `In Progress`（缺真实同尺寸同主题 `App.tsx` NSH 截图与 `nsh test` 退出码 `0`，不得宣称 `VERIFIED`）

## 1. 核对与写域边界

- **依赖核对**：`NSH-35` 依赖 `NSH-14`、`NSH-33`、`NSH-34`、`NSH-13`、`NSH-32`。本轮只读核对 `NSH-35` 任务卡、`NSH-35 R29` 交接、`NSH-34 R228` 交接、`nsh/workbench/App.tsx` 及各 P0 现有截图目录。
- **热点隔离**：未修改任何业务源码、`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`；未执行 `git commit`。
- **隔离输出目录**：`nsh/migration/screenshots/group_integration/r230_hel_nsh35/`（独立目录，未覆盖并行工作）。

## 2. 执行命令与退出码

### 2.1 Zeron CLI 状态
- 命令：`/Users/glow/.local/zeron-cli/zeron status`
- 退出码：`0`
- 关键输出：`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`（因此当前非 Zeron 会话内无法直接走 `ZERON_RUN_FILE` / `ZERON_MCP_URL` 调 `zeron tool call run_command`）。

### 2.2 NSH 离线契约测试（阻塞）
- 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh35IntegrationContracts.test.tsx`
- 退出码：`1`
- 错误：`error run cargo metadata: No such file or directory (os error 2)`
- 排查：`client:run_command` 沙箱 `PATH` 仅包含托管 Python 与系统 `/usr/bin:/bin:/usr/sbin:/sbin`；`/Users/glow/.cargo/bin/cargo` 报告 `No such file or directory`，`/Users/glow/.local/bin/` 报告 `Operation not permitted`。

### 2.3 截图尺寸审计（Exit `0`）
使用 `/opt/homebrew/bin/uv run --no-project --with pillow python` 核对：
- `flutter_latest/ptilo/desktop/tab-recommend.png`: `1920x1209` (RGBA)
- `flutter_latest/ptilo/mobile/tab-recommend.png`: `585x1209` (RGBA)
- `flutter_latest/ptilo/desktop/settings-cards.png`: `1920x1209` (RGBA)
- `flutter_latest/ptilo/mobile/settings-cards.png`: `585x1209` (RGBA)
- `group_p0_masonry/nsh/masonry_desktop.png`: `2440x1956` (RGBA)（尺寸与真实桌面基线不一致）
- `group_p0_masonry/nsh/masonry_mobile.png`: `1250x1956` (RGBA)（尺寸与真实移动基线不一致）
- `group_p0_settings/nsh/settings_desktop.png`: `1920x1800` (RGBA)（高度不一致）
- `group_p0_settings/nsh/settings_mobile.png`: `780x1688` (RGBA)（尺寸不一致）
- `group_p0_topcustom/flutter/desktop.png` / `nsh/topcustom_desktop_r6.png`: `1920x1210` (RGBA)
- `group_p0_topcustom/flutter/mobile.png` / `nsh/topcustom_mobile_r6.png`: `586x1210` (RGBA)
- `group_p0_connected/r3/nsh_connected_desktop.png`: `1920x1210` (RGBA)
- `group_p0_connected/r3/nsh_connected_mobile.png`: `586x1210` (RGBA)

### 2.4 四联图对比实测（Exit `0`）
命令统一为 `/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter> <nsh> <out> <title>`：

| 模块与端 | Flutter 原图 | NSH 原图 | 四联图输出路径（`nsh/migration/screenshots/group_integration/r230_hel_nsh35/`） | MAE | Match(<=12) | 差距说明 |
| :--- | :--- | :--- | :--- | ---: | ---: | :--- |
| TopCustom 桌面 (`1920×1210`) | `group_p0_topcustom/flutter/desktop.png` | `group_p0_topcustom/nsh/topcustom_desktop_r6.png` | `nsh35_topcustom_desktop_4panel.png` | `7.00` | `91.0%` | 距 `95%` 差 `4.0pp`；R228 已调整 `App.tsx`，待重采 R7 |
| TopCustom 移动 (`586×1210`) | `group_p0_topcustom/flutter/mobile.png` | `group_p0_topcustom/nsh/topcustom_mobile_r6.png` | `nsh35_topcustom_mobile_4panel.png` | `22.28` | `66.1%` | 折行与截断差异 + Flutter 溢出条纹，待 R7 复采 |
| Masonry 桌面 | `flutter_latest/ptilo/desktop/tab-recommend.png` | `group_p0_masonry/nsh/masonry_desktop.png` | `nsh35_masonry_desktop_4panel.png` | `85.73` | `10.9%` | 隔离 harness 与真实 `tab-recommend` 尺寸/内容不同 |
| Masonry 移动 | `flutter_latest/ptilo/mobile/tab-recommend.png` | `group_p0_masonry/nsh/masonry_mobile.png` | `nsh35_masonry_mobile_4panel.png` | `80.06` | `14.0%` | 同上 |
| Settings 桌面 | `flutter_latest/ptilo/desktop/settings-cards.png` | `group_p0_settings/nsh/settings_desktop.png` | `nsh35_settings_desktop_4panel.png` | `209.02` | `0.3%` | 隔离 harness（暗/亮底与高度 `1800`）与真实 `settings-cards` 不同 |
| Settings 移动 | `flutter_latest/ptilo/mobile/settings-cards.png` | `group_p0_settings/nsh/settings_mobile.png` | `nsh35_settings_mobile_4panel.png` | `30.34` | `45.3%` | 尺寸与内容不同，非真实 `App.tsx` 同态截图 |

## 3. 真实页面接线核查（只读）

- `nsh/workbench/App.tsx` 已接入 `VenireExpressiveThemeProvider`、`createFreyaSharedStore()`、`VenireSidebar`、`VenireSidebarWorkspaceBubbles`、`VenireEnergyFloatingDock`、`PtiloTopBarCustomizerPanel`（通过 `saveTopBarCustomizationToStore` 回写 `~/.freya/`）、`DesktopDetailSidebarHost` 与 `AppWorkspacePages`。
- **已知缺口**：
  1. `App.tsx:264-266` 仍保留 `void topBarOverflowOpen; void pageTitle; void actions;`（顶栏动作在壳层计算后未直接渲染）。
  2. `nsh/workbench/src/` 中未检索到 `ConnectedButtonGroup` 直接引用（仅 `PtiloMasonryGrid` 与 `PtiloTopBar` 类型有直接导入）。

## 4. 剩余阻塞与下一步

1. 在具备可用 `cargo` 与 `nsh`（及 `ZERON_RUN_FILE` / `ZERON_MCP_URL`）的宿主会话中，带 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 执行：
   - `nsh check --offline` && `nsh test --target macos --offline Nsh35IntegrationContracts.test.tsx`
2. 采集 **真实 `App.tsx`** 在桌面 `1920×1209` 与移动 `585×1209`、同主题（`ptiloSage` / `energy`）同状态下的 NSH 截图（覆盖推荐瀑布流、`PtiloTopBar` 自定义、Connected Group 与设置联动），与 `flutter_latest/ptilo/{desktop,mobile}/` 原图重新跑 `compare_parity.py`。
3. 桌面与移动端均满足 `Match(<=12) >= 95%` 且 `nsh test` 退出码 `0` 后，再更新 `NSH-35` 为 `VERIFIED`。
