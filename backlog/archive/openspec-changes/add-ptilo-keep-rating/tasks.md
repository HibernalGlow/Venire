# Tasks: Ptilo 留存评分系统

- [x] 1. OpenSpec 变更立项与 `openspec/ids.yaml` 稳定 ID 登记
- [x] 2. 新增 `venire_rating_bar.dart`、`venire_reaction_wheel_rating_dock.dart`、`venire_reaction_pill_strip.dart`，扩展 `venire_reaction_wheel_models.dart` 与 `venire_reaction_wheel.dart` 并导出
- [x] 3. 新增 Rust `reaction_rating_repo.rs` 与 `reactions/rating.rs`，更新 `reaction_repo.rs`、`keep_unification.rs`、`mod.rs`、`local_store.rs`
- [x] 4. 更新 `collection_filter_reactions.rs`、`collection_filter.rs`（评分筛选与排序，未评恒在末位）与 `sync_backup_domains/emoji_reactions.rs`（LWW 合并与 ZIP 备份）
- [x] 5. 更新 Dart 桥接模型、`ptilo_core_client_reactions_ext.dart`、新建 `ptilo_loopback_reaction_ratings.dart` 与更新 `ptilo_loopback_collection_filter.dart`
- [x] 6. 更新 `vendor/ptilo/flutter` i18n 并运行 `dart run slang`
- [x] 7. 实现 `ptilo_reaction_store_rating.dart`、`ptilo_reaction_rating_widgets.dart`，并接入轮盘、卡片右上角 `Cookie12` 章、详情页/画师页评分章浮层、完整选择器横向评分条、留存仓排序与统一筛选/动态视图
- [x] 8. 评分相关回归通过。存储 5 项、引擎 16 项、桥接和路由 13 项（含新编译的 FRB 与临时 SQLite）、设计系统 19 项、Ptilo 24 项。
- [x] 9. 拆分 `ptilo_reaction_scope.dart` 和 `collection_filter/tests.rs`。评分变更通过严格校验，主规格普通校验 13/13。
- [ ] 10. 归档前处理既有超长 i18n 资源和生成文件。检查窄卡与清分槽触控尺寸、实机截图和远端同步。

## 验证范围

扩大运行到 library-reactions 全目录、详情评价与自定义表情时，通过 63 项、跳过 1 项、失败 20 项。失败集中在 bookmark_similarity、library_controls、library_mirror 与 local_ranking_toolbar，涉及 TranslationProvider、页面控件与布局断言。全仓严格规格校验另有 ptilo-reader-auto-save 的 Purpose 长度告警。未更改迁移账本。
