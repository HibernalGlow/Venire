# Proposal

## Why

Ptilo 画师工作区已有把分页作品集合交给 Rossi Reader 的入口，但其他创作者资料页与 Telegram 媒体结果尚未统一提供该能力。用户应能从创作者资料和 Telegram 媒体列表选择阅读集合，并沿用同一跨模块 Reader 契约。

## What Changes

- **FEATURE / BEHAVIOR / INTEGRATION**：为通用创作者资料工作区提供可选的作品集合移交动作，并让 X 用户资料页的媒体作品可移交给 Rossi。
- Telegram 频道/聊天资料媒体列表、全局消息搜索和频道内消息搜索结果均可把媒体消息集合移交给 Rossi。
- 保持来源适配、媒体解析与分页加载由各站点负责，Reader 通过既有 Ptilo → Rossi 契约消费作品。
- **Out of scope**：不改变单个 Telegram/X 作品现有 Reader 操作，不接入纯文本消息、小说或非媒体帖子，不更改 Rossi 阅读器呈现。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `module-integration`：扩展 Ptilo 来源向 Rossi 移交 Reader 作品集合的跨模块行为。

## Impact

- `flutter/packages/venire_design_system`：共享创作者资料页可选动作区域。
- `vendor/ptilo/flutter`：通用画师页、Telegram profile/search 与 X profile 适配及测试。
- `openspec/ids.yaml`：登记本次跨来源移交行为的稳定 ID。

## Out of Scope

不批量生成其他 capability 规格或迁移账本条目，不修改 `venire.DESIGN`。
