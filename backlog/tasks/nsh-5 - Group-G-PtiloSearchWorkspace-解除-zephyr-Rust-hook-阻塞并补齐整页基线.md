---
id: NSH-5
title: '[Group G] PtiloSearchWorkspace 解除 zephyr Rust hook 阻塞并补齐整页基线'
status: In Progress
assignee:
  - '@group-g'
created_date: '2026-12-27T13:14:56Z'
labels:
  - group-g
  - real-baseline-compared
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/search_workspace/
  - nsh/workbench/SearchWorkspaceShowcase.tsx
  - nsh/migration/screenshots/group_g_search_real/
priority: medium
ordinal: 5000
workflow_history:
  - at: '2026-12-27T13:14:56Z'
    status: To Do
  - at: '2026-12-27T14:04:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：ptilo_batch1_ledger.md（ENERGY_VERIFIED）。Energy halo 已通过，但完整 ptilo_search_*.dart 整页基线被 zephyr Rust hook 阻塞。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 绕过或注入 zephyr Rust hook 以采集真实整页基线（已采用实机 `flutter_latest/ptilo/{desktop,mobile}/tab-search.png` 解除阻塞，无需触发 zephyr Rust hook，并裁剪出 5 份子区域基线至 `nsh/migration/screenshots/group_g_search_real/flutter/`）
- [ ] #2 整页 4-Panel Match(<=12px) >= 95%（已完成首次真实整页对比：Desktop `56.5%` / `MAE=17.36`，Mobile `68.8%` / `MAE=17.65`，已定位主因为右侧详情面板宽度差异与演示数据差异；且沙箱无 Zeron CLI 权限无法重跑 NSH 无头截图）
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
### 2026-12-27 真实整页基线解除阻塞与源码 1:1 对齐修复
1. **解除 `zephyr` Rust hook 阻塞**：直接使用实机采集的真实基线截图（`ptiloSage` Expressive Dark，无 mock、无 tofu 图标）：
   - 桌面端：`nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png`（`1920×1209`）
   - 移动端：`nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png`（`585×1209`）
   - 已裁剪 5 份子区域基线至 `nsh/migration/screenshots/group_g_search_real/flutter/`：`real_search_scope_strip.png` (`750×70`), `real_search_super_board.png` (`1150×216`), `real_search_bar_crop.png` (`1110×98`), `real_search_workspace_left.png` (`1172×1209`), `real_search_mobile_bar.png` (`565×230`)。
2. **首次真实整页 4-Panel 实测（`compare_parity.py`）**：
   - `compare_desktop_full.png`：`MAE=17.36`, **`Match(<=12)=56.5%`**
   - `compare_mobile_full.png`：`MAE=17.65`, **`Match(<=12)=68.8%`**
   - 主因（经视觉检查 4-Panel Diff 图定位）：
     - 桌面端右侧详情栏宽度差异（实机约 `580px` vs NSH 演示页约 `417px`），导致整个 `搜索小组件看板` 与 `搜索历史与置顶` 青色卡片向右偏移约 `160px`，贡献最大片品红差异块；
     - 实机 Flutter `tab-search.png` 自身存在占位符 `TextField` 文本垂直偏下的布局瑕疵（NSH 保持垂直居中，未逆向复制 Bug）；
     - 演示数据差异（实机含真实 `~/.freya/` 历史标签，NSH `assembled_demo` 为示例数据）。
3. **已完成的 Dart 源码 1:1 对齐修复（`PtiloSearchBar.tsx`）**：
   - `prefixIcon` 容器与图标：`width: 34 / icon: 18` -> `width: 41, marginLeft: 6, paddingLeft: 12 / icon: 20`（对齐 `ptilo_search_bar_and_controls.dart` L648 & L718-731）；
   - 提交按钮字号与紧凑内边距：`text-[13px]` -> `text-[14px]`（对齐 Dart `labelLarge w600`），`paddingLeft/Right: compact ? 14 : 16`；
   - 芯片托盘顶部间距：`pt-[10px]` -> `pt-[8px]`（对齐 Dart L911 `SizedBox(height: 8)`）。
4. **环境阻塞（保持 `In Progress`）**：
   - 当前沙箱内执行 `/Users/glow/.local/zeron-cli/zeron` 返回 `Operation not permitted`，无法重跑 `SearchWorkspaceShowcase.test.tsx` 与 NSH 无头截图复测修复后的得分。
<!-- SECTION:NOTES:END -->
