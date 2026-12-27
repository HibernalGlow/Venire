# Handoff: Group B → Coordinator (NSH-2 SidebarWorkspaceBubbles 真实基线复核与源码对齐)

- **Task**: `NSH-2`
- **From**: `group-b`
- **To**: `coordinator`
- **Date**: `2026-12-27`
- **Action Requested**: 请合入 `nsh/migration/ledger/ptilo_batch1_ledger.md` 中 Group B 的最新 4-Panel 复核指标，并在有 `nsh` / Zeron CLI 权限的宿主环境补跑 `BubblesShowcase.test.tsx` 与 Dark 孤立模式复采。

## 1. 源码时间戳与新鲜度核验
- Dart 源码：`flutter/packages/venire_workspace_bubbles/lib/` 最新提交 `2026-12-26 13:16:34 +0800 52d3df98 feat(workspace_bubbles): 动态岛与工作区气泡交互`
- 本地 `sidebar_workspace_bubbles.dart` 与 `flutter/packages/venire_workspace_bubbles/` 工作树干净（无未提交改动）
- NSH 组件：`nsh/packages/venire-ui/src/components/bubbles/` 最新提交 `2026-12-27 18:36:52 +0800 6ddc74f1`
- 动效胶片：`nsh/migration/screenshots/compare/venire_bubbles_motion_filmstrip.png` 及 `flutter_latest/motion_bubbles/`、`nsh_latest/motion_bubbles/`（`t = 0, 40, 80, 120, 200, 300ms`）均已落盘

## 2. 4-Panel `compare_parity.py` 复核结果 (`Match<=12px`)
全部对比均基于 `nsh/migration/screenshots/group_b_bubbles_real/` 下的真实基线：

| 模式 | Flutter vs NSH 文件 | MAE | Match(<=12px) | 达标 (>=95%) |
|---|---|---:|---:|---|
| 实机左侧栏 + 底部气泡 (`tab-recommend.png`) | `ptilo_real_left_rail.png` | `1.79` | **97.1%** | ✅ |
| Floating Island Rail Dark | `floating_island_rail_dark.png` | `1.12` | **97.5%** | ✅ |
| Sidebar Bottom Sage Dark | `sidebar_bottom_sage_dark.png` | `2.54` | **96.3%** | ✅ |
| Isolated Energy Light | `sidebar_bubbles_isolated_light.png` | `4.16` | **95.4%** | ✅ |
| Isolated Energy Dark | `sidebar_bubbles_isolated_dark.png` | `4.04` | **94.3%** | ⚠️ 差 0.7% |

### Dark Isolated (`94.3%`) 像素误差定位
- 主因 1（最大非文字误差）：激活卡片（WLOP）上下 2px 边框在 Flutter 基线中为 `rgb(154,157,160)`（`#9A9DA0`），NSH 为 `rgb(107,110,114)`（`#6B6E72`，即 `0.35 * #F2F3F5 + 0.65 * #23262C`）。
- 主因 2：CJK `PingFang SC` 渲染基线偏移约 `2px`（如 `y=163` vs `y=166`、`y=297` vs `y=299`、`y=428` vs `y=430`）。

## 3. 本次代码修复（严格 1:1 对齐 `sidebar_workspace_bubbles.dart`）
仅修改 `nsh/packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry.tsx`：
1. `translucent` 选中态底色改为 `hexWithAlpha(s.primary, s.isDark ? 0.22 : 0.14)`（对齐 Dart `scheme.primary.withValues(alpha: dark ? 0.22 : 0.14)`，替代硬编码 `rgba(242,243,245,0.22)`）。
2. 选中态标题字重由 `font-semibold` / `font-medium` 修正为 `font-bold` / `font-semibold`（对齐 Dart `FontWeight.w700` / `w600`）。
3. 选中态标题色由固定 `onSurface` 修正为 `s.onPrimaryContainer`（对齐 Dart `selected ? scheme.onPrimaryContainer : scheme.onSurface`）。
4. 关闭图标 `size` 由 `14` 修正为 `15`（对齐 Dart `AppGlyphs.close, size: 15`）。

## 4. 环境阻塞说明
- 当前沙箱内 `/Users/glow/.local/zeron-cli/zeron` 返回 `Operation not permitted`，且 `nsh` CLI 不在沙箱 `PATH` 内，故本次改动后未重跑 `BubblesShowcase.test.tsx` 与 `BubblesRealParity.test.tsx` 截图复采。
- 未改动任何共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）。
