import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/gestures.dart';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:pie_menu/pie_menu.dart';

import '../expressive_motion.dart';
import '../expressive_shapes.dart';
import '../venire_more_menu.dart';
import '../venire_prism_motion.dart';
import 'venire_chips_and_badges.dart';
import 'venire_connected_button_group.dart';
import 'venire_surface.dart';

import 'package:venire_design_system/icons.dart';
part 'venire_control_dial_customizer.dart';
part 'venire_control_dial_swipe.dart';

/// 为包含 [VenireControlDial] 的页面或工作区提供必需的径向菜单画布作用域。
/// 业务模块可直接包裹此组件，无需直接依赖底层 `pie_menu` 包。
class VenireControlDialCanvas extends StatelessWidget {
  const VenireControlDialCanvas({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) => PieCanvas(child: child);
}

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

/// 计算径向扇叶在内侧坐标系下的角度分布（0° 为水平向内，90° 为正上方，>90° 为越过正上方）：
/// - 1..4 个扇叶保留经典 0° / 45° / 90° / 115° 手感；
/// - 5..8 个扇叶在 -10°..120° 扇区内均匀展开，避免挤压重叠。
List<double> computeVenireDialInwardAngles(int count) {
  if (count <= 0) return const [];
  return switch (count) {
    1 => const [45.0],
    2 => const [15.0, 75.0],
    3 => const [0.0, 45.0, 90.0],
    4 => const [0.0, 45.0, 90.0, 115.0],
    _ => List<double>.generate(
      count,
      (i) => -10.0 + (130.0 * i) / (count - 1),
      growable: false,
    ),
  };
}

/// 轮盘通用绑定与手感参数模型（领域无关，支持 1..8 个可拓展径向扇叶槽位 + 1 个中心单击动作）。
@immutable
class VenireControlDialBindings<T> {
  VenireControlDialBindings({
    required this.placement,
    required this.tapAction,
    List<T>? radialActions,
    T? horizontalAction,
    T? diagonalAction,
    T? upAction,
    T? extraAction,
    this.radius = 92.0,
    this.buttonSize = 52.0,
    this.longPressDelayMs = 140,
    this.hapticsEnabled = true,
    this.barDisplayMode = ConnectedButtonDisplayMode.selectedLabel,
  }) : radialActions = List<T>.unmodifiable(
         (radialActions ??
                 <T>[
                   if (horizontalAction != null) horizontalAction,
                   if (diagonalAction != null) diagonalAction,
                   if (upAction != null) upAction,
                   if (extraAction != null) extraAction,
                 ])
             .take(maxRadialSlots),
       );

  static const int minRadialSlots = 1;
  static const int maxRadialSlots = 8;

  final VenireControlDialPlacement placement;
  final T tapAction;

  /// 按内侧水平 (0°) -> 斜向 -> 正上 (90°) -> 拓展顺序排列的径向扇叶动作列表（最多 8 个）。
  final List<T> radialActions;
  final double radius;
  final double buttonSize;
  final int longPressDelayMs;
  final bool hapticsEnabled;

  /// 底部操作条（ConnectedButtonGroup）显示模式。默认仅选中项显示文字。
  final ConnectedButtonDisplayMode barDisplayMode;

  /// 向后兼容的前 4 个快捷槽位读取。
  T get horizontalAction =>
      radialActions.isNotEmpty ? radialActions[0] : tapAction;
  T get diagonalAction =>
      radialActions.length > 1 ? radialActions[1] : tapAction;
  T get upAction => radialActions.length > 2 ? radialActions[2] : tapAction;
  T get extraAction => radialActions.length > 3 ? radialActions[3] : tapAction;

  VenireControlDialBindings<T> copyWith({
    VenireControlDialPlacement? placement,
    T? tapAction,
    List<T>? radialActions,
    T? horizontalAction,
    T? diagonalAction,
    T? upAction,
    T? extraAction,
    double? radius,
    double? buttonSize,
    int? longPressDelayMs,
    bool? hapticsEnabled,
    ConnectedButtonDisplayMode? barDisplayMode,
  }) {
    final nextRadial = radialActions != null
        ? List<T>.of(radialActions.take(maxRadialSlots))
        : List<T>.of(this.radialActions);

    void setLegacySlot(int index, T? value) {
      if (value == null) return;
      while (nextRadial.length <= index) {
        nextRadial.add(tapAction ?? this.tapAction);
      }
      nextRadial[index] = value;
    }

    if (radialActions == null) {
      setLegacySlot(0, horizontalAction);
      setLegacySlot(1, diagonalAction);
      setLegacySlot(2, upAction);
      setLegacySlot(3, extraAction);
    }

    return VenireControlDialBindings<T>(
      placement: placement ?? this.placement,
      tapAction: tapAction ?? this.tapAction,
      radialActions: nextRadial,
      radius: radius ?? this.radius,
      buttonSize: buttonSize ?? this.buttonSize,
      longPressDelayMs: longPressDelayMs ?? this.longPressDelayMs,
      hapticsEnabled: hapticsEnabled ?? this.hapticsEnabled,
      barDisplayMode: barDisplayMode ?? this.barDisplayMode,
    );
  }

