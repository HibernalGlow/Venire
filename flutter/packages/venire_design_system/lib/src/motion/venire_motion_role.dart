import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';

import '../expressive_motion.dart';
import '../venire_motion_tier.dart';
import 'venire_motion_theme.dart';

/// 组件语义动效角色：
/// 业务与子项目（Ptilo / Rossi / 新模块）只需声明“这是哪一类组件”，
/// 无需手写 `Duration`、`Curve` 或 `AnimationController`，由 [VenireMotionRegistry]
/// 根据当前 [VenireMotionTier] 与系统无障碍设置自动派生完整动效参数。
enum VenireMotionRole {
  /// 详情页或工作台的 Bento 卡片、信息模块（临界阻尼零过冲）。
  surfaceBento,

  /// 常规卡片、面板与分组容器。
  surfaceCard,

  /// 标签页、导航栏、分栏切换。
  navTab,

  /// 工作空间 / 站点上下文切换。
  navWorkspace,

  /// 底部/侧边抽屉与停靠面板。
  overlaySheet,

  /// 居中弹窗与模态确认框。
  overlayDialog,

  /// 菜单、浮窗气泡与轻量提示。
  overlayPopover,

  /// 加载态 / 空态 / 错误态 / 正文态切换（FadeThrough）。
  contentState,

  /// 列表项增删与排序重排（FLIP）。
  listItem,

  /// 详情页主画布 / 作品切换（连续动量弹簧 + 视差 + 画幅形变）。
  mediaStage,

  /// 跟随画布切换的信息层 / Bento 元数据（轻量错峰淡入 + 微位移）。
  mediaChrome,

  /// 颜色、透明度、图标填充等轻量视觉反馈。
  microEffect,
}

/// 由 [VenireMotionRegistry] 按语义角色自动解析出的动效规格。
@immutable
final class VenireMotionSpec {
  const VenireMotionSpec({
    required this.role,
    required this.tier,
    required this.spring,
    required this.duration,
    required this.curve,
    required this.enableSpatialTransform,
    required this.enableSharedFlight,
    required this.staggerStep,
    this.slideDistance = 0.0,
    this.exitScale = 1.0,
    this.enterScale = 1.0,
    this.parallaxExitFactor = 0.35,
  });

  final VenireMotionRole role;
  final VenireMotionTier tier;
  final SpringDescription spring;
  final Duration duration;
  final Curve curve;

  /// `reduced` 与 `off` 档位关闭空间位移/缩放，仅保留轻量淡入淡出或直切。
  final bool enableSpatialTransform;

  /// 是否允许在顶层 Overlay 启动跨栏共享元素飞行（仅 `rich` 档位开启）。
  final bool enableSharedFlight;

  /// 同批元素错峰入场步进延迟（低档位自动归零）。
  final Duration staggerStep;

  /// 方向性切换的入场逻辑像素位移（`enableSpatialTransform == false` 时忽略）。
  final double slideDistance;

  /// 退场元素的轻度景深缩放（临界阻尼，绝不过冲）。
  final double exitScale;

  /// 入场元素的起始缩放。
  final double enterScale;

  /// 退场元素相对入场元素的视差减速系数（0.35 表示退场更慢更稳）。
  final double parallaxExitFactor;

  bool get isInstant => duration == Duration.zero || tier.isOff;
}

/// 语义角色 → 动效规格的中央注册表。
///
/// 所有弹簧严格满足临界阻尼（`damping >= 2 * sqrt(stiffness * mass)`），
/// 确保圆角形变与画幅过渡绝不出现负圆角过冲异常。
abstract final class VenireMotionRegistry {
  static const SpringDescription mediaStageSpring = SpringDescription(
    mass: 1.0,
    stiffness: 340.0,
    damping: 36.9, // 2 * sqrt(340) = 36.878
  );

  static const SpringDescription autoLayoutSpring = SpringDescription(
    mass: 1.0,
    stiffness: 420.0,
    damping: 41.0, // 2 * sqrt(420) = 40.988
  );

  static const SpringDescription sharedFlightSpring = SpringDescription(
    mass: 1.0,
    stiffness: 360.0,
    damping: 38.0, // 2 * sqrt(360) = 37.947
  );

