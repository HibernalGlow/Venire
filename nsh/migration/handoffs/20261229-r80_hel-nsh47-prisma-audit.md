# V29-R80-HEL-NSH47-PRISMA-AUDIT：`NSH-47` 只读核对、`flutter/` 依赖入口与 `core/` Rust 替代度盘点

- **任务编号**：`V29-R80-HEL-NSH47-PRISMA-AUDIT`
- **关联任务卡**：`NSH-47` — `Prisma / 外部站点业务收敛至 Ptilo Rust（逐步退役 module_prisma Dart 运行时）`
  - 路径：`backlog/tasks/nsh-47 - Prisma-外部站点业务收敛至-Ptilo-Rust-逐步退役-module_prisma-Dart-运行时.md`
  - 状态：`To Do` | 优先级：`high` | 依赖：`[]`
  - 标签：`rust-first`, `prisma`, `ptilo-rust`, `adr-0032`, `flutter-compat`, `p1`
- **模式与约束**：只读核对，不改源码、不改 `vendor/`、不碰共享热点（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）、不执行 `git commit`、不写 `done_queue.jsonl`；Helium（`--neon-limited`）。
- **前序参考**：
  - `nsh/migration/handoffs/20261228-r48_nsh47-prisma-rust-mapping.md`
  - `nsh/migration/handoffs/20261228-r56_nsh47-booru-map.md`
  - `nsh/migration/handoffs/20261228-r63_nsh47-booru-cross.md`
- **核对时间**：2026-12-29
- **结论状态**：`AUDIT_COMPLETE_NOT_VERIFIED`（只读统计、差异复核与 `booruCrossSourceContract.test.ts` 复跑通过；因沙箱拦截 `~/.nsh/bin` 且 `/Volumes/BOX/rossi-target` 不存在/未挂载，未运行 `nsh test` 与 `cargo test`，`NSH-47` 保持 `To Do`）

## 1. 基线快照

| 项目 | 实测值 |
| --- | --- |
| 主仓 HEAD | `2026-12-29 23:06:24 +0800 52f03dd9 (HEAD -> feat/nsh-ui-migration) test(nsh-contracts): add R78 novel pagination and bubbles facade tests` |
| 子模块 `vendor/ptilo` HEAD | `2026-12-26 13:16:31 +0800 27bc6bf9c (HEAD -> venire, origin/venire) feat(workspace): 全屏分段、气泡与工作区导航` |
| `core/ptilo_rust` | 符号链接 `core/ptilo_rust -> ../vendor/ptilo/rust` |
| `nsh/workbench/App.tsx` | `437` 行（满足 `AGENTS.md` `<= 600` 行目标） |
| `nsh/` 中 `seedWorks` / `module_prisma` 源码残留 | **0** 处业务引用（仅 `nsh/migration/handoffs/` 文档提及） |
| `nsh/workbench/src/ptilo/` 现状 | 仍保留 `catalog.gen.ts`（45,439B）、`search.gen.ts`（759B）、`imageDetail.ts`（6,256B） |

## 2. `flutter/` 中仍依赖 `module_prisma` Dart 运行时的业务入口统计

### 2.1 主仓 `flutter/`（排除 `module_prisma` 自身）

| 类型 | 路径与行号 | 引用内容 | 迁移影响 |
| --- | --- | --- | --- |
| 运行时依赖 | `flutter/apps/unified/pubspec.yaml:28` | `module_prisma: any` | 需等启动注册与跨源能力切换完成后移除 |
| 业务入口（仅 1 处） | `flutter/apps/unified/lib/main.dart:10, 60` | `import 'package:module_prisma/module_prisma.dart';` / `PrismaSourceRegistrar.registerAll();` | 唯一仍直接激活 `module_prisma` 的主仓启动入口 |
| 仅注释/规范文档 | `flutter/modules/module_ptilo/AGENTS.md:6` | 禁止横向 import `module_prisma` | 无运行时依赖 |
| 仅注释 | `flutter/packages/venire_design_system/lib/src/ui/venire_creator_page_host.dart:51` | 说明 `module_prisma` 注册 `CreatorProfilePage` | 无运行时依赖 |
| 仅注释 | `flutter/packages/venire_source_contracts/lib/src/content_source.dart:85` | 说明 `module_prisma` 注册站点适配器 | 无运行时依赖 |

### 2.2 子模块 `vendor/ptilo/flutter/`（补充对照，不在主仓 `flutter/` 内但共同决定退役门槛）

