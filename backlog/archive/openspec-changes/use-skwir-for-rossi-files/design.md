# 设计

## Context

Rossi 的 Flutter 文件夹卡片已有 FRB 门面，列表、目录树、搜索与变更由 windcore 调用本地 wulfperl。独立 Wulfperl 的桌面实验尚未发布。

## Goals / Non-Goals

保留原工作台和 FRB 协议，让本地文件管理器复用与 Wulfperl 桌面实验相同版本的 Skwir 内核。Out of scope 包括移植桌面窗口、引入第二套撤销栈、修改共享数据根、同步独立仓库实验。

## Decisions

- 遵循 openspec/ids.yaml 的 `contract.module.isolation`，只在 Rossi 的 wulfperl 依赖 skwir-core，锁定上游提交。Flutter 保持 venire.DESIGN 的 `constraints.always` 与 `locked` 边界。
- 桌面从 Skwir 按需读取目录及元数据。Wulfperl 保留自然排序、媒体过滤、搜索进度与链接去环。
- 由 Skwir 处理本地文件操作。Rossi 管理冲突、回收站与撤销回执。失败不换实现重试。移动目标在编译期继续使用本地实现。

## Risks / Trade-offs

Skwir 提高了桌面 Rust 最低版本要求，Rossi 和统一 macOS CI 对齐 1.98.1。目标平台依赖检查不能代替真机测试。文件操作需覆盖同路径、子目录、符号链接与覆盖冲突。
