---
id: NSH-91
title: '[总控] Rossi 作为 Ptilo 唯一总聚合漫画站点整合（取代泳道并退役独立版）'
status: In Progress
assignee: []
created_date: '2026-12-30T22:00:00Z'
labels:
  - nsh
  - rossi
  - breeze
  - aggregator
  - architecture
  - epic
milestone: m-2
dependencies: []
references:
  - backlog/decisions/rossi-aggregator-site-in-ptilo-and-breeze-core-trim.md
  - nsh/workbench/App.tsx
  - vendor/rossi/rust/breeze-core/Cargo.toml
priority: high
ordinal: 91000
workflow_history:
  - at: '2026-12-30T22:00:00Z'
    status: In Progress
    note: 用户拍板 5 项决策（1a 按源浏览、唯一 Rossi 聚合入口、保留 WebDAV/S3 移除 breeze-server、剔除 ObjectBox、操作绑定+九宫格为硬门槛），启动总控拆分与落地。
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
将 Rossi 收敛为 Ptilo（NSH）中唯一的总聚合漫画特殊站点（`id = "rossi"`），统一「发现 → 详情侧栏 → Reader」点击模型，绕开庞大的 `windcore` 单体 crate 并按需裁剪 `breeze-core`，最终替代 `venire_swimlane` 泳道设计与 Rossi Flutter 独立版。

### 子任务拓扑
- `NSH-92`：Rust 内核裁剪（`rquickjs_playground` / `breeze-core`）+ 新建 `venire-breeze-nshm`
- `NSH-93`：统一图片详情页漫画模式 + Reader 零拷贝 `venire-breeze://` 章节链路
- `NSH-94`：硬门槛 — 操作绑定自定义 + 九宫格全栈移植
- `NSH-95`：`rossi` 唯一聚合工作区、按源发现页、独立插件管理、书架与追更
- `NSH-96`：统一聚合搜索、章节下载中心与 WebDAV/S3 云同步接入
- `NSH-97`：退役验收 — 移除泳道与 Rossi 独立版入口及后置能力跟踪
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 完成架构评估与用户 5 项决策固化（`backlog/decisions/rossi-aggregator-site-in-ptilo-and-breeze-core-trim.md`）。
- [ ] #2 `NSH-92`、`NSH-93`、`NSH-94`、`NSH-95`、`NSH-96` 全部实现并验证通过。
- [ ] #3 `NSH-97` 实机验收通过并完成 Rossi 独立版与泳道退役。
<!-- AC:END -->

## 2026-12-31 联调记录

按用户要求复用 Freya Rossi 项目。已核对主库、插件、收藏、历史、追更、下载和部分设置。主库检查前后所有表内容相同。独立版退役仍受 NSH-97 约束。
