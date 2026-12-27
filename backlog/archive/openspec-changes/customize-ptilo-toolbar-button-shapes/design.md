# Design

## Context

Ptilo 的 `PtiloHeaderItemRule` 已保存每个动作的排序与位置，Venire 共用动作组负责渲染实际按钮。扩展规则字段可复用现有全局和页面级序列化，无需引入新的设置键。

## Goals / Non-Goals

**Goals:** 每个动作独立控制连接形状，旧配置兼容，预览与运行时一致。

**Non-Goals:** 改变按钮行为、更多菜单样式或详情页动作组。

## Decisions

- 在每条动作规则增加 `shaped` 布尔值，缺失时默认为 `false`。这保持旧配置的无连接形状外观。
- 未开启时使用圆胶囊边角覆盖，开启时交由 ConnectedButtonGroup 按位置和交互状态计算连接形状。
- 设置面板按动作列出开关，并使用同一配置草稿驱动预览与保存。

## Risks / Trade-offs

- [配置映射遗漏] → 在 Ptilo 与 Venire 规则转换中保留 `shaped`，并执行静态分析。
- [测试受外部 Rust 缓存影响] → 另行运行不依赖该缓存的分析与配置检查，记录受阻的 Widget 测试。
