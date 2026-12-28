---
id: 20261228-r48_nsh47-prisma-rust-mapping
from: v28-new-nsh47-prisma-map-r48
to: coordinator
task: NSH-47
type: handoff
status: open
created: 2026-12-28 02:18
---

## 摘要

完成 `backlog/tasks/nsh-47`（ADR-0032）的只读盘点：逐项核对 `flutter/modules/module_prisma/lib/src/` 下 9 个 Dart 运行时文件与 `vendor/ptilo/rust/crates/ptilo-engine` 现有实现及 RPC（含 `nsh/workbench/src/ptilo/catalog.gen.ts` 契约）的映射与缺口，核查密码零落盘/零日志与 Cookie 存储安全边界，并给出兼容老版 Flutter 的分阶段迁移顺序。本轮未修改任何 `flutter/`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 或 `nsh/migration/ledger/` 共享路径，也未执行 `git commit`。

## 1. 基线与范围核对

- 任务卡：`backlog/tasks/nsh-47 - Prisma-外部站点业务收敛至-Ptilo-Rust-逐步退役-module_prisma-Dart-运行时.md`（status: `To Do`, priority: `high`, labels: `rust-first`, `prisma`, `ptilo-rust`, `adr-0032`, `flutter-compat`, `p1`, dependencies: `[]`）。
- ADR：`docs/adr/0032-prisma-external-sites-through-ptilo-rust.md`（已采纳 2026-12-16）。
- `vendor/ptilo` HEAD：`2026-12-26 13:16:31 +0800 27bc6bf9c (HEAD -> venire, origin/venire) feat(workspace): 全屏分段、气泡与工作区导航`。
- `flutter/modules/module_prisma` 最近提交：`2026-12-17 18:28:38 +0800 c699fb4f feat(prisma): 创作者作品详情接入播放器 surface`。
- NSH 侧 `seedWorks` 扫描：`nsh/workbench/src` 命中 **0** 处。
- `vendor/ptilo/rust/crates/ptilo-engine/src/external_sites/` 已覆盖 21 个引擎变体（`ExternalSiteEngine`），包含 Pawchive、CreatorArchive（Kemono/Coomer）、Danbooru、Moebooru、Gelbooru、e621 等。

## 2. 九个 Dart 运行时文件到 Ptilo Rust / RPC 逐项映射与缺口