  /// 通用 JSON 序列化，供各业务模块持久化与云同步复用。
  Map<String, Object> toJson({
    required String Function(T action) encodeAction,
    bool includeLegacySlots = false,
    T? fallbackNone,
  }) {
    final map = <String, Object>{
      'placement': placement.storageKey,
      'tap': encodeAction(tapAction),
      'radialActions': [for (final a in radialActions) encodeAction(a)],
      'radius': radius,
      'buttonSize': buttonSize,
      'longPressDelayMs': longPressDelayMs,
      'hapticsEnabled': hapticsEnabled,
      'barDisplayMode': barDisplayMode.name,
    };
    if (includeLegacySlots) {
      T slotAt(int index) => index < radialActions.length
          ? radialActions[index]
          : (fallbackNone ?? tapAction);
      map['horizontal'] = encodeAction(slotAt(0));
      map['diagonal'] = encodeAction(slotAt(1));
      map['up'] = encodeAction(slotAt(2));
      map['extra'] = encodeAction(slotAt(3));
    }
    return map;
  }

  /// 通用 JSON 反序列化，兼容新版 `radialActions` 数组与旧版 4 槽位键。
  static VenireControlDialBindings<T> fromJson<T>(
    Map<String, dynamic> map, {
    required VenireControlDialBindings<T> defaults,
    required T Function(String? raw, T fallback) decodeAction,
    required T noneAction,
  }) {
    final rawRadial = map['radialActions'];
    final List<T> parsedRadial;
    if (rawRadial is List && rawRadial.isNotEmpty) {
      parsedRadial = [
        for (final entry in rawRadial.take(maxRadialSlots))
          decodeAction(entry?.toString(), noneAction),
      ];
    } else if (map.containsKey('horizontal') ||
        map.containsKey('diagonal') ||
        map.containsKey('up') ||
        map.containsKey('extra') ||
        map.containsKey('longPress')) {
      T defaultSlot(int index) => index < defaults.radialActions.length
          ? defaults.radialActions[index]
          : noneAction;
      parsedRadial = [
        decodeAction(map['horizontal'] as String?, defaultSlot(0)),
        decodeAction(map['diagonal'] as String?, defaultSlot(1)),
        decodeAction(map['up'] as String?, defaultSlot(2)),
        decodeAction(
          (map['extra'] ?? map['longPress']) as String?,
          defaultSlot(3),
        ),
      ];
    } else {
      parsedRadial = List<T>.of(defaults.radialActions);
    }

    return VenireControlDialBindings<T>(
      placement: VenireControlDialPlacement.fromStorage(
        map['placement'] as String?,
      ),
      tapAction: decodeAction(map['tap'] as String?, defaults.tapAction),
      radialActions: parsedRadial,
      radius: ((map['radius'] as num?)?.toDouble() ?? defaults.radius).clamp(
        72.0,
        128.0,
      ),
      buttonSize:
          ((map['buttonSize'] as num?)?.toDouble() ?? defaults.buttonSize)
              .clamp(42.0, 64.0),
      longPressDelayMs:
          ((map['longPressDelayMs'] as num?)?.toInt() ??
                  defaults.longPressDelayMs)
              .clamp(60, 400),
      hapticsEnabled:
          (map['hapticsEnabled'] as bool?) ?? defaults.hapticsEnabled,
      barDisplayMode: ConnectedButtonDisplayMode.fromWire(
        map['barDisplayMode'],
        fallback: defaults.barDisplayMode,
      ),
    );
  }
}

/// Venire 公共 M3E Expressive 径向操控轮盘：
/// - 统一封装 `PieMenu` 径向扇叶展开 + M3E 超椭圆拇指按钮 + 底部展开/紧凑条自动回落；
/// - 支持 1..8 个可拓展径向按钮位置与全扇区方向直滑；
/// - 未传 `bottomBarBuilder` 时，底部展开/紧凑条会自动同步渲染 `tapAction` 与全部 `radialActions`；
/// - 任何业务模块（快速回顾、工作区气泡等）只需提供动作枚举与 `actionSpecBuilder` 即可复用。
class VenireControlDial<T> extends StatelessWidget {
  const VenireControlDial({
    super.key,
    required this.bindings,
    required this.isPhone,
    required this.actionSpecBuilder,
    required this.onDispatchAction,
    this.bottomBarBuilder,
    this.dialKey,
    this.thumbBadgeCount = 0,
    this.bottomInset = 16.0,
  });

