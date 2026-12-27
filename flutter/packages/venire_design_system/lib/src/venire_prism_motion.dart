import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart';
import 'package:prism_ui/context.dart' as prism_ctx;
import 'package:prism_ui/fade_through.dart' as prism_ft;
import 'package:prism_ui/l10n.dart' as prism_l10n;
import 'package:prism_ui/sheet_navigator.dart' as prism_nav;
import 'package:prism_ui/side_sheet.dart' as prism_side;
import 'package:prism_ui/snap_sheet.dart' as prism_snap;

import 'energy/venire_energy_theme.dart';
import 'energy/widgets/energy_decorators.dart';
import 'expressive_motion.dart';
import 'expressive_shapes.dart';
import 'expressive_theme_bridge.dart';
import 'motion/venire_motion_theme.dart';
import 'venire_motion_tier.dart';
import 'venire_prism_bridge.dart';

import 'package:venire_design_system/icons.dart';
// 直接透出 vendor/FlClash/plugins/prism_ui 的核心动效与容器原语，
// 零拷贝文件，直接跟随 vendor/FlClash 上游更新。
export 'package:prism_ui/animated_entries.dart'
    show AnimatedEntries, EntryTransition, EntryTransitions;
export 'package:prism_ui/animated_visibility.dart' show AnimatedVisibility;
export 'package:prism_ui/collapsible_section.dart'
    show
        CollapsibleGroup,
        CollapsibleHeader,
        SliverCollapsibleGroups,
        SliverCollapsibleSection,
        UnfoldMotion;
export 'package:prism_ui/fade_box.dart'
    show
        FadeBox,
        FadeScaleBox,
        FadeScaleEnterBox,
        FadeScaleEnterTransition,
        FadeSlideEnterTransition,
        FadeThroughBox;
export 'package:prism_ui/fade_through.dart'
    show FadeThroughTransition, PageTransitionSwitcher;
export 'package:prism_ui/motion.dart' show ArrivingSimulation;
export 'package:prism_ui/open_container.dart'
    show OpenContainer, OpenContainerTransition;
export 'package:prism_ui/page_transition.dart' show CardRouteMixin, HomeRoute;
export 'package:prism_ui/press_region.dart' show PressRegion;
export 'package:prism_ui/side_sheet.dart'
    show ModalSideSheetRoute, SideSheet, showModalSideSheet;
export 'package:prism_ui/snap_sheet.dart' show SnapSheetRoute, snapSheetDetents;

/// 保活多标签切换容器（参考 Rossi `RetainedPanelSwitcher` + FlClash 动效规范）：
/// - 所有已挂载的标签页始终驻留内存，切换不重载、不丢滚动位置与表单状态；
/// - 离屏标签自动关闭 `TickerMode`，避免后台动画消耗帧率；
/// - 切换时沿标签顺序播放方向性临界阻尼微位移 + 淡入淡出过渡，
///   在减少动效模式或 `MediaQuery.disableAnimationsOf` 下零帧瞬切。
class VenireRetainedTabSwitcher extends StatefulWidget {
  const VenireRetainedTabSwitcher({
    super.key,
    required this.index,
    required this.children,
    this.axis = Axis.horizontal,
    this.reduceMotion = false,
    this.slideFraction = 0.022,
  });

  final int index;
  final List<Widget> children;
  final Axis axis;
  final bool reduceMotion;
  final double slideFraction;

  @override
  State<VenireRetainedTabSwitcher> createState() =>
      _VenireRetainedTabSwitcherState();
}

