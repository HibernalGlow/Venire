---
id: NSH-3
title: '[Group D] PtiloFeedCards 真实导入基线重采与 4-Panel 对比'
status: In Progress
assignee:
  - '@group-d'
created_date: '2026-12-27T13:14:55Z'
labels:
  - group-d
  - needs-real-baseline
  - blocked
milestone: m-0
dependencies: []
references:
  - nsh/packages/venire-ui/src/components/cards/
  - nsh/workbench/FeedCardsShowcase.tsx
priority: high
ordinal: 3000
workflow_history:
  - at: '2026-12-27T13:14:56Z'
    status: To Do
  - at: '2026-12-27T13:58:50Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
来源：ptilo_batch1_ledger.md（NEEDS_REAL_BASELINE）。此前基线使用手写 Dart 重构已回滚，需从真实 ptilo_feed_cards.dart 或 flutter_latest/ptilo/ 采集基线并对比。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 采用真实导入 ptilo_feed_cards.dart 或 flutter_latest/ptilo/ 实机基线（禁止手写 mock）
- [ ] #2 全状态 4-Panel Match(<=12px) >= 95%
- [ ] #3 补齐收藏心形/悬停动效 Keyframe Filmstrip
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
### 2026-12-27 Zeron 主执行器实测与源码复核
- `vendor/ptilo` HEAD：`2026-12-26 13:16:31 +0800 27bc6bf9c`（`ptilo_feed_cards.dart`、`ptilo_feed_card_metadata.dart`、`ptilo_feed_tag_and_article_cards.dart` 均最新于此提交）。
- **已修复 1 处真实 Dart 偏差**：`PtiloOverlayArtworkCard.tsx:118` 将静止态 `1px` 边框（`#26292E`/`#DFE2E8`）改为 `transparent`，对齐 `ptilo_feed_cards.dart:516`（`M3ECardVariant.filled` 默认无边框，保持布局尺寸不变）。目视核对最新 `nsh_latest/ptilo_feed_cards_dark.png`，静止卡（暮色海平线）无多余边框，悬停卡（晨曦云海）保留淡蓝高亮环。
- **Zeron 无头测试已通过**：
  - `nsh test --offline --target macos --headless FeedCardsShowcase.test.tsx` → **`1 passed, 0 failed (9.1s)`**（已刷新 `nsh_latest/ptilo_feed_cards_*.png`）。
- **现有 4-Panel 对比指标**：
  - 修复前（`840×840` 2× Retina vs 历史基线）：`dark MAE=4.27 / <=12px=95.19%`，`light MAE=5.12 / <=12px=95.81%`，动效 `t0=95.52%`, `t40=94.54%`, `t80=95.10%`, `t120=95.21%`, `t160..t240=95.19%`。
  - 修复后 `--headless` 默认输出 `420×420` 1× PNG（非 2× Retina），与 `840×840` 历史基线直接比较会因尺寸缩放引入失真：
    - `compare_parity.py` 放大至 `840×840`：`dark MAE=5.48 / <=12px=91.3%`，`light MAE=6.97 / <=12px=90.8%`
    - 降采样至 `420×420` 同尺寸对比：`dark MAE=4.96 / <=12px=92.48% / <=24px=95.36%`，`light MAE=6.16 / <=12px=92.67% / <=24px=94.51%`

