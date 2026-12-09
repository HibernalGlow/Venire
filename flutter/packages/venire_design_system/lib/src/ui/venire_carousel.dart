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

/// Venire 全项目共用的 Material 3 Expressive 轮播图组件，底层直接基于 Flutter 官方 `CarouselView` /
/// `CarouselView.weighted`：
/// - 自动适配桌面鼠标拖拽、触控板与移动端触摸手势；
/// - 内置 M3E 超椭圆圆角裁切（[VenireShapes.islandRadius]）；
/// - 单张条目时自动优雅降级为满宽展示，避免出现空白占位。
class VenireExpressiveCarousel extends StatelessWidget {
  const VenireExpressiveCarousel({
    super.key,
    required this.children,
    this.layout = VenireCarouselLayout.uncontained,
    this.itemExtent = 200,
    this.shrinkExtent = 48,
    this.flexWeights,
    this.controller,
    this.onTap,
    this.enableSplash,
    this.itemSnapping,
    this.consumeMaxWeight = true,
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
    this.onTap,
    this.enableSplash,
    this.itemSnapping = true,
    this.consumeMaxWeight = true,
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
    this.onTap,
    this.enableSplash,
    this.itemSnapping = true,
    this.consumeMaxWeight = true,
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
    this.onTap,
    this.enableSplash,
    this.itemSnapping = false,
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
  final ValueChanged<int>? onTap;

  /// 是否在每个条目上方叠加 Material `InkWell` 水波纹拦截层。
  /// 默认仅在传入 [onTap] 时开启；未传 [onTap] 时关闭，避免吞掉子卡片自身的点击与按钮事件。
  final bool? enableSplash;
  final bool? itemSnapping;
  final bool consumeMaxWeight;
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
  Widget build(BuildContext context) {
    if (children.isEmpty) return const SizedBox.shrink();
    final effectiveRadius = borderRadius ?? VenireShapes.islandRadius;
    final shape = RoundedSuperellipseBorder(borderRadius: effectiveRadius);

    if (children.length == 1) {
      Widget single = Material(
        color: backgroundColor ?? Colors.transparent,
        elevation: elevation,
        shape: shape,
        clipBehavior: Clip.antiAlias,
        child: children.first,
      );
      if (onTap != null) {
        single = GestureDetector(onTap: () => onTap!(0), child: single);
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
      child: LayoutBuilder(
        builder: (context, constraints) {
          final width = constraints.hasBoundedWidth
              ? constraints.maxWidth
              : MediaQuery.sizeOf(context).width;

          Widget stabilizeChild(Widget child, double nominalWidth) {
            final safeW = nominalWidth.clamp(48.0, 2400.0);
            // CarouselView 把 scrollCacheExtent 固定为 viewport(0)，离屏页会立即
            // 被销毁；滑回时图片组件重建并重新走占位→淡入，表现为滑动闪烁。
            // 借 SliverChildBuilderDelegate 默认的 addAutomaticKeepAlives 保活。
            return VenireCarouselKeepAlive(
              child: RepaintBoundary(
                child: OverflowBox(
                  minWidth: safeW,
                  maxWidth: safeW,
                  alignment: Alignment.center,
                  child: child,
                ),
              ),
            );
          }

          final effectiveEnableSplash = enableSplash ?? (onTap != null);

          if (layout == VenireCarouselLayout.uncontained) {
            final safeExtent = itemExtent.clamp(
              48.0,
              width > 48 ? width : itemExtent,
            );
            final safeShrink = shrinkExtent.clamp(0.0, safeExtent);
            final nominalW = (safeExtent - padding.horizontal).clamp(
              48.0,
              safeExtent,
            );
            return CarouselView(
              controller: controller,
              itemExtent: safeExtent,
              shrinkExtent: safeShrink,
              itemSnapping: itemSnapping ?? false,
              padding: padding,
              backgroundColor: backgroundColor ?? Colors.transparent,
              elevation: elevation,
              shape: shape,
              enableSplash: effectiveEnableSplash,
              onTap: onTap,
              children: [
                for (final child in children) stabilizeChild(child, nominalW),
              ],
            );
          }

          final weights = _resolveWeights(width, children.length);
          final sumWeights = weights.fold<int>(0, (a, b) => a + b);
          final maxWeight = weights.reduce((a, b) => a > b ? a : b);
          final nominalW =
              (width * (maxWeight / (sumWeights > 0 ? sumWeights : 1)) -
                      padding.horizontal)
                  .clamp(48.0, width > 48 ? width : 400.0);

          return CarouselView.weighted(
            controller: controller,
            flexWeights: weights,
            consumeMaxWeight: consumeMaxWeight,
            itemSnapping: itemSnapping ?? true,
            padding: padding,
            backgroundColor: backgroundColor ?? Colors.transparent,
            elevation: elevation,
            shape: shape,
            enableSplash: effectiveEnableSplash,
            onTap: onTap,
            children: [
              for (final child in children) stabilizeChild(child, nominalW),
            ],
          );
        },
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
