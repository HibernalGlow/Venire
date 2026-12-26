> 当前源码在 HibernalGlow/skwir 的 `venire` 分支。本文及配套设计和任务中的补丁与旧路径只记录迁移前的实现。现行构建和维护方式见[迁移说明](../migrate-skwir-to-fork/design.md)及[文件对照表](../migrate-skwir-to-fork/migration.md)。

## Why
桌面文件管理器需要直接消费 Skwir 的 TagSpaces 与标签翻译功能，减少重复 UI 维护和双会话资源开销。

## What Changes
- macOS 统一宿主优先内嵌完整的 Skwir，保留 Rossi 现有阅读器与宿主主题。
- 按可见性管理原生资源，缺失能力时保留可用的 Flutter 文件管理器。

## Capabilities
### Modified Capabilities
- module-integration

## Impact
涉及 Rossi 文件卡片、统一 macOS 宿主与打包。其他平台和独立应用保持原路径。

## 范围外（out of scope）
不迁移整个应用壳，不新增另一套标签业务实现，不在缺少宿主的平台启用嵌入。
