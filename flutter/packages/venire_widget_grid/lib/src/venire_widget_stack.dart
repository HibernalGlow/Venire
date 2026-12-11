import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// 堆叠小组件中的单个成员条目。
final class VenireWidgetStackEntry {
  const VenireWidgetStackEntry({
    required this.id,
    required this.title,
    required this.child,
  });

  final String id;
  final String title;
  final Widget child;
}

/// Venire 堆叠小组件容器（支持左右手势滑动切换 + 底部 Expressive 导航条直达切换）。
///
/// - `expandContent = true`（默认，用于固定单元格高度的 `VenireWidgetBoard`）：
///   主体采用支持触控/鼠标/触控板拖拽的 `PageView`，底部常驻精简胶囊导航条；
/// - `expandContent = false`（用于自然撑开高度的 `PtiloSearchSuperBoard`）：
///   主体采用水平手势识别 + `AnimatedSwitcher`，按当前激活小组件自然撑开高度。
class VenireWidgetStack extends StatefulWidget {
  const VenireWidgetStack({
    super.key,
    required this.stackId,
    required this.entries,
    this.isEditing = false,
    this.expandContent = true,
    this.onActiveIndexChanged,
  });

  final String stackId;
  final List<VenireWidgetStackEntry> entries;
  final bool isEditing;
  final bool expandContent;
  final ValueChanged<int>? onActiveIndexChanged;

  @override
  State<VenireWidgetStack> createState() => _VenireWidgetStackState();
}

class _VenireWidgetStackState extends State<VenireWidgetStack> {
  late final PageController _pageController = PageController();
  int _activeIndex = 0;

  @override
  void didUpdateWidget(covariant VenireWidgetStack oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.entries.isEmpty) return;
    final clamped = _activeIndex.clamp(0, widget.entries.length - 1);
    if (clamped != _activeIndex) {
      _activeIndex = clamped;
      if (widget.expandContent && _pageController.hasClients) {
        _pageController.jumpToPage(clamped);
      }
    }
  }

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  void _selectIndex(int index) {
    if (widget.entries.isEmpty) return;
    final target = index.clamp(0, widget.entries.length - 1);
    if (target == _activeIndex) return;
    HapticFeedback.selectionClick();
    setState(() => _activeIndex = target);
    widget.onActiveIndexChanged?.call(target);
    if (widget.expandContent && _pageController.hasClients) {
      final reduceMotion = MediaQuery.disableAnimationsOf(context);
      if (reduceMotion) {
        _pageController.jumpToPage(target);
      } else {
        _pageController.animateToPage(
          target,
          duration: VenireMotion.navMorphTransition,
          curve: VenireMotion.standardSpatialCurve,
        );
      }
    }
  }

  void _step(int delta) {
    if (widget.entries.length <= 1) return;
    final next =
        (_activeIndex + delta + widget.entries.length) % widget.entries.length;
    _selectIndex(next);
  }

  @override
  Widget build(BuildContext context) {
    if (widget.entries.isEmpty) return const SizedBox.shrink();
    if (widget.entries.length == 1) return widget.entries.first.child;

    final safeIndex = _activeIndex.clamp(0, widget.entries.length - 1);
    final navBar = _VenireWidgetStackNavBar(
      stackId: widget.stackId,
      entries: widget.entries,
      activeIndex: safeIndex,
      onSelect: _selectIndex,
      onPrev: () => _step(-1),
      onNext: () => _step(1),
    );

    if (widget.expandContent) {
      return LayoutBuilder(
        builder: (context, constraints) {
          final showNav =
              !constraints.hasBoundedHeight || constraints.maxHeight >= 52;
          return Column(
            key: ValueKey('venire_widget_stack_${widget.stackId}'),
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(
                child: ScrollConfiguration(
                  behavior: const _StackSwipeScrollBehavior(),
                  child: PageView.builder(
                    controller: _pageController,
                    itemCount: widget.entries.length,
                    onPageChanged: (idx) {
                      if (idx == _activeIndex) return;
                      setState(() => _activeIndex = idx);
                      widget.onActiveIndexChanged?.call(idx);
                    },
                    itemBuilder: (context, idx) => KeyedSubtree(
                      key: ValueKey('stack_page_${widget.entries[idx].id}'),
                      child: widget.entries[idx].child,
                    ),
                  ),
                ),
              ),
              if (showNav) ...[const SizedBox(height: 6), navBar],
            ],
          );
        },
      );
    }

    // 柔性高度模式：左右滑动手势切换 + 平滑交叉过渡
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    return GestureDetector(
      key: ValueKey('venire_widget_stack_${widget.stackId}'),
      behavior: HitTestBehavior.translucent,
      onHorizontalDragEnd: (details) {
        final v = details.primaryVelocity ?? 0;
        if (v.abs() < 160) return;
        _step(v < 0 ? 1 : -1);
      },
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          AnimatedSwitcher(
            duration: reduceMotion
                ? Duration.zero
                : VenireMotion.navMorphTransition,
            switchInCurve: VenireMotion.standardSpatialCurve,
            switchOutCurve: VenireMotion.standardSpatialCurve,
            child: KeyedSubtree(
              key: ValueKey('stack_page_${widget.entries[safeIndex].id}'),
              child: widget.entries[safeIndex].child,
            ),
          ),
          const SizedBox(height: 6),
          navBar,
        ],
      ),
    );
  }
}

