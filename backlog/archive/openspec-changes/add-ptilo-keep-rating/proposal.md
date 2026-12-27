# Proposal: Ptilo 留存评分系统（Yoin 纵向评分柱 + 轮盘侧挂 + 全栈闭环）

## Why

1. Ptilo 现有本地留存与 Emoji 评价（`add-ptilo-emoji-reactions`）能够快速表达定性情绪/分类，但缺少**连续定量打分**能力，用户无法在浏览或整理留存时用 0.0–10.0 的精细刻度区分心仪作品与画师的优先级。
2. 仓库内 Yoin 设计参考（`ref/Yoin/harmony/lib/nowplaying/rating_and_heart.dart` 与 `RatingBar.kt`）已验证了极具触感的纵向胶囊评分柱：自下而上弹簧填充、等宽数字沿填充边界双色切割、拖入底部 `Cookie9Sided` 清空槽一键清分。
3. 现有径向轮盘（`VenireReactionWheel`）的内环、可选外环与快捷弧已占满极坐标扇区，直接把评分塞入扇区会破坏肌肉记忆。将纵向评分柱侧挂在轮盘旁并与边缘自适应布局联合夹紧，可在保留既有 Emoji 轮盘手感的同时实现零打断的一笔打分。

## What Changes

- **FEATURE / VISUAL · 公共评分原语与轮盘侧挂纵向柱（`flutter/packages/venire_design_system/`）**：
  - 新增 `venire_rating_bar.dart`：提供 `VenireVerticalRatingColumn`、`VenireHorizontalRatingBar`、`VenireRatingClearBadge`（`Cookie9Sided` 清空警示态）与 `VenireScoreCookieBadge`（`Cookie12Sided` 评分印章）。
  - 扩展 `venire_reaction_wheel_models.dart`：增加 `VenireReactionWheelRatingSpec` 与联合安全区布局（靠右边缘向左展开扇形时镜像至轮盘左侧）。
  - 新增 `venire_reaction_wheel_rating_dock.dart` 并拆分 `venire_reaction_pill_strip.dart`（保持单文件 ≤ 1000 行）：支持常驻态点击/滑动评分、按住拖甩一笔直达评分柱或柱底 `Cookie9Sided` 清分、无障碍菜单降级。
- **FEATURE / BEHAVIOR · Rust 评分存储、RPC 与 Keep 统一联动（`vendor/ptilo/rust/`）**：
  - 新增 `ptilo_reaction_ratings` 表（`scoreTenths: i64` 0..=100 存储，防浮点漂移，保持 `PRAGMA user_version = 14`）。
  - 新增 `reactions.rating.set` RPC，并在 `reactions.get` / `reactions.batch_get` / `reactions.undo` / `reactions.keep_vault.summary` / `keep.list` 透出评分字段。
  - 作品 + 画师双作用域统一支持；作品打分自动纳入本地留存，清分且无 Emoji 时自动退出留存并提供 5 秒撤销；移除最后一枚 Emoji 时若仍有评分则维持留存；跨站画师关联归并同步迁移评分。
- **FEATURE / INTEGRATION · 筛选、排序、动态视图与云同步**：
  - `collection_filter.rs` 与 `PtiloUnifiedFilter` 新增 `ratingScope`（`all` | `rated_only` | `unrated_only`）、评分区间（`minRating` / `maxRating`）及按评分排序（`rating` / `rating_desc` / `rating_asc`，未评作品无论升降序恒排末位）；`plain_keep_only` 排除已评分项。
  - `emoji_reactions.rs` 将 `ratings` 纳入 WebDAV 三路 LWW 合并与事务性 ZIP 备份。
- **FEATURE / VISUAL · 全端 UI 接入与 i18n（`bridges/ptilo_bridge/` + `vendor/ptilo/flutter/`）**：
  - 全部轮盘入口自动侧挂纵向评分柱。
  - 卡片右上角渲染 `Cookie12Sided` 评分章（与 Emoji 胶囊共存，窄卡自动收敛，无 Emoji 有评分时替代 `[📦]`）。
  - 详情页与画师工作区提供可点评分章，点击弹出锚定浮层调分（桌面端遵循 `bottomSheetDisallowed`）。
  - 完整选择器顶部附 `VenireHorizontalRatingBar`。
  - 留存仓增加「已评分」快捷筛选与「按评分」排序，统一筛选面板增加评分状态与区间滑块。
  - 补齐 `zh_CN` / `en_US` slang 键并重新生成 `strings*.g.dart`。

## Impact & File Boundaries

- `openspec/changes/add-ptilo-keep-rating/`、`openspec/ids.yaml`
- `flutter/packages/venire_design_system/`：`venire_rating_bar.dart`、`venire_reaction_wheel_rating_dock.dart`、`venire_reaction_pill_strip.dart`、`venire_reaction_wheel_models.dart`、`venire_reaction_wheel.dart`、`venire_design_system.dart` 及测试。
- `vendor/ptilo/rust/`：`ptilo-storage/src/reaction_rating_repo.rs`、`ptilo-storage/src/reaction_repo.rs`、`ptilo-storage/src/lib.rs`、`ptilo-engine/src/reactions/rating.rs`、`mod.rs`、`keep_unification.rs`、`local_store.rs`、`collection_filter_reactions.rs`、`collection_filter.rs`、`sync_backup_domains/emoji_reactions.rs`。
- `bridges/ptilo_bridge/`：`ptilo_reaction_models.dart`、`ptilo_core_client_reactions_ext.dart`、`ptilo_loopback_reaction_ratings.dart`、`ptilo_loopback_reactions.dart`、`ptilo_loopback_collection_filter.dart`、`ptilo_core_transport.dart`。
- `vendor/ptilo/flutter/`：`features/reactions/`（`ptilo_reaction_store.dart`、`ptilo_reaction_store_rating.dart`、`ptilo_reaction_rating_widgets.dart`、`ptilo_reaction_undo.dart`、`ptilo_card_reaction_controls.dart`、`ptilo_reaction_inline_row.dart`、`ptilo_reaction_picker_sheet.dart`、`ptilo_reaction_filter_section.dart`、`ptilo_keep_vault_header_controls.dart`）、`workspace/ptilo_unified_filter.dart`、`features/library/ptilo_keep_view.dart`、`i18n/` 与测试。
