# Handoff: [V29-R241G-HEL-FEAT-NSH34] 顶部自定义区域 Paseo 自主验证、Rust Core 核验与 R7/R8 四联对照

- **From**: `@group-p0-topcustom`
- **To**: `@coordinator`
- **Task**: `NSH-34`（`backlog/tasks/nsh-34 - P0-基础组件-顶部自定义区域配置编辑与真实渲染复刻.md`，`ordinal: 34000`, `dependencies: []`）
- **Unique Marker**: `V29-R241G-HEL-FEAT-NSH34`
- **Date**: `2027-01-01`
- **Status**: `PARTIAL` / 保持 `In Progress`（Desktop/Mobile 尚未达 `>=95%`，不标 `VERIFIED`）

## 1. 环境与验证通道

- **磁盘空间**：`df -h / /Users/glow` → `/System/Volumes/Data` 可用 **`11Gi`**（容量 98%，无 `no space left on device`）。
- **Zeron CLI**：`/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Engine: running (pid 69143)`、`IPC: not listening on 127.0.0.1:27654`）。
- **Paseo 专用验证终端**：按规范创建独立可见会话 `NSH-34 R241G TopCustom Verify` / 终端 `nsh34-r241g-verify` 执行全部非沙箱 Cargo、`nsh test` 与 `compare_parity.py` 验证。
- **架构与热点隔离**：
  - 未触碰 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`nsh/workbench/App.tsx`、`vendor/`、`flutter/`。
  - 确认纯 Rust Crux 状态切片 `core/venire_state_core/src/domain/top_bar_config.rs` 已存在且具备完整 `TopBarConfigEvent -> TopBarConfigState -> TopBarConfigEffect -> TopBarConfigView` 单调递增 `revision` 状态机。

## 2. 本轮改动文件

- `nsh/migration/screenshots/group_p0_topcustom/nsh-m3-icons.shim.ts`：补齐缺失导出 `export const REMOVE = "remove";`（修复 `venire_top_workspace_rule_editor_stage_views.tsx` 打包报错）。
- `nsh/migration/screenshots/group_p0_topcustom/nsh-m3.shim.tsx`：在 `DARK_COLORS` / `LIGHT_COLORS` 补齐 `secondaryContainer`（`#414B35` / `#DDEAC9`）与 `onSecondaryContainer`（`#DDEAC9` / `#161E0C`），消除运行时 4 条样式警告并恢复 `0/5` 徽章胶囊背景。
- `nsh/migration/screenshots/group_p0_topcustom/App.tsx`：移动端（`isMobile()`）预览控制行图标尺寸调整为 `29px`（桌面维持 `38px`），消除移动端第 3 行右侧溢出裁切。
- `nsh/migration/screenshots/group_p0_topcustom/TopCustomR8.test.tsx`：新增独立 R8 桌面/移动端截图与交互写回验证测试（不覆盖 R7 原图）。
- `nsh/migration/handoffs/20270101-1448_group-p0-topcustom-to-coordinator_v29-r241g-hel-feat-nsh34.md`（本文件）

## 3. 执行命令、退出码与实测结果

### 3.1 Rust Core 单元测试
- 命令：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path core/venire_state_core/Cargo.toml top_bar_config -- --nocapture`
- 退出码：**`0`**（全部 `top_bar_config` 测试编译通过并执行成功；仅见 2 个无关模块的 `unused import: super::*` warning）。

### 3.2 NSH R7 真实截图与四联图（补齐 `REMOVE` 导出后）
- 命令：`"$NSH_BIN" test --target macos --offline TopCustomR7.test.tsx`（目录：`nsh/migration/screenshots/group_p0_topcustom`）
- 退出码：**`0`**（`1 test: 1 passed, 0 failed (2.4s)`；运行时带 4 条 `secondaryContainer`/`onSecondaryContainer` 无效样式警告）。
- 桌面端 R7（`1920×1210`）：
  - 命令：`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ... topcustom_desktop_r7_4panel.png "NSH-34 R7 Desktop (1920x1210)"`
  - 退出码：**`0`**
  - 指标：**`MAE=7.47`**, **`Match(<=12)=89.5%`**
  - 产物：`nsh/migration/screenshots/group_p0_topcustom/nsh/topcustom_desktop_r7.png`、`nsh/migration/screenshots/group_p0_topcustom/compare/topcustom_desktop_r7_4panel.png`
- 移动端 R7（`586×1210`）：
  - 退出码：**`0`**
  - 指标：**`MAE=15.67`**, **`Match(<=12)=80.8%`**（较 R6 `66.1%` 提升 **`+14.7pp`**，`MAE 22.28 → 15.67`）
  - 产物：`nsh/migration/screenshots/group_p0_topcustom/nsh/topcustom_mobile_r7.png`、`nsh/migration/screenshots/group_p0_topcustom/compare/topcustom_mobile_r7_4panel.png`

### 3.3 NSH R8 真实截图与四联图（补齐 `secondaryContainer` 色板与移动端预览缩放后）
- 命令：`"$NSH_BIN" test --target macos --offline TopCustomR8.test.tsx`
- 退出码：**`0`**（`1 test: 1 passed, 0 failed (4.1s)`，**0 条警告**，`0/5` 徽章胶囊已完整渲染）。
- 桌面端 R8（`1920×1210`）：
  - 退出码：**`0`**
  - 指标：**`MAE=7.48`**, **`Match(<=12)=89.6%`**
  - 产物：`nsh/migration/screenshots/group_p0_topcustom/nsh/topcustom_desktop_r8.png`、`nsh/migration/screenshots/group_p0_topcustom/compare/topcustom_desktop_r8_4panel.png`
- 移动端 R8（`586×1210`）：
  - 退出码：**`0`**
  - 指标：**`MAE=20.70`**, **`Match(<=12)=73.5%`**（第 3 行不再溢出且 `0/5` 徽章完整渲染，但因按钮高度从 `38` 缩至 `29` 导致下方卡片整体上移约 `9–15px`）。
  - 产物：`nsh/migration/screenshots/group_p0_topcustom/nsh/topcustom_mobile_r8.png`、`nsh/migration/screenshots/group_p0_topcustom/compare/topcustom_mobile_r8_4panel.png`

### 3.4 `nsh/workbench` 单测阻塞
- 命令：`"$NSH_BIN" test --target macos --offline TopBarMultiStateShowcase.test.tsx`（目录：`nsh/workbench`）
- 退出码：**`1`**
- 报错：`error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`

## 4. 视觉核验差异与后续收敛步骤

1. **移动端卡片垂直对齐**：R8 已消除 `secondaryContainer` 警告与第 3 行横向溢出；后续只需在移动端预览卡片保留约 `9px` 底部/行间高度补偿，即可同时兼顾不溢出与 R7 以上的垂直对齐度。
2. **桌面端细微偏移（`89.6%` → `>=95%`）**：主要差异集中在「默认右上角顶栏按钮组」区块的垂直间距与少数 Canvas 图标字形（`uiMode` / `search` / `arrow`），以及 `nsh-m3` 真实包版本差异。
3. **`nsh/workbench` 验证**：需待本机 `nsh` CLI 升级至 `>=0.12.0` 或对齐 `nsh-m3` 的 `nsh-core` 版本约束后，重跑 `TopBarMultiStateShowcase.test.tsx`。
