# Proposal: 优化 Rossi 与 Ptilo UI 渲染与重建性能（P0 + P1 + P2 批次）

- **分类**：`REFACTOR`
- **受影响 Capability**：`ui-performance`（新增变更内增量规格）
- **受影响产品线**：`venire`（共享设计系统与统一入口）、`ptilo`（`vendor/ptilo/flutter`）、`rossi`（`vendor/rossi/lib`）

## 背景与问题

静态审计显示 Rossi 与 Ptilo 在核心高频交互路径（瀑布流滚动、桌面鼠标划过、书架网格、阅读器翻页与条漫滚动、设置写入、Reaction 交互、下载中心与详情页相关作品）存在以下可量化 P0/P1/P2 UI 性能瓶颈：

### P0 批次
1. **共享瀑布流组件**：`VenireSliverMasonryGrid` 未设置 `addAutomaticKeepAlives: false`，长列表滚动时为每个子项保留多余 KeepAlive 包装。
2. **Ptilo 瀑布流卡片（`PtiloOverlayArtworkCard`）**：
   - `MouseRegion` / `Focus` 变化直接触发整卡 `setState`，桌面端鼠标划过列表时反复重建整卡（含同步标签分类排序与多层 `LayoutBuilder`）；
   - 单图卡片仍无条件在 `initState` 分配 `CarouselController` 并挂载监听，且未透传 `decodeLogicalWidth`，叠加形成 3 层嵌套 `LayoutBuilder`。
3. **Ptilo 异步图片管线（`PtiloAsyncImage`）**：
   - 默认 120 Hz 流畅模式下 `isThumbnail: true` 未施加缩略图边长上限，会按详情级 `3072px` 解码超长缩略图；
   - 缩略图淡入使用 `AnimatedOpacity`，快速滚动时并行触发大量 `saveLayer` 离屏合成；
   - `_buildThumbnailUnderlay` 直接解码原尺寸 `FileImage`，内存缓存命中时每次都触发磁盘 `exists` 校验。
4. **Rossi 阅读器与书架卡片**：
   - 阅读器悬浮 `PageCountWidget` 与独立 `SliderWidget`（Calm 主题）在全屏滚动漫画画布上方常驻 `BackdropFilter(ImageFilter.blur)`，每帧滚动均迫使合成器回读背景并执行高斯模糊；`PageCountWidget` 时钟每 1 秒空跑一次 `Timer.periodic`；
   - `ComicSimplifyEntry` 在非多选/非高亮的日常浏览状态下仍为每张卡片常驻隐式动画控制器。

### P1 批次
5. **聚合壳全局 `ImageCache` 预算**：`flutter/apps/unified/lib/main.dart` 未配置 `PaintingBinding.instance.imageCache`，Rossi 漫画页与 Ptilo 瀑布流共用默认 100 MiB / 1000 条上限，易导致跨模块频繁驱逐与重复解码。
6. **Ptilo 设置订阅广播爆炸**：
   - `PtiloCardSettingsScope` 直接继承 `InheritedNotifier<PtiloSettingsStore>` 且 `PtiloCardInformation` 无值相等比较；任意无关设置键写入都会重建全部可见瀑布流卡片，且 `PtiloOverlayArtworkCard` 额外通过 `storeOf(context)` 订阅了全量 store 仅为了读取 `cards.cardCornerRadiusDp`；
   - `PtiloNavigationShell` 在根部用 `ListenableBuilder(listenable: store)` 监听全量 store，实际只消费 `appearance.sidebarMaterial` 与 `appearance.sidebarMaterialOpacity`；同时 `_PtiloSidebarBrand` 展开动画使用 `Opacity` 包裹文本，每帧产生 `saveLayer`。

### P2 批次
7. **Ptilo Reaction 按作品粒度通知隔离与设置键过滤**：
   - `PtiloReactionStore._onSettingsChanged` 在任意 `PtiloSettingsStore` 写入时无条件 `_notify()`，直接击穿 P1 的卡片设置隔离；
   - `PtiloReactionScope` 以 `InheritedNotifier` 广播，单张作品 Reaction 变更或新翻页 `batchGetReactions` 返回空状态时，会触发全屏 30+ 张瀑布流卡片及其元数据区/浮层槽位整体重建。
8. **消除高项数页面 `shrinkWrap: true` 非惰性布局**：
   - `PtiloDownloadsView` 在 `ListView` 内嵌套 `GridView.builder(shrinkWrap: true)`，任务数达到数百/上千时强制全量布局与构建；
   - `PtiloBentoDetailView` 在 `SingleChildScrollView` 内嵌套 `PtiloMasonryGrid`（`shrinkWrap: true`），分页加载更多相关作品后失去视口级惰性回收。

## 变更目标

在不降低任何详情原图与阅读器无损画质、不改变现有视觉风格与公开组件接口的前提下，消除上述 P0/P1/P2 批次的多余重建、缩略图过度解码、非惰性全量布局与每帧 `saveLayer` / `BackdropFilter` 开销。

## Out of Scope

- 不修改任何详情页原图或 Rossi 阅读器原图的无损解码与 Metal 零拷贝渲染管线。
- 不在本变更中触碰 `vendor/rossi` 已有未解决合并冲突的文件（如 `navigation_bar.dart`、`rust/Cargo.lock`、`strings.g.dart` 等）。
