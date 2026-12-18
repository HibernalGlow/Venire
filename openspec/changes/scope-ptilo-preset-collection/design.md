## Context

预设已有 providerId。旧榜单只存数字编号和预览。搜索站点与主导航有独立状态。

## Goals / Non-Goals

统一局部选择与来源隔离。保持已有 Pixiv 采集和主导航行为。

## Decisions

在 venire.DESIGN 的 components.expressive_sheet 和现有对话框内复用菜单与主题。列表可选综合，写入只选具体站。Rust 使用现有外站适配器和账户策略，复用运行状态与分页预算。保留旧数据，分离不同来源的结果。

## Risks / Trade-offs

站点日期和排序能力不同，筛选以站点返回的可用元数据为限。需验证重复页、旧预设、切站时的迟到响应。