  static VenireMotionSpec resolve(
    BuildContext context,
    VenireMotionRole role,
  ) {
    final theme = VenireMotionTheme.of(context);
    final tier = theme.tier;
    final disableAnimations =
        tier.isOff || (MediaQuery.maybeDisableAnimationsOf(context) ?? false);
    if (disableAnimations) {
      return VenireMotionSpec(
        role: role,
        tier: VenireMotionTier.off,
        spring: VenireMotion.defaultSpatial,
        duration: Duration.zero,
        curve: Curves.linear,
        enableSpatialTransform: false,
        enableSharedFlight: false,
        staggerStep: Duration.zero,
      );
    }

    final isReduced = tier == VenireMotionTier.reduced;
    final isRich = tier == VenireMotionTier.rich;
    final spatialCurve = isReduced
        ? Curves.easeOut
        : VenireMotion.standardSpatialCurve;
    final fastCurve = isReduced
        ? Curves.easeOut
        : VenireMotion.fastSpatialCurve;

    return switch (role) {
      VenireMotionRole.surfaceBento => VenireMotionSpec(
        role: role,
        tier: tier,
        spring: autoLayoutSpring,
        duration: tier.resolveDuration(VenireMotion.defaultEffects),
        curve: spatialCurve,
        enableSpatialTransform: !isReduced,
        enableSharedFlight: false,
        staggerStep: isReduced ? Duration.zero : const Duration(milliseconds: 24),
        slideDistance: 10.0,
        exitScale: 0.985,
        enterScale: 0.985,
      ),
      VenireMotionRole.surfaceCard => VenireMotionSpec(
        role: role,
        tier: tier,
        spring: VenireMotion.defaultSpatial,
        duration: tier.resolveDuration(VenireMotion.defaultEffects),
        curve: spatialCurve,
        enableSpatialTransform: !isReduced,
        enableSharedFlight: false,
        staggerStep: isReduced ? Duration.zero : const Duration(milliseconds: 28),
        slideDistance: 12.0,
        exitScale: 0.98,
        enterScale: 0.98,
      ),
      VenireMotionRole.navTab => VenireMotionSpec(
        role: role,
        tier: tier,
        spring: VenireMotion.defaultSpatial,
        duration: tier.resolveDuration(VenireMotion.defaultEffects),
        curve: spatialCurve,
        enableSpatialTransform: !isReduced,
        enableSharedFlight: false,
        staggerStep: Duration.zero,
        slideDistance: 18.0,
        parallaxExitFactor: 0.65,
      ),
      VenireMotionRole.navWorkspace => VenireMotionSpec(
        role: role,
        tier: tier,
        spring: VenireMotion.defaultSpatial,
        duration: tier.resolveDuration(VenireMotion.sidebarTransition),
        curve: spatialCurve,
        enableSpatialTransform: !isReduced,
        enableSharedFlight: false,
        staggerStep: Duration.zero,
        slideDistance: 24.0,
        exitScale: 0.97,
        enterScale: 0.985,
      ),
      VenireMotionRole.overlaySheet => VenireMotionSpec(
        role: role,
        tier: tier,
        spring: VenireMotion.sheetSettle,
        duration: tier.resolveDuration(VenireMotion.sidebarTransition),
        curve: spatialCurve,
        enableSpatialTransform: !isReduced,
        enableSharedFlight: false,
        staggerStep: Duration.zero,
        slideDistance: 32.0,
      ),
      VenireMotionRole.overlayDialog => VenireMotionSpec(
        role: role,
        tier: tier,
        spring: VenireMotion.fastSpatial,
        duration: tier.resolveDuration(VenireMotion.defaultEffects),
        curve: fastCurve,
        enableSpatialTransform: !isReduced,
        enableSharedFlight: false,
        staggerStep: Duration.zero,
        exitScale: 0.94,
        enterScale: 0.94,
      ),
      VenireMotionRole.overlayPopover => VenireMotionSpec(
        role: role,
        tier: tier,
        spring: VenireMotion.fastSpatial,
        duration: tier.resolveDuration(VenireMotion.fastEffects),
        curve: fastCurve,
        enableSpatialTransform: !isReduced,
        enableSharedFlight: false,
        staggerStep: Duration.zero,
        slideDistance: 6.0,
        exitScale: 0.96,
        enterScale: 0.96,
      ),
      VenireMotionRole.contentState => VenireMotionSpec(
        role: role,
        tier: tier,
        spring: VenireMotion.defaultSpatial,
        duration: tier.resolveDuration(VenireMotion.defaultEffects),
        curve: spatialCurve,
        enableSpatialTransform: !isReduced,
        enableSharedFlight: false,
        staggerStep: Duration.zero,
        exitScale: 0.985,
        enterScale: 0.985,
      ),
      VenireMotionRole.listItem => VenireMotionSpec(
        role: role,
        tier: tier,
        spring: autoLayoutSpring,
        duration: tier.resolveDuration(VenireMotion.defaultEffects),
        curve: spatialCurve,
        enableSpatialTransform: !isReduced,
        enableSharedFlight: false,
        staggerStep: isReduced ? Duration.zero : const Duration(milliseconds: 24),
        slideDistance: 12.0,
      ),
      VenireMotionRole.mediaStage => VenireMotionSpec(
        role: role,
        tier: tier,
        spring: mediaStageSpring,
        duration: tier.resolveDuration(
          const Duration(milliseconds: 300),
          reduced: const Duration(milliseconds: 120),
        ),
        curve: spatialCurve,
        enableSpatialTransform: !isReduced,
        enableSharedFlight: isRich,
        staggerStep: Duration.zero,
        slideDistance: 40.0,
        exitScale: 0.94,
        enterScale: 0.97,
        parallaxExitFactor: 0.35,
      ),
      VenireMotionRole.mediaChrome => VenireMotionSpec(
        role: role,
        tier: tier,
        spring: VenireMotion.fastSpatial,
        duration: tier.resolveDuration(
          const Duration(milliseconds: 190),
          reduced: const Duration(milliseconds: 110),
        ),
        curve: fastCurve,
        enableSpatialTransform: !isReduced,
        enableSharedFlight: false,
        staggerStep: isReduced ? Duration.zero : const Duration(milliseconds: 24),
        slideDistance: 8.0,
        exitScale: 1.0,
        enterScale: 1.0,
        parallaxExitFactor: 0.4,
      ),
      VenireMotionRole.microEffect => VenireMotionSpec(
        role: role,
        tier: tier,
        spring: VenireMotion.snappyPress,
        duration: tier.resolveDuration(VenireMotion.fastEffects),
        curve: Curves.easeOut,
        enableSpatialTransform: false,
        enableSharedFlight: false,
        staggerStep: Duration.zero,
      ),
    };
  }
}

