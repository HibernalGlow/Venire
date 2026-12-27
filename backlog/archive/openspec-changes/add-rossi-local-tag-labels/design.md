# 本地标签与外部词典

## Context

遵守 `contract.module.isolation`、`data.freya.preferences_backend` 与 venire.DESIGN 的 constraints、locked。Skwir v0.11.0 对应 ADR-175。

## Goals / Non-Goals

复用原版卡片、设置、标签行和详情。Out of scope 包括外部进程、GPUI、移动端标签编辑与批量改名。

## Decisions

桌面 Wulfperl 使用 Skwir 原生 Labels、Dictionaries、TagSpaces 元数据与文件名约定。上游文件解析函数私有，由本地 Rust 适配同一种输入格式。FRB 分开传递规范名、展示名与窄宽度短名。按文件变更刷新，读取失败展示错误并保留可用结果。只在明确的编辑动作中更新 sidecar。

## Risks / Trade-offs

词典可能体积很大，限制单文件 32 MiB、总计 64 MiB。无配置时不扫描元数据。重名译文须提供原名供选择。真实系统跨平台显示效果 Needs Verification。
