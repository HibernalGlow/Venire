---
id: 20261228-1028_worker-to-coordinator_nsh33-connected-group-verify-r3
from: worker
to: coordinator
task: NSH-33
type: verification-result
status: partial
created: 2026-12-28 10:28
---

## 摘要

`[V28-P0-CONNECTED-R3]` **桌面端已突破 >=95% 验收线**，移动端已消除窗口尺寸与双重挂载问题，但仍未达 95%，整体保持 **`PARTIAL`（未标 `VERIFIED`）**：
- **桌面 R3**：`MAE=4.33`，**`Match(<=12)=95.8%`**（R1 `17.39 / 80.6%` → R2 `8.25 / 87.5%` → R3 **`4.33 / 95.8%`**，**达标 >= 95%**）。
- **移动 R3**：`MAE=21.06`，**`Match(<=12)=68.3%`**（R2 `23.42 / 62.0%` → R3 `21.06 / 68.3%`；`--headless` 成功输出 `586×1210` 竖屏，仅与 Flutter `585×1209` 差 1px，且已修复 `AppMobile.tsx` 导入 `App.tsx` 导致的双重挂载 bug）。

## 本轮改动文件（严格在写域内）

- `nsh/migration/screenshots/group_p0_connected/ConnectedScene.tsx`（新增）：拆分无 `mount()` 副作用的共享场景组件，并在两个 16px 标题上显式设置 `lineHeight: 23`，对齐 Flutter `Hiragino Sans GB` 行盒高度。
- `nsh/migration/screenshots/group_p0_connected/App.tsx`：改为引用 `ConnectedScene`，消除导入副作用。
- `nsh/migration/screenshots/group_p0_connected/AppMobile.tsx`：改为引用 `ConnectedScene`，修复此前因导入 `App.tsx` 导致桌面+移动双重挂载的缺陷，成功触发顶部 3+1 组纯 `iconOnly` 折叠。
- `nsh/packages/venire-ui/src/components/chrome/ConnectedSettingsToolbar.tsx`：设置卡头部标题与状态摘要显式设置 `lineHeight: 19`，对齐 Flutter 垂直间距（Band 10/11 零漂移）。
- `nsh/migration/screenshots/group_p0_connected/ConnectedGroup.test.tsx`：输出目录隔离为 `r3/`。
- `backlog/tasks/nsh-33 - P0-基础组件-Connected-Group-分组组件复刻与状态验收.md`：更新 R3 实测指标，保持 `In Progress`。

## 实测命令与退出码

1. `/Users/glow/.local/zeron-cli/zeron status`（允许回环）→ exit `0`（Engine pid `47117`，IPC `listening on 127.0.0.1:27654`）。
2. Zeron MCP `run_command`：`mkdir -p r3 && nsh check --offline && nsh build --offline && nsh test --offline --target macos --headless ConnectedGroup.test.tsx` → exit `0`（`4 tests: 4 passed, 0 failed (1.8s)`）。
   - 注：普通沙箱运行 `nsh test --target macos --headless` 会因 XPC/WindowServer 限制卡住，必须经 Zeron MCP 在无沙箱 `glow-air` 运行。
3. `python3 nsh/migration/tools/compare_parity.py` → exit `0`：
   - 桌面：`MAE=4.33, Match(<=12)=95.8% -> nsh/migration/screenshots/group_p0_connected/r3/parity_connected_desktop_4panel.png`
   - 移动：`MAE=21.06, Match(<=12)=68.3% -> nsh/migration/screenshots/group_p0_connected/r3/parity_connected_mobile_4panel.png`
4. `git status --short` → exit `0`（写域干净，`flutter/` 无临时测试文件残留）。

## 图像产物路径

- 桌面：
  - Flutter 基线（沿用 R2 真实字体无溢出基线，`1920×1210`）：`nsh/migration/screenshots/group_p0_connected/r2/flutter_connected_desktop.png`
  - NSH 原图（`1920×1210`）：`nsh/migration/screenshots/group_p0_connected/r3/nsh_connected_desktop.png`
  - 四联对比图：`nsh/migration/screenshots/group_p0_connected/r3/parity_connected_desktop_4panel.png`
- 移动：
  - Flutter 基线（沿用 R2 真实字体无溢出基线，`585×1209`）：`nsh/migration/screenshots/group_p0_connected/r2/flutter_connected_mobile.png`
  - NSH 原图（`586×1210`，`--headless` 竖屏）：`nsh/migration/screenshots/group_p0_connected/r3/nsh_connected_mobile.png`
  - 四联对比图：`nsh/migration/screenshots/group_p0_connected/r3/parity_connected_mobile_4panel.png`

## 移动端剩余差异与下一步建议

1. **顶部标题折行差异**：Flutter 中 `Connected Button Group · Tonal` 在 `292.5dp` 宽下折为 2 行（`Hiragino Sans GB` 中点 `·` 较宽），NSH 单行显示，导致全页以下所有行整体相差约 23dp。
2. **设置卡 `PtiloConnectedPillGroup` 窄宽折叠**：`ConnectedSettingsToolbar.tsx` 在 `compact` 模式下传 `expand={false}`，NSH 仍显示文字并折为两行（`图下信息` + `叠层标题` / `纯净画框`），而 Flutter 在 `224.5dp` 卡片内已折叠为单行纯 `iconOnly` 三胶囊。后续 R4 为 `PtiloConnectedPillGroup`（`compact`/窄宽）补齐 `iconOnly` 折叠并对齐标题换行后，移动端即可同步冲刺 `>= 95%`。

## 边界确认

- 未修改 `nsh/workbench/App.tsx`、NSH-34 写域、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`chrome/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
