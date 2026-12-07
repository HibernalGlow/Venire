import 'package:flutter/material.dart';

import '../expressive_motion.dart';
import '../venire_motion_tier.dart';

/// 主题级动效令牌扩展（`ThemeExtension`），挂在 `ThemeData.extensions` 上，
/// 并与运行时 [VenireMotionScope] 自动对齐。
///
/// 业务与基座组件统一通过 `VenireMotionTheme.of(context)` 读取时长、曲线与按压缩放，
/// 在 `off` / `MediaQuery.disableAnimationsOf` 模式下自动退化为零耗时直切。
@immutable
final class VenireMotionTheme extends ThemeExtension<VenireMotionTheme> {
  const VenireMotionTheme({
    required this.tier,
    this.spatialDuration = const Duration(milliseconds: 280),
    this.effectsDuration = const Duration(milliseconds: 180),
    this.spatialCurve,
    this.effectsCurve = Curves.easeOut,
    this.pressScale = 0.96,
  });

  final VenireMotionTier tier;
  final Duration spatialDuration;
  final Duration effectsDuration;
  final Curve? spatialCurve;
  final Curve effectsCurve;
  final double pressScale;

  /// 解析后的空间过渡曲线（默认使用临界阻尼零过冲弹簧曲线）。
  Curve get resolvedSpatialCurve =>
      spatialCurve ?? VenireMotion.standardSpatialCurve;

  /// 是否启用完整空间弹簧过渡（`standard` / `rich`）。
  bool get enableSpatial => tier.enableSpringPhysics;

  /// 是否挂载物理弹性按压反馈（仅 `rich` 档位挂载控制器，低档位零开销）。
  bool get enableElasticPress => tier.enableElasticPress;

  /// 解析空间形变 / 页面切换 / 状态切换的有效时长。
  Duration effectiveSpatial(BuildContext context) {
    if (tier.isOff || (MediaQuery.maybeDisableAnimationsOf(context) ?? false)) {
      return Duration.zero;
    }
    return tier == VenireMotionTier.reduced ? effectsDuration : spatialDuration;
  }

  /// 解析颜色 / 透明度等轻量视觉效果的有效时长。
  Duration effectiveEffects(BuildContext context) {
    if (tier.isOff || (MediaQuery.maybeDisableAnimationsOf(context) ?? false)) {
      return Duration.zero;
    }
    return tier.resolveDuration(effectsDuration);
  }

  /// 解析空间形变有效曲线（低档位回退轻量曲线，避免弹簧计算开销）。
  Curve effectiveSpatialCurve(BuildContext context) {
    return enableSpatial ? resolvedSpatialCurve : effectsCurve;
  }

  /// 从最近的 `Theme` 与 [VenireMotionScope] 联合解析有效动效主题。
  ///
  /// 若祖先挂载了 [VenireMotionScope]，以运行时 Scope 的 [VenireMotionTier] 为准，
  /// 保证设置页实时切换动效档位后所有读取 `VenireMotionTheme.of(context)` 的组件同步生效。
  static VenireMotionTheme of(BuildContext context) {
    final fromTheme =
        Theme.of(context).extension<VenireMotionTheme>() ??
        const VenireMotionTheme(tier: VenireMotionTier.rich);
    final scopeTier = VenireMotionScope.maybeOf(context);
    if (scopeTier != null && scopeTier != fromTheme.tier) {
      return fromTheme.copyWith(tier: scopeTier);
    }
    if (MediaQuery.maybeDisableAnimationsOf(context) == true &&
        !fromTheme.tier.isOff) {
      return fromTheme.copyWith(tier: VenireMotionTier.off);
    }
    return fromTheme;
  }

  @override
  VenireMotionTheme copyWith({
    VenireMotionTier? tier,
    Duration? spatialDuration,
    Duration? effectsDuration,
    Curve? spatialCurve,
    Curve? effectsCurve,
    double? pressScale,
  }) {
    return VenireMotionTheme(
      tier: tier ?? this.tier,
      spatialDuration: spatialDuration ?? this.spatialDuration,
      effectsDuration: effectsDuration ?? this.effectsDuration,
      spatialCurve: spatialCurve ?? this.spatialCurve,
      effectsCurve: effectsCurve ?? this.effectsCurve,
      pressScale: pressScale ?? this.pressScale,
    );
  }

  @override
  VenireMotionTheme lerp(ThemeExtension<VenireMotionTheme>? other, double t) {
    if (other is! VenireMotionTheme) return this;
    return t >= 0.5 ? other : this;
  }
}
