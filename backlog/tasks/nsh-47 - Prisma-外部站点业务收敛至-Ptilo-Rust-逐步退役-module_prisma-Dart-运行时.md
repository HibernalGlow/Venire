---
id: NSH-47
title: Prisma / 外部站点业务收敛至 Ptilo Rust（逐步退役 module_prisma Dart 运行时）
status: In Progress
assignee:
  - '@neon'
created_date: '2026-12-28 18:04'
updated_date: '2026-12-31 08:20'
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
- [x] #1 完成上述 9 个 Dart 运行时文件到 Ptilo Rust 能力/RPC 的逐项映射与缺口清单。
- [ ] #2 NSH 侧（Pawchive 账号 UI、创作者页、站点搜索 UI、作品详情 UI）仅调用 Rust 接口，不再包含 `seedWorks` 过滤或 HTTP 重试/缓存文件逻辑。（`core/venire_source_core::prisma` + `PtiloPrismaFacade` (`nshm`) 与跨源契约漂移已收口并实测通过；剩余 3 个漫画/小说站 `mangadex`/`mangalib`/`ranobelib` 待路由决策与 `vendor/ptilo` 侧对接）
- [ ] #3 密码零落盘/零日志、Cookie 安全存储规则核查通过。（已在 Rust 核心落地 `audit_credentials_security` 校验器并拦截明文密码/KV Cookie；剩余阻塞为 `vendor/ptilo/rust/crates/ptilo-engine/src/external_sites/bulk_and_challenge.rs:14,840` 的 `__booru_session__:` 明文 KV 存储迁移，受本轮不改 `vendor/` 边界限制）
- [x] #4 旧版 Flutter 引用在迁移期间保持可编译运行（通过兼容适配器或分阶段切换）。（已在 `flutter/modules/module_prisma/lib/module_prisma.dart` 显式标注薄适配边界，保留全部 10 个导出零破坏）
<!-- AC:END -->

## Implementation Notes

### 2026-12-31 `[V29-R234-NEON-NSH47]`
- **Rust 核心下沉 (`core/venire_source_core/src/prisma/`)**：新增 `mod.rs`、`dialect.rs`、`cloud_links.rs`、`creators_cache.rs` 与集成测试 `tests/nsh47_prisma_core.rs`，补齐 R80 审计指出的全部主仓纯领域缺口（13 站目录、7 方言翻译 + `min_score`/`hide_ai`/`api_key=***` 脱敏、纯 Rust 过滤去重排序、`bunkr.` 与 `<a href>` 锚文本标题提取、Pawchive 帖子映射、原子写入创作者磁盘缓存 + 6 排序模式、AC #3 凭据安全审计）。
- **`nshm` 原生模块暴露 (`nsh/workbench/ext/venire-ptilo-native/src/prisma_facade.rs`)**：注册 `PtiloPrismaFacade`（16 个方法，含纯 Rust 领域方法与参数校验后的 `source.capabilities`/`booru.search`/`booru.popular`/`booru.fanout_search` 异步 RPC 封装）。
- **NSH 跨源契约漂移收口**：修复 `nsh/workbench/src/ptiloBackendCodec.ts`（`mapBooruPost` 规范 ID/字段映射、移除 `Math.random()`）、`nsh/workbench/src/ptiloBackend.ts`（`booru.popular` 补齐 `range: "day"`，`booru.search` 传数组 `tags`）与 `nsh/packages/site-shell/src/ptilo_bridge_client.ts`（`runBooruFanoutSearch` 透传 `sources`/`tags`）。
- **验证证据（Zeron MCP on `glow-air`）**：
  - `cargo test --manifest-path core/venire_source_core/Cargo.toml`: `exitCode=0`（9 passed, 0 failed）
  - `cargo test --manifest-path nsh/workbench/ext/venire-ptilo-native/Cargo.toml`: `exitCode=0`（13 passed, 0 failed）
  - `nsh test --offline Nsh47PrismaFacade.test.tsx`: `exitCode=0`（6 passed, 0 failed）
  - `nsh test --offline PtiloNshmFacade.test.tsx`: `exitCode=0`（5 passed, 0 failed）
  - `nsh test --target macos --offline search/booruCrossSourceContract.test.ts`: `exitCode=0`（1 passed, 0 failed）
- **未宣称 VERIFIED 原因**：受本轮“不改 `vendor/`”约束，`vendor/ptilo` 内 `booru.session.save` 明文 KV 存储迁移及 3 个非图站（`mangadex`/`mangalib`/`ranobelib`）路由尚未闭环；详单见 `nsh/migration/handoffs/20261231-0820_neon-to-coordinator_v29-r234-neon-nsh47.md`。
