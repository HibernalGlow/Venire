---
id: NSH-96
title: '[搜索/下载/同步] 统一聚合搜索、章节下载中心与 Breeze WebDAV/S3 云同步接入'
status: To Do
assignee: []
created_date: '2026-12-30T22:00:00Z'
labels:
  - nsh
  - rossi
  - search
  - sync
  - downloads
milestone: m-2
dependencies:
  - NSH-92
  - NSH-95
references:
  - nsh/workbench/PtiloSearchBoardView.tsx
  - nsh/workbench/pages/PtiloSettingsPage.tsx
priority: medium
ordinal: 96000
workflow_history:
  - at: '2026-12-30T22:00:00Z'
    status: To Do
    note: 严格落实决策 3（保留 WebDAV/S3 云同步，移除 breeze-server 远程服务端模式）。
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
补齐 Rossi 聚合站点的三大支撑能力：
- `RossiSearchPage`：对齐 `PtiloSearchBoardView` 视觉，支持全插件并发聚合搜索（按源横滑分组 / 合并网格双视图 + 单源错误就地重试）与单插件深度搜索（动态 `extern` 筛选、`SearchBookmark`、`SearchSubscription`、智能直达）；
- 统一网络配置透传（Proxy / SOCKS5 / DoH / TLS 校验同步给 `BreezeFacade`）；
- `PtiloSettingsPage` 增加「Rossi 插件与云同步」分区（WebDAV / S3 配置、连通性测试、立即同步，明确无 `breeze-server` 远程模式）；
- 漫画章节下载任务桥接至 `SharedDownloadSiteRegistry` 统一展示。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `RossiSearchPage` 通过类型检查与聚合/单源/屏蔽词契约测试。
- [ ] #2 `PtiloSettingsPage` 接入 WebDAV/S3 云同步配置与连通性测试，不含 `breeze-server` 入口。
- [ ] #3 章节下载任务进入 `SharedDownloadSiteRegistry` 统一队列。
- [ ] #4 真实 WebDAV/S3 同步互通及多插件并发聚合搜索实机验证通过。
<!-- AC:END -->
