import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/gestures.dart';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:pie_menu/pie_menu.dart';

import '../expressive_motion.dart';
import '../expressive_shapes.dart';
import '../venire_more_menu.dart';
import 'venire_chips_and_badges.dart';
import 'venire_connected_button_group.dart';
import 'venire_surface.dart';

part 'venire_control_dial_customizer.dart';
part 'venire_control_dial_swipe.dart';

/// 通用悬浮轮盘 / 底栏操控形态与停靠位置（供 Ptilo / Rossi / Fushi 等全平台复用）。
enum VenireControlDialPlacement {
  auto('auto', '自动（移动左下轮盘 / 桌面展开条）', '自动'),
  dialBottomRight('dial_bottom_right', '右下角轮盘', '右下轮盘'),
  dialBottomLeft('dial_bottom_left', '左下角轮盘', '左下轮盘'),
  barBottomCenter('bar_bottom_center', '底部展开条', '底部展开'),
  barBottomLeft('bar_bottom_left', '左下紧凑条', '左下紧凑'),
  barBottomRight('bar_bottom_right', '右下紧凑条', '右下紧凑');

  const VenireControlDialPlacement(
    this.storageKey,
    this.label,
    this.shortLabel,
  );

  final String storageKey;
  final String label;
  final String shortLabel;

  VenireControlDialPlacement resolve({required bool isPhone}) {
    if (this != VenireControlDialPlacement.auto) return this;
    return isPhone
        ? VenireControlDialPlacement.dialBottomLeft
        : VenireControlDialPlacement.barBottomCenter;
  }

  bool isDial({required bool isPhone}) {
    final resolved = resolve(isPhone: isPhone);
    return resolved == VenireControlDialPlacement.dialBottomRight ||
        resolved == VenireControlDialPlacement.dialBottomLeft;
  }

  bool isRightAnchored({required bool isPhone}) {
    final resolved = resolve(isPhone: isPhone);
    return resolved != VenireControlDialPlacement.dialBottomLeft &&
        resolved != VenireControlDialPlacement.barBottomLeft;
  }

  static VenireControlDialPlacement fromStorage(String? raw) =>
      values.firstWhere(
        (e) => e.storageKey == raw,
        orElse: () => VenireControlDialPlacement.auto,
      );
}

/// 轮盘可绑定的通用动作描述。
@immutable
class VenireControlDialActionSpec<T> {
  const VenireControlDialActionSpec({
    required this.value,
    required this.label,
    required this.icon,
    this.badgeCount = 0,
    this.enabled = true,
    this.isNone = false,
  });

  final T value;
  final String label;
  final IconData icon;
  final int badgeCount;
  final bool enabled;

  /// 为 true 时表示「无操作」空槽位，轮盘展开时自动隐藏该扇叶。
  final bool isNone;
}

/// 轮盘通用绑定与手感参数模型（领域无关）。
@immutable
class VenireControlDialBindings<T> {
  const VenireControlDialBindings({
    required this.placement,
    required this.tapAction,
    required this.horizontalAction,
    required this.diagonalAction,
    required this.upAction,
    required this.extraAction,
    this.radius = 92.0,
    this.buttonSize = 52.0,
    this.longPressDelayMs = 140,
    this.hapticsEnabled = true,
  });

  final VenireControlDialPlacement placement;
  final T tapAction;
  final T horizontalAction;
  final T diagonalAction;
  final T upAction;
  final T extraAction;
  final double radius;
  final double buttonSize;
  final int longPressDelayMs;
  final bool hapticsEnabled;

  VenireControlDialBindings<T> copyWith({
    VenireControlDialPlacement? placement,
    T? tapAction,
    T? horizontalAction,
    T? diagonalAction,
    T? upAction,
    T? extraAction,
    double? radius,
    double? buttonSize,
    int? longPressDelayMs,
    bool? hapticsEnabled,
  }) => VenireControlDialBindings<T>(
    placement: placement ?? this.placement,
    tapAction: tapAction ?? this.tapAction,
    horizontalAction: horizontalAction ?? this.horizontalAction,
    diagonalAction: diagonalAction ?? this.diagonalAction,
    upAction: upAction ?? this.upAction,
    extraAction: extraAction ?? this.extraAction,
    radius: radius ?? this.radius,
    buttonSize: buttonSize ?? this.buttonSize,
    longPressDelayMs: longPressDelayMs ?? this.longPressDelayMs,
    hapticsEnabled: hapticsEnabled ?? this.hapticsEnabled,
  );
}

