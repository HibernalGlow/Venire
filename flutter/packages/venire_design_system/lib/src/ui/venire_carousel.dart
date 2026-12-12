import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';

import '../expressive_shapes.dart';

/// Material 3 Expressive 轮播图布局模式（Venire 全项目共用：Ptilo / Rossi / Prisma）。
enum VenireCarouselLayout {
  /// Hero 模式：主视觉大卡占据绝大部分宽度，下一张在边缘自然露边（适合展墙首图、特辑、多图主预览）。
  hero,

  /// Multi-Browse 模式：大-中-小三档动态缩放（随滚动自动压缩/展开，适合推荐画师、精选作品流）。
  multiBrowse,

  /// Uncontained 模式：等宽主卡 + 边缘自然收窄压缩，适合发现页横向书架、标签条、作品预览条。
  uncontained,
}

/// Venire 全项目共用的 Material 3 Expressive 轮播图组件，底层直接基于 Flutter 官方
/// [CarouselView] / [CarouselView.weighted]。
///
/// 组件只负责把 Venire 的形状、主题和交互令牌接到官方轮播；宽度变化、超椭圆
/// 裁切、吸附和左右露边全部交给 Flutter 的 Expressive carousel 实现。
class VenireExpressiveCarousel extends StatefulWidget {
  const VenireExpressiveCarousel({
    super.key,
    required this.children,
    this.layout = VenireCarouselLayout.uncontained,
    this.itemExtent = 200,
    this.shrinkExtent = 48,
    this.flexWeights,
    this.controller,
    this.onFocusedIndexChanged,
    this.onTap,
    this.enableSplash,
    this.itemSnapping,
    this.consumeMaxWeight = true,
    this.initialItem = 0,
    this.padding = const EdgeInsets.symmetric(horizontal: 4),
    this.borderRadius,
    this.backgroundColor,
    this.elevation = 0,
  });

  const VenireExpressiveCarousel.hero({
    super.key,
    required this.children,
    this.flexWeights,
    this.controller,
    this.onFocusedIndexChanged,
    this.onTap,
    this.enableSplash,
    this.itemSnapping = true,
    this.consumeMaxWeight = true,
    this.initialItem = 0,
    this.padding = const EdgeInsets.symmetric(horizontal: 4),
    this.borderRadius,
    this.backgroundColor,
    this.elevation = 0,
  }) : layout = VenireCarouselLayout.hero,
       itemExtent = 280,
       shrinkExtent = 56;

  const VenireExpressiveCarousel.multiBrowse({
    super.key,
    required this.children,
    this.flexWeights,
    this.controller,
    this.onFocusedIndexChanged,
    this.onTap,
    this.enableSplash,
    this.itemSnapping = true,
    this.consumeMaxWeight = true,
    this.initialItem = 0,
    this.padding = const EdgeInsets.symmetric(horizontal: 4),
    this.borderRadius,
    this.backgroundColor,
    this.elevation = 0,
  }) : layout = VenireCarouselLayout.multiBrowse,
       itemExtent = 220,
       shrinkExtent = 56;

  const VenireExpressiveCarousel.uncontained({
    super.key,
    required this.children,
    required this.itemExtent,
    this.shrinkExtent = 56,
    this.controller,
    this.onFocusedIndexChanged,
    this.onTap,
    this.enableSplash,
    this.itemSnapping = false,
    this.initialItem = 0,
    this.padding = const EdgeInsets.symmetric(horizontal: 4),
    this.borderRadius,
    this.backgroundColor,
    this.elevation = 0,
  }) : layout = VenireCarouselLayout.uncontained,
       flexWeights = null,
       consumeMaxWeight = false;

  final List<Widget> children;
  final VenireCarouselLayout layout;
  final double itemExtent;
  final double shrinkExtent;
  final List<int>? flexWeights;
  final CarouselController? controller;

  /// Reports the item occupying the largest visual slot in weighted layouts.
  final ValueChanged<int>? onFocusedIndexChanged;
  final ValueChanged<int>? onTap;

