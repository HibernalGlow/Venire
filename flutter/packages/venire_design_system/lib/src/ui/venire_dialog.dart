import 'package:flutter/material.dart';
import 'package:prism_ui/fade_box.dart' as prism_fade;

import '../energy/venire_energy_theme.dart';
import '../energy/widgets/energy_decorators.dart';
import '../expressive_shapes.dart';
import '../expressive_theme_bridge.dart';
import '../motion/venire_motion_theme.dart';
import '../venire_prism_bridge.dart';
import '../venire_prism_motion_wrappers.dart';

import 'package:venire_design_system/icons.dart';

/// 统一 M3E 对话框壳体（融合 Rossi `showCalmDialog` 与 FlClash `FadeScaleEnterBox`）：
/// - 28dp M3E 圆角 + `surfaceContainerLow` 表面层级（与内部 `M3EListItem` / `ConnectedButtonGroup`
///   的 `surfaceContainerHigh` 形成清晰阶梯）；
/// - EnergyUI 下自动呈现中性深灰/纯白发丝边框壳体、顶部全光谱能量微光线与 1+1=3 交叠图标；
/// - 内置标题、副标题、可选头部图标、可滚动正文与底部操作栏；
/// - 自动包裹 `VenireExpressiveThemeBridge` + `VenirePrismThemeBridge` 保证弹层内所有 M3E 与 PrismUI 原语开箱即用。
class VenireDialogShell extends StatelessWidget {
  const VenireDialogShell({
    super.key,
    required this.title,
    required this.child,
    this.subtitle,
    this.icon,
    this.energyFamily,
    this.actions = const [],
    this.maxWidth = 480,
    this.scrollable = true,
  });

  final String title;
  final String? subtitle;
  final IconData? icon;
  final VenireEnergyAccentFamily? energyFamily;
  final Widget child;
  final List<Widget> actions;
  final double maxWidth;
  final bool scrollable;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final energy = Theme.of(context).extension<VenireEnergyTheme>();
    final isEnergy = energy != null;
    final isDark = scheme.brightness == Brightness.dark;
    final resolvedFamily = energyFamily ?? VenireEnergyScope.of(context);

    return VenireExpressiveThemeBridge(
      child: VenirePrismThemeBridge(
        child: Dialog(
          backgroundColor: isEnergy
              ? (isDark ? const Color(0xFF101216) : Colors.white)
              : scheme.surfaceContainerLow,
          surfaceTintColor: Colors.transparent,
          elevation: isEnergy ? 0 : 6,
          clipBehavior: Clip.antiAlias,
          shape: isEnergy
              ? RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(
                    VenireShapes.extraLargeIncreased,
                  ),
                  side: BorderSide(color: scheme.outlineVariant),
                )
              : VenireShapes.allShape(VenireShapes.extraLargeIncreased),
          insetPadding: const EdgeInsets.symmetric(
            horizontal: 24,
            vertical: 24,
          ),
          child: ConstrainedBox(
            constraints: BoxConstraints(maxWidth: maxWidth),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (isEnergy) const VenireEnergyHeaderHorizon(height: 2.2),
                Flexible(
                  child: Padding(
                    padding: EdgeInsets.fromLTRB(
                      22,
                      isEnergy ? 14 : 20,
                      22,
                      18,
                    ),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Row(
                          children: [
                            if (icon != null) ...[
                              if (isEnergy)
                                VenireEnergyOverlapBadge(
                                  icon: icon!,
                                  family: resolvedFamily,
                                  size: 36,
                                )
                              else
                                Container(
                                  width: 36,
                                  height: 36,
                                  decoration: BoxDecoration(
                                    color: scheme.primaryContainer,
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  alignment: Alignment.center,
                                  child: VenireAutoGlyphIcon.fromIconData(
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
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                  if (subtitle != null &&
                                      subtitle!.isNotEmpty) ...[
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
  VenireEnergyAccentFamily? energyFamily,
  List<Widget> Function(BuildContext dialogContext)? actionsBuilder,
  double maxWidth = 480,
  bool barrierDismissible = true,
  bool scrollable = true,
}) {
  final inheritedFamily = energyFamily ?? VenireEnergyScope.maybeOf(context);
  return showVenireFloatingDialog<T>(
    context: context,
    dismissible: barrierDismissible,
    child: Builder(
      builder: (dialogContext) => VenireDialogShell(
        title: title,
        subtitle: subtitle,
        icon: icon,
        energyFamily: inheritedFamily,
        maxWidth: maxWidth,
        scrollable: scrollable,
        actions: actionsBuilder?.call(dialogContext) ?? const [],
        child: builder(dialogContext),
      ),
    ),
  );
}

/// 统一浮层入口（适用于自定义面板、快捷中枢、无固定标题壳的悬浮层）：
/// - 自动包裹 `VenireExpressiveThemeBridge` + `VenirePrismThemeBridge` 与 `FadeScaleEnterBox`；
/// - 自动透传或覆盖 [VenireEnergyScope]，确保弹窗内 EnergyUI 控件与触发功能区色族一致；
/// - 自动遵循 [VenireMotionTheme] 与 `MediaQuery.disableAnimationsOf`，在 `off` 档位零帧直出。
Future<T?> showVenireOverlay<T>({
  required BuildContext context,
  required WidgetBuilder builder,
  VenireEnergyAccentFamily? energyFamily,
  bool barrierDismissible = true,
  Color? barrierColor,
  AlignmentGeometry alignment = Alignment.center,
}) {
  final motion = VenireMotionTheme.of(context);
  final scheme = Theme.of(context).colorScheme;
  final inheritedFamily = energyFamily ?? VenireEnergyScope.maybeOf(context);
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
    pageBuilder: (overlayContext, _, _) {
      Widget content = Builder(builder: builder);
      if (inheritedFamily != null) {
        content = VenireEnergyScope(family: inheritedFamily, child: content);
      }
      return VenireExpressiveThemeBridge(
        child: VenirePrismThemeBridge(
          child: SafeArea(
            child: Align(alignment: alignment, child: content),
          ),
        ),
      );
    },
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
