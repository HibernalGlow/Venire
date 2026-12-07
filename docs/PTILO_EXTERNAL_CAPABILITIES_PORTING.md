# Ptilo 外部能力移植进度文档（Prisma × BooruFlow × Boorusama）

> **目标**：将 `vendor/Prisma`、`vendor/BooruFlow` 与 `vendor/Boorusama` 的多站点引擎、发现/补全、翻译注释、黑名单、DText、下载与诊断等核心能力，按照 [ADR-0018](./adr/0018-ptilo-rustification-and-dual-bindings.md) 与 [ADR-0020](./adr/0020-ptilo-native-source-and-rust-download-transport.md) 统一收口到 Ptilo 单一 Rust 引擎（`vendor/ptilo/rust/crates/ptilo-engine/src/external_sites/`），通过 `bridges/ptilo_bridge`（FRB）与 Gobley/UniFFI 双绑定同时供给 Venire（Flutter）与原版 Ptilo（CMP）。
>
> **最后更新**：2026-12-07

## 状态定义

| 状态 | 含义 |
| --- | --- |
| `DONE` | Rust 核心已实现并通过 `cargo test`，且已暴露 RPC 与 `ptilo_bridge` 桥接方法 |
| `RUST_DONE` | Rust 核心与 RPC/Bridge 已落地并测通，待 `module_ptilo` UI 消费接入 |
| `PARTIAL` | 已有基础实现或部分引擎覆盖，仍存在待补齐项 |
| `TODO` | 尚未开始移植 |

---

## 一、总览进度（按阶段波次）

| 波次 | 范围 | 核心交付 | 状态 |
| --- | --- | --- | --- |
| **Wave 1** | 基础 8 引擎 + 队列下载 + 诊断 + Pawchive 创作者 | Danbooru/AIBooru、Moebooru、Gelbooru/Safebooru/Rule34/Realbooru、e621/e926、Wallhaven、Anime-Pictures、Pawchive、CreatorArchive；SQLite Range 断点续传队列；站点连通诊断与 6 引擎账号验证；`pool.collect` | `DONE` |
| **Wave 2（本轮）** | Boorusama 5 大扩展引擎 + 发现/补全/注释/评论/关联 + 黑名单/DText/云盘提取 | Zerochan、Sankaku、Philomena、Szurubooru、Hydrus + TBIB；`booru.capabilities`、`booru.autocomplete`、`booru.popular`、`booru.post_notes`、`booru.related_posts`、全引擎 `booru.post_comments`、`booru.blacklist_eval`、`booru.parse_dtext`、`booru.extract_cloud_links` | `RUST_DONE` |
| **Wave 3** | `module_ptilo` UI 消费接线 + 多源 Fan-Out 聚合 + 漫画/小说源 | 在 `module_ptilo` 详情页接入翻译注释浮层（Notes Overlay）、DText 渲染、相似/关联作品、云盘外链卡片；在搜索页接入 Rust `booru.autocomplete` / `booru.popular` / `booru.blacklist_eval`；移植 Prisma Fan-Out 并发搜索与 FNV-1a 确定性交错 | `TODO` |
| **Wave 4** | 高级图站与自托管增强 + 批量下载编排 + 过盾 | Shimmie2、Eshuushuu、Nozomi、Hybooru、Are.na、Rule34.us/Paheal HTML 解析；Boorusama 批量下载编排（Bulk Download + 模板命名）对接 ADR-0020 `DownloadTransport`；BooruFlow 网页过盾（WebView Challenge）与 Cookie 同步；Artist Commentary & Wiki 页 | `TODO` |

---

## 二、来源一：`vendor/Prisma` 能力移植清单