| 类型 | 路径与行号 | 引用内容 |
| --- | --- | --- |
| 运行时依赖 | `vendor/ptilo/flutter/pubspec.yaml:52` | `module_prisma: any` |
| 业务入口 1 | `vendor/ptilo/flutter/lib/main.dart:10, 41` | `PrismaSourceRegistrar.registerAll();` |
| 业务入口 2 | `vendor/ptilo/flutter/lib/features/search/ptilo_search_pawchive_catalog.dart:4, 97, 108, 122` | `buildPrismaArtistsCatalog`、`CreatorListWorkFavorites`、`CreatorListFavorites` |
| 测试入口 | `vendor/ptilo/flutter/test/discovery-search/ptilo_search_pawchive_catalog_test.dart:3` | `import 'package:module_prisma/module_prisma.dart'` |
| 仅注释 | `vendor/ptilo/flutter/lib/workspace/ptilo_external_sources_mixin.dart:21` | 注释提及继承自 `module_prisma` |

> **关键统计**：主仓 `flutter/` 除 `module_prisma` 自身外，仅 **`flutter/apps/unified/lib/main.dart`** 1 个代码业务入口依赖 `module_prisma`（+ 1 处 `pubspec.yaml`）；连同子模块 `vendor/ptilo/flutter/` 合计 **3 个生产代码入口 + 1 个测试入口 + 2 处 `pubspec.yaml`**。

### 2.3 `flutter/modules/module_prisma` 内部存量规模（实测）

| 分组 | `.dart` 文件数 | 行数 | 说明 |
| --- | ---: | ---: | --- |
| `lib/module_prisma.dart` | 1 | 10 | 仅导出 7 个运行时文件（未导出 `pawchive_creators_disk_cache.dart` / `pawchive_post_mapper.dart`） |
| `lib/src/` 目标 9 个运行时文件 | 9 | 2,750 | 见第 3 节逐项核对 |
| `lib/src/` 其余 6 个文件 | 6 | 2,222 | `pawchive_source_adapter.dart` (673L)、`prisma_workspace_view.dart` (607L)、`pawchive_artist_bridge.dart` (534L)、`prisma_artists_entry.dart` (204L)、`prisma_creator_page_host.dart` (135L)、`pawchive_seed_fixtures.dart` (69L) |
| `lib/src/creator_ui/` | 9 | 4,060 | UI 层，后续走 NSH TSX |
| `lib/src/prisma_port/` | 33 | 4,274 | 含 `shim/` 下 23 个 `.dart` 文件；其中 `prisma_port/shim/cloud_link_extractor.dart`（370L / 11,655B）与 `lib/src/prisma_cloud_link_extractor.dart`（361L / 10,909B）直接重复 |
| `lib/i18n/` | 3（另 2 个非 dart） | 533 | 翻译生成与词条 |
| `test/` | 10 | 3,010 | 模块单测 |
| 其他（根 yaml 等） | 1（另 6 个非 dart） | 348 | 配置/说明 |
| **合计** | **71** | **16,797** | |

## 3. `core/` 与 `core/ptilo_rust`（`vendor/ptilo/rust`）已有 Rust 替代度

### 3.1 `core/` 独立 Crate（非符号链接）直接覆盖情况

`core/` 下 15 个自有 Crate 对 `pawchive` / `prisma` / 具体站点的直接实现**极薄**（大多数外部站点协议不在 `core/` 独立实现，而是经符号链接 `core/ptilo_rust -> ../vendor/ptilo/rust` 复用）：

- `core/venire_source_core`（9 `.rs`, 2,180L）：提供通用抽象（`SourceDriver`、`SourceQuery`、`SourceFeedPage`、`VirtualBookDescriptor`、`PtiloNativeSourceDriver`），**不含**具体 Prisma 站点/方言/提取器/缓存实现。
- `core/venire_state_core`（11 `.rs`, 2,459L）：含按 `source_id` 隔离的屏蔽/收藏状态机（`Gelbooru`/`Danbooru` 单测用例），不承载网络或解析。
- `core/venire_timeline_core`（4 `.rs`, 1,509L）：`calendar.rs:92` 提供通用 ISO-8601 / RFC-3339 时间戳解析（注释标注覆盖 Pixiv/Booru/Pawchive）。
- `core/freya_download_core`（9 `.rs`, 2,647L）：仅 `index_tests.rs:222, 237` 使用 `"pawchive"` 作为测试样例 source 名。
- `core/venire_cli_core`（8 `.rs`, 1,241L）：仅统一搜索抽象注释提及 Booru。

### 3.2 `core/ptilo_rust/crates/ptilo-engine/src/external_sites/`（24 `.rs` 文件）对 9 个 Dart 文件的实测替代度