### 阻塞说明（保持 In Progress，与 NSH-5 同源）
- 通过 Zeron 运行导入真实 `PtiloOverlayArtworkCard`（使用 `PtiloFeedCardAdapter.preview` 注入本地封面图）+ `PtiloHotTagClusterCard` 的 `flutter test` 时，触发 `zephyr` Rust build hook（`cargo build --package windcore --target-dir .dart_tool/hooks_runner/shared/zephyr/build/7ad245dadc/target`）在 180s 内超时，且该 hook 未使用 `/Volumes/BOX/rossi-target`。
- 已立即删除临时文件 `vendor/ptilo/flutter/test/_tmp_ptilo_feed_cards_real_baseline_test.dart`，未向 `vendor/ptilo` 引入任何残留改动。
- 后续需先解除 `zephyr` Rust hook 阻塞（参考 `NSH-5`）并在 2× Retina DPR 下重采真实导入 Flutter 基线与 NSH 截图，完成最终 `>=95%` 验收。
### 2026-12-28 `[V28-CORE-MASONRY-CARBON-R1]` 基准对照与精调（保持 `In Progress` / `PARTIAL`）
- 目视对照 `flutter_latest/ptilo/{desktop,mobile}/tab-recommend.png` 与 `ptilo_social_feed_layout.dart:86-88`、`venire_masonry_grid.dart`：
  - `PtiloMasonryGrid.tsx`：`resolvePtiloWaterfallColumns` 的 `cardMinWidthDp` 分支最大列数上限由 `7` 对齐为 **`8`**（匹配 Flutter 真源 `raw.clamp(minCols, 8)`），保留 `PTILO_MASONRY_MIN_CARD_HEIGHT = 144`。
  - `PtiloOverlayArtworkCard.tsx`：为 `[8, 2]` 多图右露切片新增非受控响应式 `internalPage` 切页（`testID="${props.testID}-peek-slice"`，兼容受控 `activePage`）；微调 1–2px 垂直基线（`bottom: isTight ? 6 : 8`、标签行 `marginTop: isTight ? 3 : 4`、画师行 `marginTop: isTight ? 2 : 4`、收藏数 `lineHeight: 13`）。
  - `PtiloArtworkBadgeRow.tsx`：`CornerBadge` 微调 `paddingVertical: 2`、`lineHeight: 12.5`。
- 阻塞：本机沙箱运行 `nsh test --offline --target macos --headless FeedCardsShowcase.test.tsx` 因离线 `crates.io` 索引缺少 `nsh-core` 构建失败（`error building 4 Rust crates failed`），未标 `VERIFIED`。详见 `nsh/migration/handoffs/20261228-2326_core-masonry-to-coordinator_nsh3-carbon-r1.md`。
### 2026-12-28 `[V28-CORE-MASONRY-R2 / R3]` 4-Panel 像素对齐与数学验算（保持 `In Progress` / `PARTIAL`）
- R2（`nsh/migration/handoffs/20261228-2332_core-masonry-to-coordinator_nsh3-r2.md`）：
  - `PtiloMasonryGrid.tsx` 验算：桌面 `1920px@1.5×`（`inner=1184`）为 5 列/`227.20px`；移动 `585px@1.5×`（`inner=366`）为 2 列/`177.00px`（`minHeight: 144` 触发钳制 `141.60px → 144px`）。
  - `PtiloArtworkBadgeRow.tsx`：`paddingHorizontal: 7 → 6`（消除多角标累计右移 ~3–4px）；`PtiloOverlayArtworkCard.tsx`：`bottom: isTight ? 6 : 8 → 6 : 10`（抬高静止态底部叠加层 ~2px）。
- R3（`nsh/migration/handoffs/20261228-2335_core-masonry-to-coordinator_nsh3-r3.md`）：
  - `PtiloTrendingTagCard.tsx`：`height: 6 → 5`、`zh lineHeight: 14.5 → 14`、`jp lineHeight: 12`（减少底部下沉 ~2px 并释放 ~2.5px 给上方拼接图容器）；保留 `borderCurve: "continuous"` 连续圆角契约。
- 阻塞：本机沙箱仍受离线 `crates.io` 索引缺少 `nsh-core` 与 `zeron` IPC 未监听阻塞，待宿主环境复跑 `FeedCardsShowcase.test.tsx` 与 4-Panel 对比达 `>=95%` 后再标 `VERIFIED`。
<!-- SECTION:NOTES:END -->

