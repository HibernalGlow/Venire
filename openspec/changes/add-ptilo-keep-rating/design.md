# Design: Ptilo 留存评分系统

## Context

- 继承 [add-ptilo-emoji-reactions](../add-ptilo-emoji-reactions/design.md) 的双作用域统一模型、Rust-only 路由契约（`contract.backend.ptilo_reactions_rust_only`）与 `PRAGMA user_version = 14` 兼容约束。
- 视觉依据 `venire.DESIGN`（不修改任何 `locked` 路径）：
  - `tokens.entity_shapes.honorScoreSelected` → `Cookie12Sided`（`VenireEntityShape.honorScoreSelected`）
  - `tokens.entity_shapes.destructiveClear` → `Cookie9Sided`（`VenireEntityShape.destructiveClear`）
  - `tokens.motion.spring.default` / `fastEffects`（临界阻尼零过冲）与 `tokens.motion.reduced_motion`
  - `tokens.desktop_feel`（无 Ripple、禁用 BottomSheet，使用锚定浮层）
- 交互参考 `ref/Yoin/harmony/lib/nowplaying/rating_and_heart.dart` 与 `ref/Yoin/desktopApp/src/main/kotlin/com/gpo/yoin/desktop/ported/component/RatingBar.kt`。

## Decisions

### 1. 整数 tenths 存储（防浮点漂移）
- 新增表 `ptilo_reaction_ratings`（`CREATE TABLE IF NOT EXISTS`，维持 `PRAGMA user_version = 14`）：
  ```sql
  CREATE TABLE IF NOT EXISTS ptilo_reaction_ratings (
      subjectType TEXT NOT NULL,
      subjectKey TEXT NOT NULL,
      scoreTenths INTEGER NOT NULL,
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,
      deletedAt INTEGER,
      PRIMARY KEY(subjectType, subjectKey)
  );
  CREATE INDEX IF NOT EXISTS idx_ptilo_reaction_ratings_active
      ON ptilo_reaction_ratings(subjectType, deletedAt, scoreTenths DESC);
  ```
- 对外 API（JSON / Dart）以 `double?`（`0.0..=10.0`，步进 `0.1`，满分显示 `"10"`，未评为 `null`）传输；Rust/SQLite 内部统一转换为 `scoreTenths: i64`（`0..=100`），拒绝 `NaN` / `Inf`。

### 2. 轮盘 + 纵向评分柱联合安全区布局
- 纵向柱默认宽 `48dp`（窄屏可缩至 `40dp`），高 `(safe.height - 64).clamp(124, 176)`，与轮盘间距 `14dp`（窄屏可缩至 `8dp`），底部清空槽 `40dp`（间距 `8dp`）。
- 左右镜像策略：
  - 轮盘靠右边缘向左展开扇形（`nearX && dx > 0`）→ 评分柱放轮盘**左侧**。
  - 轮盘靠左边缘向右展开扇形（`nearX && dx < 0`）→ 评分柱放轮盘**右侧**。
  - 其余居中/上下贴边场景优先放右侧，若超出 `safe.right` 则镜像到左侧。
- 将 `ratingBarRect` 与 `ratingClearRect` 一并纳入 `bounds` 后再执行 `origin` 夹紧，保证整体不越出视口安全区。

### 3. 常驻 + 按住拖甩双模式状态机
- **按住拖甩（Hold-Drag）**：
  - 清空槽热区（仅在当前有分或存在草稿分且允许清分时激活）外扩 `10dp`，优先判定并触发 `HapticFeedback.mediumImpact()`、`Cookie9Sided` 警示红微胀 `1.12×`；松手清除评分。
  - 评分柱热区外侧扩 `16dp`、面向轮盘一侧仅扩 `4dp`（且扇区本体内由轮盘优先，除非指针实际落在 `ratingBarRect` 矩形内），防止滑动边缘扇区误触；每跳 `0.1` 触发 `selectionClick()`；松手提交草稿分并收起。
  - 其余命中轮盘扇区或进入常驻态。
- **常驻态（Sticky）**：
  - 评分柱切换为可交互的 `VenireVerticalRatingColumn` + `VenireRatingClearBadge`。用户拖动/点击打分或清分后立即提交并刷新预览，**保持轮盘浮层打开**以便继续勾选 Emoji；点击外部遮罩收起。