| # | Dart 运行时文件（行数） | `ptilo-engine` 替代度 | 关键缺口（本轮 `git -C vendor/ptilo grep` 复核确认） |
| --- | --- | --- | --- |
| 1 | `pawchive_models.dart`（208L） | 高度覆盖 | 缺统一 `parse_date` 毫秒/秒契约；6 档创作者排序未全暴露 |
| 2 | `prisma_query_dialect.dart`（229L） | 部分覆盖 | `min_score` **0 命中**、`hide_ai` **0 命中**、`mangadex\|mangalib\|ranobelib` **0 命中**；SFW 判定需显式传 `ratings` |
| 3 | `prisma_site_catalog.dart`（607L） | 高度覆盖（缺 3 站） | 10 站已覆盖；`mangadex` / `mangalib` / `ranobelib` **0 命中** |
| 4 | `pawchive_post_mapper.dart`（436L） | 高度覆盖 | 缺 `cachedCreators` 名称回退表与多排序参数 |
| 5 | `prisma_cloud_link_extractor.dart`（361L） | 高度覆盖（有小缺口） | `bunkr` **0 命中**；未解析 `<a href>` 锚文本作为 `custom_title`；且 Dart 侧存在 361L/370L 双份重复 |
| 6 | `prisma_http_transport.dart`（242L） | 高度覆盖 | 缺对齐的 429 `Retry-After` / 5xx（除 501）指数退避统一封装 |
| 7 | `pawchive_account_service.dart`（398L） | 完全覆盖 | `account_login` 禁重定向、密码零落盘/零日志；但见第 5 节 Cookie 风险 |
| 8 | `pawchive_creators_disk_cache.dart`（148L） | **0%（完全缺口）** | `prisma_creators` 在 `vendor/ptilo/rust/crates` **0 命中**；`pawchive.creators` 目前仅见于 `service/media_and_tools.rs:1199` |
| 9 | `prisma_site_adapter.dart`（121L） | 完全覆盖 | NSH 侧已无 `seedWorks` |

## 4. 下一批无冲突迁移切片（按独立可并行边界划分）

> 所有切片均避开 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 与 `App.tsx`（保持 `<= 600` 行）。

| 切片 | 目标路径（互不重叠） | 主要内容 | 依赖/阻塞 |
| --- | --- | --- | --- |
| **S1 — NSH 跨来源字段契约收口（主仓立即可做）** | `nsh/workbench/search/searchBackend.ts`、`nsh/workbench/src/ptiloBackend.ts`、`nsh/packages/site-shell/src/ptilo_bridge_client.ts`、`nsh/packages/venire-ui/src/components/search_workspace/search_tokens.ts`、`nsh/workbench/search/booruCrossSourceContract.test.ts` | 修复 R63 已锁定的 P0/P1 漂移：合并双份 `mapBooruPost`（补齐 `authorName`/`originalUrl`/`nativeId`/`totalBookmarks`/`isR18`、`Yande.re -> yandere`、移除 `Math.random()`）、对齐 `booru.fanout_search`/`search.unified_merge`/`booru.popular` 参数、统一来源枚举（`konachan` + `all_prisma`），将契约单测从“记录漂移”翻转为“强制断言” | 无（不碰 `vendor/` 与共享热点） |
| **S2 — `core/venire_source_core` 无痛能力契约补充（主仓独立 crate）** | `core/venire_source_core/src/` | 仅补充纯 Rust 跨源元数据/筛选边界契约与单测（如 `SourceQuery` 可选结构化过滤约定、站点归一化 helper），避免把站点实现塞进通用 trait crate | 验证需挂载 `/Volumes/BOX/rossi-target` |
| **S3 — `module_prisma` 内部去重评估与 Dart 兼容适配层（主仓 `flutter/`）** | `flutter/modules/module_prisma/lib/src/prisma_cloud_link_extractor.dart` 与 `prisma_port/shim/cloud_link_extractor.dart` | 保留旧签名做薄转发或记录行为差异表，消除 361L/370L 双份维护（待 Rust `bunkr` + `<a href>` 补齐后再彻底切 Rust） | 建议与 S4 对齐后切换 |
| **S4 — `vendor/ptilo` Rust 缺口补齐（子模块独立分支 `venire`，先子后主）** | `vendor/ptilo/rust/crates/ptilo-engine/src/external_sites/{blacklist_and_dtext.rs,pawchive.rs,mod.rs,classic_booru.rs,bulk_and_challenge.rs}` | 1) 补齐 `bunkr.` 与 `<a href>` 标题提取并收敛 `pawchive.rs` 复用；2) 新增 `pawchive.creators` 磁盘快照/TTL 缓存；3) 评估 `ExternalSearchRequest` 增加 `min_score`/`hide_ai` 与默认 SFW 语义；4) `booru.session.save` 明文 Cookie 存储方案收口 | 需非沙盒 Rust 工具链 + `/Volumes/BOX/rossi-target` |
| **S5 — 退役启动注册与 3 站归属决策（收尾阶段）** | `flutter/apps/unified/lib/main.dart`、`vendor/ptilo/flutter/lib/main.dart`、`vendor/ptilo/flutter/lib/features/search/ptilo_search_pawchive_catalog.dart` | 确认 `mangadex`/`mangalib`/`ranobelib` 归属（`ptilo-engine` vs Rossi/Fushi）；验证 Rust `source.capabilities` 完整替代后再移除 `PrismaSourceRegistrar.registerAll()` 与 `pubspec.yaml` 依赖 | 依赖 S1/S4 实测通过 |

