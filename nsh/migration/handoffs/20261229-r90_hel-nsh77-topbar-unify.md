---
id: 20261229-r90_hel-nsh77-topbar-unify
from: r90_hel
to: coordinator
task: NSH-77
type: handoff
status: open
created: 2026-12-29 08:05
---

## 摘要

已完成 `NSH-77` 的推荐页部分（刻意未修改 `ptilo_following_page_header.tsx`，避免与 `NSH-79` 冲突）：将 `nsh/workbench/pages/ptilo_recommend_page_sections.tsx` 中 `RecommendHeaderBar` 内 6 个刺眼的 `IconButton variant="outlined" size={36}`（及紧凑态历史按钮）统一改为柔和 `tonal` 填充 / 选中 `filled` 的 M3E connected 按钮组（保留 `size={36}` 与组内 `spacing={2}`），对齐 Flutter 原版 `tab-following.png` / `tab-search.png` 与 `DiscoverActionCluster` 视觉规范，并在 `RecommendShowcase.test.tsx` 新增回归契约单测。

## 实测与验收证据

- OpenSpec / DESIGN 与 Flutter 基线核对：
  - 已查看 `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png` 与 `tab-search.png`：原版顶栏动作区统一采用无硬描边的柔和 `tonal` 填充胶囊按钮组（组内紧密 `2px` 间距，选中态高对比实心填充）。
  - 已核对 `nsh/workbench/.nsh/types/nsh-m3.d.ts` 与 `nsh/workbench/pages/ptilo_discover_page_shared.tsx`（`DiscoverActionCluster`）：`ButtonGroup variant="connected"` 搭配 `IconButton variant={selected ? "filled" : "tonal"}`。
  - 未修改 `ptilo_following_page_header.tsx`、`vendor/`、`App.tsx` 及共享热点（`theme.json`、`venire-ui/src/index.ts`、`ledger/`）。
- 4-Panel Parity（路径与 `Match(<=12px)` 数值）：待宿主复跑（本沙箱无 `~/.nsh/bin` 访问权限）。
- Motion Keyframe Filmstrip（路径或 `N/A`）：N/A（纯静态按钮变体/前景色切换统一，未改动画曲线）。
- 静态复核与测试命令结果：
  - `ls: /Users/glow/.nsh/bin: Operation not permitted` —— 沙箱拦截 `~/.nsh`，`nsh check --offline` 与 `nsh test` 待宿主复跑。
  - `git diff` 核对通过：`ptilo_recommend_page_sections.tsx` 822 行（<=1000），`RecommendShowcase.test.tsx` 247 行；`RecommendHeaderBar`（第 163–348 行）内 `outlined` 归零；`RecommendShowcase.test.tsx` 零 `node:*` 导入，仅使用 `nsh/test`（`test`/`expect`）。

## 涉及改动文件

- `nsh/workbench/pages/ptilo_recommend_page_sections.tsx`
  - `RecommendHeaderBar` 内 `recommend-action-group`（6 个 `IconButton`）：全部从 `outlined` 切换为未选中 `tonal` / 选中 `filled`（前景色 `palette().onPrimary` / `palette().text`），保留 `<ButtonGroup testID="recommend-action-group" variant="connected" size={36} spacing={2}>` 及 `18+` 文本选中/未选中态。
  - 紧凑态 `推荐历史` `IconButton` 同步由 `outlined` 切换为未选中 `tonal` / 选中 `filled`。
- `nsh/workbench/RecommendShowcase.test.tsx`
  - 新增 `RecommendHeaderBar uses tonal/filled M3E connected action group with zero outlined IconButtons (NSH-77)` 契约单测。
- `nsh/migration/handoffs/20261229-r90_hel-nsh77-topbar-unify.md`（本文件）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 宿主复跑：`nsh check --offline`（在 `nsh/workbench`）确认 exit 0。
- [ ] 宿主复跑：`nsh test RecommendShowcase.test.tsx` 确认新增 `NSH-77` 用例通过。
- [ ] 宿主截图核对：`RecommendHeaderBar` 在 Dark/Light/Energy 与 `18+` 选中/未选中态下与 `tab-following.png` / `tab-search.png` 视觉一致；待 `NSH-79` 完成后统一合并验收 `NSH-77` 的 `ptilo_following_page_header.tsx` 部分。
