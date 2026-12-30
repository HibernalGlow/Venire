# Handoff: `[V29-R234-NEON-NSH47]` NSH-47 Prisma 外部站点业务收敛至 Rust Core 与 `nshm`

- **From**: `neon` (`V29-R234-NEON-NSH47`)
- **To**: `coordinator`
- **Task**: `NSH-47` (`backlog/tasks/nsh-47 - Prisma-外部站点业务收敛至-Ptilo-Rust-逐步退役-module_prisma-Dart-运行时.md`)
- **Status**: `IN_PROGRESS`（主仓 Rust core + `nshm` + NSH 契约收口 + Flutter 薄适配边界标注已全部完成并实测通过；`vendor/ptilo` 侧 2 项遗留阻塞受“不改 `vendor/`”红线未动，因此不宣称 `VERIFIED`）
- **Date**: `2026-12-31 08:20`
- **UI Parity Note**: `NSH-47` 为纯 Rust 领域下沉 + `nshm` 绑定 + 跨源契约收口任务，无 UI 布局或视觉改动，不涉及 `compare_parity.py` 四联图截图（N/A）。

## 1. 9 个 Dart 运行时文件收敛映射与缺口闭环表

| # | `flutter/modules/module_prisma/lib/src/` 文件 | 收敛目标（Rust / `nshm`） | 本轮状态 | 备注 / 剩余阻塞 |
|---|---|---|---|---|
| 1 | `pawchive_models.dart` | `core/venire_source_core/src/prisma/mod.rs` + `PtiloPrismaFacade.{normalize_source_key, canonical_artwork_id}` | 已收敛 | 规范化 `Yande.re`→`yandere`、媒体分类、缩略图路径规范化、时间戳解析 |
| 2 | `prisma_query_dialect.dart` | `core/venire_source_core/src/prisma/dialect.rs` + `PtiloPrismaFacade.translate_query` | 已收敛 | 7 大方言翻译 + SFW 保护 + `min_score`/`hide_ai` + `api_key=***` 日志脱敏 |
| 3 | `prisma_site_catalog.dart` | `core/venire_source_core/src/prisma/mod.rs::default_site_catalog` + `PtiloPrismaFacade.site_catalog` | 部分收敛（10/13） | 10 个图站/创作者归档站由 Rust 引擎承接；`mangadex`/`mangalib`/`ranobelib` 待路由决策 |
| 4 | `pawchive_post_mapper.dart` | `core/venire_source_core/src/prisma/creators_cache.rs::map_pawchive_post_json` + `PtiloPrismaFacade.map_pawchive_post` | 已收敛 | 支持创作者缓存回退、媒体分类与云盘外链挂载 |
| 5 | `prisma_cloud_link_extractor.dart` | `core/venire_source_core/src/prisma/cloud_links.rs` + `PtiloPrismaFacade.{extract_cloud_links, clean_commentary}` | 已收敛 | 补齐 R80 缺口：`bunkr.` 支持、`<a href="...">锚文本</a>` 标题提取、密码提取与直链转换 |
| 6 | `prisma_http_transport.dart` | `vendor/ptilo` `ptilo-engine::external_sites`（经 `PtiloPrismaFacade.{booru_search, booru_popular, booru_fanout_search}` 校验转发） | 已委托 Rust | NSH 侧零 HTTP 重试逻辑 |
| 7 | `pawchive_account_service.dart` | `vendor/ptilo` 账号 RPC + `core/venire_source_core/src/prisma/creators_cache.rs::audit_credentials_security` + `PtiloPrismaFacade.audit_credentials` | 审计器已落地 / `vendor` 待迁 | Rust 侧强制拦截密码落盘与明文 KV Cookie；待在 `vendor/ptilo` 迁移 `bulk_and_challenge.rs:14,840` 的 `__booru_session__:` KV 存储 |
| 8 | `pawchive_creators_disk_cache.dart` | `core/venire_source_core/src/prisma/creators_cache.rs` + `PtiloPrismaFacade.{creators_cache_write, creators_cache_read, sort_pawchive_creators}` | 已收敛 | 补齐 R80 0% 缺口：临时文件+原子重命名、TTL 校验、6 种创作者排序模式 |
| 9 | `prisma_site_adapter.dart` | `core/venire_source_core/src/prisma/dialect.rs::filter_and_sort_posts` + `PtiloPrismaFacade.filter_posts` + NSH 跨源契约修复 | 已收敛 | 消除 UI 侧 `seedWorks` 过滤；修复 `ptiloBackendCodec.ts`/`ptiloBackend.ts`/`ptilo_bridge_client.ts` 契约漂移 |

## 2. Flutter 侧保留的薄适配边界