## 5. 风险清单

1. **安全风险（中-高）**：`vendor/ptilo/rust/crates/ptilo-engine/src/external_sites/bulk_and_challenge.rs:14, 840` 仍将 `__booru_session__:` 通过 `booru.session.save` 写入 `ptilo_settings_kv`（普通 SQLite KV 表），需在 S4 明确加密/钥匙串托管边界，避免敏感 Cookie 明文落盘。
2. **契约静默失败风险（高）**：`nsh/workbench/search/booruCrossSourceContract.test.ts` 本轮实测仍确认 `ptilo_bridge_client.ts` / `ptiloBackend.ts` 与 `catalog.gen.ts` 存在入参漂移（`siteIds` vs `sources`、`batches` 缺失、`booru.popular` 缺 `range`），且 `mapBooruPost` 丢失 `authorName` / `originalUrl` / `nativeId`；应优先落地 S1。
3. **跨仓依赖耦合风险（中）**：退役 `module_prisma` 不仅涉及主仓 `flutter/apps/unified/lib/main.dart`，还涉及子模块 `vendor/ptilo/flutter/` 的 2 个生产入口 + 1 个测试入口；须遵循「先子后主」，否则会出现编译断链。
4. **3 站归属未决风险（中）**：`mangadex`、`mangalib`、`ranobelib` 在 `vendor/ptilo/rust/crates` 与 `core/` 均 **0 命中**，在决策归属前不可删除 `module_prisma`。
5. **工具链与验证阻塞风险**：当前沙箱拦截 `/Users/glow/.nsh/bin`（`Operation not permitted`），且 `/Volumes/BOX/rossi-target` 不存在/未挂载，Rust 单测与 `nsh test` 均待宿主复跑。

## 6. 实测验证结果

| 检查项 | 命令 | 退出码 | 结果 / 备注 |
| --- | --- | --- | --- |
| Zeron CLI 连接状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`，`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654` |
| 主仓 / 子模块基线 | `git log -1`、`git -C vendor/ptilo log -1` | `0` | 主仓 `52f03dd9`；`vendor/ptilo` `27bc6bf9c` |
| `flutter/` 全量引用与行数统计 | 只读 Python 脚本 + `git grep` | `0` | 主仓仅 1 处业务入口（`flutter/apps/unified/lib/main.dart:60`）；`module_prisma` 共 71 `.dart` / 16,797L |
| `vendor/ptilo/flutter/` 引用统计 | `git -C vendor/ptilo grep` | `0` | 2 处生产入口 + 1 处测试 + `pubspec.yaml:52` |
| Rust 缺口复核 | `git -C vendor/ptilo grep`、`git grep -- core/` | `0` | 确认 `bunkr`/`min_score`/`hide_ai`/`prisma_creators`/`mangadex\|mangalib\|ranobelib` 仍为 0 命中；`__booru_session__:` 仍存在于 `bulk_and_challenge.rs:14, 840` |
| Booru 跨来源契约单测 | `/opt/homebrew/bin/bun test nsh/workbench/search/booruCrossSourceContract.test.ts` | `0` | **`6 pass / 0 fail`**（77 expect() calls，13.06s） |
| `~/.nsh/bin` 可访问性 | `os.listdir("/Users/glow/.nsh/bin")` | — | **沙箱拦截**：`Operation not permitted`（待宿主复跑 `nsh test`） |
| `/Volumes/BOX/rossi-target` | `os.path.exists("/Volumes/BOX/rossi-target")` | — | **不存在/未挂载**（待宿主挂载后复跑 `cargo test`） |

## 7. 待宿主复跑项

1. `cd nsh/workbench && nsh test search/searchBackend.test.ts`
2. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test -p venire_source_core`
3. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path vendor/ptilo/rust/Cargo.toml -p ptilo-engine external_sites::pawchive external_sites::blacklist_and_dtext external_sites::source_capabilities external_sites::classic_booru`