class _VenireWidgetStackNavBar extends StatelessWidget {
  const _VenireWidgetStackNavBar({
    required this.stackId,
    required this.entries,
    required this.activeIndex,
    required this.onSelect,
    required this.onPrev,
    required this.onNext,
  });

  final String stackId;
  final List<VenireWidgetStackEntry> entries;
  final int activeIndex;
  final ValueChanged<int> onSelect;
  final VoidCallback onPrev;
  final VoidCallback onNext;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    final duration = reduceMotion ? Duration.zero : VenireMotion.fastEffects;

    return Container(
      key: ValueKey('venire_widget_stack_nav_$stackId'),
      height: 30,
      padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
      decoration: ShapeDecoration(
        color: scheme.surfaceContainerHigh.withValues(alpha: 0.82),
        shape: const StadiumBorder(),
      ),
      child: Row(
        children: [
          _NavArrowButton(
            tooltip: '上一个堆叠组件',
            icon: Icons.chevron_left_rounded,
            onPressed: onPrev,
          ),
          Expanded(
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  for (var i = 0; i < entries.length; i++) ...[
                    if (i > 0) const SizedBox(width: 4),
                    Material(
                      color: Colors.transparent,
                      child: InkWell(
                        key: ValueKey(
                          'venire_widget_stack_tab_${stackId}_${entries[i].id}',
                        ),
                        borderRadius: BorderRadius.circular(999),
                        onTap: () => onSelect(i),
                        child: AnimatedContainer(
                          duration: duration,
                          curve: VenireMotion.standardSpatialCurve,
                          padding: EdgeInsets.symmetric(
                            horizontal: i == activeIndex ? 10 : 8,
                            vertical: 3,
                          ),
                          decoration: ShapeDecoration(
                            color: i == activeIndex
                                ? scheme.primaryContainer
                                : Colors.transparent,
                            shape: const StadiumBorder(),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              AnimatedContainer(
                                duration: duration,
                                width: i == activeIndex ? 12 : 5,
                                height: 5,
                                decoration: BoxDecoration(
                                  color: i == activeIndex
                                      ? scheme.primary
                                      : scheme.onSurfaceVariant.withValues(
                                          alpha: 0.42,
                                        ),
                                  borderRadius: BorderRadius.circular(999),
                                ),
                              ),
                              const SizedBox(width: 5),
                              ConstrainedBox(
                                constraints: const BoxConstraints(
                                  maxWidth: 108,
                                ),
                                child: Text(
                                  entries[i].title,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: textTheme.labelSmall?.copyWith(
                                    fontSize: 11,
                                    fontWeight: i == activeIndex
                                        ? FontWeight.w800
                                        : FontWeight.w600,
                                    color: i == activeIndex
                                        ? scheme.onPrimaryContainer
                                        : scheme.onSurfaceVariant,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 4),
            child: Text(
              '${activeIndex + 1}/${entries.length}',
              style: textTheme.labelSmall?.copyWith(
                fontSize: 10,
                fontWeight: FontWeight.w700,
                color: scheme.onSurfaceVariant,
              ),
            ),
          ),
          _NavArrowButton(
            tooltip: '下一个堆叠组件',
            icon: Icons.chevron_right_rounded,
            onPressed: onNext,
          ),
        ],
      ),
    );
  }
}

class _NavArrowButton extends StatelessWidget {
  const _NavArrowButton({
    required this.tooltip,
    required this.icon,
    required this.onPressed,
  });

  final String tooltip;
  final IconData icon;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Tooltip(
      message: tooltip,
      child: Material(
        type: MaterialType.transparency,
        child: InkWell(
          borderRadius: BorderRadius.circular(999),
          onTap: onPressed,
          child: SizedBox(
            width: 24,
            height: 24,
            child: VenireAutoGlyphIcon.fromIconData(icon, size: 16, color: scheme.onSurfaceVariant),
          ),
        ),
      ),
    );
  }
}

class _StackSwipeScrollBehavior extends MaterialScrollBehavior {
  const _StackSwipeScrollBehavior();

  @override
  Set<PointerDeviceKind> get dragDevices => const {
    PointerDeviceKind.touch,
    PointerDeviceKind.mouse,
    PointerDeviceKind.trackpad,
    PointerDeviceKind.stylus,
  };
}