| # | Dart 文件（行数 / 字节） | 现有 Rust 实现位置 | 对应 RPC（均已在 `catalog.gen.ts` 暴露） | 覆盖度 | 关键缺口与说明 |
|---|---|---|---|---|---|
| 1 | `pawchive_models.dart`（208 / 5,701） | `external_sites/pawchive.rs`（`pawchive_default_base`, `pawchive_thumbnail_host`, `pawchive_file_host`, `extract_extension`, `classify_file_type`, `normalize_thumbnail_path`, `thumbnail_url_for`, `file_download_url_for`, `pawchive_media_headers`） | `source.media.classify`, `pawchive.health` | 高度覆盖 | 缺失独立 `parse_date` 毫秒/秒统一数值时间戳转换的显式对齐契约；`PawchiveCreatorSortOrder` 6 档排序在 Rust `parse_and_rank_creators` 仅实现默认热度+更新时间排序，未暴露 `postsAsc` / `oldestPosts` / `nameAsc` 排序参数。 |
| 2 | `prisma_query_dialect.dart`（229 / 8,589） | `external_sites/mod.rs`（`ExternalSiteEngine::parse`）+ `booruflow_adapters.rs` / `classic_booru.rs` / `gelbooru_public.rs` / `pawchive.rs` | `source.media.translate_query`, `booru.plan_query`, `query.plan`, `booru.search` | 部分覆盖 | `danbooru_v2`、`gelbooru_v02`、`e621_json`、`moebooru_json`、`creator_archive_rest` 已有 Rust 引擎实现；**缺口**：`mangaDexV5`（MangaDex）与 `libMeApi`（MangaLib / RanobeLib）在 `vendor/ptilo/rust/crates` 中 **0 命中**，需确认是纳入 `ptilo-engine` 新增适配器还是留归 Rossi/独立阅读模块。 |
| 3 | `prisma_site_catalog.dart`（607 / 22,306） | `external_sites/source_capabilities.rs`（`source_capability_registry`, `KEMONO_SERVICES`, `COOMER_SERVICES`）+ `external_sites/mod.rs`（`default_base_url`）+ `workspace_registry.rs`（`pawchive_preset_workspace`） | `source.capabilities`, `booru.capabilities`, `booru.presets`, `workspace.list` | 高度覆盖（有 3 站缺口） | 13 个站点中的 Pawchive、Kemono、Coomer、Danbooru、Gelbooru、e621、Rule34、Realbooru、Safebooru、Yande.re 均已入 Rust；**缺口**：`mangadex`、`mangalib`、`ranobelib` 未注册到 `ExternalSiteEngine` / `source_capabilities.rs`。Dart 侧 `PrismaSourceRegistrar.registerAll()` 仍被 `vendor/ptilo/flutter/lib/main.dart:41` 与 `flutter/apps/unified/lib/main.dart:60` 调用。 |
| 4 | `pawchive_post_mapper.dart`（436 / 14,867） | `external_sites/pawchive.rs`（`extract_post_items`, `map_post_json`, `parse_comments`, `parse_and_rank_creators`） | `booru.search`, `booru.post_detail`, `booru.post_comments`, `pawchive.creators`, `pawchive.creator_posts`, `pawchive.creator_tags`, `pawchive.creator_links`, `pawchive.creator_announcements` | 高度覆盖 | 细节差异：Dart `parseCreators` 过滤仅保留 `patreon` / `fanbox`，Rust `parse_and_rank_creators` 按调用方 `service_filter` 灵活筛选；Rust 侧未支持 `cachedCreators` 名称回退表（可结合 `artist_identity` 存储补齐）；`rankCreators` 缺少多排序模式参数。 |
| 5 | `prisma_cloud_link_extractor.dart`（361 / 10,909） | `external_sites/blacklist_and_dtext.rs`（`CloudMediaLink`, `extract_archive_code`, `extract_cloud_links`, `clean_commentary_html`, `classify_cloud_link`）及 `external_sites/pawchive.rs`（`extract_cloud_links`, `clean_commentary`） | `booru.extract_cloud_links` | 高度覆盖（有小缺口） | `google_drive`、`mega`、`dropbox`、`pixeldrain`、`catbox`、`mediafire`、`gofile`、`terabox`、`generic_video` 均已在 `blacklist_and_dtext.rs` 实现且含单测。**缺口**：1) 相比 Dart 少了 **`bunkr.`** 域名识别；2) 未解析 HTML `<a href="...">label</a>` 的锚文本作为 `custom_title`；3) `pawchive.rs` 内保留了一套简化版 `extract_cloud_links` / `clean_commentary`，建议收敛复用 `blacklist_and_dtext.rs`。 |
| 6 | `prisma_http_transport.dart`（242 / 7,471） | `external_sites/site_network.rs`（`build_site_http_client`, `build_site_http_client_with_redirects`, `build_site_download_http_client`, `build_site_image_http_client`, `SiteDnsResolver`） | 内部传输层（间接服务 `booru.search` / `booru.network_benchmark` / `booru.diagnose_site` / `media.fetch_external_image`） | 高度覆盖（重试策略待补强） | Rust 已支持连接池（`pool_max_idle_per_host(12)`）、`tcp_nodelay`、DoH、Host 覆盖、SNI 绕过、按站点代理隔离与禁用重定向。**缺口**：未见与 Dart `DartIoPrismaHttpTransport` 对齐的 **429 `Retry-After` / 5xx（除 501）指数退避自动重试** 统一封装（如确认需要，应在 `site_network.rs` 补齐并加单测）。 |
| 7 | `pawchive_account_service.dart`（398 / 12,844） | `external_sites/pawchive/account.rs`（`login`, `validate`, `normalize_cookie`, `session_from_headers`, `session_carries_login_error`）+ `external_sites/pawchive/favorites.rs`（`toggle_remote_creator_favorite`, `toggle_remote_post_favorite`, `fetch_remote_favorite_creators`, `fetch`） | `pawchive.account_login`, `pawchive.account_validate`, `pawchive.import_post_favorites`, `source_follow.toggle_remote`, `source_follow.sync_remote`, `source_bookmark.sync_toggle` | 完全覆盖 | `login` 强制走官方域名且禁用重定向、`session_carries_login_error` 支持 Flask zlib 压缩 payload 解码，均有单测。**细微缺口**：Dart 的 `pushMissing` 批量推送差集已由 `source_follow.sync_remote`（`pushLocal: true`）覆盖。 |
| 8 | `pawchive_creators_disk_cache.dart`（148 / 4,949） | **无对应独立实现**（`vendor/ptilo/rust/crates` 搜索 `prisma_creators` 为 0 命中；`pawchive.creators` 目前每次直连 `/api/v1/creators`） | `pawchive.creators`（无磁盘快照参数/TTL） | **完全缺口** | 需在 `ptilo-engine` 新增 Pawchive 创作者目录磁盘快照/SQLite 缓存（原子写入 + 后台刷盘 + 可选旧版 `~/.freya/projects/prisma/cache/prisma.pawchive.creators_v1.json` 一次性迁移读取），避免 NSH/Flutter 启动时重复拉取或解析 ~30MB JSON。 |
| 9 | `prisma_site_adapter.dart`（121 / 3,629） | `external_sites/mod.rs`（`search_external_site`, `fetch_external_post_detail`）+ `capabilities_and_discovery.rs`（`autocomplete_tags`）+ `blacklist_and_dtext.rs`（`eval_blacklist_rpc`） | `booru.search`, `booru.post_detail`, `booru.autocomplete`, `booru.blacklist_eval`, `source.media.filter` | 完全覆盖（消除 `seedWorks`） | Dart `PrismaSiteAdapter` 仅做基于 `_seedWorks` 的内存过滤。NSH 侧已无 `seedWorks`；Flutter 侧需在切换时以 Rust RPC 取代内存过滤。 |