- 已在 `flutter/modules/module_prisma/lib/module_prisma.dart` 添加非破坏性文档边界声明，保留全部 10 个既有 `export` 供旧版 Flutter 入口编译兼容：
  - 主仓唯一引用：`flutter/apps/unified/lib/main.dart:10,60`（`PrismaSourceRegistrar.registerAll()`）及 `flutter/apps/unified/pubspec.yaml:28`。
  - 子模块引用（只读核对，未改动）：`vendor/ptilo/flutter/lib/main.dart:10,41`、`vendor/ptilo/flutter/lib/features/search/ptilo_search_pawchive_catalog.dart`。
- 待旧版 Flutter 彻底切换至 `ptilo-engine` / `venire_source_core` FFI 后，可按独立提交退役 `lib/src/` 下 9 个 Dart 运行时实现，仅保留壳层注册器。

## 3. 本轮变更文件清单（零改动 `vendor/` 与共享热点文件）

### 新增文件
- `core/venire_source_core/src/prisma/mod.rs`
- `core/venire_source_core/src/prisma/dialect.rs`
- `core/venire_source_core/src/prisma/cloud_links.rs`
- `core/venire_source_core/src/prisma/creators_cache.rs`
- `core/venire_source_core/tests/nsh47_prisma_core.rs`
- `nsh/workbench/ext/venire-ptilo-native/src/prisma_facade.rs`
- `nsh/workbench/Nsh47PrismaFacade.test.tsx`
- `nsh/migration/handoffs/20261231-0820_neon-to-coordinator_v29-r234-neon-nsh47.md`

### 修改文件
- `core/venire_source_core/src/lib.rs`（导出 `pub mod prisma;`）
- `nsh/workbench/ext/venire-ptilo-native/Cargo.toml`（新增 `serde_json`、`venire_source_core` 依赖）
- `nsh/workbench/ext/venire-ptilo-native/src/lib.rs`（注册 `PtiloPrismaFacade`）
- `nsh/workbench/ext/venire-ptilo-native/src/facades.rs`（`dispatch_facade_async` 可见性调整为 `pub(crate)`）
- `nsh/workbench/src/ptiloBackendCodec.ts`（扩展 `RawBooruPost`，导出规范辅助函数，修复 `mapBooruPost` 漂移并移除 `Math.random()`）
- `nsh/workbench/src/ptiloBackend.ts`（`searchWorks` 中 `booru.popular` 补齐 `range: "day"`，`booru.search` 传数组 `tags`）
- `nsh/packages/site-shell/src/ptilo_bridge_client.ts`（`runBooruFanoutSearch` 同步透传 `sources` 与 `tags`）
- `flutter/modules/module_prisma/lib/module_prisma.dart`（标注薄适配兼容边界）
- `backlog/tasks/nsh-47 - Prisma-外部站点业务收敛至-Ptilo-Rust-逐步退役-module_prisma-Dart-运行时.md`

## 4. 实测验证记录（Zeron MCP on `glow-air`）

| 命令 | 退出码 | 结果摘要 |
|---|---|---|
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 695)`, `IPC: listening on 127.0.0.1:27654` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_source_core/Cargo.toml` | `0` | 4 unit + 5 integration = **9 passed, 0 failed** |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path /Users/glow/Base/Code/Freya/Venire/nsh/workbench/ext/venire-ptilo-native/Cargo.toml` | `0` | **13 passed, 0 failed**（含 `prisma_facade` 2 项单测与 live `loads_original_rust_backend_and_pings`） |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline search/booruCrossSourceContract.test.ts` | `0` | **1 passed, 0 failed** (195ms) |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline Nsh47PrismaFacade.test.tsx` | `0` | **6 passed, 0 failed** (536ms；说明：`--target macos` 模式下 `nsh` 明确禁止测试文件直接调用宿主 `nshm` 原生模块，宿主模式 `--offline` 完成端到端 `nshm` + live `source.capabilities` 验证) |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline PtiloNshmFacade.test.tsx` | `0` | **5 passed, 0 failed** (394ms，既有 `nshm` 门面无回归) |

## 5. 后续交接给 `coordinator` / `vendor/ptilo` 维护者的剩余步骤

1. **`vendor/ptilo` AC #3 安全存储迁移**：在 `vendor/ptilo` 的 `venire` 分支将 `external_sites/bulk_and_challenge.rs:14,840` 的 `__booru_session__:` 从 `ptilo_settings_kv` 迁移至系统安全存储 / 加密凭据库，关闭 AC #3。
2. **3 个非图站路由决策**：确认 `mangadex`、`mangalib`、`ranobelib` 是否路由至 `venire_novel_core` / `rossi` 漫画源，并在确认后更新 `default_site_catalog()` 中的 `rust_engine_backed` 标记。
3. **旧版 Flutter 退役前确认**：待上述 2 项完成后再将 `NSH-47` 标记为 `VERIFIED`。
