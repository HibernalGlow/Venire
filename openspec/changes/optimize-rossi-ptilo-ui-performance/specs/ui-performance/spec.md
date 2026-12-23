# UI Performance Specification

## ADDED Requirements

### Requirement: 共享瀑布流网格关闭默认自动保活
共享 `VenireSliverMasonryGrid` 的 `SliverChildBuilderDelegate` SHALL 显式禁用 `addAutomaticKeepAlives`，避免长列表滚动为离屏卡片维护多余 KeepAlive 状态。

#### Scenario: 长列表滚动不自动保活离屏项
- **WHEN** `VenireSliverMasonryGrid` 渲染包含大量条目的瀑布流列表
- **THEN** 底层 `SliverChildBuilderDelegate` 的 `addAutomaticKeepAlives` 为 `false`

### Requirement: Ptilo 瀑布流卡片隔离悬停重绘与冗余分配
`PtiloOverlayArtworkCard` SHALL 将悬停与聚焦视觉反馈隔离在局部监听者中，不得触发整卡 `setState`，且仅在多图轮播启用时创建 `CarouselController`，同时向单图 `PtiloAsyncImage` 传入布局宽度以消除嵌套 `LayoutBuilder`。

#### Scenario: 鼠标悬停卡片不触发整卡重建
- **WHEN** 桌面端指针移入或移出 `PtiloOverlayArtworkCard`
- **THEN** 仅右上角 `PtiloCardReactionOverlaySlot` 响应可见性更新，卡片主体与图片子树不因悬停触发重建

#### Scenario: 单图卡片零轮播控制器分配
- **WHEN** `PtiloOverlayArtworkCard` 渲染单图作品或未开启多图轮播
- **THEN** 卡片状态不创建 `CarouselController` 并向 `PtiloAsyncImage` 透传 `decodeLogicalWidth`

### Requirement: Ptilo 缩略图解码限幅与无 saveLayer 淡入
`PtiloAsyncImage` 在 `isThumbnail: true` 时 SHALL 在 120 Hz 流畅模式下同样施加缩略图边长上限，并使用无 `saveLayer` 的图片不透明度混合完成淡入，同时不降低非缩略图（详情/阅读器）原图画质。

#### Scenario: 120 Hz 模式下缩略图解码受限且详情原图不受限
- **WHEN** `PtiloAsyncImage` 以 `isThumbnail: true` 在 120 Hz 模式下解码超长图片
- **THEN** 解码器通过 `ResizeImage` 将缩略图限制在平滑档上限内，而 `isThumbnail: false` 的详情原图保持原解码策略不变

#### Scenario: 缩略图首帧淡入不触发额外 saveLayer
- **WHEN** 已缓存到本地的缩略图完成首帧解码并显示
- **THEN** 淡入动画通过 `Image(opacity: ...)` 执行而不包裹整树 `AnimatedOpacity`

### Requirement: Rossi 阅读器浮层无每帧模糊开销且书架卡片按需动画
Rossi 阅读器 `PageCountWidget` 与独立 `SliderWidget` SHALL 不在活跃漫画画布上方常驻 `BackdropFilter`，`PageCountWidget` 时钟按分钟边界调度；`ComicSimplifyEntry` SHALL 仅在多选或高亮状态下挂载选中徽章动画控件。

#### Scenario: 阅读器滚动不触发页码胶囊每帧高斯模糊
- **WHEN** 用户在 Rossi 阅读器中连续滚动或缩放漫画页面
- **THEN** `PageCountWidget` 以半透明表面与描边渲染，不包含常驻 `BackdropFilter`，且时钟定时器不以 1 秒高频空跑

#### Scenario: 书架日常浏览不常驻选中徽章动画控件
- **WHEN** `ComicSimplifyEntry` 处于非多选且非高亮的常规浏览状态
- **THEN** 卡片不挂载多选徽章的 `AnimatedContainer` 节点，仅在进入多选或高亮时按需挂载