  /// 是否在每个条目上方叠加 Material `InkWell` 水波纹拦截层。
  /// 默认仅在传入 [onTap] 时开启；未传 [onTap] 时关闭，避免吞掉子卡片自身的点击与按钮事件。
  final bool? enableSplash;
  final bool? itemSnapping;
  final bool consumeMaxWeight;
  final int initialItem;
  final EdgeInsets padding;
  final BorderRadius? borderRadius;
  final Color? backgroundColor;
  final double elevation;

  List<int> _resolveWeights(double width, int count) {
    if (flexWeights != null && flexWeights!.isNotEmpty) {
      return count == 1 ? const [1] : flexWeights!;
    }
    if (count <= 1) return const [1];
    return switch (layout) {
      VenireCarouselLayout.hero =>
        width >= 720
            ? (count >= 3 ? const [7, 2, 1] : const [7, 3])
            : const [8, 2],
      VenireCarouselLayout.multiBrowse =>
        width >= 840 && count >= 3
            ? const [5, 3, 2]
            : (width >= 520 && count >= 3 ? const [6, 3, 1] : const [7, 3]),
      VenireCarouselLayout.uncontained => const [1],
    };
  }

  @override
  State<VenireExpressiveCarousel> createState() =>
      _VenireExpressiveCarouselState();
}

class _VenireExpressiveCarouselState extends State<VenireExpressiveCarousel> {
  final PageStorageBucket _isolatedStorage = PageStorageBucket();
  late CarouselController _internalController;
  List<int>? _weights;
  double _viewportWidth = 0;
  int? _lastFocusedIndex;
  CarouselController get _controller =>
      widget.controller ?? _internalController;

  @override
  void initState() {
    super.initState();
    _internalController = CarouselController(initialItem: widget.initialItem);
    _lastFocusedIndex = widget.initialItem;
    _controller.addListener(_handleScroll);
  }