## 3. 安全约束核查（密码零落盘/零日志、Cookie 安全存储）

- **密码零落盘 / 零日志（Rust 侧已通过）**：
  - `service/media_and_tools.rs:12-38`：`pawchive.account_login` 仅将 `params.get("password")` 随单次调用传入 `pawchive::account::login`，且强制使用 `pawchive::pawchive_default_base()` 官方域名（禁止镜像域名接收密码/Cookie）。
  - `external_sites/pawchive/account.rs:104-160`：静态扫描确认无任何 `log`/`println!`/`eprintln!`/`debug!`/SQLite 写入密码语句；错误响应统一脱敏为枚举字符串（`emptyInput` / `invalidCredentials` / `sessionExpired` / `server` / `network`），不回传请求体或 `detail`。
  - 静态扫描唯一含 `password` 且含 `debug/log` 字样的两处命中分别为注释（`account.rs:101`）与单元测试函数名（`account.rs:235`）。
- **Cookie 安全存储（存在一处架构风险需重点记录）**：
  - Flutter 宿主侧 `vendor/ptilo/flutter/lib/` 已有 5 处使用 `venire_secure_store`（含 `features/settings/ptilo_pawchive_account_controller.dart`、`features/settings/ptilo_site_credential_vault.dart`），满足 ADR-0032 要求。
  - **风险/缺口**：Rust 侧 `external_sites/bulk_and_challenge.rs:640-757` 的 `booru.session.save` 将 `StoredSiteSession`（含明文 `cookie` 字段）直接写入普通 SQLite 表 `ptilo_settings_kv`（键前缀 `__booru_session__:`），`external_credentials.rs:11` 会自动合并读取该表。建议在后续实施中明确：Pawchive 等敏感会话 Cookie 仍由宿主 `venire_secure_store` 托管并仅按需通过 RPC 传入内存，或将 `__booru_session__:` 迁移到加密/钥匙串后端，避免明文落入 `ptilo_settings_kv`。
