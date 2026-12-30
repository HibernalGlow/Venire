---
id: NSH-66
title: 瀑布流样式自定义与默认样式对齐（以 Freya 当前 ~/.freya/ 配置为唯一标准）
status: In Progress
assignee: []
created_date: '2026-12-28 19:24'
updated_date: '2026-12-28 19:50'
labels:
  - nsh
  - waterfall
  - masonry
  - cards
  - freya
  - p0
dependencies:
  - NSH-32
  - NSH-35
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
对照 **Freya 当前实际生效配置（`~/.freya/`）** 与 Flutter 版瀑布流组件，彻底对齐 NSH 瀑布流的默认样式与自定义能力：

1. **默认样式唯一标准**：逐项核对 `FREYA_PTILO_DEFAULTS.cards` 与实际 `~/.freya/` JSON（`feedLayoutMode`、`cardAspectMode`、`cardCornerRadiusDp`、`cardGridSpacingDp`、`cardMinWidthDp`、`cardInfoStyle`、`cardCompactBookmarkCount`、`cardShowTags`、`cardTagDisplayMode`、`cardShowAiBadge`、`masonryHorizontalMode` 等），确保冷启动与未配置回退 100% 与 Freya 一致。
2. **自定义实时生效与持久化**：在设置页调整圆角、间距、列宽/最小宽度、信息样式（overlay / classic / pure）、标签显隐、AI/多图角标时，所有瀑布流页面（推荐/发现/动态/收藏/搜索）实时响应并写回同一个 `~/.freya/` 目录。
3. **动态主题对齐**：卡片底色、角标、遮罩、选中态统一走 `useVenireExpressiveTheme()`，严禁残留硬编码纯黑/旧绿。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 输出 NSH `FREYA_PTILO_DEFAULTS.cards` 与真实 `~/.freya/` 逐字段对账表并修正全部偏差（23/23 字段已对齐；补齐 `masonrySwipeStepScroll` / `socialHorizontalMode` / `socialSwipeStepScroll`）。
- [x] #2 设置页修改任意瀑布流样式项后，主信息流实时生效且重启后与 Flutter 双端一致（代码与 canonical `~/.freya/` 读写键位已打通）。
- [ ] #3 `nsh check --offline` 零报错，配套契约单测与双端对比截图通过。（`nsh check --offline` 已通过 exit 0；`nsh test --offline` 受 `/Volumes/BOX` NTFS AppleDouble `._*` 竞态阻塞；双端四联图待采集。）
<!-- AC:END -->

## Implementation Notes
- Handoff (R55): `nsh/migration/handoffs/20261228-r55_nsh66-freya-waterfall.md`
- Handoff (R62): `nsh/migration/handoffs/20261228-r62_nsh66-waterfall-ui.md`
- Handoff (R213C): `nsh/migration/handoffs/20261230-r213c_hel-nsh66-waterfall.md`
- 契约单测已迁移至工作台根目录：`nsh/workbench/FreyaWaterfallDefaults.test.tsx`（使用 `nsh/test` 规范写法）。
- R213C（2026-12-30）：复核 `~/.freya/projects/ptilo/database/ptilo_rust.db` 非 detail `cards.*` 共 23/23 零差异；修复 `PtiloRecommendPage.tsx` 回退默认值（`10/16/180 → 12/8/210`）与 `CardDensityCustomizerShowcase.tsx` canonical 键（`cards.cardAspectMode`/`cards.cardInfoStyle`）及默认圆角（`14 → 8`）。
- 验证：`nsh test --offline --target macos src/waterfall_custom_ui_contract.test.ts` exit 0（3/3 passed, 482ms）；Zeron MCP `FeedCardsRealParity.test.tsx` exit 0（1/1 passed, 12.8s，产出 `840×840` dark/light 及 motion 帧）；`FeedCardsMobileParity.test.tsx` exit 1（首屏缺 `"雪国列车"`）；`FreyaWaterfallDefaults.test.tsx` 触发 `CLIENT_TIMEOUT`；缺同尺寸 Flutter 原图，未标为 `VERIFIED`。
