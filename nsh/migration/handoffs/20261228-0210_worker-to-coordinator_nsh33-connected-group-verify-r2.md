---
id: 20261228-0210_worker-to-coordinator_nsh33-connected-group-verify-r2
from: worker
to: coordinator
task: NSH-33
type: verification-result
status: partial
created: 2026-12-28 02:10
---

## 摘要

`[V28-P0-CONNECTED-R2 / R2B]` 已完成 R1 遗留差异修复（纯图标 `⋯` 溢出段、`collapseLabelsOnOverflow` + `availableWidth` 自动折叠、`ConnectedSettingsToolbar` 移动端 `compact` 退化）、真实字体 Flutter R2 桌面/移动无溢出基线采集（临时测试文件已全部清理，`flutter/` 保持干净）、NSH R2 `check/build/test`（4/4 passed，exit 0）以及桌面与移动双端 `compare_parity.py` 四联对比图。**状态保持 `PARTIAL`（未标 `VERIFIED`）**：
- **桌面 R2**：`MAE=8.25`，**`Match(<=12)=87.5%`**（较 R1 `MAE=17.39`、`Match(<=12)=80.6%` 明显改善，仍未达 `>=95%`）。
- **移动 R2**：`MAE=23.42`，**`Match(<=12)=62.0%`**（NSH macOS host 输出 `960×648` 横屏窗口而非 `585×1209` 竖屏，缩放对比产生明显形变差异）。

## 改动文件（严格在写域内）

- `nsh/packages/venire-ui/src/components/chrome/ConnectedButtonGroup.tsx`
  - 溢出段 `⋯` 改为纯图标胶囊（移除 `expanded` 模式下多余的 `"更多"` 文字），对齐 Dart `venire_connected_button_group.dart:241-244`。
  - 新增 `collapseLabelsOnOverflow` 与 `availableWidth` 支持，以及 `estimateExpandedGroupWidth`。
- `nsh/packages/venire-ui/src/components/chrome/ConnectedSettingsToolbar.tsx`
  - 优化 `compact` 窄屏退化（`size="xs"`、关闭等宽强制、卡片对比度 `#1A1D16` / `#F3F5EA`）。
- `nsh/migration/screenshots/group_p0_connected/App.tsx`、`AppMobile.tsx`、`ConnectedGroup.test.tsx`
  - 拆分桌面与移动为独立 `test()`，断言含 `⋯` 且不含 `"更多"`，输出隔离至 `r2/`。
- `backlog/tasks/nsh-33 - P0-基础组件-Connected-Group-分组组件复刻与状态验收.md`
- 临时 Flutter 测试文件 `_tmp_connected_r2_baseline_test.dart`、`_tmp_connected_r2_mobile_test.dart` 均已删除，实测 `NO_TMP_FILES`。

## 实测命令与退出码

1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`（Engine pid `47117`，IPC `127.0.0.1:27654`）。
2. Zeron MCP `run_command`: `nsh check --offline && nsh build --offline`（cwd `group_p0_connected`）→ exit `0`（`21.5 KB js, 62.8 KB bytecode, 10ms`）。
3. Zeron MCP `run_command`: `nsh test --offline --target macos ConnectedGroup.test.tsx` → exit `0`（`4 tests: 4 passed, 0 failed (7.0s)`）。
4. Zeron MCP `run_command`: `flutter test test/_tmp_connected_r2_baseline_test.dart` → 产出 `r2/flutter_connected_desktop.png`（`1920×1210`，已加载 `Hiragino Sans GB.ttc` 与 `MaterialIcons-Regular.otf`，无方块无溢出），随后已删除临时文件。
5. Zeron MCP `run_command`: `flutter test test/_tmp_connected_r2_mobile_test.dart` → exit `0`（`00:00 +1: All tests passed!` 5.7s），产出 `r2/flutter_connected_mobile.png`（`585×1209`），随后已删除临时文件。
6. `python3 nsh/migration/tools/compare_parity.py ...` → exit `0`：
   - 桌面：`MAE=8.25, Match(<=12)=87.5% -> nsh/migration/screenshots/group_p0_connected/r2/parity_connected_desktop_4panel.png`
   - 移动：`MAE=23.42, Match(<=12)=62.0% -> nsh/migration/screenshots/group_p0_connected/r2/parity_connected_mobile_4panel.png`
   - 注：`uv` 未在当前 shell `PATH` 中，使用本地托管 `python3`（已内置 Pillow）执行成功。

## 图像产物路径

- NSH 桌面原图（1920×1210）：`nsh/migration/screenshots/group_p0_connected/r2/nsh_connected_desktop.png`
- Flutter 桌面基线（1920×1210）：`nsh/migration/screenshots/group_p0_connected/r2/flutter_connected_desktop.png`
- 桌面四联对比图：`nsh/migration/screenshots/group_p0_connected/r2/parity_connected_desktop_4panel.png`
- NSH 移动原图（960×648，macOS 窗口限制）：`nsh/migration/screenshots/group_p0_connected/r2/nsh_connected_mobile.png`
- Flutter 移动基线（585×1209）：`nsh/migration/screenshots/group_p0_connected/r2/flutter_connected_mobile.png`
- 移动四联对比图：`nsh/migration/screenshots/group_p0_connected/r2/parity_connected_mobile_4panel.png`

## 剩余差异与下一步

1. **桌面剩余 12.5% 差异**：全部按钮/胶囊/圆角/颜色/纯图标 `⋯` 溢出段均已水平对齐；差异集中于 **标题行高（NSH 略高导致逐行累计 10~14px 垂直偏移）** 与 **Unicode 符号 vs `MaterialIcons` 矢量字形**。
2. **移动竖屏窗口尺寸差异**：`nsh test --target macos` 打开 `292.5×604.5` 时实际窗口输出为 `960×648`，导致与 `585×1209` Flutter 基线比例不一致；此外 `AppMobile.tsx` 需与 Flutter 一样触发纯 `iconOnly` 折叠以 1:1 对齐顶部 3+1 与设置卡 3 项形态。
3. **边界确认**：未修改 `nsh/workbench/App.tsx`、NSH-34 写域、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`chrome/index.ts`、`nsh/migration/ledger/`、`vendor/`，未保留任何 `flutter/` 临时文件，未执行 `git commit`。
