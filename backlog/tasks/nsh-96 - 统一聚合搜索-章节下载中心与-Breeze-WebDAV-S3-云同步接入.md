---
id: NSH-96
title: '[搜索/下载/同步] 统一聚合搜索、章节下载中心与 Breeze WebDAV/S3 云同步接入'
status: In Progress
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
  - at: '2026-12-31T07:20:00Z'
    status: In Progress
    note: 已完成首轮运行验证，继续核对共享数据与跨端行为。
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
- [x] #2 `PtiloSettingsPage` 接入 WebDAV/S3 云同步配置与连通性测试，不含 `breeze-server` 入口。
- [x] #3 章节下载任务进入 `SharedDownloadSiteRegistry` 统一队列。
- [ ] #4 真实 WebDAV/S3 同步互通及多插件并发聚合搜索实机验证通过。
<!-- AC:END -->

## 2026-12-31 联调记录

本地模拟 WebDAV 和 S3 均通过连接、上传和另一空库下载。测试 QJS 插件已验证下载、原生目录及书架关联、章节读取和进度写回。真实账号未发起云同步。单源 WEBTOON 检索曾返回 20 项，第二插件下载受阻，多源实机验收待补。
