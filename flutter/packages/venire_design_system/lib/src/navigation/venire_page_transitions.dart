import 'package:flutter/material.dart';

import '../expressive_motion.dart';
import '../motion/venire_motion_theme.dart';

/// 主题级默认页面转场别名。
typedef VenirePageTransitionsBuilder = VenireSharedAxisPageTransitionsBuilder;

/// 全局共享轴 + 深度缩放页面转场（对齐 Ptilo CMP `expressiveSharedAxisTransition`）：
/// - 前进：新页面从右侧 16% 沿临界阻尼空间曲线滑入，伴随 `0.965 -> 1.0` 轻缩放与淡入；
///   旧页面轻幅左退（-6%）并微缩沉降；
/// - 返回：下层页面从左侧 -8% 回弹浮起，顶层页面向右 16% 滑出淡出；
/// - 自动遵循 [VenireMotionTheme]、[VenireMotionScope] 与 `MediaQuery.disableAnimationsOf`，关闭动效时零帧直切。
class VenireSharedAxisPageTransitionsBuilder extends PageTransitionsBuilder {
  const VenireSharedAxisPageTransitionsBuilder();

  @override
  Duration get transitionDuration => VenireMotion.sidebarTransition;

  @override
  Duration get reverseTransitionDuration => VenireMotion.defaultEffects;

  @override
  Widget buildTransitions<T>(
    PageRoute<T> route,
    BuildContext context,
    Animation<double> animation,
    Animation<double> secondaryAnimation,
    Widget child,
  ) {
    final motion = VenireMotionTheme.of(context);
    if (motion.tier.isOff || MediaQuery.disableAnimationsOf(context)) {
      return child;
    }

    final isReversing = animation.status == AnimationStatus.reverse;
    final spatialCurve = motion.enableSpatial
        ? motion.resolvedSpatialCurve
        : Curves.easeOutCubic;

    final primarySpatial = CurvedAnimation(
      parent: animation,
      curve: spatialCurve,
      reverseCurve: spatialCurve,
    );
    final primaryFade = CurvedAnimation(
      parent: animation,
      curve: const Interval(0.0, 0.72, curve: Curves.easeOut),
      reverseCurve: const Interval(0.28, 1.0, curve: Curves.easeIn),
    );
    final secondarySpatial = CurvedAnimation(
      parent: secondaryAnimation,
      curve: spatialCurve,
      reverseCurve: spatialCurve,
    );

    final slideInTween = Tween<Offset>(
      begin: Offset(isReversing ? 0.16 : 0.16, 0.0),
      end: Offset.zero,
    );
    final scaleInTween = Tween<double>(
      begin: isReversing ? 0.955 : 0.965,
      end: 1.0,
    );
    final slideOutTween = Tween<Offset>(
      begin: Offset.zero,
      end: const Offset(-0.06, 0.0),
    );
    final scaleOutTween = Tween<double>(begin: 1.0, end: 0.965);

    return SlideTransition(
      position: secondarySpatial.drive(slideOutTween),
      child: ScaleTransition(
        scale: secondarySpatial.drive(scaleOutTween),
        child: SlideTransition(
          position: primarySpatial.drive(slideInTween),
          child: ScaleTransition(
            scale: primarySpatial.drive(scaleInTween),
            child: FadeTransition(opacity: primaryFade, child: child),
          ),
        ),
      ),
    );
  }
}