/// Venire 公共 M3E Expressive 径向操控轮盘：
/// - 统一封装 `PieMenu` 径向扇叶展开 + M3E 超椭圆拇指按钮 + 底部展开/紧凑条自动回落；
/// - 任何业务模块只需提供动作枚举与 `actionSpecBuilder` 即可复用完整轮盘交互与设置自定义面板。
class VenireControlDial<T> extends StatelessWidget {
  const VenireControlDial({
    super.key,
    required this.bindings,
    required this.isPhone,
    required this.actionSpecBuilder,
    required this.onDispatchAction,
    required this.bottomBarBuilder,
    this.dialKey,
    this.thumbBadgeCount = 0,
    this.bottomInset = 16.0,
  });

  final VenireControlDialBindings<T> bindings;
  final bool isPhone;
  final VenireControlDialActionSpec<T> Function(T action) actionSpecBuilder;
  final ValueChanged<T> onDispatchAction;
  final Widget Function(BuildContext context, {required bool compactCorner})
  bottomBarBuilder;
  final Key? dialKey;
  final int thumbBadgeCount;
  final double bottomInset;

  @override
  Widget build(BuildContext context) {
    final resolved = bindings.placement.resolve(isPhone: isPhone);
    switch (resolved) {
      case VenireControlDialPlacement.barBottomCenter:
        return Align(
          alignment: Alignment.bottomCenter,
          child: SafeArea(
            child: Padding(
              padding: EdgeInsets.only(bottom: bottomInset),
              child: bottomBarBuilder(context, compactCorner: false),
            ),
          ),
        );
      case VenireControlDialPlacement.barBottomLeft:
      case VenireControlDialPlacement.barBottomRight:
        final isRight = resolved == VenireControlDialPlacement.barBottomRight;
        return Align(
          alignment: isRight ? Alignment.bottomRight : Alignment.bottomLeft,
          child: SafeArea(
            child: Padding(
              padding: EdgeInsets.fromLTRB(
                isRight ? 12 : 16,
                0,
                isRight ? 16 : 12,
                bottomInset,
              ),
              child: bottomBarBuilder(context, compactCorner: true),
            ),
          ),
        );
      case VenireControlDialPlacement.dialBottomRight:
      case VenireControlDialPlacement.dialBottomLeft:
      case VenireControlDialPlacement.auto:
        final anchoredRight =
            resolved != VenireControlDialPlacement.dialBottomLeft;
        return _buildPieDial(context, anchoredRight: anchoredRight);
    }
  }

  Widget _buildPieDial(BuildContext context, {required bool anchoredRight}) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final brightness = Theme.of(context).brightness;

    // 扇叶按角度排列：
    // - 右下角：90°(向上) -> 135°(45°斜向) -> 180°(平行横向) -> 扩展
    // - 左下角：0°(平行横向) -> 45°(45°斜向) -> 90°(向上) -> 扩展
    final orderedValues = anchoredRight
        ? <T>[
            bindings.upAction,
            bindings.diagonalAction,
            bindings.horizontalAction,
            bindings.extraAction,
          ]
        : <T>[
            bindings.horizontalAction,
            bindings.diagonalAction,
            bindings.upAction,
            bindings.extraAction,
          ];
    final activeSpecs = <VenireControlDialActionSpec<T>>[
      for (final val in orderedValues)
        () {
          final spec = actionSpecBuilder(val);
          return spec;
        }(),
    ].where((s) => !s.isNone).toList(growable: false);

    final angleDiff = activeSpecs.length <= 3 ? 45.0 : 32.0;
    final customAngle = anchoredRight ? 135.0 : 45.0;
    final effectiveRadius = bindings.radius.clamp(72.0, 128.0);
    final effectiveButtonSize = bindings.buttonSize.clamp(42.0, 64.0);
    final effectiveDelay = Duration(
      milliseconds: bindings.longPressDelayMs.clamp(60, 400),
    );

