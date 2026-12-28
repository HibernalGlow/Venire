---
id: NSH-48
title: 下载、同步与 Freya 存储统一后端接入 NSH（freya_core / download / sync / source / translation / model）
status: To Do
assignee: []
created_date: '2026-12-28 18:04'
updated_date: '2026-12-28 18:04'
labels:
  - rust-first
  - freya
  - downloads
  - sync
  - flutter-compat
  - p1
dependencies:
  - NSH-44
priority: medium
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
统一将已有 Rust 基础设施能力接入 NSH，确保前端不自行拼接 Freya 路径或维护文件系统/下载队列/同步逻辑：

- `freya_core`（数据根、迁移、存储布局 — 保持 Rossi、Ptilo 各自数据归属，共享层独立）
- `freya_download_core`（下载索引、文件发布、迁移）
- `venire_source_core`（跨来源适配、虚拟书籍、下载）
- `venire_sync_core`（WebDAV 同步）
- `venire_translation_core`（翻译服务）
- `venire_model_runtime`（本地模型管理、加载/卸载；模型目录由宿主注入）

### 强约束
- 业务能力与平台能力分离：Rust 决定路径并执行文件写入，NSH 调用系统文件选择器/展示权限申请与任务进度 UI。
- **保持老版 Flutter 兼容**：不破坏既有 Freya 目录布局与 Flutter 读写协议。
- **独立提交**：按模块拆分为独立内聚提交。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 NSH 下载/同步/翻译/模型页面均通过 Rust RPC 驱动，无 TSX 侧路径拼接或文件系统直写逻辑。
- [ ] #2 Rossi 与 Ptilo 在 Freya 数据根下的数据归属隔离保持不变，共享资产与 Registry 继续留在共享层。
- [ ] #3 `venire_model_runtime` 支持宿主注入模型目录（桌面/Android 一致），并与 Flutter 共享兼容。
<!-- AC:END -->
