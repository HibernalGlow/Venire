import 'package:flutter/material.dart';
import 'package:prism_ui/fade_box.dart' as prism_fade;

import '../expressive_shapes.dart';
import '../motion/venire_motion_theme.dart';
import '../venire_prism_bridge.dart';
import '../venire_prism_motion_wrappers.dart';

/// 统一 M3E 对话框壳体（融合 Rossi `showCalmDialog` 与 FlClash `FadeScaleEnterBox`）：
/// - 28dp M3E 圆角 + `surfaceContainerHigh` 表面层级；
/// - 内置标题、副标题、可选头部图标、可滚动正文与底部操作栏；
/// - 自动包裹 `VenirePrismThemeBridge` 保证弹层内所有 FlClash 原语开箱即用。
class VenireDialogShell extends StatelessWidget {
  const VenireDialogShell({
    super.key,
    required this.title,
    required this.child,
    this.subtitle,
    this.icon,
    this.actions = const [],
    this.maxWidth = 480,
    this.scrollable = true,
  });

  final String title;
  final String? subtitle;
  final IconData? icon;
  final Widget child;
  final List<Widget> actions;
  final double maxWidth;
  final bool scrollable;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    return VenirePrismThemeBridge(
      child: Dialog(
        backgroundColor: scheme.surfaceContainerHigh,
        elevation: 6,
        shape: VenireShapes.allShape(VenireShapes.extraLargeIncreased),
        insetPadding: const EdgeInsets.symmetric(horizontal: 24, vertical: 24),
        child: ConstrainedBox(
          constraints: BoxConstraints(maxWidth: maxWidth),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(22, 20, 22, 18),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    if (icon != null) ...[
                      Container(
                        width: 36,
                        height: 36,
                        decoration: BoxDecoration(
                          color: scheme.primaryContainer,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        alignment: Alignment.center,
                        child: Icon(
                          icon,
                          size: 20,
                          color: scheme.onPrimaryContainer,
                        ),
                      ),
                      const SizedBox(width: 12),
                    ],
                    Expanded(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            title,
                            style: textTheme.titleLarge?.copyWith(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          if (subtitle != null && subtitle!.isNotEmpty) ...[
                            const SizedBox(height: 3),
                            Text(
                              subtitle!,
                              style: textTheme.bodySmall?.copyWith(
                                color: scheme.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                if (scrollable)
                  Flexible(child: SingleChildScrollView(child: child))
                else
                  Flexible(child: child),
                if (actions.isNotEmpty) ...[
                  const SizedBox(height: 18),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.end,
                    children: [
                      for (var i = 0; i < actions.length; i++) ...[
                        if (i > 0) const SizedBox(width: 8),
                        actions[i],
                      ],
                    ],
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// 统一弹窗入口：自动复用 FlClash `showVenireFloatingDialog` 物理弹簧出入场动效，
/// 并在 `reduced` / `off` 档位自动降级为轻淡入或零帧直出。
Future<T?> showVenireDialog<T>({
  required BuildContext context,
  required String title,
  required WidgetBuilder builder,
  String? subtitle,
  IconData? icon,
  List<Widget> Function(BuildContext dialogContext)? actionsBuilder,
  double maxWidth = 480,
  bool barrierDismissible = true,
  bool scrollable = true,
}) {
  return showVenireFloatingDialog<T>(
    context: context,
    dismissible: barrierDismissible,
    child: Builder(
      builder: (dialogContext) => VenireDialogShell(
        title: title,
        subtitle: subtitle,
        icon: icon,
        maxWidth: maxWidth,
        scrollable: scrollable,
        actions: actionsBuilder?.call(dialogContext) ?? const [],
        child: builder(dialogContext),
      ),
    ),
  );
}

/// 统一浮层入口（适用于自定义面板、快捷中枢、无固定标题壳的悬浮层）：
/// - 自动包裹 `VenirePrismThemeBridge` 与 `FadeScaleEnterBox`（Ptilo CMP 风格缩放淡入）；
/// - 自动遵循 [VenireMotionTheme] 与 `MediaQuery.disableAnimationsOf`，在 `off` 档位零帧直出。
Future<T?> showVenireOverlay<T>({
  required BuildContext context,
  required WidgetBuilder builder,
  bool barrierDismissible = true,
  Color? barrierColor,
  AlignmentGeometry alignment = Alignment.center,
}) {
  final motion = VenireMotionTheme.of(context);
  final scheme = Theme.of(context).colorScheme;
  final effectiveBarrierColor =
      barrierColor ?? scheme.scrim.withValues(alpha: 0.36);
  final barrierLabel = barrierDismissible
      ? MaterialLocalizations.of(context).modalBarrierDismissLabel
      : null;
  final duration = motion.effectiveEffects(context);

  return showGeneralDialog<T>(
    context: context,
    barrierDismissible: barrierDismissible,
    barrierLabel: barrierLabel,
    barrierColor: effectiveBarrierColor,
    transitionDuration: duration,
    pageBuilder: (overlayContext, _, _) => VenirePrismThemeBridge(
      child: SafeArea(
        child: Align(
          alignment: alignment,
          child: Builder(builder: builder),
        ),
      ),
    ),
    transitionBuilder: (overlayContext, animation, _, page) {
      if (duration == Duration.zero) {
        return page;
      }
      if (!motion.enableSpatial) {
        return FadeTransition(opacity: animation, child: page);
      }
      return FadeTransition(
        opacity: animation,
        child: prism_fade.FadeScaleEnterBox(child: page),
      );
    },
  );
}
