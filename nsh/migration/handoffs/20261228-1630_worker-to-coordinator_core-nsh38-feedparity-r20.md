# 【V28-CORE-NSH38-FEEDPARITY-R20】信息流与瀑布流语义色清零与回归断言增强（`NSH-38`）

- **时间**: 2026-12-27 23:55 (-08:00)
- **任务**: `NSH-38`（保持 **`PARTIAL`**，待宿主高分辨率同素材缩略图与 `Match(<=12) >= 95%`，不虚标 `VERIFIED`）
- **目录核实**: 仓内无 `nsh/packages/venire-ui/src/components/feed_cards/` 目录，实际卡片目录为 `nsh/packages/venire-ui/src/components/cards/`。
- **改动文件**（严格遵守禁改约束，未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`）：
  1. `nsh/packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow.tsx`
     - 移除 `resolveBadgeColors` 硬编码 16 色表，统一改走 `useVenireExpressiveTheme().colors`（`primary`/`onPrimary`/`secondaryContainer`/`onSecondaryContainer`/`tertiaryContainer`/`onTertiaryContainer`/`error`/`onError`）。
     - `metaBadge` 背景改为 `parseHexRgba(colors().secondaryContainer, 0.94)`；媒体角标白字改用 `rgba(255, 255, 255, 1)`，硬编码 hex 清零。
  2. `nsh/packages/venire-ui/src/components/cards/PtiloOverlayArtworkCard.tsx`
     - 接入 `useVenireExpressiveTheme().colors`，将表面、主容器、错误容器、悬停边框、画师头像底色/描边/文字及收藏数红心颜色全部迁移至语义 token（`surfaceContainerLow`/`primary`/`primaryContainer`/`onPrimaryContainer`/`secondaryContainer`/`onSecondaryContainer`/`error`/`onError`）。
     - `MiniFilledHeart` 改为接收 `color: () => string` 复用语义色。
  3. `nsh/packages/venire-ui/src/components/cards/PtiloTrendingTagCard.tsx`
     - 将 `zh`/`jp` 文本色由硬编码 `#F2F3F5`/`#181A1F` 与 `#9A9EA6`/`#5B606B` 迁移至 `theme().colors.onSurface` 与 `onSurfaceVariant`（保留 4 组空预览品牌渐变色 `ACCENT_FALLBACKS`）。
  4. `nsh/workbench/FeedCardsShowcase.tsx`
     - 外层包裹 `<VenireExpressiveThemeProvider preset="energy" appearanceOverride={isDark() ? "dark" : "light"}>`（内部包裹 `nsh-m3` `<ThemeProvider>`），根背景改走 `theme().colors.surface`，并补充 `theme:dark`/`theme:light` 状态标签。
  5. `nsh/workbench/FeedCardsShowcase.test.tsx`
     - 新增 `PtiloMasonryGrid column breakpoints, minHeight=144 & spacing clamp` 单测（覆盖 `<520/585/1024/1280/1920` 列数、`stream=1`、`densityOffset: -1`、`resolvePtiloGridSpacing` 夹紧、`boundedHeight: false/true`）。
     - 补充 `theme:dark` ↔ `theme:light` 与 `toggle-hover` 交互断言。
  6. `backlog/tasks/nsh-38 - 视觉对照-信息流与瀑布流细节对照还原及四联图截图对比.md`
     - 追加 R20 记录，保持 `PARTIAL`。

## 审计与退出码

- `python3` 静态审计（检查 `PtiloMasonryGrid.tsx`、`PtiloOverlayArtworkCard.tsx`、`PtiloArtworkBadgeRow.tsx`、`PtiloTrendingTagCard.tsx`、`PtiloBookmarkHeartButton.tsx`）：`exit 0`
  - `PtiloMasonryGrid.tsx`: 0 hex / 0 `numberOfLines` / 0 `<svg>`
  - `PtiloArtworkBadgeRow.tsx`: 0 hex / 0 `numberOfLines` / 0 `<svg>`
  - `PtiloOverlayArtworkCard.tsx`: 0 hex（除文档注释外）/ 0 `numberOfLines` / 0 `<svg>`
  - `PtiloTrendingTagCard.tsx`: 仅保留 4 组 `ACCENT_FALLBACKS` 品牌渐变 hex，文本硬编码 hex 清零 / 0 `numberOfLines` / 0 `<svg>`
  - `PtiloBookmarkHeartButton.tsx`: 保留 `#81D4C2` 收藏心形特征色 / 0 `numberOfLines` / 0 `<svg>`
- `which nsh`：`nsh_not_on_path`

## 阻塞说明

- 当前沙箱 `PATH` 无 `nsh` CLI，无法直接执行 `nsh test nsh/workbench/FeedCardsShowcase.test.tsx`；另待宿主接入高分辨率同素材缩略图并锁定移动端 2 列 / 桌面端 5 列后再重跑 `compare_parity.py`。