| 能力模块 | Prisma 源码参考 | Ptilo Rust 落点 | RPC / Bridge 方法 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- |
| Danbooru / Moebooru / Gelbooru / Safebooru / Rule34 / Realbooru / TBIB | `lib/sources/booru/*.dart` | `external_sites/booruflow_adapters.rs`, `mod.rs` | `booru.search`, `booru.post_detail` | `DONE` | 本轮已补充 TBIB 支持；Rule34.us/Paheal HTML 抓取归入 Wave 4 |
| e621 / e926（含 Basic Auth 与嵌套标签） | `lib/sources/booru/e621_provider.dart` | `external_sites/booruflow_adapters.rs` | `booru.search`, `booru.post_detail` | `DONE` | 已支持 rating 过滤与 `order:favcount` |
| Wallhaven | `lib/sources/booru/wallhaven_provider.dart` | `external_sites/booruflow_adapters.rs` | `booru.search`, `booru.post_detail`, `booru.popular` | `DONE` | 融合 BooruFlow seed cursor 与 purity bits |
| Pawchive / CreatorArchive（作品、评论、创作者列表/作品/标签/外链/公告、健康检查） | `lib/sources/artist/pawchive_provider.dart` | `external_sites/pawchive.rs` | `pawchive.*`, `booru.post_comments` | `DONE` | 已在 Wave 1 完整移植 |
| Danbooru 风格翻译注释（`PostNote`） | `lib/core/models/post_note.dart` | `external_sites/capabilities_and_discovery.rs` | `booru.post_notes` / `fetchExternalPostNotesRust` | `RUST_DONE` | 支持 Danbooru / Moebooru / e621，含纯文本清洗；待 UI 浮层接线 |
| 全引擎评论拉取（`CommentProvider`） | `lib/sources/interfaces/content_provider.dart` | `external_sites/capabilities_and_discovery.rs` | `booru.post_comments` / `fetchExternalPostCommentsRust` | `RUST_DONE` | 已从仅 Pawchive 扩展至 Danbooru / Moebooru / e621 / Philomena |
| 智能黑名单匹配（`SmartBlacklistMatcher`） | `lib/core/utils/smart_blacklist.dart` | `external_sites/blacklist_and_dtext.rs` | `booru.blacklist_eval` / `evaluateExternalBlacklistRust` | `RUST_DONE` | 融合 Boorusama 多行 AND/NOT/OR 与 Prisma 元标签语法 |
| 云盘外链与提取码识别（`CloudLinkExtractor`） | `lib/core/utils/cloud_link_extractor.dart` | `external_sites/blacklist_and_dtext.rs` | `booru.extract_cloud_links` / `extractCloudLinksRust` | `RUST_DONE` | 覆盖 Google Drive / MEGA / Dropbox / Pixeldrain / Catbox / MediaFire / GoFile / TeraBox / 直链视频 |
| 多源 Fan-Out 并发搜索 + FNV-1a 确定性交错 + 软重试 | `lib/sources/provider_manager.dart` | 待建 `external_sites/fanout.rs` | `booru.fanout_search` | `TODO` | Wave 3 推进（替代当前 Dart 侧串行/简单合并） |
| 相似作品推荐（`similarTagsFor` + `parent:`） | `lib/core/utils/smart_blacklist.dart` | `external_sites/capabilities_and_discovery.rs` | `booru.related_posts` / `fetchExternalRelatedPostsRust` | `RUST_DONE` | 优先 parent/children，空结果自动回退热门标签检索 |
| Are.na / Fapello / HTML 抓取源（Rule34.us / Paheal） | `lib/sources/booru/{arena,fapello,rule34_us,rule34_paheal}_provider.dart` | 待评估 | — | `TODO` | Wave 4 按需移植 |
| 漫画/轻小说目录源（MangaDex / MangaLib / RanobeLib） | `lib/sources/manga/*.dart` | 待评估（对齐 ADR-0020 虚拟书与 ADR-0024 Fushi） | — | `TODO` | Wave 3/4 统一归入虚拟书源契约 |

---

## 三、来源二：`vendor/BooruFlow` 能力移植清单

| 能力模块 | BooruFlow 源码参考 | Ptilo Rust 落点 | RPC / Bridge 方法 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- |
| 8 站点核心适配器（Yande.re / Konachan.net / Konachan.com / Danbooru / AIBooru / Gelbooru / Wallhaven / Anime-Pictures） | `rust/src/booru/adapters/*.rs` | `external_sites/booruflow_adapters.rs` | `booru.search`, `booru.post_detail` | `DONE` | 完整保留 Wallhaven seed cursor 与 Anime-Pictures md5 缩略/下载路径规则 |
| 站点能力矩阵（排序、分级、补全最小字数、热门范围） | `rust/src/booru/capabilities.rs` | `external_sites/capabilities_and_discovery.rs` | `booru.capabilities` / `getExternalSiteCapabilitiesRust` | `RUST_DONE` | 覆盖全部 13 个 `ExternalSiteEngine` |
| 标签自动补全（`autocomplete`） | `rust/src/booru/adapters/*.rs` | `external_sites/capabilities_and_discovery.rs` | `booru.autocomplete` / `autocompleteExternalTagsRust` | `RUST_DONE` | 覆盖 Danbooru / Moebooru / Gelbooru / e621 / Anime-Pictures / Sankaku / Philomena / Szurubooru |
| 热门/发现流（`discovery.rs`：日/周/月/历史日期榜单） | `rust/src/booru/discovery.rs` | `external_sites/capabilities_and_discovery.rs` | `booru.popular` / `fetchExternalPopularPostsRust` | `RUST_DONE` | 支持 Danbooru explore、Moebooru popular_by_*、Wallhaven toplist 等 |
| 关联帖子（`related_posts`） | `rust/src/booru/adapter.rs` | `external_sites/capabilities_and_discovery.rs` | `booru.related_posts` / `fetchExternalRelatedPostsRust` | `RUST_DONE` | 已实现 parent 查询与标签回退 |
| 站点连通性诊断与 6 引擎账号验证 | `rust/src/booru/auth/` & `network/` | `booru_download_and_diag.rs` | `booru.diagnose_site`, `booru.verify_account` | `DONE` | Wave 1 已落地 |
| 持久化下载队列与 HTTP Range `.part` 断点续传 | `rust/src/booru/media/` | `booru_download_and_diag.rs` | `booru_download.*` | `DONE` | Wave 1 已落地 |
| 网页过盾（Cloudflare / WAF WebView Challenge） | `rust/src/booru/web_challenge/`, `windows_webview.rs` | 待接入适配层 + Rust Cookie 同步 | — | `TODO` | Wave 4 结合桌面/移动 WebView 适配层实现 |
| 规范 Web 链接构造器（帖子/标签/画师原站链接） | `rust/src/booru/web_links.rs` | `external_sites/*.rs` | — | `PARTIAL` | 帖子原站链接已覆盖，待统一抽离标签/画师原站链接生成 |

