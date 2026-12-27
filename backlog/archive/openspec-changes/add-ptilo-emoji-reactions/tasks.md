# Tasks: Ptilo Emoji Reaction 与肌肉记忆轮盘留存体系

## 1. Phase 0 (P0)：Rust 存储底座、Keep 合并、跨站画师键与 FRB 桥接

- [x] 1.1 在 `vendor/ptilo/rust/crates/ptilo-storage` 与 `ptilo-engine`（`EXTENDED_TABLES_SQL` + 新建 `src/reactions/` 模块）创建 `ptilo_reaction_emojis`、`ptilo_reactions`、`ptilo_keep_flags`、`ptilo_saved_views`、`ptilo_reaction_recent` 表并幂等初始化 12 个内置 Emoji，确认 `ptilo_rust.db` `PRAGMA user_version = 14` 不变；运行 `cd vendor/ptilo/rust && cargo test -p ptilo-storage` 验证建表与 Room v14 兼容断言通过。
- [x] 1.2 实现作品与画师双作用域 CRUD、Keep 统一语义（首次打 Emoji 自动写入留存；存量 `ptilo_keeps` / `ptilo_account_keeps` 兼容为 `explicitKeep = true`；移除最后一枚 Emoji 按 `explicitKeep` 决定退出或保留纯留存；返回 5 秒撤销凭证）及 `artist_identity` 跨站键解析/合并迁移钩子，并落地同模块 Rust 单测；运行 `cd vendor/ptilo/rust && cargo test -p ptilo-engine reactions` 验证隔离性、Keep 合并与撤销全通过。
- [x] 1.3 在 `bridges/ptilo_bridge` 新增 `ptilo_core_client_reactions_ext.dart` 类型化模型与方法、更新 `ptilo_backend_router.dart` 将 `reactions` 与 `saved_views` 纳入 `PtiloBackendRoutingConfig.singleRustFirst` 的 Rust-only 前缀清单，并补齐状态化 `LoopbackPtiloTransport` 仿真与契约单测；运行 `cd bridges/ptilo_bridge && flutter test test/ptilo_backend_router_test.dart test/ptilo_reactions_client_test.dart` 验证 Rust-only 路由与失败不回退 Kotlin。
- **Unknown / Needs Verification**: 实机真实 SQLite 迁移时存量 `ptilo_account_keeps` 多账号与默认账号（`accountId = 0`）并存场景的边界合并需在真机库样本上实测确认。

## 2. Phase 1 (P1)：公共肌肉记忆轮盘组件（含可选第二环）与卡片/详情/画师页接入

- [x] 2.1 在 `flutter/packages/venire_design_system` 实现可复用的 `VenireRadialReactionWheel` 与紧凑胶囊组件（复用 `VenireControlDialCanvas` / `pie_menu` / `computeVenireDialInwardAngles`）：支持固定方位内圈（默认 6 扇区、可配 4–8 槽）、默认关闭的可选固定方位第二环（可配 4–8 槽与越环边界触觉）、混合手势（按住拖甩松手速切 + 短按/中心松手常驻多选 + 中心 `⋯` 展开）、边缘自动向内扇形、双主题（Expressive + EnergyUI）、`venire.DESIGN` `tokens.motion.reduced_motion` 降级与无障碍导航列表降级；运行 `cd flutter/packages/venire_design_system && flutter test test/venire_reaction_wheel_test.dart test/no_hardcoded_motion_test.dart test/no_hardcoded_cjk_test.dart` 验证。
- [x] 2.2 在 `flutter/packages/venire_bento_detail/lib/src/bookmark_artist_cue_widget.dart` 扩展 `BookmarkArtistAnchor`，支持按住/拖甩触发 Emoji 轮盘并在轮盘激活期间抑制 3.2 秒画师快跳胶囊（短按 `[♥]` 100% 保留原有收藏与快跳提示）；运行 `cd flutter/packages/venire_bento_detail && flutter test` 验证点击、长按拖甩与滚动手势零冲突。
- [x] 2.3 在 `vendor/ptilo/flutter` 实现完整选择器（搜索 + 7 个 Ptilo 语义分组 + 作用域独立最近 12 项）、轮盘槽位与自动收藏开关设置项（`reactions.wheelConfig`、`reactions.autoBookmarkOnReact` 默认关闭）、`PtiloOverlayArtworkCard` 右上角胶囊接管（空态隐藏 / 纯留存 `[📦]` / 最多 3 个胶囊 + `+N`、窄卡折叠、三样式统一、零增高、桌面 hover `[＋]`）及 `PtiloSceneContextMenuRegion` 兜底入口；运行 `cd vendor/ptilo/flutter && flutter test test/ptilo_reaction_card_and_wheel_test.dart` 验证三样式、双主题与无 RenderFlex 溢出。
- [x] 2.4 在作品详情页（`ptilo_detail_bento_cards.dart`）接入常驻可换行不折叠 Reaction 行与 Keep 按钮联动，并在画师工作区（`ptilo_artist_workspace_profile.dart`）接入独立「我的评价」行并验证下方作品网格完全隔离；运行 `cd vendor/ptilo/flutter && flutter test test/ptilo_reaction_detail_and_artist_test.dart` 验证。
- **Unknown / Needs Verification**: `VenireRadialReactionWheel` 在实机高密度瀑布流小尺寸窄卡与桌面鼠标/触控板上的第二环越环手感半径阈值，需真机体验校准；新抽离组件后续如需写入 `venire.DESIGN`（`components.reaction_wheel` / `components.reaction_pill`），须在实现阶段先跑 `VERIFY` 并经用户确认。