    final pieTheme = PieTheme(
      brightness: brightness,
      overlayColor: scheme.scrim.withValues(
        alpha: brightness == Brightness.dark ? 0.42 : 0.24,
      ),
      overlayStyle: PieOverlayStyle.behind,
      radius: effectiveRadius,
      buttonSize: effectiveButtonSize,
      pointerSize: 36,
      customAngle: customAngle,
      customAngleAnchor: PieAnchor.center,
      customAngleDiff: angleDiff,
      menuAlignment: Alignment.center,
      longPressShowsMenu: true,
      longPressDuration: effectiveDelay,
      regularPressShowsMenu: false,
      rightClickShowsMenu: true,
      leftClickShowsMenu: true,
      childBounceEnabled: true,
      childTiltEnabled: true,
      childBounceFactor: 0.92,
      childBounceDuration: const Duration(milliseconds: 140),
      fadeDuration: const Duration(milliseconds: 180),
      hoverDuration: const Duration(milliseconds: 160),
      pointerDecoration: BoxDecoration(
        shape: BoxShape.circle,
        color: scheme.primary.withValues(alpha: 0.16),
        border: Border.all(
          color: scheme.primary.withValues(alpha: 0.65),
          width: 1.5,
        ),
      ),
      buttonTheme: PieButtonTheme(
        backgroundColor: scheme.surfaceContainerHighest,
        iconColor: scheme.onSurface,
        decoration: BoxDecoration(
          color: scheme.surfaceContainerHighest,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(
            color: scheme.outlineVariant.withValues(alpha: 0.55),
          ),
          boxShadow: [
            BoxShadow(
              color: scheme.shadow.withValues(alpha: 0.18),
              blurRadius: 10,
              offset: const Offset(0, 4),
            ),
          ],
        ),
      ),
      buttonThemeHovered: PieButtonTheme(
        backgroundColor: scheme.primary,
        iconColor: scheme.onPrimary,
        decoration: BoxDecoration(
          color: scheme.primary,
          borderRadius: BorderRadius.circular(14),
          boxShadow: [
            BoxShadow(
              color: scheme.primary.withValues(alpha: 0.36),
              blurRadius: 14,
              offset: const Offset(0, 5),
            ),
          ],
        ),
      ),
      tooltipTextStyle: textTheme.titleMedium?.copyWith(
        color: scheme.onSurface,
        fontWeight: FontWeight.w800,
      ),
    );

