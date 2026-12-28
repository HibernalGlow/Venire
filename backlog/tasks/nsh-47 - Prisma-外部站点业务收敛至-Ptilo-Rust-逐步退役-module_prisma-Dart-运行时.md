---
id: NSH-47
title: Prisma / 外部站点业务收敛至 Ptilo Rust（逐步退役 module_prisma Dart 运行时）
status: To Do
assignee: []
created_date: '2026-12-28 18:04'
updated_date: '2026-12-28 18:04'
labels:
  - rust-first
  - prisma
  - ptilo-rust
  - adr-0032
  - flutter-compat
  - p1
dependencies: []
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
落实 ADR-0032，不再把 `flutter/modules/module_prisma` 当成需要用 TSX 完整重写的业务模块，而是逐项将以下 Dart 业务运行时收敛到 Ptilo Rust（`vendor/ptilo/rust` / 对应适配层）：

- `pawchive_models.dart`（域名、URL、媒体类型）
- `prisma_query_dialect.dart`（Danbooru、Gelbooru 等查询方言）
- `prisma_site_catalog.dart`（站点目录与能力描述）
- `pawchive_post_mapper.dart`（API JSON 转作品模型）
- `prisma_cloud_link_extractor.dart`（云盘链接提取）
- `prisma_http_transport.dart`（HTTP 请求、重试、连接池）
- `pawchive_account_service.dart`（登录、验证、账号操作）
- `pawchive_creators_disk_cache.dart`（创作者缓存、文件读写）
- `prisma_site_adapter.dart`（站点搜索与过滤，消除基于 `seedWorks` 的 UI 侧过滤）

### 安全与兼容约束
- Cookie 通过安全存储管理；密码仅在单次 RPC 中传入 Rust，不得写入普通设置或日志。
- **保留老版 Flutter 兼容**：逐项替换并保留旧 Dart 实现对照，完成 Rust 单测、绑定测试与运行验证前不得贸然删除旧代码。
- **独立提交**：按站点/能力域拆分为独立内聚提交。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 完成上述 9 个 Dart 运行时文件到 Ptilo Rust 能力/RPC 的逐项映射与缺口清单。
- [ ] #2 NSH 侧（Pawchive 账号 UI、创作者页、站点搜索 UI、作品详情 UI）仅调用 Rust 接口，不再包含 `seedWorks` 过滤或 HTTP 重试/缓存文件逻辑。
- [ ] #3 密码零落盘/零日志、Cookie 安全存储规则核查通过。
- [ ] #4 旧版 Flutter 引用在迁移期间保持可编译运行（通过兼容适配器或分阶段切换）。
<!-- AC:END -->
