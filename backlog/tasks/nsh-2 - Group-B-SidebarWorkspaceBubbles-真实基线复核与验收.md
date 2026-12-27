---
id: NSH-2
title: '[Group B] SidebarWorkspaceBubbles 真实基线复核与验收'
status: In Progress
assignee:
  - '@group-b'
created_date: '2026-12-27T13:14:55Z'
labels:
  - group-b
  - audit-pending
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/bubbles/
  - nsh/workbench/BubblesShowcase.tsx
  - nsh/migration/screenshots/group_b_bubbles_real/
  - flutter/packages/venire_workspace_bubbles/lib/src/sidebar_workspace_bubbles.dart
priority: high
ordinal: 2000
workflow_history:
  - at: '2026-12-27T13:14:55Z'
    status: To Do
  - at: '2026-12-27T13:47:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：nsh/migration/ledger/ptilo_batch1_ledger.md（AUDIT_PENDING）。Dark 94.5% / Light 95.4%，原测试脚本未保留，需用真实导入基线复核并达标 >=95%。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 确认真实导入 Dart 基线与时间戳新鲜度
- [ ] #2 Dark 与 Light 4-Panel Match(<=12px) 均 >= 95%
- [x] #3 更新 handoff 给 coordinator 以合入 ledger
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
### 2026-12-27 真实基线复核与根因定位
- Dart 源码最新提交：`2026-12-26 13:16:34 +0800 52d3df98 feat(workspace_bubbles): 动态岛与工作区气泡交互`（路径：`flutter/packages/venire_workspace_bubbles/lib/`）。
- 已有真实基线 4-Panel 精确复算（`nsh/migration/screenshots/group_b_bubbles_real/`）：
  - `floating_island_rail_dark`: `520×1440`, `MAE=1.12`, **`Match(<=12px)=97.53%`** (`<=24px: 98.98%`)
  - `sidebar_bottom_sage_dark`: `560×1440`, `MAE=2.54`, **`Match(<=12px)=96.32%`** (`<=24px: 97.69%`)
  - `ptilo_real_left_rail`: `140×1208`, `MAE=1.79`, **`Match(<=12px)=97.05%`** (`<=24px: 97.84%`)
  - `group_b_real_light_isolated`: `720×600`, `MAE=4.16`, **`Match(<=12px)=95.37%`** (`<=24px: 96.10%`)
  - `group_b_real_dark_isolated`: `720×600`, `MAE=4.04`, **`Match(<=12px)=94.32%`** (`<=24px: 96.14%`)
  - 旧版 `flutter_latest/venire_bubbles_energy_{dark,light}.png`：`720×1520`, Dark `94.45%` (`MAE=3.80`), Light `95.44%` (`MAE=3.55`)。
  - 异常裁剪项 `group_b_real_light_crop`：`1.21%`（背景/裁剪错配，非组件本身回归）。

### 关键根因发现（已对照源码 100% 实锤）
1. **Flutter 端 `VenireInteractiveSurface` 双重描边叠加 Bug**：`flutter/packages/venire_design_system/lib/src/ui/venire_surface.dart`（L195–L211）把包含 `widget.side`（`primary@0.35`）的 `RoundedSuperellipseBorder` 同时传给了 `AnimatedContainer` 的 `ShapeDecoration` 和外层 `Material.shape`，导致选中卡片边框实际按有效透明度 `1 - 0.65² = 0.5775` 绘制了两次：
   - Dark 卡片填充 `[35,38,44]`：NSH 单层 `0.35` = `[107,110,114]`，Flutter 双层 = `[154,157,160]`；仅该边框差异就占 Dark 全图 `0.58%`（`2,525 / 432,000` 像素），消除后 Dark 预估升至 `94.90%`（未计字重修复增益）。
   - Light 卡片填充 `[231,233,239]`：NSH 单层 `0.35` = `[159,161,166]`，Flutter 双层 = `[112,114,119]`。
   - **未擅自修改 `flutter/`，也未将 Flutter 双描边 Bug 反向污染进 NSH**；已通过 handoff 报给 `coordinator` 决定是否修复 Flutter `VenireInteractiveSurface`。
2. **NSH 端已完成的 1:1 Dart 源码对齐修复**：
   - `VenireBubbleInlineEntry.tsx`：选中态标题字重从 `font-semibold`/`font-medium` 对齐为 `font-bold`/`font-semibold`（Dart `FontWeight.w700` / `w600`）；选中态标题颜色补齐 `onPrimaryContainer`（原始终为 `onSurface`）。
   - `VenireSidebarWorkspaceBubbles.tsx`：展开态分组标题 `pb-[7px]` 对齐为 `pb-[6px]`（Dart `EdgeInsets.only(bottom: 6)`）。

### 阻塞说明（保持 In Progress）
- 当前对话沙箱内执行 Zeron (`/Users/glow/.local/zeron-cli/zeron`) 与 Paseo (`/Users/glow/.local/paseo-cli/node_modules/.bin/paseo`) 均返回 `Operation not permitted`，无法在本次会话内重跑 NSH 无头渲染与 `BubblesShowcase.test.tsx` 验证上述 2 处源码修复后的最新截图得分。
- 另：`VenireBubbleInlineEntry.tsx` 的关闭按钮当前为 `48×48`（`size=14`），Dart 源码为 `24×24`（`size=15`）；但实测当前 `flutter/sidebar_bubbles_real_dark.png` 卡片高度为 `62/60/60dp`（与 NSH 一致），因此本次未贸然改行高，待非沙箱重采基线时一并核实。
<!-- SECTION:NOTES:END -->