  final VenireControlDialBindings<T> bindings;
  final bool isPhone;
  final VenireControlDialActionSpec<T> Function(T action) actionSpecBuilder;
  final ValueChanged<T> onDispatchAction;
  final Widget Function(BuildContext context, {required bool compactCorner})?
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
              child: _buildResolvedBottomBar(context, compactCorner: false),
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
              child: _buildResolvedBottomBar(context, compactCorner: true),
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

  Widget _buildResolvedBottomBar(
    BuildContext context, {
    required bool compactCorner,
  }) {
    final customBuilder = bottomBarBuilder;
    if (customBuilder != null) {
      return customBuilder(context, compactCorner: compactCorner);
    }
    final scheme = Theme.of(context).colorScheme;
    final tapSpec = actionSpecBuilder(bindings.tapAction);
    final radialSpecs = <VenireControlDialActionSpec<T>>[
      for (final action in bindings.radialActions) actionSpecBuilder(action),
    ].where((spec) => !spec.isNone).toList(growable: false);

    Widget buildIcon(VenireControlDialActionSpec<T> spec) {
      if (spec.badgeCount <= 0) return VenireAutoGlyphIcon.fromIconData(spec.icon);
      return Badge.count(count: spec.badgeCount, child: VenireAutoGlyphIcon.fromIconData(spec.icon));
    }

    VoidCallback? handlerFor(VenireControlDialActionSpec<T> spec) {
      if (!spec.enabled || spec.isNone) return null;
      return () {
        if (bindings.hapticsEnabled) HapticFeedback.lightImpact();
        onDispatchAction(spec.value);
      };
    }

    final items = <ConnectedButtonItem>[
      if (!tapSpec.isNone)
        ConnectedButtonItem(
          selected: true,
          enabled: tapSpec.enabled,
          tooltip: tapSpec.label,
          icon: buildIcon(tapSpec),
          label: Text(tapSpec.label),
          onPressed: handlerFor(tapSpec),
        ),
      for (final spec in radialSpecs)
        ConnectedButtonItem(
          enabled: spec.enabled,
          tooltip: spec.label,
          icon: buildIcon(spec),
          label: Text(spec.label),
          onPressed: handlerFor(spec),
        ),
    ];
    if (items.isEmpty) return const SizedBox.shrink();

    final maxBarWidth = (MediaQuery.sizeOf(context).width - 40).clamp(
      160.0,
      double.infinity,
    );
    return Material(
      key: dialKey,
      color: scheme.surfaceContainerHigh,
      elevation: 3,
      shadowColor: scheme.shadow.withValues(alpha: 0.22),
      shape: RoundedSuperellipseBorder(
        borderRadius: BorderRadius.circular(VenireShapes.full),
        side: BorderSide(color: scheme.outlineVariant.withValues(alpha: 0.55)),
      ),
      child: Padding(
        padding: EdgeInsets.symmetric(
          horizontal: compactCorner ? 6 : 8,
          vertical: 6,
        ),
        child: ConstrainedBox(
          constraints: BoxConstraints(maxWidth: maxBarWidth),
          child: ConnectedButtonGroup(
            size: compactCorner
                ? ConnectedButtonSize.xs
                : ConnectedButtonSize.s,
            height: compactCorner ? 38 : 42,
            style: ConnectedButtonStyle.tonal,
            displayMode: bindings.barDisplayMode,
            items: items,
          ),
        ),
      ),
    );
  }

  Widget _buildPieDial(BuildContext context, {required bool anchoredRight}) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final brightness = Theme.of(context).brightness;

    // 左下角从 0°(横向) 逆时针递增到上方；右下角镜像反转顺序以保持内侧横向 -> 斜向 -> 向上的对称手感。
    final orderedValues = anchoredRight
        ? bindings.radialActions.reversed.toList(growable: false)
        : bindings.radialActions;
    final activeSpecs = <VenireControlDialActionSpec<T>>[
      for (final val in orderedValues) actionSpecBuilder(val),
    ].where((s) => !s.isNone).toList(growable: false);