class _VenireRetainedTabSwitcherState extends State<VenireRetainedTabSwitcher>
    with TickerProviderStateMixin {
  static const Animation<Offset> _kZeroOffset = AlwaysStoppedAnimation<Offset>(
    Offset.zero,
  );

  // Lazily visited panels can be inserted before the current one. Key the
  // Stack child, frozen content and transition by the same identity.
  List<Key> _slotKeys() => [
    for (final (index, child) in widget.children.indexed)
      if (child.key case final key?)
        ValueKey<Key>(key)
      else
        ValueKey<int>(index),
  ];

  late List<Key> _keys = _slotKeys();
  Key? _exitingKey;
  double _direction = 1.0;
  final Map<Key, Widget> _frozenSlots = {};

  late final AnimationController _controller;
  late final Animation<double> _fadeIn;
  late final Animation<double> _fadeOutOpacity;
  late final Animation<double> _spatial;
  final Tween<Offset> _enterSlideTween = Tween<Offset>(
    begin: Offset.zero,
    end: Offset.zero,
  );
  final Tween<Offset> _exitSlideTween = Tween<Offset>(
    begin: Offset.zero,
    end: Offset.zero,
  );
  late final Animation<Offset> _enterSlide;
  late final Animation<Offset> _exitSlide;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: VenireMotion.defaultEffects,
      value: 1.0,
    )..addStatusListener(_handleStatus);
    _spatial = CurvedAnimation(
      parent: _controller,
      curve: VenireMotion.standardSpatialCurve,
    );
    _fadeIn = CurvedAnimation(
      parent: _controller,
      curve: const Interval(0.08, 1.0, curve: Curves.easeOut),
    );
    _fadeOutOpacity = Tween<double>(begin: 1.0, end: 0.0).animate(
      CurvedAnimation(
        parent: _controller,
        curve: const Interval(0.0, 0.55, curve: Curves.easeIn),
      ),
    );
    _enterSlide = _enterSlideTween.animate(_spatial);
    _exitSlide = _exitSlideTween.animate(_spatial);
  }

  void _handleStatus(AnimationStatus status) {
    if (status == AnimationStatus.completed && _exitingKey != null) {
      setState(() => _exitingKey = null);
    }
  }

  @override
  void didUpdateWidget(covariant VenireRetainedTabSwitcher oldWidget) {
    super.didUpdateWidget(oldWidget);
    final nextIndex = widget.index.clamp(0, widget.children.length - 1);
    final oldIndex = oldWidget.index.clamp(0, oldWidget.children.length - 1);
    final previous = _keys[oldIndex];
    _keys = _slotKeys();
    _frozenSlots.removeWhere((key, _) => !_keys.contains(key));
    if (_keys[nextIndex] == previous) return;
    final from = _keys.indexOf(previous);

    final tier = VenireMotionScope.of(context);
    final reduced =
        widget.reduceMotion ||
        tier.isOff ||
        MediaQuery.disableAnimationsOf(context);
    if (reduced || from < 0) {
      _controller.value = 1.0;
      _exitingKey = null;
      return;
    }

    _controller.duration = tier.resolveDuration(VenireMotion.defaultEffects);
    _direction = nextIndex >= from ? 1.0 : -1.0;
    _enterSlideTween
      ..begin = _offsetFor(widget.slideFraction * _direction)
      ..end = Offset.zero;
    _exitSlideTween
      ..begin = Offset.zero
      ..end = _offsetFor(-widget.slideFraction * 0.65 * _direction);
    _exitingKey = previous;
    _controller.forward(from: 0.0);
  }

  @override
  void dispose() {
    _controller
      ..removeStatusListener(_handleStatus)
      ..dispose();
    super.dispose();
  }

  Offset _offsetFor(double fraction) => widget.axis == Axis.vertical
      ? Offset(0, fraction)
      : Offset(fraction, 0);

  @override
  Widget build(BuildContext context) {
    final active = widget.index.clamp(0, widget.children.length - 1);
    return ClipRect(
      child: Stack(
        fit: StackFit.expand,
        children: [
          for (var i = 0; i < widget.children.length; i++)
            _buildTabSlot(_keys[i], widget.children[i], i == active),
        ],
      ),
    );
  }

  Widget _buildTabSlot(Key key, Widget child, bool isActive) {
    final isExiting = key == _exitingKey;
    final isVisible = isActive || isExiting;
    if (isVisible || !_frozenSlots.containsKey(key)) {
      _frozenSlots[key] = child;
    }
    final effectiveChild = _frozenSlots[key]!;

    // 保持恒定的子树拓扑结构（SlideTransition -> FadeTransition -> RepaintBoundary），
    // 防止切页起止时改变父节点类型导致页面 State 被卸载重建，并让位移与透明度直接走
    // GPU 合成层（TransformLayer / OpacityLayer），切页期间零 Dart rebuild 与零 saveLayer 抖动。
    final Animation<Offset> position;
    final Animation<double> opacity;
    if (isActive && _exitingKey != null) {
      position = _enterSlide;
      opacity = _fadeIn;
    } else if (isExiting) {
      position = _exitSlide;
      opacity = _fadeOutOpacity;
    } else {
      position = _kZeroOffset;
      opacity = kAlwaysCompleteAnimation;
    }

    return Offstage(
      key: key,
      offstage: !isVisible,
      child: TickerMode(
        enabled: isActive,
        child: IgnorePointer(
          ignoring: !isActive,
          child: ExcludeSemantics(
            excluding: !isActive,
            child: SlideTransition(
              position: position,
              child: FadeTransition(
                opacity: opacity,
                child: RepaintBoundary(child: effectiveChild),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// 自适应弹性抽屉（参考 Rossi `showCalmSheet`，底层直连 FlClash `prism_ui`）：
/// - 手机端：使用 FlClash `SnapSheetRoute`（多档位物理弹簧停靠 + 速度投影 + 滚动无缝交接）；
/// - 桌面/平板端：使用 FlClash `ModalSideSheetRoute`（右侧滑入 + 拖拽返回手势）。
abstract final class VenireAdaptiveSheet {
  static Future<T?> show<T>({
    required BuildContext context,
    required Widget Function(
      BuildContext context,
      ScrollController? scrollController,
    )
    builder,
    String? title,
    List<double> detents = const [0.58, 0.9],
    bool fitsContent = true,
    double sideSheetBreakpoint = 640.0,
  }) {
    final width = MediaQuery.sizeOf(context).width;
    final isWide = width >= sideSheetBreakpoint;
    final scheme = Theme.of(context).colorScheme;
    final isEnergy = Theme.of(context).extension<VenireEnergyTheme>() != null;
    final isDark = scheme.brightness == Brightness.dark;
    final surfaceColor = isEnergy
        ? (isDark ? const Color(0xFF101216) : Colors.white)
        : scheme.surfaceContainerLow;
    final borderColor = isEnergy
        ? scheme.outlineVariant
        : scheme.outlineVariant.withValues(alpha: 0.42);
    final barrierLabel =
        Localizations.of<prism_l10n.UiLocalizations>(
          context,
          prism_l10n.UiLocalizations,
        )?.close ??
        MaterialLocalizations.of(context).modalBarrierDismissLabel;

    Widget wrapSurface(
      BuildContext sheetContext,
      ScrollController? scrollController,
    ) {
      final innerColumn = SafeArea(
        top: !isWide,
        bottom: !isWide,
        child: Column(
          mainAxisSize: fitsContent && !isWide
              ? MainAxisSize.min
              : MainAxisSize.max,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (isEnergy) const VenireEnergyHeaderHorizon(height: 2.2),
            if (!isWide)
              Center(
                child: Container(
                  width: 36,
                  height: 4,
                  margin: const EdgeInsets.only(top: 10, bottom: 4),
                  decoration: BoxDecoration(
                    color: scheme.outlineVariant,
                    borderRadius: BorderRadius.circular(999),
                  ),
                ),
              ),
            if (title != null)
              Padding(
                padding: EdgeInsets.fromLTRB(
                  20,
                  isWide ? 18 : 10,
                  14,
                  12,
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        title,
                        style: Theme.of(sheetContext).textTheme.titleMedium
                            ?.copyWith(fontWeight: FontWeight.w800),
                      ),
                    ),
                    M3EIconButton(
                      variant: M3EIconButtonVariant.tonal,
                      size: M3EIconButtonSize.sm,
                      shape: M3EIconButtonShapeVariant.round,
                      tooltip: barrierLabel,
                      onPressed: () => Navigator.of(sheetContext).pop(),
                      icon: const GlyphIcon(AppGlyphs.close, size: 17),
                    ),
                  ],
                ),
              ),
            if (fitsContent && !isWide)
              Flexible(child: builder(sheetContext, scrollController))
            else
              Expanded(child: builder(sheetContext, scrollController)),
          ],
        ),
      );

      if (isWide) {
        final radius = BorderRadius.circular(VenireShapes.extraLargeIncreased);
        return VenirePrismThemeBridge(
          child: Builder(
            builder: (bridgedContext) {
              final prismScheme = prism_ctx.BuildContextExtension(
                bridgedContext,
              ).colorScheme;
              return SafeArea(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(0, 12, 12, 12),
                  child: DecoratedBox(
                    decoration: ShapeDecoration(
                      color: surfaceColor,
                      shape: RoundedSuperellipseBorder(
                        borderRadius: radius,
                        side: BorderSide(color: borderColor),
                      ),
                      shadows: venireMenuShadows(prismScheme),
                    ),
                    child: ClipRSuperellipse(
                      borderRadius: radius,
                      child: Material(
                        type: MaterialType.transparency,
                        child: innerColumn,
                      ),
                    ),
                  ),
                ),
              );
            },
          ),
        );
      }

      return VenirePrismThemeBridge(
        child: Material(
          color: surfaceColor,
          surfaceTintColor: Colors.transparent,
          shape: const RoundedRectangleBorder(
            borderRadius: BorderRadius.vertical(
              top: Radius.circular(VenireShapes.extraLargeIncreased),
            ),
          ),
          clipBehavior: Clip.antiAlias,
          child: innerColumn,
        ),
      );
    }

    final navigator = prism_nav.sheetNavigatorOf(context);
    if (isWide) {
      return navigator.push<T>(
        _VenireSideSheetRoute<T>(
          barrierLabel: barrierLabel,
          barrierOnTapHint: barrierLabel,
          backgroundColor: Colors.transparent,
          modalBarrierColor: scheme.scrim.withValues(alpha: 0.36),
          builder: (ctx) => wrapSurface(ctx, null),
        ),
      );
    }

    return navigator.push<T>(
      _VenireSnapSheetRoute<T>(
        barrierLabel: barrierLabel,
        sheetBarrierColor: scheme.scrim.withValues(alpha: 0.36),
        detents: detents,
        fitsContent: fitsContent,
        builder: wrapSurface,
      ),
    );
  }
}

class _VenireSideSheetRoute<T> extends prism_side.ModalSideSheetRoute<T> {
  _VenireSideSheetRoute({
    required super.builder,
    super.barrierLabel,
    super.barrierOnTapHint,
    super.backgroundColor,
    super.modalBarrierColor,
  });

  @override
  Widget buildPage(
    BuildContext context,
    Animation<double> animation,
    Animation<double> secondaryAnimation,
  ) {
    return VenireExpressiveThemeBridge(
      child: VenirePrismThemeBridge(
        child: super.buildPage(context, animation, secondaryAnimation),
      ),
    );
  }
}

/// 统一状态与视图切换基座（替代 `if-else` 硬切与手写 `PageTransitionSwitcher`）：
/// - 默认走 `prism_ui` `PageTransitionSwitcher` + `FadeThroughTransition(fillColor: transparent)`；
/// - 自动读取 [VenireMotionTheme]，在 `off` / 关闭动效时零开销直接返回 [child]；
/// - `expand: true` 时撑满父约束（适合全屏/分栏容器），默认 `false` 适配非受限父级。
class VenireStateSwitcher extends StatelessWidget {
  const VenireStateSwitcher({
    super.key,
    required this.child,
    this.reverse = false,
    this.expand = false,
    this.duration,
  });

  final Widget child;
  final bool reverse;
  final bool expand;
  final Duration? duration;

  @override
  Widget build(BuildContext context) {
    final motion = VenireMotionTheme.of(context);
    final effectiveDuration = duration != null
        ? motion.tier.resolveDuration(duration!)
        : motion.effectiveSpatial(context);
    if (effectiveDuration == Duration.zero) {
      return child;
    }

    return prism_ft.PageTransitionSwitcher(
      duration: effectiveDuration,
      reverse: reverse,
      layoutBuilder: expand
          ? (entries) => Stack(fit: StackFit.expand, children: entries)
          : prism_ft.PageTransitionSwitcher.defaultLayoutBuilder,
      transitionBuilder: (child, primary, secondary) =>
          prism_ft.FadeThroughTransition(
            animation: primary,
            secondaryAnimation: secondary,
            child: child,
          ),
      child: child,
    );
  }
}

/// 零样板内容切换容器（`VenireStateSwitcher(expand: true)` 兼容封装）。
class VenireMotionSwitcher extends StatelessWidget {
  const VenireMotionSwitcher({
    super.key,
    required this.child,
    this.reverse = false,
    this.duration = VenireMotion.defaultEffects,
  });

  final Widget child;
  final bool reverse;
  final Duration duration;

  @override
  Widget build(BuildContext context) {
    return VenireStateSwitcher(
      reverse: reverse,
      expand: true,
      duration: duration,
      child: child,
    );
  }
}

/// 零样板显隐容器（临界阻尼展开/收起 + 淡入淡出）：
/// 自动遵循 [VenireMotionScope]，隐藏后卸载子节点，适合工具栏、筛选条、提示横幅等后续新组件直接复用。
class VenireMotionVisibility extends StatelessWidget {
  const VenireMotionVisibility({
    super.key,
    required this.visible,
    required this.child,
    this.alignment = Alignment.topCenter,
    this.duration = VenireMotion.defaultEffects,
  });

  final bool visible;
  final Widget child;
  final AlignmentGeometry alignment;
  final Duration duration;

  @override
  Widget build(BuildContext context) {
    final effectiveDuration = context.venireMotionDuration(duration);
    if (effectiveDuration == Duration.zero) {
      return visible ? child : const SizedBox.shrink();
    }
    return ClipRect(
      child: AnimatedSize(
        duration: effectiveDuration,
        curve: VenireMotion.standardSpatialCurve,
        alignment: alignment,
        child: AnimatedSwitcher(
          duration: effectiveDuration,
          switchInCurve: Curves.easeOut,
          switchOutCurve: Curves.easeIn,
          child: visible ? child : const SizedBox.shrink(),
        ),
      ),
    );
  }
}

/// 零样板交错入场微动效（1:1 对齐 Ptilo CMP `Modifier.expressiveStaggeredEntrance`）：
/// 仅作用于图形层（`Opacity` + `Transform.translate` + `Transform.scale`），零布局重算，
/// 在 `reduced` / `off` 档位直接透传子树、零 `AnimationController` 分配。
class VenireStaggeredEntrance extends StatefulWidget {
  const VenireStaggeredEntrance({
    super.key,
    required this.index,
    required this.child,
    this.initialOffsetY = 16.0,
    this.stepDelay = const Duration(milliseconds: 36),
    this.maxDelay = const Duration(milliseconds: 180),
  });

  final int index;
  final Widget child;
  final double initialOffsetY;
  final Duration stepDelay;
  final Duration maxDelay;

  @override
  State<VenireStaggeredEntrance> createState() =>
      _VenireStaggeredEntranceState();
}

class _VenireStaggeredEntranceState extends State<VenireStaggeredEntrance>
    with SingleTickerProviderStateMixin {
  AnimationController? _controller;
  bool _started = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    final tier = VenireMotionScope.of(context);
    if (!tier.enableSpringPhysics || MediaQuery.disableAnimationsOf(context)) {
      return;
    }
    final controller = AnimationController(
      vsync: this,
      duration: VenireMotion.defaultEffects,
    );
    _controller = controller;
    final delayMs = (widget.index * widget.stepDelay.inMilliseconds).clamp(
      0,
      widget.maxDelay.inMilliseconds,
    );
    if (delayMs == 0) {
      controller.forward();
    } else {
      Future<void>.delayed(Duration(milliseconds: delayMs), () {
        if (mounted) controller.forward();
      });
    }
  }

  @override
  void dispose() {
    _controller?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final controller = _controller;
    if (controller == null) return widget.child;
    return AnimatedBuilder(
      animation: controller,
      builder: (context, child) {
        final spatial = VenireMotion.standardSpatialCurve.transform(
          controller.value,
        );
        final alpha = Curves.easeOut.transform(controller.value);
        final scale = 0.975 + 0.025 * spatial;
        final dy = (1.0 - spatial) * widget.initialOffsetY;
        return Opacity(
          opacity: alpha.clamp(0.0, 1.0),
          child: Transform.translate(
            offset: Offset(0, dy),
            child: Transform.scale(scale: scale, child: child),
          ),
        );
      },
      child: widget.child,
    );
  }
}

class _VenireSnapSheetRoute<T> extends prism_snap.SnapSheetRoute<T> {
  _VenireSnapSheetRoute({
    required super.builder,
    required super.sheetBarrierColor,
    required super.barrierLabel,
    super.detents,
    super.fitsContent,
  });

  @override
  Widget buildPage(
    BuildContext context,
    Animation<double> animation,
    Animation<double> secondaryAnimation,
  ) {
    return VenireExpressiveThemeBridge(
      child: VenirePrismThemeBridge(
        child: super.buildPage(context, animation, secondaryAnimation),
      ),
    );
  }
}


/// 按字符串 ID 索引的保活面板切换器（统一替代 Rossi `RetainedPanelSwitcher`），
/// 内部委托给 [VenireRetainedTabSwitcher] 保持一致的临界阻尼弹簧与保活策略。
class VenireRetainedPanelSwitcher extends StatelessWidget {
  const VenireRetainedPanelSwitcher({
    super.key,
    required this.selectedId,
    required this.children,
    this.axis = Axis.horizontal,
    this.reduceMotion = false,
  });

  final String selectedId;
  final Map<String, Widget> children;
  final Axis axis;
  final bool reduceMotion;

  @override
  Widget build(BuildContext context) {
    if (children.isEmpty) {
      return const SizedBox.shrink();
    }
    final keys = children.keys.toList(growable: false);
    final idx = keys.indexOf(selectedId);
    final resolvedIndex = idx >= 0 ? idx : 0;
    return VenireRetainedTabSwitcher(
      index: resolvedIndex,
      axis: axis,
      reduceMotion: reduceMotion,
      children: [
        for (final entry in children.entries)
          KeyedSubtree(key: ValueKey(entry.key), child: entry.value),
      ],
    );
  }
}