/// 零样板语义动效容器：
/// 根据 [role] 自动从 [VenireMotionRegistry] 生成对应的进退场过渡，
/// 当 [child] 的 `Key` 发生变化时自动触发；在 `off` 档位直接零开销透传 [child]。
class VenireAutoMotion extends StatefulWidget {
  const VenireAutoMotion({
    super.key,
    required this.role,
    required this.child,
    this.direction = 1,
    this.axis = Axis.horizontal,
    this.staggerIndex = 0,
    this.clipBehavior = Clip.none,
  });

  final VenireMotionRole role;
  final Widget child;

  /// 方向符号：`+1` 表示前进/向右/向下，`-1` 表示后退/向左/向上，`0` 表示无方向原位淡换。
  final int direction;
  final Axis axis;
  final int staggerIndex;
  final Clip clipBehavior;

  @override
  State<VenireAutoMotion> createState() => _VenireAutoMotionState();
}

class _VenireAutoMotionState extends State<VenireAutoMotion>
    with SingleTickerProviderStateMixin {
  AnimationController? _controller;
  Widget? _exitingChild;
  Key? _activeKey;
  int _activeDirection = 1;

  @override
  void initState() {
    super.initState();
    _activeKey = widget.child.key;
  }

  AnimationController _ensureController() {
    return _controller ??= AnimationController.unbounded(
      vsync: this,
      value: 1.0,
    )..addStatusListener(_handleStatus);
  }

  void _handleStatus(AnimationStatus status) {
    if ((status == AnimationStatus.completed ||
            status == AnimationStatus.dismissed) &&
        _exitingChild != null &&
        mounted) {
      setState(() => _exitingChild = null);
    }
  }

  @override
  void didUpdateWidget(covariant VenireAutoMotion oldWidget) {
    super.didUpdateWidget(oldWidget);
    final nextKey = widget.child.key;
    if (nextKey == _activeKey) return;

    final spec = VenireMotionRegistry.resolve(context, widget.role);
    _activeKey = nextKey;
    if (spec.isInstant) {
      _controller?.stop();
      _exitingChild = null;
      return;
    }

    _exitingChild = oldWidget.child;
    _activeDirection = widget.direction.clamp(-1, 1);
    final controller = _ensureController();
    final delayMs =
        (widget.staggerIndex * spec.staggerStep.inMilliseconds).clamp(0, 120);
    controller.value = 0.0;

    void launch() {
      if (!mounted) return;
      if (spec.enableSpatialTransform) {
        final simulation = SpringSimulation(
          spec.spring,
          controller.value.clamp(0.0, 1.0),
          1.0,
          0.0,
          tolerance: const Tolerance(distance: 0.002, velocity: 0.01),
        );
        controller.animateWith(simulation);
      } else {
        controller.animateTo(
          1.0,
          duration: spec.duration,
          curve: spec.curve,
        );
      }
    }

    if (delayMs == 0) {
      launch();
    } else {
      Future<void>.delayed(Duration(milliseconds: delayMs), launch);
    }
  }

  @override
  void dispose() {
    _controller
      ?..removeStatusListener(_handleStatus)
      ..dispose();
    super.dispose();
  }

  Offset _offsetFor(double pixels) => widget.axis == Axis.vertical
      ? Offset(0, pixels)
      : Offset(pixels, 0);

  @override
  Widget build(BuildContext context) {
    final exiting = _exitingChild;
    final controller = _controller;
    if (exiting == null || controller == null) {
      return widget.child;
    }

    final spec = VenireMotionRegistry.resolve(context, widget.role);
    if (spec.isInstant) {
      return widget.child;
    }

    return AnimatedBuilder(
      animation: controller,
      builder: (context, child) {
        final t = controller.value.clamp(0.0, 1.0);
        final enterOpacity = ((t - 0.06) / 0.94).clamp(0.0, 1.0);
        final exitOpacity = (1.0 - (t / 0.62)).clamp(0.0, 1.0);
        final dir = _activeDirection.toDouble();
        final enterDx = spec.enableSpatialTransform
            ? dir * spec.slideDistance * (1.0 - t)
            : 0.0;
        final exitDx = spec.enableSpatialTransform
            ? -dir * spec.slideDistance * spec.parallaxExitFactor * t
            : 0.0;
        final enterScale = spec.enableSpatialTransform
            ? spec.enterScale + (1.0 - spec.enterScale) * t
            : 1.0;
        final exitScale = spec.enableSpatialTransform
            ? 1.0 - (1.0 - spec.exitScale) * t
            : 1.0;

        Widget stack = Stack(
          clipBehavior: widget.clipBehavior,
          children: [
            if (exitOpacity > 0.005)
              Positioned.fill(
                child: IgnorePointer(
                  child: Opacity(
                    opacity: exitOpacity,
                    child: Transform.translate(
                      offset: _offsetFor(exitDx),
                      child: exitScale == 1.0
                          ? exiting
                          : Transform.scale(scale: exitScale, child: exiting),
                    ),
                  ),
                ),
              ),
            Opacity(
              opacity: math.max(0.0, enterOpacity),
              child: Transform.translate(
                offset: _offsetFor(enterDx),
                child: enterScale == 1.0
                    ? child
                    : Transform.scale(scale: enterScale, child: child),
              ),
            ),
          ],
        );

        if (widget.clipBehavior != Clip.none) {
          stack = ClipRect(clipBehavior: widget.clipBehavior, child: stack);
        }
        return stack;
      },
      child: widget.child,
    );
  }
}

extension VenireMotionRoleContextX on BuildContext {
  /// 按组件语义角色自动解析当前有效动效规格。
  VenireMotionSpec venireMotionRole(VenireMotionRole role) =>
      VenireMotionRegistry.resolve(this, role);
}
