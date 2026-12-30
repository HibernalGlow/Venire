# Handoff: [V29-R228-HEL-NSH34] 顶部自定义区域配置编辑与移动端折行对齐

- **From**: `@group-p0-topcustom`
- **To**: `@coordinator`
- **Task**: `NSH-34`（`backlog/tasks/nsh-34 - P0-基础组件-顶部自定义区域配置编辑与真实渲染复刻.md`，`ordinal: 34000`）
- **Unique Marker**: `V29-R228-HEL-NSH34`
- **Date**: `2026-12-31`
- **Status**: `PARTIAL` / 保持 `In Progress`（未宣称 `VERIFIED`）

## 1. 核对与边界结论

- **任务卡与依赖**：`NSH-34`（`ordinal: 34000`, `dependencies: []`）位于 `nsh-33`（Connected Group 基础组件，复用 `nsh-m3@0.3.3` `<ButtonGroup variant="connected">`）与 `nsh-35`（`App.tsx` 真实页面集成验收）之间。
- **M3 组件复用核验**：`nsh/packages/site-shell/src/shell/ptilo_top_bar_editor.tsx` 已直接复用 `nsh-m3@0.3.3` 的 `Card`、`ButtonGroup`、`ButtonGroupItem`、`Chip`、`Badge`、`Button`、`IconButton`、`Divider`、`Icon`，未新增或平行手搓通用 M3 组件。
- **热点隔离**：未触碰 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`nsh/workbench/App.tsx`、`vendor/`、`flutter/`；未执行 `git commit`。

## 2. 本轮改动文件

- `nsh/migration/screenshots/group_p0_topcustom/App.tsx`（731 行，括号平衡校验 `OK`）：
  1. 移动端顶部标题由 `虚拟顶部功能区（全...` 调整为 `虚拟顶部功...` 并增加 `flexShrink: 1`，对齐真实 Flutter `293pt` 截断行为，避免右侧「恢复默认」按钮被裁切。
  2. 移动端 `Tab 样式` 与 `气泡摆位` 在 `isMobile()` 窄宽度下改为双行布局（标题左对齐、按钮组次行右对齐），对齐真实 Flutter `PtiloVirtualTopBarSettingsPage` 在 `293pt` 下的折行几何。
- `nsh/migration/screenshots/group_p0_topcustom/compare/topcustom_desktop_r6_recheck_4panel.png`（本轮复核生成）
- `nsh/migration/screenshots/group_p0_topcustom/compare/topcustom_mobile_r6_recheck_4panel.png`（本轮复核生成）
- `nsh/migration/handoffs/20261231-0342_group-p0-topcustom-to-coordinator_v29-r228-hel-nsh34.md`（本文件）

## 3. 执行命令、退出码与实测结果

### 3.1 Zeron CLI 状态与工具调用
- 命令：`/Users/glow/.local/zeron-cli/zeron status`
  - 退出码：`0`
  - 输出：`Mode: synced`、`Engine: running (pid 695)`、`IPC: not listening on 127.0.0.1:27654`
- 命令：`/Users/glow/.local/zeron-cli/zeron tool list`
  - 退出码：`0`
  - 输出：`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session`

### 3.2 NSH 离线检查与测试（阻塞）
- 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target nsh check --offline` 与 `nsh test --target macos --offline --headless TopCustom.test.tsx` / `TopBarMultiStateShowcase.test.tsx`
- 退出码：`127`（`nsh: command not found`）
- 原因：当前 `client:run_command` 沙箱仅放行本次 `connect_folders` 的 3 个目录，对 `/Users/glow/.nsh/bin`、`/Users/glow/.cargo/bin`、`/Users/glow/.local/bin` 返回 `Operation not permitted`。

### 3.3 括号平衡静态校验
- 命令：`python3` 检查 `group_p0_topcustom/App.tsx`、`ptilo_top_bar_config.ts`、`ptilo_top_bar_editor.tsx`、`PtiloTopBar.tsx`
- 退出码：`0`（4 个文件全部 `OK`：`731` / `523` / `783` / `355` 行）

### 3.4 四联图对比实测（基于既有 R6 原图，Python 3.13.18 + Pillow 13.0.0）
- 桌面端（`1920×1210` @ DPR `2.0`）：
  - 命令：`python3 nsh/migration/tools/compare_parity.py nsh/migration/screenshots/group_p0_topcustom/flutter/desktop.png nsh/migration/screenshots/group_p0_topcustom/nsh/topcustom_desktop_r6.png nsh/migration/screenshots/group_p0_topcustom/compare/topcustom_desktop_r6_recheck_4panel.png "NSH-34 R6 Desktop Recheck (1920x1210)"`
  - 退出码：`0`
  - 指标：**`MAE=7.00`**, **`Match(<=12)=91.0%`**（距 `>=95%` 差 `4.0pp`）
  - 四联图：`nsh/migration/screenshots/group_p0_topcustom/compare/topcustom_desktop_r6_recheck_4panel.png`
- 移动端（`586×1210` @ DPR `2.0`）：
  - 命令：`python3 nsh/migration/tools/compare_parity.py nsh/migration/screenshots/group_p0_topcustom/flutter/mobile.png nsh/migration/screenshots/group_p0_topcustom/nsh/topcustom_mobile_r6.png nsh/migration/screenshots/group_p0_topcustom/compare/topcustom_mobile_r6_recheck_4panel.png "NSH-34 R6 Mobile Recheck (586x1210)"`
  - 退出码：`0`
  - 指标：**`MAE=22.28`**, **`Match(<=12)=66.1%`**（主因：① 标题截断导致「恢复默认」右裁切；② `Tab 样式` / `气泡摆位` 单行未折行造成下半屏整体上移；③ 真实 Flutter 在 `293pt` 下存在 `RenderFlex overflowed by 8.5 pixels on the right` 红黄条纹，NSH 按规范不复刻溢出 bug）
  - 四联图：`nsh/migration/screenshots/group_p0_topcustom/compare/topcustom_mobile_r6_recheck_4panel.png`

## 4. 剩余步骤（待宿主机 / Zeron 会话放行后执行）

1. 在具备 `/Users/glow/.nsh/bin` 与 `ZERON_RUN_FILE`/`ZERON_MCP_URL` 的会话中，带 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target` 执行：
   - `nsh check --offline` && `nsh test --target macos --offline --headless TopCustom.test.tsx`（目录：`nsh/migration/screenshots/group_p0_topcustom`）
   - `nsh test --target macos --offline --headless TopBarMultiStateShowcase.test.tsx`（目录：`nsh/workbench`）
2. 使用新采集的 R7 桌面/移动端 NSH 截图重跑 `nsh/migration/tools/compare_parity.py`，确认移动端折行修复后的 `MAE` / `Match(<=12)` 提升幅度。
3. 桌面端与移动端均达 `Match(<=12) >= 95%` 且 `nsh test` 退出码 `0` 后，再将 `NSH-34` 标为 `VERIFIED`。
