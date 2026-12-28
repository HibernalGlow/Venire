---
id: NSH-66
title: 瀑布流样式自定义与默认样式对齐（以 Freya 当前 ~/.freya/ 配置为唯一标准）
status: To Do
assignee: []
created_date: '2026-12-28 19:24'
updated_date: '2026-12-28 19:24'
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
- [ ] #1 输出 NSH `FREYA_PTILO_DEFAULTS.cards` 与真实 `~/.freya/` 逐字段对账表并修正全部偏差。
- [ ] #2 设置页修改任意瀑布流样式项后，主信息流实时生效且重启后与 Flutter 双端一致。
- [ ] #3 `nsh check --offline` 零报错，配套契约单测与双端对比截图通过。
<!-- AC:END -->
