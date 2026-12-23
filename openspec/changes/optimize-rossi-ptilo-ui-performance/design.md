# Design: Rossi 与 Ptilo UI 性能 P0 优化设计

## Decisions

### 1. 共享层：`VenireSliverMasonryGrid` 关闭自动保活
- **文件**：`flutter/packages/venire_design_system/lib/src/ui/venire_masonry_grid.dart`
- **决策**：在 `VenireSliverMasonryGrid.build` 的 `SliverChildBuilderDelegate` 中显式设置 `addAutomaticKeepAlives: false`，与 Rossi 的 `BaseComicGridSliver` 保持一致，避免长瀑布流为离屏卡片维护不必要的 KeepAlive 包装。

### 2. Ptilo 瀑布流卡片：隔离悬停状态、缓存标签分类、消除冗余控制器与嵌套 `LayoutBuilder`
- **文件**：
  - `vendor/ptilo/flutter/lib/features/discover/ptilo_feed_cards.dart`
  - `vendor/ptilo/flutter/lib/features/reactions/ptilo_card_reaction_controls.dart`
- **决策**：
  - 为 `PtiloCardReactionOverlaySlot` 增加可选参数 `ValueListenable<bool>? hoveredOrFocusedListenable`（保留 `hoveredOrFocused` 默认值向后兼容），在 `PtiloOverlayArtworkCard` 中使用局部 `ValueNotifier<bool>` 驱动悬停/聚焦状态，彻底消除 `MouseRegion` / `Focus` 引起的整卡 `setState`。
  - 在 `_PtiloOverlayArtworkCardState` 中按 `(artwork.tags, favoriteTags, blockedTags, showTags, showFavoriteTagsOnly)` 缓存 `classifyAndSortCardTags` 结果，避免每次 `build` 重复分配与排序。
  - 仅在 `widget.enableMultiCarousel && cardUrls.length > 1` 时惰性创建 `CarouselController` 并挂载监听；单图卡片零分配。
  - 在 `buildImageArea()` 中向单图分支的 `PtiloAsyncImage` 传入 `decodeLogicalWidth: constraints.maxWidth`，消除 `PtiloAsyncImage` 内部第 3 层 `LayoutBuilder`。

### 3. Ptilo 缩略图管线：120 Hz 限幅、零 `saveLayer` 淡入与磁盘校验节流
- **文件**：
  - `vendor/ptilo/flutter/lib/core/ptilo_async_image.dart`
  - `vendor/ptilo/flutter/lib/core/ptilo_image_cache_coordinator.dart`
- **决策**：
  - `_decodeProvider` 保持详情/阅读器原图路径（`!widget.isThumbnail`）不变；对 `widget.isThumbnail == true` 且 `!efficient`（120 Hz 模式）的场景增加缩略图合理上限 `maxSmoothThumbEdge = 1280`（`ResizeImagePolicy.fit`），既保留高分屏清晰度又防止长图缩略图解码爆内存。
  - `_buildThumbnailUnderlay` 在存在布局宽度时同样包裹 `ResizeImage`（上限 `768px`），避免底层占位缩略图按原尺寸解码。
  - 新增轻量 `_PtiloFadeInImage`（基于 `AnimationController` + `Image(opacity: _controller)`），替代缩略图首帧加载时的 `AnimatedOpacity`，直接走 GPU `Paint` alpha 混合，消除快速滚动期间的并发 `saveLayer`。
  - `PtiloImageCacheCoordinator` 记录最近一次验证通过的本地路径时间戳，在 5 秒窗口内命中内存 LRU 时跳过重复异步 `File.exists()` 系统调用。

### 4. Rossi 阅读器与书架卡片：消除常驻 `BackdropFilter` 与日常 `AnimatedContainer`
- **文件**：
  - `vendor/rossi/lib/page/comic_read/widgets/overlay/page_count.dart`
  - `vendor/rossi/lib/page/comic_read/widgets/controls/slider.dart`
  - `vendor/rossi/lib/widgets/comic_simplify_entry/comic_simplify_entry.dart`
- **决策**：
  - 移除 `PageCountWidget`（`_PageInfoPanel`）与独立 `SliderWidget`（Calm 主题分支）常驻的 `BackdropFilter(ImageFilter.blur)`，改用高对比度半透明表面 + 细描边，避免阅读器滚动画布时每帧执行背景回读与高斯模糊。
  - 将 `PageCountWidget` 时钟定时器由固定 1 秒轮询改为对齐下一分钟整点触发（单次 `Timer` 链式调度），减少阅读期间无效计时器唤醒。
  - `ComicSimplifyEntry` 网格卡片与 `_DetailedRowBody` 仅在 `selectionMode || isHighlighted` 时挂载 `AnimatedContainer`；日常浏览分支使用无状态 `DecoratedBox`，消除每张封面卡片常驻隐式动画控制器。

## 验证与回滚边界
- 所有修改限定于 Flutter UI 层与本地图片缓存协调器，不触碰 Rust / Kotlin 协议与数据库 schema。
- 验证命令：`dart analyze` + 对应模块/包单元测试 + `openspec validate --specs --strict`。
