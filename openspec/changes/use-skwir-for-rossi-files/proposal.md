> 当前源码在 HibernalGlow/skwir 的 `venire` 分支。本文及配套设计和任务中的补丁与旧路径只记录迁移前的实现。现行构建和维护方式见[迁移说明](../migrate-skwir-to-fork/design.md)及[文件对照表](../migrate-skwir-to-fork/migration.md)。

# Rossi 文件管理器内核替换

## Why

回到 Flutter 主线后，Rossi 仍需要复用 Skwir 的本地文件系统实现。原有工作台、文件树和阅读入口已经通过 FRB 调用 Wulfperl，可以在这个边界替换内核。

## What Changes

- REFACTOR。在 Rossi 的 Wulfperl 中接入固定版本的 skwir-core，桌面使用其目录与文件操作接口。
- 保持 Flutter 界面、桥接类型、媒体识别、冲突选择和撤销语义。移动端保留现有实现。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

无。沿用 `module-integration` 的 `contract.module.isolation`，跨模块契约保持不变。

## Impact

涉及 Rossi Rust 依赖、文件管理器内部实现及统一 macOS 构建工具链。Out of scope 包括 NSH、GPUI、外部插件、独立仓库发布和其他 capability 的批量生成。
