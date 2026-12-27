---
id: 20261228-0140_worker-to-coordinator_nsh33-connected-group-verify-r1
from: worker
to: coordinator
task: NSH-33
type: verification-result
status: partial
created: 2026-12-28 01:40
---

## 摘要

`[V28-P0-CONNECTED-R1]` 已完成 NSH-33 `ConnectedButtonGroup` 1:1 语义修正、`PtiloConnectedPillGroup` 复用封装、真实设置工具栏组合组件 `ConnectedSettingsToolbar` 接入、Zeron MCP 无沙箱 `nsh check/build/test` 实跑（3/3 passed，exit 0）、桌面/移动双端 NSH R1 原图、Flutter 真实桌面 widget 基线与 `compare_parity.py` 桌面四联对比图。**状态保持 `PARTIAL`（未标 `VERIFIED`）**：桌面四联图 `MAE=17.39`、`Match(<=12)=80.6%`（未达 `>=95%`），主要差异为 Flutter 基线未加载 `PingFang SC`（Ahem 方块）+ 底部 16px overflow 条纹，以及 NSH 溢出 `⋯` 按钮多出 `"更多"` 文字。

## 任务卡核对

- 目标卡：`backlog/tasks/nsh-33 - P0-基础组件-Connected-Group-分组组件复刻与状态验收.md`
- 标题：`[P0][基础组件] Connected Group 分组组件复刻与首/中/末/单项状态验收`
- `ordinal`: `33000`
- `dependencies`: `[]`
- **重卡提示（未修改另一张卡）**：仓库中另存在 `backlog/tasks/nsh-33 - P0-基础组件-Connected-Group-分组组件复刻与首中末单项状态验收.md`，建议总控核对并去重合并。

## 改动文件（严格在写域内）

- `nsh/packages/venire-ui/src/components/chrome/ConnectedButtonGroup.tsx`
  - 修复 6 项 Dart 1:1 差异：`outlined` 选中态边框改为 `outline @ 0.45`、未选中改为 `outlineVariant`；`showSelectedCheckmark` 改为仅在 `item.icon == null` 时置于前置；`fontWeight` 改为 `700 / 600`；禁用态移除额外 `opacity: 0.6` 叠乘；`isIconOnly` 水平内边距对齐 `clamp((height - iconSize)/2, 8, 14)`；纵向 `direction="vertical"` 改为 `alignItems: "stretch"`。
  - 新增并导出 `PtiloConnectedPillGroup`（1:1 对应 `ptilo_settings_sections.dart:495-566`）。
- `nsh/packages/venire-ui/src/components/chrome/ConnectedSettingsToolbar.tsx`（新增）
  - 组合 `PtiloConnectedPillGroup` 与 `ConnectedButtonGroup` 实现真实「画框信息与排序」设置控制与工具栏（`below/overlay/minimal` + `latest/score/random/locked`），卡片背景改为 `#1A1D16` / `#F3F5EA` 以保证与内部未选中胶囊的对比度。
- `nsh/migration/screenshots/group_p0_connected/App.tsx`
- `nsh/migration/screenshots/group_p0_connected/ConnectedGroup.test.tsx`
- `backlog/tasks/nsh-33 - P0-基础组件-Connected-Group-分组组件复刻与状态验收.md`
- 临时文件 `flutter/packages/venire_design_system/test/_tmp_connected_r1_baseline_test.dart` 已在运行后立即删除，`flutter/` 保持干净。

## 实测命令与退出码

1. `/Users/glow/.local/zeron-cli/zeron status` → exit `0`（`IPC: listening on 127.0.0.1:27654`, engine running pid `47117`）
2. `nsh check --offline`（cwd `nsh/migration/screenshots/group_p0_connected`）→ exit `0`（`✓ No type errors in .`）
3. `nsh build --offline`（cwd `nsh/migration/screenshots/group_p0_connected`）→ exit `0`（`19.9 KB js, 58.7 KB bytecode, 7ms`）
4. 通过 Zeron MCP `run_command` 运行 `nsh test --offline --target macos ConnectedGroup.test.tsx` → exit `0`（`3 tests: 3 passed, 0 failed (1.4s)`）
5. 通过 Zeron MCP `run_command` 运行临时 `flutter test test/_tmp_connected_r1_baseline_test.dart` → 超时前已产出 `r1/flutter_connected_desktop.png`，出现底部 16px `RenderFlex` overflow 异常且随后已删除临时测试文件。
6. `python3 nsh/migration/tools/compare_parity.py ...` → exit `0`：
   - `[COMPARE] NSH-33 Connected Group R1 Desktop (ptiloSage dark): MAE=17.39, Match(<=12)=80.6% -> nsh/migration/screenshots/group_p0_connected/r1/parity_connected_desktop_4panel.png`

## 图像产物路径

- NSH 桌面原图（1920×1210）：`nsh/migration/screenshots/group_p0_connected/r1/nsh_connected_desktop.png`
- NSH 移动原图（585×1209）：`nsh/migration/screenshots/group_p0_connected/r1/nsh_connected_mobile.png`
- Flutter 桌面基线（1920×1210）：`nsh/migration/screenshots/group_p0_connected/r1/flutter_connected_desktop.png`
- 桌面四联对比图：`nsh/migration/screenshots/group_p0_connected/r1/parity_connected_desktop_4panel.png`

## 未达标差异与剩余事项

1. **Flutter 基线渲染缺陷（影响 `MAE=17.39` / `Match=80.6%`）**：
   - 未加载 macOS `PingFang SC` 与 `MaterialIcons-Regular.otf`，导致文字/图标渲染为 `Ahem` 方块。
   - 桌面 `Column` 在 `605px` 逻辑高度下溢出 16px，底部出现黄黑条纹，并导致移动端基线未继续写入。
2. **NSH 1:1 视觉差异**：
   - `ConnectedButtonGroup` 溢出段 `⋯` 在 `expanded` 模式下多渲染了 `"更多"` 文字（Flutter 原生溢出段为纯图标 `⋯` 胶囊），导致该段宽度明显大于 Flutter。
   - 移动端 `292.5px` 窄屏下：顶部 3+1 横向组右侧 `"更多"` 被裁剪；设置卡内 3 个等宽胶囊（`图下信息/叠层标题/纯净画框`）文字略紧，需接入窄屏自动折叠（`collapseLabelsOnOverflow` / `iconOnly` 或 `compact` 换行）。
3. **下一步**：
   - 在 `ConnectedButtonGroup.tsx` 中将溢出段改为纯图标 `⋯`（对齐 Dart），并补齐窄屏 `iconOnly`/换行退化；
   - 使用带 `PingFang SC` + `MaterialIcons-Regular.otf` 的 `SingleChildScrollView` / 适配高度重新采集 Flutter 桌面与移动基线；
   - 再次运行 `compare_parity.py` 达到 `Match(<=12) >= 95%` 后，再交由总控登记共享出口 `venire-ui/src/index.ts` 与 `ledger/` 并标为 `VERIFIED`。

## 边界检查

- 未修改 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/packages/venire-ui/src/components/chrome/index.ts`、`nsh/migration/ledger/`、既有 `.gen.tsx`、生成器、`vendor/`、`flutter/`。
- 未执行 `git commit`。
