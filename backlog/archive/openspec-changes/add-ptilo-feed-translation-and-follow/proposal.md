# Proposal

## Why
作品列表需要让读者认出已经关注的作者，并沿用详情的翻译偏好。当前部分卡片只记录加载时的关注状态，设置预览也没有控制实际作品流。

## What Changes
FEATURE / BEHAVIOR / VISUAL / INTEGRATION。作品摘要保留关注信息，列表随关注动作刷新。提供通用内容翻译入口，让列表和详情共用四种显示方式、引擎和缓存。用户可以在连线舞台预览关注对勾和底色，并按标题、作者名、标签及正文查看和编辑翻译来源优先级、指定首选引擎。详情页使用同一份设置。

## Capabilities
### New Capabilities
- ptilo-feed-content 覆盖 feature.ptilo.feed_follow_indicator 和 feature.ptilo.content_translation。
### Modified Capabilities
无长期规格变更。

## Impact
涉及 Ptilo 作品摘要、桥接、卡片、详情和设置。范围外（out of scope）包括新增服务商、整站界面自动翻译和批量生成其他规格。
