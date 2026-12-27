# 设计说明：Ptilo 标签词典 Flutter 双主题 UI、真实上游 CLI 同步与第 3 层云同步（Phase 4）

## Context
- 继承 [ADR-0003](../../../docs/adr/0003-per-module-vendor-and-upstream-sync.md)（「先子后主」子模块开发）、[ADR-0016](../../../docs/adr/0016-library-first-flutter-ui.md)（Library-First 复用 `venire_design_system`）、[ADR-0018](../../../docs/adr/0018-ptilo-rustification-and-dual-bindings.md)（Ptilo 后端全 Rust 化与 Room v14 兼容）与 [ADR-0030](../../../docs/adr/0030-ptilo-multi-site-tag-dictionary-and-agent-bookmarks.md)（三层隔离标签词典与两阶段 Agent 收藏管理）。
- 视觉规范严格对齐根契约 [venire.DESIGN](../../../venire.DESIGN)，只执行 `READ -> FOLLOW -> VERIFY` 校验：复用 `components.dialog_shell`（`VenireDialogShell` / `showVenireDialog`）、`components.surface_card`（`VenireSurfaceCard`）、`components.settings_list`（`VenireSwitchListTile` / `VenireSettingsToggleList`）、`components.connected_button_group`（`ConnectedButtonGroup`）、`components.stage_chip`（`VenireStageStatusChip`）与 EnergyUI 光学组件（`VenireEnergyScope` / `VenireEnergyHeaderHorizon` / `VenireEnergyOverlapBadge`）。

## Decisions

### Decision 1：CLI `--input-format` 解耦与大词典流式导入优化
- `venire-cli-core` 的全局 `--format human|json|ndjson` 与子命令同名参数存在命名覆盖冲突；统一将 `dictionary import/sync` 的词典文件格式参数迁移为 `--input-format`（camelCase 键 `inputFormat`），并在 `ptilo-cli` 执行前剔除混淆的 `format` 键，确保 `ptilo --format json dictionary sync ...` 正常工作。
- Built-in preset registry（`DictionaryPresetSpec`）由 `ptilo-engine/src/dictionary_rpc.rs` 单一维护，支持按 `dictionary.presets` 下发给 CLI 与 Flutter UI；下载采用流式块落盘与多候选 URL 顺延切换（如 `ffdkj_pixiv` 优先 GitHub Raw 并备选 jsDelivr CDN，`ffdkj_danbooru` 使用 GitHub Raw 并支持用户配置的 GitHub 镜像重写）。
- 第三方 Danbooru SQLite 中的整型 `category`（`0/1/3/4/5`）在 `ptilo-dictionary/src/parsers.rs` 中规范化为语义名称（`general/artist/copyright/character/meta`）；构建阶段临时关闭暂存库日志并预编译 4 条写入语句，完成后恢复 `synchronous = NORMAL` 并执行完整性校验后再原子替换。

### Decision 2：第 3 层用户数据墓碑 LWW 云同步（`tagDictionaryUser`）
- 为保障 `ptilo_rust.db` `PRAGMA user_version = 14` 不变并坚持第 1/2/3 层物理隔离，云同步仅导出/合并 `ptilo_tag_user.db` 中用户主动编辑的 3 张表：`user_tag_overrides`、`user_tag_aliases`、`bookmark_local_tags`，通过新增 `user_sync_tombstones (table_name, record_key, deleted_at)` 记录显式删除，防止跨设备删除后被旧快照复活。
- 快照域名为 `tagDictionaryUser`，由 `SyncIncludeFlags::tag_dictionary`（设置键 `cloudSync.syncIncludeTagDictionary`，默认 `true`）控制；同时写入增量 `.delta` 清单（25 域）、待上传变更计数器（`sync_pending.rs` 按复合身份去重）与事务性 ZIP 备份（`tag_dictionary_user.json`）。
- 严禁将 `.freya/shared/dictionaries/ptilo/releases/` 公共 SQLite、`online_tag_cache`、`observed_archive_tags` 与 `ptilo_agent_ops.db` 纳入云端快照。

### Decision 3：Flutter 双主题适应与严格无硬编码规范
- 所有 Ptilo UI 落在子模块 `vendor/ptilo/flutter/lib/`，不在 `flutter/modules/module_ptilo/lib/` 复制界面；新增类型接口全部经 `bridges/ptilo_bridge` 路由至 Rust。
- 界面容器统一通过 `Theme.of(context).colorScheme`、`context.venireTokens` 与 `context.isVenireEnergyTheme`（及公共包原生自适应组件）支持 Material 3 Expressive 与 EnergyUI 双主题，不编写裸 hex 色彩常量或自定义弹框/开关。
- 所有面向用户的文案全部声明于 `zh_CN.i18n.json` 与 `en_US.i18n.json` 并由 `dart run slang` 编译生成，新增 `lib/` 文件零硬编码中文文本。

## Risks & Mitigations
- **既有设置与同步 UI 测试兼容性**：`PtiloAiTranslateLiveStage`、`PtiloSyncSettingsPane` 与 `PtiloDetailLiveHost` 均有大量现行单元测试且部分文件接近 1000 行上限；通过拆分独立组件文件（`ptilo_tag_dictionary_settings_section.dart`、`ptilo_tag_dictionary_dialogs.dart`、`ptilo_detail_dictionary_helper.dart`、`ptilo_bookmark_organize_sheet.dart`）与在既有舞台下方追加扩展区的方式实现零破坏接入。
- **公网波动风险**：单元测试与 CI 使用可控测试双工、本地 SQLite 样本与内存同步引擎，不依赖外部网络稳定性；公网真拉取单独作为独立 CLI 实测门禁报告具体下载域名、行数与耗时。
