import 'package:flutter/material.dart';

import '../expressive_motion.dart';
import '../expressive_shapes.dart';
import 'calm_button.dart';
import 'calm_feedback.dart' show CalmTone;
import 'theme/calm_theme.dart';

import 'package:venire_design_system/icons.dart';
/// 基础弹窗容器（桌面居中圆角卡片 / 手机底部带抓手滑出，头部严格居中对齐）。
class CalmDialogSurface extends StatelessWidget {
  const CalmDialogSurface({
    super.key,
    required this.title,
    required this.body,
    this.subtitle,
    this.icon,
    this.badge,
    this.tone = CalmTone.info,
    this.actions = const [],
    this.onClose,
    this.isBottomSheet = false,
  });

  final String title;
  final String? subtitle;
  final IconData? icon;
  final String? badge;
  final CalmTone tone;
  final Widget body;
  final List<Widget> actions;
  final VoidCallback? onClose;
  final bool isBottomSheet;

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    final badgeFontSize = m.isMobile ? m.badge : 10.0;
    final (iconBg, iconFg) = switch (tone) {
      CalmTone.danger => (c.dangerSoft, c.danger),
      CalmTone.warning => (c.warningSoft, c.warning),
      CalmTone.success => (c.successSoft, c.success),
      CalmTone.info => (c.accentSoft, c.accent),
    };

    final radius = isBottomSheet
        ? const BorderRadius.vertical(top: Radius.circular(24))
        : BorderRadius.circular(20);
    final shape = VenireShapes.shapeOf(radius);

    return Container(
      decoration: ShapeDecoration(
        color: c.surface,
        shape: shape,
        shadows: c.shadowMd,
      ),
      foregroundDecoration: ShapeDecoration(
        shape: shape.copyWith(side: BorderSide(color: c.border)),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (isBottomSheet)
            Center(
              child: Container(
                margin: const EdgeInsets.only(top: 10),
                width: 36,
                height: 4,
                decoration: ShapeDecoration(
                  color: c.borderStrong,
                  shape: VenireShapes.pillShape,
                ),
              ),
            ),
          Padding(
            padding: const EdgeInsets.fromLTRB(18, 16, 14, 10),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                if (icon != null) ...[
                  Container(
                    width: m.isPhone ? 38 : 34,
                    height: m.isPhone ? 38 : 34,
                    decoration: ShapeDecoration(
                      color: iconBg,
                      shape: VenireShapes.allShape(11),
                    ),
                    alignment: Alignment.center,
                    child: VenireAutoGlyphIcon.fromIconData(icon, size: m.isPhone ? 20 : 18, color: iconFg),
                  ),
                  const SizedBox(width: 11),
                ],
                Expanded(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.center,
                        children: [
                          Flexible(
                            child: Text(
                              title,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: m.appBarTitle,
                                fontWeight: FontWeight.w600,
                                color: c.text,
                                height: 1.25,
                              ),
                            ),
                          ),
                          if (badge != null) ...[
                            const SizedBox(width: 8),
                            Container(
                              constraints: BoxConstraints(
                                minHeight: m.isPhone ? 22 : 18,
                              ),
                              padding: const EdgeInsets.symmetric(
                                horizontal: 7,
                                vertical: 2,
                              ),
                              decoration: ShapeDecoration(
                                color: c.accentSoft,
                                shape: VenireShapes.pillShape,
                              ),
                              alignment: Alignment.center,
                              child: Text(
                                badge!,
                                textHeightBehavior: kCalmTextHeightBehavior,
                                strutStyle: calmStrut(badgeFontSize),
                                style: TextStyle(
                                  fontSize: badgeFontSize,
                                  fontWeight: FontWeight.w600,
                                  color: c.accent,
                                  height: 1.2,
                                  leadingDistribution:
                                      TextLeadingDistribution.even,
                                ),
                              ),
                            ),
                          ],
                        ],
                      ),
                      if (subtitle != null) ...[
                        const SizedBox(height: 2),
                        Text(
                          subtitle!,
                          style: TextStyle(
                            fontSize: m.label,
                            color: c.text3,
                            height: 1.3,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                if (onClose != null) ...[
                  const SizedBox(width: 6),
                  CalmIconButton(icon: Icons.close_rounded, onPressed: onClose),
                ],
              ],
            ),
          ),
          Flexible(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(18, 4, 18, 16),
              child: DefaultTextStyle.merge(
                style: TextStyle(fontSize: m.body, color: c.text, height: 1.45),
                child: body,
              ),
            ),
          ),
          if (actions.isNotEmpty)
            Container(
              width: double.infinity,
              color: c.bg.withValues(alpha: 0.65),
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
              // Wrap 而非 Row：窄屏下多个长按钮文案会自动换行，不会横向溢出。
              child: Wrap(
                alignment: WrapAlignment.end,
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: 8,
                runSpacing: 8,
                children: actions,
              ),
            ),
        ],
      ),
    );
  }
}

