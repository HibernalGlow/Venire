---
id: NSH-95
title: '[聚合工作区] Rossi 唯一总聚合站点、按源发现页、独立插件管理、书架与追更'
status: In Progress
assignee: []
created_date: '2026-12-30T22:00:00Z'
labels:
  - nsh
  - rossi
  - discover
  - plugins
  - bookshelf
milestone: m-2
dependencies:
  - NSH-92
  - NSH-93
references:
  - nsh/workbench/src/quillContract.ts
  - nsh/workbench/App.tsx
  - nsh/workbench/src/AppWorkspacePages.tsx
priority: high
ordinal: 95000
workflow_history:
  - at: '2026-12-30T22:00:00Z'
    status: To Do
    note: 严格落实用户决策 1a（按源浏览、独立插件页、追更独立项）与决策 2（唯一 Rossi 聚合入口）。
  - at: '2026-12-31T07:20:00Z'
    status: In Progress
    note: 已完成首轮运行验证，继续核对共享数据与跨端行为。
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
按 Telegram (`Quill`) 的特殊站点先例，将 `rossi` 作为唯一聚合漫画工作区接入 Ptilo：
- `rossiContract.ts` + `siteArchetype*.ts` + `freyaSharedStore*.ts` 注册唯一内置工作区 `rossi`（过滤散装 `breeze.*` 工作区）；
- `rossiBackend.ts` 类型化封装 `BreezeFacade` 与漫画详情映射；
- `BreezeSchemeRenderer.tsx` 薄 TSX 承接 `FunctionPageContract` 5 类声明式节点；
- `RossiDiscoverPage`（桌面二级可折叠源侧栏 + 插件 Tab + 页内面包屑返回栈；移动顶栏 Tab + 底部悬浮切源胶囊）；
- `RossiPluginsPage`（完全独立的插件管理/商店/配置/调试 URL/登录弹窗）；
- `RossiBookshelfPage`（收藏文件夹 / 历史 / 离线 / 云收藏 4 分段）与 `RossiUpdatesPage`（追更 + 搜索订阅更新流）。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 工作区切换器仅暴露一个 `Rossi` 总聚合入口，侧栏与移动底栏随切换同步。
- [x] #2 `App.tsx` 保持 `<= 600` 行，所有新增自有文件 `<= 1000` 行。
- [ ] #3 `RossiDiscoverPage`、`RossiPluginsPage`、`RossiBookshelfPage`、`RossiUpdatesPage`、`BreezeSchemeRenderer` 落地并通过类型检查与契约单测。
- [x] #4 真机联调至少一个真实 Breeze 插件完成浏览、收藏与进 Reader 闭环。
<!-- AC:END -->

## 2026-12-31 联调记录

切站后主区域由 Rossi 接管。此前在 GPUI 实测 Pixiv 推荐节点消失，WEBTOON 发现、详情、收藏、追更和进入 Reader 可用。本次原库实测插件启用状态、三类书架计数及末页历史。书架首次取 40 条摘要，筛选在 SQLite 执行。发现页读取原有顶部或左右来源栏设置。聚合、Reader 和契约测试合计 30 项通过。全应用类型检查另有 27 项错误，分布在轮播、详情壳、排行设置和快审页。