    List<PieAction> pieActions(bool Function() allowMenuSelection) => [
      for (final spec in activeSpecs)
        PieAction.builder(
          tooltip: Material(
            color: scheme.primaryContainer,
            elevation: 3,
            shape: RoundedSuperellipseBorder(
              borderRadius: BorderRadius.circular(VenireShapes.full),
            ),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(spec.icon, size: 16, color: scheme.onPrimaryContainer),
                  const SizedBox(width: 6),
                  Text(
                    spec.label,
                    style: textTheme.labelLarge?.copyWith(
                      color: scheme.onPrimaryContainer,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
          ),
          semanticsLabel: spec.label,
          onSelect: () {
            if (allowMenuSelection() && spec.enabled && !spec.isNone) {
              if (bindings.hapticsEnabled) HapticFeedback.mediumImpact();
              onDispatchAction(spec.value);
            }
          },
          builder: (hovered) {
            final fg = hovered
                ? scheme.onPrimary
                : (spec.enabled
                      ? scheme.onSurface
                      : scheme.onSurfaceVariant.withValues(alpha: 0.4));
            return Stack(
              clipBehavior: Clip.none,
              alignment: Alignment.center,
              children: [
                Icon(spec.icon, size: hovered ? 24 : 21, color: fg),
                if (spec.badgeCount > 0)
                  Positioned(
                    top: -6,
                    right: -6,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 5,
                        vertical: 1,
                      ),
                      decoration: BoxDecoration(
                        color: hovered
                            ? scheme.tertiaryContainer
                            : scheme.primary,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        '${spec.badgeCount}',
                        style: TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.w800,
                          color: hovered
                              ? scheme.onTertiaryContainer
                              : scheme.onPrimary,
                        ),
                      ),
                    ),
                  ),
              ],
            );
          },
        ),
    ];

    final tapSpec = actionSpecBuilder(bindings.tapAction);

    return Align(
      alignment: anchoredRight ? Alignment.bottomRight : Alignment.bottomLeft,
      child: SafeArea(
        child: Padding(
          padding: EdgeInsets.fromLTRB(
            anchoredRight ? 0 : 16,
            0,
            anchoredRight ? 16 : 0,
            bottomInset,
          ),
          child: _VenireControlDialSwipe<T>(
            anchoredRight: anchoredRight,
            bindings: bindings,
            onTrigger: (action) {
              final spec = actionSpecBuilder(action);
              if (!spec.enabled || spec.isNone) return;
              if (bindings.hapticsEnabled) HapticFeedback.mediumImpact();
              onDispatchAction(spec.value);
            },
            builder: (controller, allowMenuSelection) => PieMenu(
              key: dialKey,
              controller: controller,
              theme: pieTheme,
              actions: pieActions(allowMenuSelection),
              onToggle: (open) {
                if (open && bindings.hapticsEnabled) {
                  HapticFeedback.selectionClick();
                }
              },
              onPressed: () {
                if (tapSpec.enabled && !tapSpec.isNone) {
                  if (bindings.hapticsEnabled) HapticFeedback.lightImpact();
                  onDispatchAction(tapSpec.value);
                }
              },
              child: VenireControlDialThumb(
                icon: tapSpec.icon,
                badgeCount: thumbBadgeCount,
                anchoredRight: anchoredRight,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// 公共 M3E 超椭圆轮盘拇指按钮。
class VenireControlDialThumb extends StatelessWidget {
  const VenireControlDialThumb({
    super.key,
    required this.icon,
    this.badgeCount = 0,
    this.anchoredRight = true,
    this.size = 58.0,
  });

  final IconData icon;
  final int badgeCount;
  final bool anchoredRight;
  final double size;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    return Container(
      width: size,
      height: size,
      decoration: ShapeDecoration(
        color: scheme.surfaceContainerHigh,
        shape: RoundedSuperellipseBorder(
          borderRadius: BorderRadius.circular(size * 0.35),
          side: BorderSide(color: scheme.outlineVariant.withValues(alpha: 0.6)),
        ),
        shadows: [
          BoxShadow(
            color: scheme.shadow.withValues(alpha: 0.18),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Stack(
        clipBehavior: Clip.none,
        alignment: Alignment.center,
        children: [
          Icon(icon, size: size * 0.42, color: scheme.onSurface),
          if (badgeCount > 0)
            Positioned(
              top: -4,
              right: anchoredRight ? -4 : null,
              left: anchoredRight ? null : -4,
              child: Container(
                constraints: const BoxConstraints(minWidth: 20, minHeight: 20),
                padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
                decoration: BoxDecoration(
                  color: scheme.primary,
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(color: scheme.surface, width: 1.5),
                ),
                alignment: Alignment.center,
                child: Text(
                  '$badgeCount',
                  style: textTheme.labelSmall?.copyWith(
                    color: scheme.onPrimary,
                    fontWeight: FontWeight.w800,
                    fontSize: 10,
                    height: 1.1,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// 轮盘实时交互预览舞台：随停靠位置、半径、扇叶尺寸和槽位绑定实时变化。
class VenireControlDialPreview<T> extends StatelessWidget {
  const VenireControlDialPreview({
    super.key,
    required this.bindings,
    required this.actionSpecBuilder,
    this.previewIsPhone = true,
  });

  final VenireControlDialBindings<T> bindings;
  final VenireControlDialActionSpec<T> Function(T action) actionSpecBuilder;
  final bool previewIsPhone;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final resolved = bindings.placement.resolve(isPhone: previewIsPhone);
    final isDial = resolved.isDial(isPhone: previewIsPhone);
    final isRight = resolved.isRightAnchored(isPhone: previewIsPhone);
    final tapSpec = actionSpecBuilder(bindings.tapAction);

    final orderedValues = isRight
        ? <T>[
            bindings.upAction,
            bindings.diagonalAction,
            bindings.horizontalAction,
            bindings.extraAction,
          ]
        : <T>[
            bindings.horizontalAction,
            bindings.diagonalAction,
            bindings.upAction,
            bindings.extraAction,
          ];
    final petals = <VenireControlDialActionSpec<T>>[
      for (final v in orderedValues) actionSpecBuilder(v),
    ].where((s) => !s.isNone).toList(growable: false);

    return Container(
      height: 162,
      decoration: ShapeDecoration(
        color: scheme.surfaceContainerLowest,
        shape: RoundedSuperellipseBorder(
          borderRadius: BorderRadius.circular(20),
          side: BorderSide(
            color: scheme.outlineVariant.withValues(alpha: 0.45),
          ),
        ),
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(
        children: [
          Positioned(
            top: 10,
            left: 12,
            right: 12,
            child: Row(
              children: [
                Icon(
                  Icons.visibility_outlined,
                  size: 14,
                  color: scheme.primary,
                ),
                const SizedBox(width: 5),
                Expanded(
                  child: Text(
                    '实时预览 · ${resolved.label}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: textTheme.labelSmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                if (isDial)
                  VenireBadge(
                    label:
                        'R${bindings.radius.round()} · ${bindings.buttonSize.round()}dp',
                    compact: true,
                  ),
              ],
            ),
          ),
          if (isDial)
            _buildDialFanPreview(
              context,
              scheme: scheme,
              textTheme: textTheme,
              anchoredRight: isRight,
              tapSpec: tapSpec,
              petals: petals,
            )
          else
            _buildBarPreview(
              context,
              scheme: scheme,
              resolved: resolved,
              tapSpec: tapSpec,
              petals: petals,
            ),
        ],
      ),
    );
  }

  Widget _buildDialFanPreview(
    BuildContext context, {
    required ColorScheme scheme,
    required TextTheme textTheme,
    required bool anchoredRight,
    required VenireControlDialActionSpec<T> tapSpec,
    required List<VenireControlDialActionSpec<T>> petals,
  }) {
    // 将 72..128dp 半径映射到预览舞台 56..86px 视觉半径
    final visualRadius =
        56.0 + ((bindings.radius.clamp(72.0, 128.0) - 72.0) / 56.0) * 30.0;
    final visualPetalSize =
        28.0 + ((bindings.buttonSize.clamp(42.0, 64.0) - 42.0) / 22.0) * 10.0;
    const thumbSize = 44.0;
    const edgeInset = 22.0;

    return LayoutBuilder(
      builder: (context, constraints) {
        final w = constraints.maxWidth;
        final h = constraints.maxHeight;
        final centerX = anchoredRight
            ? w - edgeInset - thumbSize / 2
            : edgeInset + thumbSize / 2;
        final centerY = h - 16 - thumbSize / 2;

        // Place each petal at the direction its swipe gesture uses (0/45/90°,
        // mirrored when docked right); the swipe-less extra petal sits past 90°.
        double mirror(double deg) => anchoredRight ? 180.0 - deg : deg;
        final slots =
            <
                  ({
                    VenireControlDialActionSpec<T> spec,
                    double deg,
                    bool highlight,
                  })
                >[
                  (
                    spec: actionSpecBuilder(bindings.horizontalAction),
                    deg: mirror(0),
                    highlight: false,
                  ),
                  (
                    spec: actionSpecBuilder(bindings.diagonalAction),
                    deg: mirror(45),
                    highlight: true,
                  ),
                  (
                    spec: actionSpecBuilder(bindings.upAction),
                    deg: mirror(90),
                    highlight: false,
                  ),
                  (
                    spec: actionSpecBuilder(bindings.extraAction),
                    deg: mirror(112.5),
                    highlight: false,
                  ),
                ]
                .where((slot) => !slot.spec.isNone)
                .toList(growable: false);

        return Stack(
          clipBehavior: Clip.none,
          children: [
            // 虚线轨道提示
            Positioned(
              left: centerX - visualRadius,
              top: centerY - visualRadius,
              width: visualRadius * 2,
              height: visualRadius * 2,
              child: IgnorePointer(
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    border: Border.all(
                      color: scheme.primary.withValues(alpha: 0.16),
                      width: 1.2,
                    ),
                  ),
                ),
              ),
            ),
            for (final slot in slots)
              () {
                final deg = slot.deg;
                final rad = deg * math.pi / 180.0;
                // Flutter 坐标系 Y 向下，向上为 -sin
                final px = centerX + math.cos(rad) * visualRadius;
                final py = centerY - math.sin(rad) * visualRadius;
                final spec = slot.spec;
                return AnimatedPositioned(
                  duration: VenireMotion.fastEffects,
                  curve: VenireMotion.fastSpatialCurve,
                  left: px - visualPetalSize / 2,
                  top: py - visualPetalSize / 2,
                  width: visualPetalSize,
                  height: visualPetalSize,
                  child: Tooltip(
                    message: spec.label,
                    child: DecoratedBox(
                      decoration: ShapeDecoration(
                        color: slot.highlight
                            ? scheme.primaryContainer
                            : scheme.surfaceContainerHigh,
                        shape: RoundedSuperellipseBorder(
                          borderRadius: BorderRadius.circular(
                            visualPetalSize * 0.34,
                          ),
                          side: BorderSide(
                            color: slot.highlight
                                ? scheme.primary.withValues(alpha: 0.45)
                                : scheme.outlineVariant.withValues(alpha: 0.5),
                          ),
                        ),
                      ),
                      child: Icon(
                        spec.icon,
                        size: visualPetalSize * 0.5,
                        color: slot.highlight
                            ? scheme.onPrimaryContainer
                            : scheme.onSurface,
                      ),
                    ),
                  ),
                );
              }(),
            // 中心拇指按钮
            AnimatedPositioned(
              duration: VenireMotion.fastEffects,
              curve: VenireMotion.fastSpatialCurve,
              left: centerX - thumbSize / 2,
              top: centerY - thumbSize / 2,
              child: VenireControlDialThumb(
                icon: tapSpec.icon,
                anchoredRight: anchoredRight,
                size: thumbSize,
              ),
            ),
            // 反向空白区提示单击主动作
            Positioned(
              left: anchoredRight ? 14 : null,
              right: anchoredRight ? null : 14,
              bottom: 16,
              child: Column(
                crossAxisAlignment: anchoredRight
                    ? CrossAxisAlignment.start
                    : CrossAxisAlignment.end,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    '单击：${tapSpec.label}',
                    style: textTheme.labelMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: scheme.onSurface,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    '按住滑动展开 ${petals.length} 个扇叶',
                    style: textTheme.labelSmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
          ],
        );
      },
    );
  }

  Widget _buildBarPreview(
    BuildContext context, {
    required ColorScheme scheme,
    required VenireControlDialPlacement resolved,
    required VenireControlDialActionSpec<T> tapSpec,
    required List<VenireControlDialActionSpec<T>> petals,
  }) {
    final alignment = switch (resolved) {
      VenireControlDialPlacement.barBottomLeft => Alignment.bottomLeft,
      VenireControlDialPlacement.barBottomRight => Alignment.bottomRight,
      _ => Alignment.bottomCenter,
    };
    final items = <ConnectedButtonItem>[
      if (!tapSpec.isNone)
        ConnectedButtonItem(
          selected: true,
          icon: Icon(tapSpec.icon),
          label: resolved == VenireControlDialPlacement.barBottomCenter
              ? Text(tapSpec.label)
              : null,
          onPressed: () {},
        ),
      for (final p in petals.take(3))
        ConnectedButtonItem(
          icon: Icon(p.icon),
          tooltip: p.label,
          onPressed: () {},
        ),
    ];

    return Align(
      alignment: alignment,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(14, 0, 14, 18),
        child: Material(
          color: scheme.surfaceContainerHigh,
          shape: RoundedSuperellipseBorder(
            borderRadius: BorderRadius.circular(VenireShapes.full),
            side: BorderSide(
              color: scheme.outlineVariant.withValues(alpha: 0.55),
            ),
          ),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
            child: ConnectedButtonGroup(
              size: ConnectedButtonSize.xs,
              height: 34,
              style: ConnectedButtonStyle.tonal,
              items: items,
            ),
          ),
        ),
      ),
    );
  }
}