- **重定向防护**：`pawchive/account.rs` 登录与 `pawchive/favorites.rs:212` 拉取收藏均显式使用 `build_http_client_without_redirects`，避免携带 `Cookie` 的请求被 3xx 跳转到第三方域。

## 4. Flutter 兼容引用清单与分阶段迁移顺序

### 4.1 现有 `module_prisma` / `PrismaSourceRegistrar` 引用全量扫描

- `vendor/ptilo/flutter/lib/features/search/ptilo_search_pawchive_catalog.dart:4`：`import 'package:module_prisma/module_prisma.dart';`（依赖 `buildPrismaArtistsCatalog`、`CreatorListWorkFavorites`、`CreatorListFavorites`、`CreatorSummary`、`CreatorRef`）
- `vendor/ptilo/flutter/lib/main.dart:10, 41`：导入并调用 `PrismaSourceRegistrar.registerAll()`
- `vendor/ptilo/flutter/lib/workspace/ptilo_external_sources_mixin.dart:21`：注释提及继承自 `module_prisma` 的全 13+ 站点适配
- `vendor/ptilo/flutter/test/discovery-search/ptilo_search_pawchive_catalog_test.dart:3`：`import 'package:module_prisma/module_prisma.dart'`
- `flutter/apps/unified/lib/main.dart:10, 60`：导入并调用 `PrismaSourceRegistrar.registerAll()`

### 4.2 建议分阶段迁移顺序（按独立内聚提交）

1. **阶段 A — 补齐 Rust 侧纯缺口（零破坏）**
   - 在 `external_sites/blacklist_and_dtext.rs` 补齐 `bunkr.` 域名分类与 `<a href>` 标题提取，让 `pawchive.rs` 复用同一提取器。
   - 在 `external_sites/pawchive.rs` 为 `parse_and_rank_creators` 增加 `sort` 参数（支持 6 档排序），并补充 `pawchive.creators` 磁盘快照缓存（兼容迁移 `~/.freya/projects/prisma/cache/prisma.pawchive.creators_v1.json`）。
   - 在 `external_sites/site_network.rs` 评估补齐 429 `Retry-After` / 5xx 退避重试。
2. **阶段 B — 安全存储边界收口**
   - 确认并隔离 `booru.session.save` 与 `ptilo_settings_kv` 中明文 Cookie 的存储策略，确保 Pawchive 会话 Cookie 唯一持久真源在 `venire_secure_store`（NSH 对应系统钥匙串/安全存储）。
3. **阶段 C — NSH UI 侧纯 Rust RPC 接入**
   - Pawchive 账号 UI、创作者页、站点搜索 UI、作品详情 UI 仅调用 `catalog.gen.ts` 已暴露的 `pawchive.*`、`booru.*`、`source.*`、`source_follow.*`、`source_bookmark.*` RPC；禁止在 TSX 引入 `seedWorks` 过滤、HTTP 重试或缓存文件读写逻辑。
4. **阶段 D — Flutter 启动注册与引用解耦（保留旧代码对照）**
   - 验证 Rust `source.capabilities` 与 `booru.presets` 在启动时独立覆盖 10 个已迁移站点后，逐步移除 `vendor/ptilo/flutter/lib/main.dart:41` 与 `flutter/apps/unified/lib/main.dart:60` 的 `PrismaSourceRegistrar.registerAll()`；为 `ptilo_search_pawchive_catalog.dart` 与对应测试提供基于 `PtiloCoreClient` + `venire_source_contracts` 的替代适配器。