## nsh-m3 设计系统基线（2026-12-28）

- 按 [`backlog/decisions/nsh-m3-vanilla-design-system.md`](../decisions/nsh-m3-vanilla-design-system.md) 使用已锁定的 `nsh-m3 0.3.3`。Flutter 组件、主题、状态与 AST 对照见 [`nsh-m3-flutter-design-system-ast-mapping.md`](../../nsh/migration/handoffs/nsh-m3-flutter-design-system-ast-mapping.md)。
- 不新增或平行手搓通用 M3 组件。保留当前实现及测试证据，迁移时优先复用库组件，只保留必要的 Venire token、未覆盖状态和领域行为适配。
- API 差异、真实 Flutter 对照和页面接入未完成前继续标记 PARTIAL，不以 harness 截图单独宣称验收完成。

### 2026-12-28 `[V28-CORE-NSH3-MASONRY-R22]` 审计、注释对齐与 Showcase 回归断言（保持 `In Progress` / `PARTIAL`）
- 见 handoff `20261228-1535_core-masonry-to-coordinator_v28-core-nsh3-masonry-r22.md`。
- **路径与清零审计**：仓库无 `components/masonry/` 目录，实际真源位于 `components/discover/PtiloMasonryGrid.tsx` 与 `components/cards/`（`PtiloOverlayArtworkCard.tsx`、`PtiloArtworkBadgeRow.tsx`、`PtiloBookmarkHeartButton.tsx`、`PtiloTrendingTagCard.tsx`）。全量扫描确认：
  - `numberOfLines`：**0**；内联 `<svg>` / `<Svg>`：**0**。
  - `PtiloMasonryGrid.tsx` / `PtiloOverlayArtworkCard.tsx` / `PtiloArtworkBadgeRow.tsx` 硬编码 hex：**0**（仅保留 `PtiloBookmarkHeartButton.tsx:96` 规范收藏心形 `#81D4C2` 与 `PtiloTrendingTagCard.tsx:33-36` 四族 EnergyUI 渐变色）。
- **改动**：
  - `PtiloMasonryGrid.tsx`：修正 L99 过时 JSDoc 注释 `capped at \`7\`` → `capped at \`8\``（对齐实际代码 `clamp(raw, minCols, 8)`）。
  - `nsh/workbench/FeedCardsShowcase.test.tsx`：合并去重顶部导入并新增 `PtiloMasonryGrid mobile 2-col / desktop 5-col / clamp(8) and aspect ratio invariants` 回归测试（覆盖移动 `390→2` 列、桌面 `1280→5` 列、`stream→1` 列、`cardMinWidthDp` 上限 `8`、宽高比钳制 `0.60/1.25/0.85/null` 与无界 `minHeight=144` vs 有界对比）。
- **验证**：Zeron CLI（`glow-air`）`cd nsh/workbench && nsh check --offline` → **`exit 0`**（`4200 ms`，`No type errors in .`）。
- **阻塞**：仍待 `zephyr` Rust build hook 解除并在 2× Retina DPR 下重采真实导入基线与 4-Panel `>=95%` 后再标 `VERIFIED`。

### 2026-12-28 `[V28-BIG-NSH3-MASONRY-FULL-R26]` 四大核心文件全面收口与回归测试（保持 `In Progress` / `PARTIAL`）
- 见 handoff `20261228-1635_core-masonry-to-coordinator_v28-big-nsh3-masonry-full-r26.md`。
- **四大文件收口与自检**（全部 `<=1000` 行、括号/圆括号严格平衡、`numberOfLines: 0`、内联 `<svg>: 0`）：
  - `PtiloMasonryGrid.tsx`：`274` 行（`braces=48/48, parens=80/80`），0 hex。
  - `PtiloOverlayArtworkCard.tsx`：`564` 行（`braces=143/143, parens=198/198`），0 hex；补齐两处 `accessibilityLabel`（右露切页切片 `"切换下一页预览"` 与画师胶囊 `art.artistName`）。
  - `PtiloArtworkBadgeRow.tsx`：`176` 行（`braces=56/56, parens=89/89`），0 hex；全量消费 `useVenireExpressiveTheme()`。
  - `PtiloTrendingTagCard.tsx`：`178` 行（`braces=52/52, parens=58/58`）；修正 L7 JSDoc 注释 `6px gap` → `5px gap`；保留四族 EnergyUI 渐变兜底色。