    final count = activeSpecs.length;
    final angleDiff = switch (count) {
      <= 3 => 45.0,
      4 => 32.0,
      5 => 27.0,
      6 => 24.0,
      7 => 21.0,
      _ => 19.0,
    };
    final customAngle = switch (count) {
      <= 4 => anchoredRight ? 135.0 : 45.0,
      5 => anchoredRight ? 130.0 : 50.0,
      6 => anchoredRight ? 128.0 : 52.0,
      _ => anchoredRight ? 125.0 : 55.0,
    };
    final baseRadius = bindings.radius.clamp(72.0, 128.0);
    final effectiveRadius = count >= 6
        ? math.max(baseRadius, (98.0 + (count - 5) * 9.0).clamp(72.0, 132.0))
        : baseRadius;
    final effectiveButtonSize = count >= 7
        ? bindings.buttonSize.clamp(42.0, 52.0)
        : bindings.buttonSize.clamp(42.0, 64.0);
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
                  VenireAutoGlyphIcon.fromIconData(spec.icon, size: 16, color: scheme.onPrimaryContainer),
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
                VenireAutoGlyphIcon.fromIconData(spec.icon, size: hovered ? 24 : 21, color: fg),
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
          VenireAutoGlyphIcon.fromIconData(icon, size: size * 0.42, color: scheme.onSurface),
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

/// 轮盘实时交互预览舞台：随停靠位置、半径、扇叶尺寸和动态槽位数量实时变化。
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

    final petals = <VenireControlDialActionSpec<T>>[
      for (final v in bindings.radialActions) actionSpecBuilder(v),
    ].where((s) => !s.isNone).toList(growable: false);

    return Container(
      height: 168,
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
                GlyphIcon(AppGlyphs.eye, size: 14, color: scheme.primary),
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
                        '${petals.length} 扇叶 · R${bindings.radius.round()}',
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
    final visualRadius =
        58.0 + ((bindings.radius.clamp(72.0, 128.0) - 72.0) / 56.0) * 28.0;
    final rawPetalSize =
        28.0 + ((bindings.buttonSize.clamp(42.0, 64.0) - 42.0) / 22.0) * 9.0;
    final visualPetalSize = petals.length >= 6
        ? math.min(rawPetalSize, 28.0)
        : rawPetalSize;
    const thumbSize = 44.0;
    const edgeInset = 24.0;

    return LayoutBuilder(
      builder: (context, constraints) {
        final w = constraints.maxWidth;
        final h = constraints.maxHeight;
        final centerX = anchoredRight
            ? w - edgeInset - thumbSize / 2
            : edgeInset + thumbSize / 2;
        final centerY = h - 18 - thumbSize / 2;

        double mirror(double deg) => anchoredRight ? 180.0 - deg : deg;
        final angles = computeVenireDialInwardAngles(
          bindings.radialActions.length,
        );
        final highlightIndex = bindings.radialActions.length >= 2 ? 1 : 0;
        final slots =
            <
              ({
                VenireControlDialActionSpec<T> spec,
                double deg,
                bool highlight,
              })
            >[
              for (var i = 0; i < bindings.radialActions.length; i++)
                (
                  spec: actionSpecBuilder(bindings.radialActions[i]),
                  deg: mirror(angles[i]),
                  highlight: i == highlightIndex,
                ),
            ].where((slot) => !slot.spec.isNone).toList(growable: false);

        return Stack(
          clipBehavior: Clip.none,
          children: [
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
                final rad = slot.deg * math.pi / 180.0;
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
                      child: VenireAutoGlyphIcon.fromIconData(spec.icon, size: visualPetalSize * 0.5, color: slot.highlight
                            ? scheme.onPrimaryContainer
                            : scheme.onSurface),
                    ),
                  ),
                );
              }(),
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
          icon: VenireAutoGlyphIcon.fromIconData(tapSpec.icon),
          label: Text(tapSpec.label),
          tooltip: tapSpec.label,
          onPressed: () {},
        ),
      for (final p in petals.take(5))
        ConnectedButtonItem(
          icon: VenireAutoGlyphIcon.fromIconData(p.icon),
          label: Text(p.label),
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
              displayMode: bindings.barDisplayMode,
              items: items,
            ),
          ),
        ),
      ),
    );
  }
}
