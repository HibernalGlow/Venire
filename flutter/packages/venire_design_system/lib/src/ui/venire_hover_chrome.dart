import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';

import '../motion/venire_motion_role.dart';

import '../expressive_motion.dart';
import '../motion/venire_motion_theme.dart';
import 'venire_connected_button_group.dart';
import 'venire_surface.dart';

import 'package:venire_design_system/icons.dart';
/// Material 3 Expressive 悬停浮现容器：
/// - 静止态隐藏浮层并透传指针事件，让媒体画布获得最大展示空间；
/// - 指针进入触发区（全区域或顶部触发带）或浮层本身时，以 M3E 弹簧曲线平滑位移 + 缩放 + 淡入；
/// - 移动端/触屏可设 `alwaysVisible: true` 保持常显。
class VenireHoverRevealOverlay extends StatefulWidget {
  const VenireHoverRevealOverlay({
    super.key,
    required this.child,
    required this.overlay,
    this.alignment = Alignment.topCenter,
    this.padding = const EdgeInsets.all(10),
    this.hiddenOffset = const Offset(0, -0.18),
    this.hiddenScale = 0.96,
    this.triggerHeight,
    this.alwaysVisible = false,
    this.overlayKey,
  });

  final Widget child;
  final Widget overlay;
  final AlignmentGeometry alignment;
  final EdgeInsetsGeometry padding;

  /// 隐藏时的相对位移（如顶部栏 `Offset(0, -0.18)`、左上角胶囊 `Offset(-0.1, 0)`）。
  final Offset hiddenOffset;
  final double hiddenScale;

  /// 指定后仅在顶部 `triggerHeight` 区域内触发悬停显现（不遮挡下方内容点击与拖拽）；
  /// 为 null 时整个 [child] 区域悬停即显现。
  final double? triggerHeight;
  final bool alwaysVisible;
  final Key? overlayKey;

  @override
  State<VenireHoverRevealOverlay> createState() =>
      _VenireHoverRevealOverlayState();
}

class _VenireHoverRevealOverlayState extends State<VenireHoverRevealOverlay> {
  bool _zoneHovered = false;
  bool _overlayHovered = false;

  bool get _visible => widget.alwaysVisible || _zoneHovered || _overlayHovered;

  void _setZoneHovered(bool value) {
    if (_zoneHovered == value) return;
    setState(() => _zoneHovered = value);
  }

  void _setOverlayHovered(bool value) {
    if (_overlayHovered == value) return;
    setState(() => _overlayHovered = value);
  }

  @override
  Widget build(BuildContext context) {
    final motion = VenireMotionTheme.of(context);
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    final effectsDuration = reduceMotion
        ? Duration.zero
        : VenireMotion.fastEffects;
    final spatialDuration = reduceMotion
        ? Duration.zero
        : motion.effectiveSpatial(context);
    final spatialCurve = motion.effectiveSpatialCurve(context);
    final visible = _visible;

    final revealedOverlay = Align(
      alignment: widget.alignment,
      child: Padding(
        padding: widget.padding,
        child: MouseRegion(
          key: widget.overlayKey,
          opaque: visible,
          onEnter: (_) => _setOverlayHovered(true),
          onExit: (_) => _setOverlayHovered(false),
          child: IgnorePointer(
            ignoring: !visible,
            child: AnimatedSlide(
              offset: visible ? Offset.zero : widget.hiddenOffset,
              duration: spatialDuration,
              curve: spatialCurve,
              child: AnimatedScale(
                scale: visible ? 1.0 : widget.hiddenScale,
                duration: spatialDuration,
                curve: spatialCurve,
                child: AnimatedOpacity(
                  opacity: visible ? 1.0 : 0.0,
                  duration: effectsDuration,
                  curve: VenireMotion.standardSpatialCurve,
                  child: widget.overlay,
                ),
              ),
            ),
          ),
        ),
      ),
    );

    if (widget.triggerHeight != null) {
      return Stack(
        fit: StackFit.expand,
        children: [
          widget.child,
          if (!widget.alwaysVisible)
            Positioned(
              top: 0,
              left: 0,
              right: 0,
              height: widget.triggerHeight!,
              child: MouseRegion(
                opaque: false,
                hitTestBehavior: HitTestBehavior.translucent,
                onEnter: (_) => _setZoneHovered(true),
                onExit: (_) => _setZoneHovered(false),
                child: const SizedBox.expand(),
              ),
            ),
          revealedOverlay,
        ],
      );
    }

    return MouseRegion(
      onEnter: (_) => _setZoneHovered(true),
      onExit: (_) => _setZoneHovered(false),
      child: Stack(
        fit: StackFit.expand,
        children: [widget.child, revealedOverlay],
      ),
    );
  }
}

