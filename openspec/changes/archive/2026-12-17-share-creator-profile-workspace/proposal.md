# Proposal

## Why

X 用户资料页目前只复用了画师页的横幅等零件，页面外壳仍由 X 页面独立拼装。抽取并复用完整资料工作区后，画师页的布局与交互演进可同时作用于 X 用户资料页，同时由各站点继续提供自己的资料数据和内容。

## What Changes

- **ARCHITECTURE / INTEGRATION**：在公共设计系统包提供完整创作者资料工作区，统一顶栏、资料头部、标签栏与主体内容区的整体框架。
- Ptilo 画师页和 X 用户资料页接入同一工作区，通过资料、标签和主体内容输入各自内容，保留站点自己的数据加载与操作。
- Ptilo 画师插画列表继续使用 Rust 返回的分页游标，支持首屏短列表的显式加载与后续作品追加。
- X 动态作者入口打开对应用户资料，并沿用现有 X 用户资料数据与互动。
- Out of scope：不统一站点资料模型、数据请求、作品/动态卡片、气泡宿主或其他社交能力；不更改后端分页契约；不批量生成其他 capability 的规格。

## Capabilities

### New Capabilities

- `creator-profile-workspace`：跨站点复用完整创作者资料页工作区的结构契约。

### Modified Capabilities

- `ptilo-artist-workspace`：补齐插画列表对已有后端分页游标的消费，首屏短列表也提供加载入口。

## Impact

- `flutter/packages/venire_design_system` 新增完整页面工作区组件及测试。
- `vendor/ptilo/flutter` 的画师工作区与 X 用户资料页接入公共页面框架，并验证 X 动态作者入口。
- 新增 OpenSpec capability 和稳定 ID。视觉沿用根 `venire.DESIGN` 的 `artist_workspace` 契约，不修改 DESIGN 文件。