/// 统一自适应弹窗入口：窄屏手机底部弹出，平板与桌面端居中卡片弹出。
///
/// [barrierDismissible] 为 false 时不显示右上角关闭叉，点击遮罩也不关闭；
/// [preventPop] 为 true 时会拦截系统返回手势，适用于不可中断的加载弹窗。
///
/// 返回的 Future 在弹窗**完全退场**后才完成：路由的 `push` future 在 `pop()`
/// 瞬间就完成，此时退场动画仍在跑、弹窗子树还在重建，调用方若在这里
/// `controller.dispose()` 就会撞上
/// `A TextEditingController was used after being disposed.`。
/// 这里改为 push 后再等 [TransitionRoute.completed]（在 overlayEntries 全部
/// unmount 之后才完成），让所有调用方 `await showCalmDialog(...)` 之后立刻
/// 释放 controller 都是安全的。
Future<T?> showCalmDialog<T>(
  BuildContext context, {
  required String title,
  required WidgetBuilder bodyBuilder,
  String? subtitle,
  IconData? icon,
  String? badge,
  CalmTone tone = CalmTone.info,
  List<Widget> Function(BuildContext dialogContext)? actionsBuilder,
  double maxWidth = 420,
  bool barrierDismissible = true,
  bool preventPop = false,
  bool? useRootNavigator,
}) async {
  final isPhone = MediaQuery.sizeOf(context).width < 600;

  Widget surfaceOf(BuildContext ctx) {
    final surface = CalmDialogSurface(
      title: title,
      subtitle: subtitle,
      icon: icon,
      badge: badge,
      tone: tone,
      isBottomSheet: isPhone,
      onClose: barrierDismissible ? () => Navigator.of(ctx).pop() : null,
      body: bodyBuilder(ctx),
      actions: actionsBuilder?.call(ctx) ?? const [],
    );
    if (!preventPop) return surface;
    return PopScope(canPop: false, child: surface);
  }

  // 与 showCalmDialog 的旧实现保持同一 Navigator：
  // showDialog 默认 useRootNavigator: true，showModalBottomSheet 默认 false。
  final navigator = Navigator.of(
    context,
    rootNavigator: useRootNavigator ?? !isPhone,
  );
  // 跨 Navigator 边界也要把主题与 CalmColors 一起带进弹窗子树。
  final themes = InheritedTheme.capture(from: context, to: navigator.context);
  final localizations = MaterialLocalizations.of(context);

  final TransitionRoute<T> route;
  if (isPhone) {
    route = ModalBottomSheetRoute<T>(
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      isDismissible: barrierDismissible,
      enableDrag: barrierDismissible,
      capturedThemes: themes,
      barrierLabel: localizations.scrimLabel,
      barrierOnTapHint: localizations.scrimOnTapHint(
        localizations.bottomSheetLabel,
      ),
      modalBarrierColor: Theme.of(context).bottomSheetTheme.modalBarrierColor,
      builder: (ctx) => Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(ctx).bottom),
        child: SafeArea(top: false, child: surfaceOf(ctx)),
      ),
    );
  } else {
    route = DialogRoute<T>(
      context: context,
      barrierDismissible: barrierDismissible,
      barrierColor: context.calm.shadowColor.withValues(alpha: 0.28),
      themes: themes,
      builder: (ctx) => Dialog(
        backgroundColor: Colors.transparent,
        elevation: 0,
        insetPadding: const EdgeInsets.all(24),
        child: ConstrainedBox(
          constraints: BoxConstraints(maxWidth: maxWidth),
          child: surfaceOf(ctx),
        ),
      ),
    );
  }

  final result = await navigator.push<T>(route);
  // push 的 future 在 pop() 瞬间完成，completed 在路由 dispose（子树已
  // unmount）后才完成，这里必须等它，否则调用方的 controller.dispose() 会
  // 撞上退场动画期间的 CalmTextField 重建。
  await route.completed;
  return result;
}

/// 自适应抽屉：手机底部滑出 BottomSheet，平板与桌面右侧滑出 SideSheet。
Future<T?> showCalmSheet<T>(
  BuildContext context, {
  required String title,
  required WidgetBuilder builder,
  double desktopWidth = 340,
}) {
  final isPhone = MediaQuery.sizeOf(context).width < 600;
  if (isPhone) {
    return showModalBottomSheet<T>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => SafeArea(
        top: false,
        child: CalmDialogSurface(
          title: title,
          isBottomSheet: true,
          onClose: () => Navigator.of(ctx).pop(),
          body: builder(ctx),
        ),
      ),
    );
  }

  return showGeneralDialog<T>(
    context: context,
    barrierDismissible: true,
    barrierLabel: 'close',
    barrierColor: context.calm.shadowColor.withValues(alpha: 0.26),
    transitionDuration: VenireMotion.defaultEffects,
    pageBuilder: (ctx, _, _) => Align(
      alignment: Alignment.centerRight,
      child: Material(
        color: Colors.transparent,
        child: Container(
          width: desktopWidth,
          height: double.infinity,
          decoration: ShapeDecoration(
            color: ctx.calm.surface,
            shape: VenireShapes.allShape(0),
            shadows: ctx.calm.shadowMd,
          ),
          child: SafeArea(
            child: Column(
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(18, 14, 12, 12),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text(
                          title,
                          style: TextStyle(
                            fontSize: ctx.calmMetrics.appBarTitle,
                            fontWeight: FontWeight.w600,
                            color: ctx.calm.text,
                          ),
                        ),
                      ),
                      CalmIconButton(
                        icon: Icons.close_rounded,
                        onPressed: () => Navigator.of(ctx).pop(),
                      ),
                    ],
                  ),
                ),
                Divider(height: 1, color: ctx.calm.border),
                Expanded(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.all(18),
                    child: DefaultTextStyle.merge(
                      style: TextStyle(
                        fontSize: ctx.calmMetrics.body,
                        color: ctx.calm.text,
                        height: 1.45,
                      ),
                      child: builder(ctx),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    ),
    transitionBuilder: (_, anim, _, child) {
      final curved = CurvedAnimation(
        parent: anim,
        curve: VenireMotion.standardSpatialCurve,
      );
      return SlideTransition(
        position: Tween<Offset>(
          begin: const Offset(1, 0),
          end: Offset.zero,
        ).animate(curved),
        child: child,
      );
    },
  );
}
