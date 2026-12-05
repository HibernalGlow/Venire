import 'package:flutter/widgets.dart';

/// 容器宽度响应式分档（ADR-0015）：
/// 按组件实际可用容器宽度（而非整块物理屏幕宽度）判定手机 / 平板 / 桌面形态，
/// 使内嵌在 Rossi 泳道内的 Ptilo 面板随拖拽宽度实时切换三端完整 UI。
enum VenireViewportClass {
  /// `< 600dp`：手机端布局（紧凑顶栏 + 底部悬浮胶囊 + 双列瀑布流）。
  compact,

  /// `600dp .. 1023dp`：平板端布局（折叠侧轨 + 3 列瀑布流）。
  medium,

  /// `>= 1024dp`：桌面端布局（展开三形态侧栏 + 4+ 列瀑布流 + Bento 双栏详情）。
  expanded;

  static VenireViewportClass fromWidth(double width) {
    if (width < 600.0) return VenireViewportClass.compact;
    if (width < 1024.0) return VenireViewportClass.medium;
    return VenireViewportClass.expanded;
  }
}

/// 向下传递当前模块容器的实际宽度、响应式档位及是否运行在宿主泳道内。
class VenireViewportScope extends InheritedWidget {
  const VenireViewportScope({
    super.key,
    required this.width,
    required this.viewportClass,
    required this.inSwimlane,
    required super.child,
  });

  final double width;
  final VenireViewportClass viewportClass;

  /// 为 true 表示当前模块正作为宿主（如 Rossi 泳道）的一个面板运行。
  final bool inSwimlane;

  bool get isCompact => viewportClass == VenireViewportClass.compact;
  bool get isMedium => viewportClass == VenireViewportClass.medium;
  bool get isExpanded => viewportClass == VenireViewportClass.expanded;

  static VenireViewportScope? maybeOf(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<VenireViewportScope>();

  /// 返回当前容器宽度；未包 `VenireResponsiveContainer` 时自动回退到屏幕宽度。
  static double widthOf(BuildContext context) =>
      maybeOf(context)?.width ?? MediaQuery.sizeOf(context).width;

  static VenireViewportClass classOf(BuildContext context) =>
      maybeOf(context)?.viewportClass ??
      VenireViewportClass.fromWidth(MediaQuery.sizeOf(context).width);

  static bool inSwimlaneOf(BuildContext context) =>
      maybeOf(context)?.inSwimlane ?? false;

  @override
  bool updateShouldNotify(VenireViewportScope oldWidget) =>
      width != oldWidget.width ||
      viewportClass != oldWidget.viewportClass ||
      inSwimlane != oldWidget.inSwimlane;
}

/// 使用 `LayoutBuilder` 捕获实际容器宽度并发布 [VenireViewportScope]。
class VenireResponsiveContainer extends StatelessWidget {
  const VenireResponsiveContainer({
    super.key,
    this.inSwimlane = false,
    required this.child,
  });

  final bool inSwimlane;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.hasBoundedWidth && constraints.maxWidth > 0
            ? constraints.maxWidth
            : MediaQuery.sizeOf(context).width;
        return VenireViewportScope(
          width: width,
          viewportClass: VenireViewportClass.fromWidth(width),
          inSwimlane: inSwimlane,
          child: child,
        );
      },
    );
  }
}
