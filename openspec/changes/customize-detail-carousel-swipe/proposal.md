# 详情轮播滑动灵敏度与距离翻页设置

## Why
移动端多图轮播图滑一整屏宽度会连续跳过多张，默认应保持滑动一屏宽度仅切换 1 张。部分场景仍需要按拖拽距离连续翻多张，因此需在详情自定义设置中提供功能开关与阈值调节。

## What Changes
- 变更分类：FEATURE、BEHAVIOR。
- 默认情况下，多图轮播图单次拖拽一个视口宽度仅前进 1 页，单次滑动或轻甩最多切换 1 页并按临界阻尼零过冲回位。
- 在详情自定义设置（含「图片交互」与缩略条/外观自定义面板）中新增「按滑动距离连续翻页」开关（默认关闭）及「每翻一张所需滑动距离」阈值调节（10%–100% 视口宽度/张，默认 35%，步长 5%），经后端持久化和校验。

## Capabilities
### New Capabilities
- `ptilo-detail-carousel-swipe`：管理多图轮播图的默认单页滑动、按距离连续翻页开关与每页距离阈值。

### Modified Capabilities
无。

## Impact
涉及 `venire_design_system`、`venire_bento_detail`、`venire_side_detail`、`vendor/ptilo` 设置持久化与详情设置面板。范围外（out of scope）为发现页瀑布流/卡片内嵌轮播、鼠标滚轮横向滚动及页面既有视觉样式（不改 `.design` 视觉契约）。