---

## 四、来源三：`vendor/Boorusama` 能力移植清单

| 能力模块 | Boorusama 源码参考 | Ptilo Rust 落点 | RPC / Bridge 方法 | 状态 | 备注 |
| --- | --- | --- | --- | --- | --- |
| Zerochan 引擎（JSON 搜索 / 详情 / 热门） | `packages/booru_clients/lib/src/zerochan` | `external_sites/boorusama_adapters.rs` | `booru.search`, `booru.post_detail`, `booru.popular` | `RUST_DONE` | 本轮新增 |
| Sankaku REST v2 引擎（搜索 / 详情 / 补全 / Bearer 鉴权） | `packages/booru_clients/lib/src/sankaku` | `external_sites/boorusama_adapters.rs`, `capabilities_and_discovery.rs` | `booru.search`, `booru.post_detail`, `booru.autocomplete` | `RUST_DONE` | 本轮新增 |
| Philomena 引擎（Derpibooru / Furbooru 等搜索 / 详情 / 评论 / 补全） | `packages/booru_clients/lib/src/philomena` | `external_sites/boorusama_adapters.rs`, `capabilities_and_discovery.rs` | `booru.search`, `booru.post_detail`, `booru.post_comments`, `booru.autocomplete` | `RUST_DONE` | 本轮新增 |
| Szurubooru 自托管引擎（Token Auth / 搜索 / 详情 / 补全） | `packages/booru_clients/lib/src/szurubooru` | `external_sites/boorusama_adapters.rs`, `capabilities_and_discovery.rs` | `booru.search`, `booru.post_detail`, `booru.autocomplete` | `RUST_DONE` | 本轮新增 |
| Hydrus Network 本地自托管引擎（Client API Access Key / 搜索 + 元数据批量拉取） | `packages/booru_clients/lib/src/hydrus` | `external_sites/boorusama_adapters.rs` | `booru.search`, `booru.post_detail` | `RUST_DONE` | 本轮新增，自动注入 `Hydrus-Client-API-Access-Key` 媒体头 |
| 完整多行黑名单语法（AND / `-NOT` / `~OR` / 通配符 / 元标签范围） | `lib/core/blacklists/` | `external_sites/blacklist_and_dtext.rs` | `booru.blacklist_eval` / `evaluateExternalBlacklistRust` | `RUST_DONE` | 本轮新增 |
| DText 标记语言解析器（Wiki / 标签搜索 / 引用 / 标题 / 剧透 / 外链） | `lib/core/dtext/` | `external_sites/blacklist_and_dtext.rs` | `booru.parse_dtext` / `parseDtextRust` | `RUST_DONE` | 本轮新增，供注释、评论与画师说明复用 |
| 其余长尾引擎（Shimmie2 / Eshuushuu / Nozomi / Hybooru） | `packages/booru_clients/lib/src/{shimmie2,eshuushuu,nozomi,hybooru}` | 待建 | — | `TODO` | Wave 4 按需补齐 |
| 画师说明与 Wiki 词条（Artist Commentary / Wiki Pages） | `lib/boorus/danbooru/{artist_commentaries,wikis}` | 待建 | `booru.artist_commentary`, `booru.wiki` | `TODO` | Wave 3/4 推进 |
| 批量下载任务编排与文件名模板（Bulk Downloads） | `lib/core/bulk_downloads/` | 对齐 ADR-0020 `DownloadTransport` + `export_projector` | — | `TODO` | Wave 4 复用现有 Rust 下载内核，不重复造队列 |

---

## 五、验证门禁记录

- **Wave 2 验证命令**：
  - Rust 核心：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test -p ptilo-engine external_sites`
  - Flutter 桥接：`cd bridges/ptilo_bridge && dart analyze lib/src/ptilo_core_client_external_sites_ext.dart`
- **架构红线自检**：
  - 新增业务能力 100% 落在 `vendor/ptilo/rust/crates/ptilo-engine/src/external_sites/`（`venire` 分支），零 Dart/Kotlin 平行业务逻辑。
  - 所有新建与修改文件均 `< 1000` 行，单文件职责清晰。
