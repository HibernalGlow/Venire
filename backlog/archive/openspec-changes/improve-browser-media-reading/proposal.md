# Proposal

## Why

共享浏览器菜单和阅读模式缺少可靠反馈，网页媒体交给 Reader 后无法直接保存，长列表逐项排除推荐图成本高。

## What Changes

BUGFIX / FEATURE / BEHAVIOR / VISUAL / INTEGRATION。修正菜单、阅读模式与网页媒体下载接线，增加三态分类、批量操作及本次发送下载选项。

## Capabilities

### New Capabilities

无。

### Modified Capabilities

- `module-integration` 涉及 feature.module_integration.shared_browser_workspaces、feature.module_integration.webpage_media_reader_handoff、contract.media.webpage_reader_credentials_session_scope 及 feature.module_integration.browser_media_reading。

## Impact

Otoban、共享浏览器、Rossi 和 Ptilo 接入及 Reader 下载入口。Out of scope 包括绕过访问控制、恢复过期会话、改动站点自动保存策略和批量生成其他 capability。
