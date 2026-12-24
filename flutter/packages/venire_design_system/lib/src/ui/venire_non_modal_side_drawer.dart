import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../expressive_shapes.dart';
import '../motion/venire_motion_role.dart';

/// 非模态侧边抽屉的端侧布局变体，映射 `venire.DESIGN`。
enum VenireNonModalSideDrawerVariant {
  /// 横屏阅读器/播放器分栏：右侧抽屉滑入，左侧主画面温和缩放并退让。
  landscapeSplit,

  /// 桌面端检查器侧栏：右侧贴边检视面板，左侧主工作区平滑让出宽度。
  desktopInspector,
}

/// 非模态右侧滑入抽屉（`components.non_modal_side_drawer`）。
///
/// 遵循 `patterns.non_modal_in_place_adjustment`：
/// - 从右侧滑入，容器使用 `tokens.radius.extraLargeIncreased`（28dp 超椭圆）；
/// - **零全屏暗色模态遮罩**（无 `ModalBarrier` 黑幕），左侧主画面实时保持可见；
/// - 左侧主画面随抽屉展开温和向左侧退让，支持边调参边观察主画面变化；
/// - 动效走 [VenireMotionRole.overlaySheet] 临界阻尼零过冲曲线，并自动遵守减弱动效。
class VenireNonModalSideDrawer extends StatelessWidget {
  const VenireNonModalSideDrawer({
    super.key,
    required this.isOpen,
    required this.child,
    required this.drawer,
    this.variant = VenireNonModalSideDrawerVariant.landscapeSplit,
    this.drawerWidth,
    this.drawerPadding = const EdgeInsets.all(12),
    this.contentGap = 12,
    this.surfaceColor,
    this.onDismiss,
    this.dismissOnContentTap = false,
  });

  final bool isOpen;
  final Widget child;
  final Widget drawer;
  final VenireNonModalSideDrawerVariant variant;

  /// 抽屉目标宽度；缺省时 `landscapeSplit` 为 320dp，`desktopInspector` 为 340dp。
  final double? drawerWidth;

  final EdgeInsetsGeometry drawerPadding;
  final double contentGap;
  final Color? surfaceColor;

  /// 按下 Esc（或启用 [dismissOnContentTap] 时点击主画面）触发的关闭回调。
  final VoidCallback? onDismiss;
  final bool dismissOnContentTap;

  double get _resolvedDrawerWidth =>
      drawerWidth ??
      switch (variant) {
        VenireNonModalSideDrawerVariant.landscapeSplit => 320.0,
        VenireNonModalSideDrawerVariant.desktopInspector => 340.0,
      };

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final motion = VenireMotionRegistry.resolve(
      context,
      VenireMotionRole.overlaySheet,
    );
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bg = surfaceColor ?? scheme.surfaceContainerHigh;

    final Widget stage = LayoutBuilder(
      builder: (context, constraints) {
        final maxWidth = constraints.maxWidth.isFinite
            ? constraints.maxWidth
            : 960.0;
        final resolvedPadding = drawerPadding.resolve(
          Directionality.of(context),
        );
        final effectiveDrawerWidth = _resolvedDrawerWidth.clamp(
          220.0,
          (maxWidth * 0.52).clamp(220.0, 440.0),
        );
        final reservedWidth =
            effectiveDrawerWidth + resolvedPadding.right + contentGap;

        return TweenAnimationBuilder<double>(
          tween: Tween<double>(end: isOpen ? 1.0 : 0.0),
          duration: motion.duration,
          curve: motion.curve,
          builder: (context, progress, _) {
            final yieldRight = reservedWidth * progress;
            final contentScale =
                variant == VenireNonModalSideDrawerVariant.landscapeSplit
                ? 1.0 - 0.03 * progress
                : 1.0;

            Widget mainStage = Padding(
              padding: EdgeInsets.only(right: yieldRight),
              child: Transform.scale(
                scale: contentScale,
                alignment: Alignment.centerLeft,
                child: child,
              ),
            );

            if (dismissOnContentTap && isOpen && onDismiss != null) {
              mainStage = GestureDetector(
                behavior: HitTestBehavior.translucent,
                onTap: onDismiss,
                child: mainStage,
              );
            }

            final slideOffset = (effectiveDrawerWidth + resolvedPadding.right) *
                (1.0 - progress);

            return Stack(
              fit: StackFit.expand,
              children: [
                mainStage,
                if (progress > 0.001)
                  Positioned(
                    top: resolvedPadding.top,
                    bottom: resolvedPadding.bottom,
                    right: resolvedPadding.right,
                    width: effectiveDrawerWidth,
                    child: IgnorePointer(
                      ignoring: !isOpen,
                      child: Transform.translate(
                        offset: Offset(slideOffset, 0),
                        child: Opacity(
                          opacity: progress.clamp(0.0, 1.0),
                          child: DecoratedBox(
                            decoration: ShapeDecoration(
                              color: bg,
                              shape: RoundedSuperellipseBorder(
                                borderRadius: BorderRadius.circular(
                                  VenireShapes.extraLargeIncreased,
                                ),
                                side: BorderSide(
                                  color: scheme.outlineVariant.withValues(
                                    alpha: isDark ? 0.55 : 0.7,
                                  ),
                                ),
                              ),
                              shadows: [
                                BoxShadow(
                                  color: Colors.black.withValues(
                                    alpha: isDark ? 0.34 : 0.11,
                                  ),
                                  blurRadius: 28,
                                  offset: const Offset(0, 10),
                                ),
                                BoxShadow(
                                  color: Colors.black.withValues(
                                    alpha: isDark ? 0.22 : 0.05,
                                  ),
                                  blurRadius: 8,
                                  offset: const Offset(0, 2),
                                ),
                              ],
                            ),
                            child: ClipRSuperellipse(
                              borderRadius: BorderRadius.circular(
                                VenireShapes.extraLargeIncreased,
                              ),
                              child: Material(
                                type: MaterialType.transparency,
                                child: drawer,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
              ],
            );
          },
        );
      },
    );

    if (!isOpen || onDismiss == null) return stage;

    return CallbackShortcuts(
      bindings: <ShortcutActivator, VoidCallback>{
        const SingleActivator(LogicalKeyboardKey.escape): onDismiss!,
      },
      child: stage,
    );
  }
}