## 3. Phase 2 (P2)：统一筛选评价维度、Emoji 留存仓、动态保存视图与批量整理

- [x] 3.1 扩展 `vendor/ptilo/rust/crates/ptilo-engine/src/collection_filter.rs` 与 `vendor/ptilo/flutter/lib/workspace/ptilo_unified_filter.dart`（及 `ptilo_unified_collection_filter_sheet.dart` / `ptilo_collection_filter_bar.dart`），新增作品/画师评价筛选维度（`any` / `all` / `exclude`、跨作用域组合及纯留存筛选）并在 `PtiloCollectionActiveFilterChips` 输出可移除胶囊；运行 `cd vendor/ptilo/rust && cargo test -p ptilo-engine collection_filter` 与 `cd vendor/ptilo/flutter && flutter test test/ptilo_reaction_filter_test.dart` 验证。
- [x] 3.2 在 `vendor/ptilo/flutter/lib/features/library/ptilo_keep_view.dart` 将留存仓升级为 Emoji 留存仓（顶部快捷 Emoji 筛选条、「仅留存 / 未贴 Emoji」分组、保存当前筛选为动态视图及侧栏/留存仓视图管理入口），确保新建/编辑/删除视图不影响任何 Reaction/Keep 数据；运行 `cd vendor/ptilo/flutter && flutter test test/ptilo_keep_reaction_vault_test.dart` 验证。
- [x] 3.3 在 `PtiloArtistSelectionBar`、库/留存仓多选操作条接入「批量评价」（追加不覆盖）与「批量移除评价」（仅展示选中并集 + 5 秒撤销），并在 `QuickReviewDialAction`（`ptilo_quick_review_control_dial.dart` / `ptilo_quick_review_page.dart`）增加 `openEmojiReaction` 动作；运行 `cd vendor/ptilo/flutter && flutter test test/ptilo_reaction_batch_and_quick_review_test.dart` 验证。
- **Unknown / Needs Verification**: 已核查 `ptilo_library_and_following_views.dart` 与 `ptilo_keep_view.dart`：`PtiloArtistWorkspace`、`PtiloKeepView` 与 `PtiloLibraryView`（书签/镜像、嵌入式 Keep、稍后再看）现通过 `buildPtiloArtworkBatchSelectionBar` + `PtiloSelectableArtworkTile` 共用同一套多选操作条组件；为保持无 `PtiloReactionScope` 场景下的旧版 Golden 像素稳定，库页多选开关按 `PtiloReactionScope.maybeOf(context) != null` 条件挂载（`ptilo_me_library_golden_test.dart` 待实机/Golden 复检）。

## 4. Phase 3 (P3)：自定义 Emoji、画师一键应用、云同步与完成门禁

- [x] 4.1 实现自定义 Emoji CRUD（Unicode 或本地图片、必填名称、设置页优先级排序与 `equivalentTag` 互通检索）及画师工作区「一键应用到该画师全部作品」（二次确认 + 5 秒可撤销），覆盖 Rust 单测与 Flutter Widget 测试；运行 `cd vendor/ptilo/rust && cargo test -p ptilo-engine reactions` 与 `cd vendor/ptilo/flutter && flutter test test/ptilo_custom_emoji_and_apply_all_test.dart` 验证。
- [x] 4.2 将 `emojiReactions` 域（`reactions`、`emojis`、`keepFlags`、`savedViews` 及显式 `deletedAt` 墓碑）接入 `sync_backup_domains`（全量三路 LWW 合并、`.delta` 增量、待上传计数、`syncIncludeEmojiReactions` 默认 `true` 开关与事务性 ZIP 备份）与 `PtiloSyncSettingsPane`；运行 `cd vendor/ptilo/rust && cargo test -p ptilo-engine sync_backup` 与 `cd vendor/ptilo/flutter && flutter test test/ptilo_sync_settings_pane_test.dart` 验证多设备墓碑防复活及 `PRAGMA user_version = 14`。
- [ ] 4.3 补齐 `vendor/ptilo/flutter/lib/i18n/{zh_CN,en_US}.i18n.json` 全部词条并执行 `cd vendor/ptilo/flutter && dart run slang`；执行自有源码 `<= 1000` 行物理行数检查、零硬编码中文检查、`openspec validate --specs --strict`、`venire.DESIGN` `VERIFY` 差异核对，以及双端真机/桌面截图并排证据留存（`docs/parity/screenshots/`）并将 `openspec/ids.yaml` 中对应条目更新为 `verified`。
- **Unknown / Needs Verification**: 真机 WebDAV 与旧版 Android Room v14 库实机联调、真截图并排对比与 `venire.DESIGN` 增量条目更新须待代码阶段完成后实测确认。

## Workflow follow-up

- 按 ADR-0003「先子后主」在 `vendor/ptilo` 的 `venire` 分支按模块粒度提交代码，回主仓分别提交公共包、桥接层与 `chore(vendor)` gitlink 更新（保持用户原有 Git 身份、无 AI 署名）。
- 所有实现任务与三层门禁（Rust 单测 + 桥接测试 + Flutter UI 与成对截图）验证通过后，先执行 `openspec sync` 同步长期规格并校验 `openspec validate --specs --strict`，再归档本变更至 `openspec/changes/archive/YYYY-MM-DD-add-ptilo-emoji-reactions/`。