- **无障碍降级**：使用锚定菜单时顶部展示当前评分（点选打开完整选择器调分），已评时附带清除菜单项。

### 4. 双作用域与 Keep 统一规则
- 作品（`artwork`）：
  - 打分自动纳入本地留存（未留存时写 `explicitKeep = false`；已留存则保留原 `explicitKeep`）。
  - 清除评分时仅当 `!explicitKeep` 且无活跃 Emoji 才自动退出留存并返回可撤销令牌。
  - 移除最后一枚 Emoji 时若仍有评分，维持留存不退出。
  - `plain_keep_only` 严格限定为 `isKept && emojiIds.isEmpty && rating == null`。
- 画师（`artist`）：
  - 键经 `resolve_artist_subject_key` 归一（支持跨站 `identity:*`）。
  - 关联跨站身份时事务性归并 `ptilo_reaction_ratings(subjectType = 'artist')` 并写墓碑。
- 撤销：扩展 `UndoSubjectSnapshot` 增加 `#[serde(default)] previous_rating_tenths: Option<i64>`，兼容旧快照。

### 5. 排序、筛选与云同步
- 筛选维度：`ratingScope`（`all` | `rated_only` | `unrated_only`）、`minRating` / `maxRating`（`0.0..=10.0`）；区间筛选仅匹配已评分且落入闭区间的项。
- 排序维度：`rating` / `rating_desc` / `rating_asc`；无论升降序，未评分项**恒排在末尾**。
- 云同步：`emojiReactions` 域新增 `"ratings"` 子数组，以 `"{subjectType}\x1f{subjectKey}"` 为键执行三路 LWW 合并（`updatedAt` 决胜，平局尊重 `remote_preferred`）；ZIP 备份随 `emoji_reactions.json` 写入与事务性恢复，活跃作品评分恢复时补齐 Keep 行。

## Risks / Mitigations
- **单文件 ≤ 1000 行红线**：拆分 `venire_rating_bar.dart`、`venire_reaction_wheel_rating_dock.dart`、`venire_reaction_pill_strip.dart`、`ptilo_loopback_reaction_ratings.dart`、`reaction_rating_repo.rs`、`reactions/rating.rs`、`ptilo_reaction_store_rating.dart`、`ptilo_reaction_rating_widgets.dart`。
- **窄卡右上角拥挤**：扣除 `VenireScoreCookieBadge` 宽度后分配 Emoji 胶囊预算，防止 RenderFlex 溢出。
- **浮点比较误差**：Rust/SQLite 全程使用 `scoreTenths: i64`。

## 接入点与补丁清单

- Ptilo 子仓文件与函数边界见 [KEEP_RATING.md](../../../vendor/ptilo/docs/KEEP_RATING.md)。没有外部补丁。评分依赖既有留存、身份和恢复事务，在原仓储扩展和调用点接入。
- 共享 UI 沿用 proposal 列出的文件。`VenireRatingBarPainter`、`VenireVerticalRatingColumn`、`VenireHorizontalRatingBar`、`VenireScoreCookieBadge` 补足普通 Slider 缺少的跨控件拖入、清分槽和轮盘预览。`computeVenireReactionWheelLayout` 负责镜像，`VenireReactionWheelController` 负责提交，`VenireReactionWheelRatingDock` 与 `VenireReactionPillStrip` 负责展示。
- 桥接在 `bridges/ptilo_bridge/lib/src/ptilo_backend_router.dart` 的 `singleRustFirst` 显式限定 reactions 与 saved_views 只走 Rust。`PtiloCoreClientReactionsExt.setReactionRating` 和 `batchGetReactions` 适配分数，`PtiloReactionState`、`PtiloReactionMutationResult`、`PtiloKeepVaultItem`、`PtiloKeepVaultSummary` 映射响应。Loopback 测试替身经 `ptilo_core_transport.dart` 引入 `_handleReactionRatingSetLoopback`，复用评价路由与 `_invokeCollectionFilterLoopback`。
- 回归入口为 `ptilo_backend_router_test.dart`、`ptilo_reactions_client_test.dart`、`venire_rating_bar_test.dart` 和 `venire_reaction_wheel_rating_test.dart`。原生测试需要 PTILO_RUST_LIB 和指向新文件的 PTILO_RUST_DB_PATH。