  @override
  void didUpdateWidget(covariant VenireExpressiveCarousel oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.controller != widget.controller) {
      final oldController = oldWidget.controller ?? _internalController;
      oldController.removeListener(_handleScroll);
      if (oldWidget.controller != null && widget.controller == null) {
        _internalController = CarouselController(
          initialItem: widget.initialItem,
        );
      }
      _controller.addListener(_handleScroll);
      _lastFocusedIndex = widget.initialItem;
    }
  }

  @override
  void dispose() {
    _controller.removeListener(_handleScroll);
    _internalController.dispose();
    super.dispose();
  }

  void _handleScroll() {
    final weights = _weights;
    final callback = widget.onFocusedIndexChanged;
    if (weights == null ||
        callback == null ||
        !_controller.hasClients ||
        _viewportWidth <= 0) {
      return;
    }
    final totalWeight = weights.fold<int>(0, (total, weight) => total + weight);
    final unit = _viewportWidth * weights.first / totalWeight;
    if (unit <= 0) return;
    final leading = (_controller.position.pixels / unit).round();
    final maxWeight = weights.reduce((a, b) => a > b ? a : b);
    final maxWeightIndex = weights.indexOf(maxWeight);
    final focused = (leading + (widget.consumeMaxWeight ? 0 : maxWeightIndex))
        .clamp(0, widget.children.length - 1);
    if (focused == _lastFocusedIndex) return;
    _lastFocusedIndex = focused;
    callback(focused);
  }

  @override
  Widget build(BuildContext context) {
    final carouselChildren = widget.children;
    if (carouselChildren.isEmpty) return const SizedBox.shrink();
    final effectiveRadius = widget.borderRadius ?? VenireShapes.islandRadius;
    final shape = RoundedSuperellipseBorder(borderRadius: effectiveRadius);

    if (carouselChildren.length == 1) {
      Widget single = Material(
        color: widget.backgroundColor ?? Colors.transparent,
        elevation: widget.elevation,
        shape: shape,
        clipBehavior: Clip.antiAlias,
        child: SizedBox.expand(child: carouselChildren.first),
      );
      if (widget.onTap != null) {
        single = GestureDetector(onTap: () => widget.onTap!(0), child: single);
      }
      return single;
    }

    final behavior = ScrollConfiguration.of(context).copyWith(
      dragDevices: {
        ...ScrollConfiguration.of(context).dragDevices,
        PointerDeviceKind.mouse,
        PointerDeviceKind.touch,
        PointerDeviceKind.trackpad,
        PointerDeviceKind.stylus,
      },
    );

    return ScrollConfiguration(
      behavior: behavior,
      child: PageStorage(
        bucket: _isolatedStorage,
        child: LayoutBuilder(
          builder: (context, constraints) {
          final width = constraints.hasBoundedWidth
              ? constraints.maxWidth
              : MediaQuery.sizeOf(context).width;

          Widget stabilizeChild(Widget child) =>
              VenireCarouselKeepAlive(child: RepaintBoundary(child: child));

          final effectiveEnableSplash =
              widget.enableSplash ?? (widget.onTap != null);

          if (widget.layout == VenireCarouselLayout.uncontained) {
            _weights = null;
            _viewportWidth = 0;
            final safeExtent = widget.itemExtent.clamp(
              48.0,
              width > 48 ? width : widget.itemExtent,
            );
            final safeShrink = widget.shrinkExtent.clamp(0.0, safeExtent);
            return CarouselView(
              key: ValueKey(
                'uncontained:${widget.itemExtent.toStringAsFixed(2)}:${widget.shrinkExtent.toStringAsFixed(2)}:${identityHashCode(_controller)}',
              ),
              controller: _controller,
              itemExtent: safeExtent,
              shrinkExtent: safeShrink,
              itemSnapping: widget.itemSnapping ?? false,
              padding: widget.padding,
              backgroundColor: widget.backgroundColor ?? Colors.transparent,
              elevation: widget.elevation,
              shape: shape,
              enableSplash: effectiveEnableSplash,
              onIndexChanged: widget.onFocusedIndexChanged,
              onTap: widget.onTap,
              children: [
                for (final child in carouselChildren) stabilizeChild(child),
              ],
            );
          }

          final weights = widget._resolveWeights(
            width,
            carouselChildren.length,
          );
          _viewportWidth = width;
          _weights = weights;

          return CarouselView.weighted(
            key: ValueKey(
              'weighted:${weights.join(',')}:${widget.consumeMaxWeight}:${identityHashCode(_controller)}',
            ),
            controller: _controller,
            flexWeights: weights,
            consumeMaxWeight: widget.consumeMaxWeight,
            itemSnapping: widget.itemSnapping ?? true,
            padding: widget.padding,
            backgroundColor: widget.backgroundColor ?? Colors.transparent,
            elevation: widget.elevation,
            shape: shape,
            enableSplash: effectiveEnableSplash,
            onTap: widget.onTap,
            children: [
              for (final child in carouselChildren) stabilizeChild(child),
            ],
          );
        },
      ),
      ),
    );
  }
}

/// 让 `CarouselView` 的离屏页保持存活，避免滑回时图片重建闪烁。
/// 也供直接使用 `CarouselView` 的业务代码（如瀑布流多图卡）包裹子项复用。
///
/// [keepAlive] 可按页动态切换：调用方用 [isWithinKeepAliveWindow] 只保活
/// 当前页前后 N 页，窗口外的页恢复为 SDK 默认回收，避免多页作品常驻内存。
class VenireCarouselKeepAlive extends StatefulWidget {
  const VenireCarouselKeepAlive({
    super.key,
    required this.child,
    this.keepAlive = true,
  });

  final Widget child;
  final bool keepAlive;

  /// 默认保活窗口：当前页前后各 2 页。
  static const int defaultWindow = 2;

  static bool isWithinKeepAliveWindow(
    int index,
    int current, {
    int window = defaultWindow,
  }) => (index - current).abs() <= window;

  @override
  State<VenireCarouselKeepAlive> createState() =>
      _VenireCarouselKeepAliveState();
}

class _VenireCarouselKeepAliveState extends State<VenireCarouselKeepAlive>
    with AutomaticKeepAliveClientMixin {
  @override
  bool get wantKeepAlive => widget.keepAlive;

  @override
  void didUpdateWidget(covariant VenireCarouselKeepAlive oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.keepAlive != widget.keepAlive) updateKeepAlive();
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    return widget.child;
  }
}
