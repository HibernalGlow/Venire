---
id: NSH-109
title: 'Crux 核心域：卡片角标、标签翻译、受限源与内容过滤规则下沉'
status: Done
assignee: []
created_date: '2026-12-31T10:25:00Z'
labels:
  - nsh
  - rossi
  - crux
  - rust
  - p0
milestone: m-2
dependencies:
  - NSH-108
references:
  - core/venire_state_core/src/domain/rossi_highlights.rs
  - vendor/rossi/lib/util/comic/favorite_tag_matcher.dart
  - vendor/rossi/lib/util/comic/favorite_artist_matcher.dart
  - vendor/rossi/lib/util/comic/favorite_artist_matching.dart
  - vendor/rossi/lib/util/comic/chinese_translation_matcher.dart
  - vendor/rossi/lib/util/comic/comic_card_badge_policy.dart
  - vendor/rossi/lib/plugin/source_visibility_policy.dart
  - vendor/rossi/lib/util/text/tag_text.dart
  - vendor/rossi/lib/util/text/tag_translation.dart
  - vendor/rossi/lib/page/comments/method/filter_masked_comments.dart
  - vendor/rossi/lib/page/search/method/filter_search_history.dart
priority: high
ordinal: 109000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
将 Rossi Dart 层所有零 I/O 依赖的纯匹配、角标策略、标签翻译与内容过滤规则下沉为 `venire_state_core` 中的 Crux 领域模块，由 Rust 统一产出渲染投影，NSH 仅消费投影结果进行绘制。

### 待下沉的 Dart 模块清单
1. **收藏标签/画师高亮补齐**（`favorite_tag_matcher.dart`、`favorite_artist_matcher.dart`、`favorite_artist_matching.dart`）：补齐现有 `rossi_highlights.rs` 缺失的噪声词表（`isNoise`）、独立 token 匹配（`_standaloneTokenAt`）、命名空间分类（`classifyNamespace`）与 `chipIsFavorite` 详情页标签芯片判定。
2. **汉化/语言角标识别**（`chinese_translation_matcher.dart`）：从标题与标签推断 `ChineseTranslationKind` 及命中依据标签。
3. **漫画卡片角标三道闸门策略**（`comic_card_badge_policy.dart`）：统一网格卡与横滑卡的多选模式、组件级开关、全局开关判定。
4. **受限来源三路判定口径**（`source_visibility_policy.dart`）：manifest `breeze-plugin-restricted` + 内置 UUID 名单 + 关键词兜底。
5. **通用标签归一化与双向翻译**（`tag_text.dart`、`tag_translation.dart`、`chinese_convert.dart`）：将 `etht.json` 双向查表与 OpenCC 繁简转换抽成 `venire_state_core` 共享服务，供高亮、搜索与详情页复用。
6. **评论屏蔽词与搜索历史过滤**（`filter_masked_comments.dart`、`filter_search_history.dart`、`plugin_search_history_store.dart`）：繁简无关归一化过滤与按插件搜索历史管理。

### Crux 边界设计
- **Event**：`RossiPolicyEvent`（`HydrateSettings`、`UpdateFavoriteRules`、`UpdateMaskedKeywords`、`ToggleRestrictedSources`、`RecordSearchHistory`、`FilterSearchHistory` 等）。
- **Model / ViewModel**：维护已编译的匹配索引与策略快照；对卡片列表/评论/来源列表输出轻量级 `CardBadgesProjection` / `FilteredCommentsProjection` / `VisibleSourcesProjection`。
- **Effect**：规则与搜索历史持久化走 `HostOperation`，绝不跨 FFI 传原始设置全量。
- **NSH 绘制层**：移除 TSX 侧自写过滤/角标判断，改为直接消费 Crux 投影字段绘制角标与列表。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 `FavoriteTagMatcher` / `FavoriteArtistMatcher` / `ChineseTranslationMatcher` / `ComicCardBadgePolicy` / `SourceVisibilityPolicy` / 评论与搜索历史过滤均在 `core/venire_state_core/src/domain/{rossi_highlights,rossi_policy}.rs` 实现并通过边界单元测试。
- [x] #2 已通过 `venire-state-nshm` 暴露 `VenireEvent::RossiPolicy` / `RossiPolicyView` 及 `StateFacade::rossi_query`（`project_cards`/`filter_comments`/`filter_search_history`/`is_restricted_source`/`translate_tag`）。
- [x] #3 卡片角标投影、汉化识别、受限源与评论/历史过滤均在 Rust Crux 层完成，NSH 仅按投影绘制。
<!-- AC:END -->
