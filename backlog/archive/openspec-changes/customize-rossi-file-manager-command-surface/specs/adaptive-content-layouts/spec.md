# Spec Delta

## Purpose

为工作区内容提供统一的网格、瀑布流与单列信息流语义，使不同模块能共享模式选择与自适应布局行为。

## ADDED Requirements

### Requirement: 共享内容布局模式
内容视图 SHALL 提供语义一致的 `grid`、`masonry` 与 `stream` 模式，宿主 SHALL 能将其映射到自己的内容卡片。

#### Scenario: 使用均匀网格
- **WHEN** 用户选择 `grid`
- **THEN** 内容 SHALL 以等高网格呈现，并根据可用宽度调整列数

#### Scenario: 使用瀑布流
- **WHEN** 用户选择 `masonry`
- **THEN** 内容 SHALL 按卡片内容高度形成多列，并根据可用宽度调整列数

#### Scenario: 使用信息流
- **WHEN** 用户选择 `stream`
- **THEN** 内容 SHALL 按单列顺序呈现，且 SHALL 保留宿主提供的卡片内容

### Requirement: 视图变化不重写内容排序
内容布局切换 SHALL 保留宿主传入的条目顺序，排序语义 SHALL 由宿主数据层决定。

#### Scenario: 在布局间切换
- **WHEN** 用户在网格、瀑布流与信息流之间切换
- **THEN** 三种布局 SHALL 使用同一份已排序条目序列

