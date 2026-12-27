# Proposal

## Why
Venire 目前没有关于「画师气泡工作区」这一复杂页面的框架无关规格：它的行为知识散落在 vendor/ptilo 源码、迁移账本与截图证据中，换一个 Agent 或迁移到另一 UI 框架时无法仅凭规格重建。本变更作为规格体系的验证样板，建立该页面的行为契约，并验证「一个代表复杂页面能否仅凭规格被独立理解」。

## What Changes
- 新增 capability `ptilo-artist-workspace`，描述画师气泡工作区的主壳、工作区气泡、拖拽吸附、进入/返回与真后端读取等行为契约。
- 通过 `openspec/ids.yaml` 登记该页面的稳定 ID（screen/component/interaction/feature/data），关联源码、测试与真实截图证据。
- 在 design.md 的 Decisions 中引用 `venire.DESIGN` 的点路径作为视觉依据，不复制 token 数值。

变更分类：`BEHAVIOR`（建立既存行为的产品规格，不改变任何产品行为）。

## Capabilities

### New Capabilities
- `ptilo-artist-workspace`: 画师气泡工作区页面的框架无关功能与交互契约；业务归属 `module:ptilo`（源码在 vendor/ptilo），未来若迁至模块级 store 时用 RENAMED 追踪。

### Modified Capabilities
（无。本变更只新增 capability，不修改既有 capability 的 requirement。）

## Impact
- 纯规格工件：不改动任何业务代码、测试或 UI。
- 依赖：该页面的视觉依据指向根 `venire.DESIGN`；后端行为引用 `backend-contracts` 的 Rust 优先路由契约；导航返回引用 `navigation` 契约。
- 证据：复用既有成对截图与 golden，不采集新截图、不重跑测试。

## Out of scope
- 不把画师工作区的 45+ 个源码文件逐一转成规格，只提取构成页面契约的关键 Requirement。
- 不把迁移账本 483 项或其他页面转成规格。
- 不改动 `workspace.bubbles_and_artist_host` 账本条目的 PARTIAL 状态，不将其升级为 VERIFIED（本轮未复跑四道硬校验）。
- 不为 vendor/ptilo 子模块创建 `.design` 或独立 OpenSpec store。
