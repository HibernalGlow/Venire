# 【V28-CORE-BUBBLES-CARBON-R1】VenireSidebarWorkspaceBubbles 核心组件精修与去硬编码绿色

- **时间**: 2026-12-28 15:45 (-08:00)
- **任务**: `NSH-2`（`status` 保持 `In Progress` / `PARTIAL`，未达 95% 且沙箱无 `nsh` CLI，不虚标 `VERIFIED`）
- **改动范围**（严格遵守禁改清单，未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`）：
  1. `nsh/packages/venire-ui/src/components/bubbles/types.ts`
     - 移除 `VENIRE_EXPRESSIVE_SURFACES` 导入与 `VENIRE_CALM_BUBBLE_SCHEME_{DARK,LIGHT}` 全部硬编码苔绿/橄榄绿 hex（含间接引用的 `#ACD28B`）。
     - 新增 `BubbleThemeMode`、`BubbleExpressiveColorRoles`、`createBubbleSchemeFromExpressiveColors(colors, isDark)`，并升级 `getBubbleScheme(isDark, themeMode, expressiveColors)` 从 `VenireExpressiveThemeProvider` 语义角色派生。
     - 新增 `resolveBubbleCornerBadge(item, instanceOrdinal)` 1:1 对齐 Flutter `WorkspaceBubbleTile`。
     - 将 `resolveBubbleInitials` 空标题回退从 `'?'` 对齐为 Flutter `'P'`。
  2. `nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceBubbleAvatar.tsx`
     - 接入 `useVenireExpressiveTheme()`，支持可选 `themeMode` / `scheme` 覆写。
     - 进度环轨道色由硬编码 `rgba(...)` 改为 `hexWithAlpha(scheme.tertiary, 0.22)`；所有 `novel`/`manga` 始终绘制圆角矩形轨道，仅 `progress > 0.005` 时绘制弧线，1:1 对齐 `_NovelProgressRingPainter`。
  3. `nsh/packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry.tsx`
     - 折叠态改用 `resolveBubbleCornerBadge`（支持 `novel`/`manga` `%`、`novelSeries` `章`/`系`、`specialPanel` `特`、`instanceOrdinal` 及 `itemCount`）。
     - 接入 `useVenireExpressiveTheme()` 与 `scheme` 透传，补齐选中/关闭按钮 `accessibilityLabel`。
  4. `nsh/packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles.tsx`
     - 接入 `useVenireExpressiveTheme()` 并统一向子条目透传 `scheme`，补齐折叠/展开溢出按钮 `accessibilityLabel`。
  5. `nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover.tsx`
     - 接入 `useVenireExpressiveTheme()` 与 `scheme` 透传，补齐头部全屏/列表项/底部管理按钮 `accessibilityLabel`。
  6. `nsh/workbench/BubblesShowcase.test.tsx`
     - 新增纯单元测试用例：覆盖 `createBubbleSchemeFromExpressiveColors`、`getBubbleScheme`、`hexWithAlpha`、`resolveBubbleCornerBadge` 全分支、`resolveBubbleInitials` 回退 `'P'` 及 `resolveBubbleSubtitle`。
  7. `backlog/tasks/nsh-2 - Group-B-SidebarWorkspaceBubbles-真实基线复核与验收.md`
     - 追加本次精修与阻塞记录，保持 `In Progress` / `PARTIAL`。

## 验证结果与退出码

- `python3` 硬编码绿色与 `VENIRE_EXPRESSIVE_SURFACES` 引用静态扫描：`exit 0`，`banned_green_hits: []`
- `which nsh`：`nsh_not_on_path`（沙箱无 `nsh` CLI，且既有记录表明 Zeron/Paseo 在沙箱返回 `Operation not permitted`）

## 阻塞与后续建议（供 Coordinator 在本机复跑）

1. 请在本机终端执行：
   - `nsh test nsh/workbench/BubblesShowcase.test.tsx`
   - 核验 `group_b_real_dark_isolated`（历史 `94.32%`，主因系 Flutter `VenireInteractiveSurface` 双描边叠加 Bug，未反向污染 NSH）与 `group_b_real_light_isolated`（历史 `95.37%`）重跑结果。
2. 如 `BubblesShowcase.test.tsx` 全绿且 Dark 达成 `>= 95%`，再将 `NSH-2` 推进至 `VERIFIED`。