- **`FeedCardsShowcase.test.tsx` 扩展**：新增暗/亮/Energy 三主题动态语义色断言与多页角标（`1/3P`、`2/3P`、`4P`、`8P`）/空预览兜底回归断言（连同 R22 移动 2 列 / 桌面 5 列 / 宽高比钳制 / `minHeight=144`）。
- **验证**：Zeron CLI（`glow-air`）`cd nsh/workbench && nsh check --offline` → **`exit 0`**（`26329 ms`，`✓ Built 4 Rust crates (8.3s)`，`✓ No type errors in .`）。

### 2027-01-01 `[V29-R241I-HEL-FEAT-NSH3]` Paseo 真实截图重采、暗色角标对比度修复与 4-Panel 对比（保持 `In Progress` / `PARTIAL`）
- 见交接：`nsh/migration/handoffs/20270101-1458_group-d-to-coordinator_v29-r241i-hel-nsh3.md`
- 独立目录：`nsh/migration/screenshots/r241i_hel_nsh3_feed_cards/`
- **环境通道**：`zeron tool call run_command` 返回 `HTTP 403: bearer token belongs to a different agent process`；改用专属 Paseo 终端（`V29-R241I NSH-3 PtiloFeedCards`）实测通过。磁盘 `/dev/disk3s5` 可用 `9.0Gi`。
- **修复 1 处生产组件真实 bug**：`PtiloArtworkBadgeRow.tsx` 中暗色 scrim 角标（`rankBadge > 3`、`GIF`、`pageCount`）原使用 `colors().inverseOnSurface`（暗色模式下为 `#2E312A`，压黑底不可读）；改为 `"#FFFFFF"` 对齐 Flutter `ptilo_feed_card_metadata.dart`。保留 `TopRankCookieBadge`（M3E 排名 1..3 星形徽章）。
- **测试实测（v2 修复后）**：
  - `FeedCardsRealParity.test.tsx` → **`1 passed, 0 failed (6.4s)`**（`840×840` Dark/Light + `t0..t240ms` 共 9 张 PNG）
  - `FeedCardsMobileParity.test.tsx` → **`1 passed, 0 failed (668ms)`**（`1170×1952`，4 张作品卡 + 3 张热度标签卡完整可见）
- **4-Panel 实测指标（`compare_parity.py`, `rc=0`）**：
  - `r241i_v2_feed_cards_dark_4panel.png`：`MAE=8.77`, `Match(<=12)=91.1%`（差异来自 `ptiloSage` 绿主题与 `TopRankCookieBadge` 保留功能）
  - `r241i_v2_feed_cards_light_4panel.png`：`MAE=11.89`, `Match(<=12)=64.2%`（差异主要来自 `ptiloSage` `#F8FAF0` 底色 vs 历史基线 `#FFFFFF`）
  - `r241i_v2_feed_cards_mobile_dark_4panel.png`：`MAE=82.47`, `Match(<=12)=19.7%`（孤立卡 harness vs 整页推荐截图）
  - 动效胶片：`compare/r241i_v2_feed_cards_motion_filmstrip.png`（`1680×240`）
- **剩余阻塞**：`nsh/workbench` 执行 `nsh check --offline` 报 `nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`；历史 `flutter_latest/ptilo_feed_cards_*.png` 仍为旧 Google Blue 配色且 `zephyr` hook 阻塞重采。