/// Material 3 Expressive 悬浮面板顶栏：
/// - 采用超椭圆悬浮胶囊承载标题徽章与右侧 [ConnectedButtonGroup] 连接式动作组；
/// - 配合 [VenireHoverRevealOverlay] 可在画布顶部悬停浮现，不占用静态纵向空间。
class VenireExpressiveFloatingHeader extends StatelessWidget {
  const VenireExpressiveFloatingHeader({
    super.key,
    required this.title,
    required this.icon,
    required this.actions,
    this.useTertiaryAccent = false,
    this.actionSize = ConnectedButtonSize.xs,
  });

  final String title;
  final IconData icon;
  final List<ConnectedButtonItem> actions;
  final bool useTertiaryAccent;
  final ConnectedButtonSize actionSize;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final badgeBg = useTertiaryAccent
        ? scheme.tertiaryContainer
        : scheme.primaryContainer;
    final badgeFg = useTertiaryAccent
        ? scheme.onTertiaryContainer
        : scheme.onPrimaryContainer;
    final shape = RoundedSuperellipseBorder(
      borderRadius: BorderRadius.circular(22),
      side: BorderSide(color: scheme.outlineVariant.withValues(alpha: 0.28)),
    );

    return Material(
      color: scheme.surfaceContainerHigh.withValues(alpha: 0.92),
      elevation: 4,
      shadowColor: scheme.shadow.withValues(alpha: 0.22),
      shape: shape,
      clipBehavior: Clip.antiAlias,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(8, 6, 8, 6),
        child: Row(
          children: [
            Container(
              width: 30,
              height: 30,
              decoration: ShapeDecoration(
                color: badgeBg,
                shape: RoundedSuperellipseBorder(
                  borderRadius: BorderRadius.circular(11),
                ),
              ),
              alignment: Alignment.center,
              child: VenireAutoGlyphIcon.fromIconData(icon, size: 16, color: badgeFg),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                title,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: Theme.of(context).textTheme.titleSmall
                    ?.copyWith(fontWeight: FontWeight.w700),
              ),
            ),
            if (actions.isNotEmpty) ...[
              const SizedBox(width: 8),
              ConnectedButtonGroup(
                size: actionSize,
                style: ConnectedButtonStyle.tonal,
                spacing: 2,
                items: actions,
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// Material 3 Expressive 悬停返回胶囊（复用 [VenireInteractiveSurface] 按压超椭圆形变与弹簧反馈）。
class VenireHoverBackPill extends StatelessWidget {
  const VenireHoverBackPill({
    super.key,
    required this.label,
    required this.onTap,
    this.icon = Icons.arrow_back_rounded,
  });

  final String label;
  final VoidCallback onTap;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return VenireInteractiveSurface(
      onTap: onTap,
      radius: 999,
      pressedRadius: 12,
      color: scheme.surfaceContainerHigh.withValues(alpha: 0.90),
      side: BorderSide(color: scheme.outlineVariant.withValues(alpha: 0.28)),
      padding: const EdgeInsets.fromLTRB(10, 7, 14, 7),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          VenireAutoGlyphIcon.fromIconData(icon, size: 16, color: scheme.onSurface),
          const SizedBox(width: 4),
          Text(
            label,
            style: Theme.of(context).textTheme.labelMedium?.copyWith(
              color: scheme.onSurface,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}


/// 统一的无弹跳悬停进度容器（替代 Rossi `JellyHover`）：
/// 消费 `VenireMotionRole.microEffect` 将 0..1 悬停进度回传给 [builder]，不改变点击目标尺寸。
class VenireHoverProgress extends StatefulWidget {
  const VenireHoverProgress({
    super.key,
    required this.builder,
    this.strength = 0.03,
    this.enabled = true,
  });

  static const double hoverScale = 0.03;

  final Widget Function(BuildContext context, double swellX, double swellY)
  builder;
  final double strength;
  final bool enabled;

  @override
  State<VenireHoverProgress> createState() => _VenireHoverProgressState();
}

class _VenireHoverProgressState extends State<VenireHoverProgress> {
  bool _hovered = false;

  void _setHovered(bool hovered) {
    if (!widget.enabled || _hovered == hovered) return;
    setState(() => _hovered = hovered);
  }

  @override
  Widget build(BuildContext context) {
    final spec = VenireMotionRegistry.resolve(
      context,
      VenireMotionRole.microEffect,
    );
    final active = widget.enabled && !spec.isInstant;
    final target = active && _hovered ? 1.0 : 0.0;
    return MouseRegion(
      opaque: false,
      onEnter: active ? (e) { if (e.kind != PointerDeviceKind.touch) _setHovered(true); } : null,
      onExit: active ? (e) { if (e.kind != PointerDeviceKind.touch) _setHovered(false); } : null,
      child: TweenAnimationBuilder<double>(
        tween: Tween<double>(end: target),
        duration: spec.duration,
        curve: spec.curve,
        builder: (context, progress, _) => widget.builder(context, progress, progress),
      ),
    );
  }
}
