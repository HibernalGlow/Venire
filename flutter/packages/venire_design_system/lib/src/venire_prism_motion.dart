import 'package:flutter/material.dart';
import 'package:prism_ui/l10n.dart' as prism_l10n;
import 'package:prism_ui/sheet_navigator.dart' as prism_nav;
import 'package:prism_ui/side_sheet.dart' as prism_side;
import 'package:prism_ui/snap_sheet.dart' as prism_snap;

import 'expressive_motion.dart';
import 'venire_motion_tier.dart';
import 'venire_prism_bridge.dart';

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
  late int _activeIndex;
  int? _exitingIndex;
  double _direction = 1.0;

  late final AnimationController _controller;
  late final Animation<double> _fadeIn;
  late final Animation<double> _fadeOut;
  late final Animation<double> _spatial;

  @override
  void initState() {
    super.initState();
    _activeIndex = widget.index.clamp(0, widget.children.length - 1);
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
    _fadeOut = CurvedAnimation(
      parent: _controller,
      curve: const Interval(0.0, 0.55, curve: Curves.easeIn),
    );
  }

  void _handleStatus(AnimationStatus status) {
    if (status == AnimationStatus.completed && _exitingIndex != null) {
      setState(() => _exitingIndex = null);
    }
  }

  @override
  void didUpdateWidget(covariant VenireRetainedTabSwitcher oldWidget) {
    super.didUpdateWidget(oldWidget);
    final nextIndex = widget.index.clamp(0, widget.children.length - 1);
    if (nextIndex == _activeIndex) return;

    final tier = VenireMotionScope.of(context);
    final reduced =
        widget.reduceMotion ||
        tier.isOff ||
        MediaQuery.disableAnimationsOf(context);
    if (reduced) {
      _controller.value = 1.0;
      _exitingIndex = null;
      _activeIndex = nextIndex;
      return;
    }

    _controller.duration = tier.resolveDuration(VenireMotion.defaultEffects);
    _direction = nextIndex >= _activeIndex ? 1.0 : -1.0;
    _exitingIndex = _activeIndex;
    _activeIndex = nextIndex;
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
    final slide = widget.slideFraction;
    return ClipRect(
      child: Stack(
        fit: StackFit.expand,
        children: [
          for (var i = 0; i < widget.children.length; i++)
            _buildTabSlot(i, widget.children[i], slide),
        ],
      ),
    );
  }

  Widget _buildTabSlot(int index, Widget child, double slide) {
    final isActive = index == _activeIndex;
    final isExiting = index == _exitingIndex;
    final isVisible = isActive || isExiting;

    Widget content = RepaintBoundary(child: child);
    if (isActive && _exitingIndex != null) {
      content = AnimatedBuilder(
        animation: _controller,
        builder: (context, child) {
          final t = _spatial.value;
          return FractionalTranslation(
            translation: _offsetFor((1.0 - t) * slide * _direction),
            child: Opacity(opacity: _fadeIn.value, child: child),
          );
        },
        child: content,
      );
    } else if (isExiting) {
      content = AnimatedBuilder(
        animation: _controller,
        builder: (context, child) {
          final t = _spatial.value;
          return FractionalTranslation(
            translation: _offsetFor(-t * slide * 0.65 * _direction),
            child: Opacity(opacity: 1.0 - _fadeOut.value, child: child),
          );
        },
        child: content,
      );
    }

    return Offstage(
      offstage: !isVisible,
      child: TickerMode(
        enabled: isActive,
        child: IgnorePointer(
          ignoring: !isActive,
          child: ExcludeSemantics(excluding: !isActive, child: content),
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
      return VenirePrismThemeBridge(
        child: Material(
          color: scheme.surfaceContainerLow,
          child: SafeArea(
            top: isWide,
            child: Column(
              mainAxisSize: fitsContent && !isWide
                  ? MainAxisSize.min
                  : MainAxisSize.max,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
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
                      isWide ? 16 : 6,
                      12,
                      8,
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Text(
                            title,
                            style: Theme.of(sheetContext).textTheme.titleMedium
                                ?.copyWith(fontWeight: FontWeight.w700),
                          ),
                        ),
                        IconButton(
                          tooltip: barrierLabel,
                          onPressed: () => Navigator.of(sheetContext).pop(),
                          icon: const Icon(Icons.close_rounded, size: 20),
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
          ),
        ),
      );
    }

    final navigator = prism_nav.sheetNavigatorOf(context);
    if (isWide) {
      return navigator.push<T>(
        _VenireSideSheetRoute<T>(
          barrierLabel: barrierLabel,
          barrierOnTapHint: barrierLabel,
          backgroundColor: scheme.surfaceContainerLow,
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
    return VenirePrismThemeBridge(
      child: super.buildPage(context, animation, secondaryAnimation),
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
    return VenirePrismThemeBridge(
      child: super.buildPage(context, animation, secondaryAnimation),
    );
  }
}