### Requirement: 聚合壳按平台调优全局 ImageCache 预算
Venire 聚合壳启动初始化 SHALL 显式配置 `PaintingBinding.instance.imageCache` 的容量与条目上限（桌面端 256 MiB / 1500 条，移动端 128 MiB / 800 条），避免 Rossi 与 Ptilo 共用默认 100 MiB 缓存时频繁抖动驱逐。

#### Scenario: 桌面与移动端启动后 ImageCache 预算按平台生效
- **WHEN** `flutter/apps/unified/lib/main.dart` 执行启动初始化
- **THEN** 桌面端 `imageCache.maximumSizeBytes` 设为 256 MiB、`maximumSize` 设为 1500，移动端分别设为 128 MiB 与 800

### Requirement: Ptilo 卡片与导航壳隔离无关设置键广播
`PtiloCardSettingsScope` SHALL 缓存并按值比较 `PtiloCardInformation`（含 `cardCornerRadiusDp`），仅在卡片展示配置实际变化时通知消费 `of(context)` 的卡片重建；`PtiloNavigationShell` SHALL 仅监听 `appearance.sidebarMaterial` 与 `appearance.sidebarMaterialOpacity` 变化，且侧栏品牌标题淡入 SHALL 直接通过文字颜色 alpha 实现而避免 `Opacity` `saveLayer`。

#### Scenario: 无关设置写入不重建瀑布流卡片与导航壳
- **WHEN** `PtiloSettingsStore` 写入与 `cards.*` 或侧栏材质无关的键（如搜索历史或阅读进度）
- **THEN** 仅依赖 `PtiloCardSettingsScope.of(context)` 的瀑布流卡片与 `PtiloNavigationShell` 不触发重建

### Requirement: Ptilo Reaction 按作品粒度分发通知并过滤无关设置变更
`PtiloReactionStore` SHALL 在 `PtiloSettingsStore` 变更时仅响应 `reactions.wheelConfig` 与 `reactions.autoBookmarkOnReact` 两键变化，并提供按 `(subject, key)` 粒度的 `listenableFor` 订阅通道；瀑布流卡片、卡片元数据区与 `PtiloCardReactionOverlaySlot` SHALL 通过 `PtiloReactionScope.readMaybeOf(context)` 与局部 `listenableFor` 订阅，避免单张作品 Reaction 变化或空结果 `batchGetReactions` 引发整屏卡片重建。

#### Scenario: 单张作品 Reaction 变更仅重建目标卡片
- **WHEN** 用户对瀑布流中的单个作品切换 Emoji Reaction 或 Keep 状态
- **THEN** 仅该作品对应的 `PtiloOverlayArtworkCard` 与 `PtiloCardReactionOverlaySlot` 收到通知并重建，同屏其余卡片不重建

#### Scenario: 批量拉取未标记作品 Reaction 不触发卡片重建
- **WHEN** 瀑布流翻页触发 `batchGetReactions` 且返回的作品均无 Reaction 与 Keep 状态
- **THEN** `PtiloReactionStore` 不向局部订阅者或全局监听器广播无效重建

### Requirement: Ptilo 下载中心与详情页相关作品使用惰性 Sliver 视口
`PtiloDownloadsView` SHALL 使用 `CustomScrollView` + `SliverGrid.builder`（`addAutomaticKeepAlives: false`）替代 `ListView` 内嵌套 `GridView.builder(shrinkWrap: true)`；`PtiloBentoDetailView` SHALL 使用 `CustomScrollView` + `PtiloSliverMasonryGrid` 渲染相关作品，避免高项数列表的全量预布局。

#### Scenario: 下载中心与详情页相关作品按视口惰性构建
- **WHEN** 下载中心包含大量任务或在详情页多次分页加载相关作品
- **THEN** 仅视口及缓存区内的卡片被构建与布局，不出现 `shrinkWrap: true` 导致的全量布局卡顿
