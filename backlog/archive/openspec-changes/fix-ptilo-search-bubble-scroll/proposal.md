# 搜索气泡打开画师时保留原位

## Why
搜索结果还在，打开画师气泡却会让列表回顶。ADR-0006 已要求保活页面在气泡往返时保留浏览位置。

## What Changes
- BUGFIX。搜索气泡让出焦点时保留滚动现场，切回首帧直接显示原来的作品。
- 后台搜索不处理前台气泡的系统返回。
- 同类问题一并修复。侧滑取消后保留原位，X 时间线和收藏中的推荐历史在详情往返时也保留浏览位置，后台批次详情不响应前台气泡的返回。

## Capabilities
### New Capabilities
无。

### Modified Capabilities
- `ptilo-artist-workspace` 的 `feature.ptilo.artist_page_navigation` 补充从搜索气泡进入画师的场景。

## Impact
涉及共享返回容器、Ptilo 详情、X 时间线、推荐历史及相关导航测试。范围外（out of scope）包括进度存储、主动刷新、休眠策略和视觉样式。不批量生成其他 capability。