5. **阶段 E — 漫画/轻小说 3 站决策与退役门槛**
   - 对 `mangadex`、`mangalib`、`ranobelib` 明确归属（移入 `ptilo-engine` 或保持 Rossi/Fushi 独立链路）；待 Rust 单测、FRB 绑定测试与 Flutter 账号/搜索行为测试全部通过且引用扫描归零后，再移除 `pubspec.yaml` 中 `module_prisma` 依赖。

## 5. 实测与验收证据（含阻塞记录）

- OpenSpec / DESIGN 核对：已阅读 `docs/adr/0032-prisma-external-sites-through-ptilo-rust.md`、`backlog/tasks/nsh-47*.md`、`.agents/skills/flutter-to-nsh-migration/SKILL.md` 及上述 9 个 Dart 文件与对应 Rust 模块。
- 4-Panel Parity：`N/A`（本卡 `NSH-47` 为只读后端盘点/映射任务，无 UI 变更与截图对比需求；后续涉及 Pawchive 账号/创作者/搜索 UI 的迁移卡须单独采集桌面与移动端 4-Panel 对比图）。
- Motion Keyframe Filmstrip：`N/A`。
- 已执行验证命令与退出码：
  - `/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（输出：`Engine: running (pid 47117)`、`IPC: not listening on 127.0.0.1:27654`）。
  - `git -C vendor/ptilo log -1 --format="%ci %h %d %s" && git log -1 --format="%ci %h %s" -- flutter/modules/module_prisma` → `exit 0`。
  - 只读 Python 静态核对脚本（9 个 Dart 文件行数/大小、`module_prisma` 与 `PrismaSourceRegistrar` 引用扫描、`catalog.gen.ts` RPC 枚举、Rust `pawchive/` 密码日志/落盘检查）→ `exit 0`。
- **阻塞项（缺证据，不得标为 `VERIFIED`）**：
  - `cargo test --offline --manifest-path vendor/ptilo/rust/Cargo.toml -p ptilo-engine external_sites::pawchive` 在 `client:run_command` 沙盒内被阻止：
    - 无 `RUSTUP_HOME` 时尝试下载 toolchain manifest 失败（DNS 不可达）。
    - 指定 `RUSTUP_HOME=/Users/glow/.rustup` 时报 `error: could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`，且 `ls /Users/glow/.rustup/toolchains/` 返回 `Operation not permitted`。
  - Zeron CLI 当前 `IPC: not listening on 127.0.0.1:27654`，`zeron tool list` 报 `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`，无法经 Zeron IPC 代跑未沙盒化 `cargo test`。
- 剩余验证步骤（供有 Rust 工具链/Zeron IPC 权限的会话执行）：
  1. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path vendor/ptilo/rust/Cargo.toml -p ptilo-engine external_sites::pawchive`
  2. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path vendor/ptilo/rust/Cargo.toml -p ptilo-engine external_sites::blacklist_and_dtext`
  3. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path vendor/ptilo/rust/Cargo.toml -p ptilo-engine external_sites::source_capabilities`
  4. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path vendor/ptilo/rust/Cargo.toml -p ptilo-engine external_sites::site_network`

## 涉及改动文件

- `nsh/migration/handoffs/20261228-r48_nsh47-prisma-rust-mapping.md`（新建）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 调度者在具备 Zeron IPC 或未沙盒化 Rust 环境的终端补跑上述 4 组 `ptilo-engine` 单元测试并回填通过日志。
- [ ] 确认 `mangadex`、`mangalib`、`ranobelib` 三站后续归属（`ptilo-engine` 新增适配器 vs 留归 Rossi/Fushi）。
- [ ] 评审 `booru.session.save` 明文写入 `ptilo_settings_kv` 的安全策略收口方案。
- [ ] 保持 `NSH-47` 状态为未 `VERIFIED`（当前仅完成 AC #1 盘点与 AC #3 静态核查，AC #2 / #4 与 Rust 单测待推进）。
