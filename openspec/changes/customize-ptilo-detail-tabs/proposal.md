# 详情多标签位置
## Why
画师页的已打开作品横跨作品墙与详情，挤占画廊高度。用户需要按浏览场景安排这行导航。
## What Changes
- FEATURE、BEHAVIOR、VISUAL。详情自定义提供内联、悬停、图下、模块排序，沿用全局与场景设置。
- 普通和画师详情共用位置选择，保留原有返回和关闭动作。
## Capabilities
### New Capabilities
- `ptilo-detail-tabs` 管理已打开作品的显示位置，拟登记 feature.ptilo.detail_tabs。
### Modified Capabilities
无。
## Impact
涉及 screen.ptilo.artist_workspace、Ptilo 详情和共享侧栏。范围外（out of scope）为多图页码、作品内容标签与主导航，不批量生成其他 capability。
