import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_settings_kit/src/venire_settings_scroll_spy.dart';
import 'package:venire_settings_kit/src/venire_settings_section.dart';

/// 可选自定义分组图标构建器（供 Rossi 渲染自定义 `GlyphIcon` 等）。
typedef VenireSettingSectionIconBuilder =
    Widget? Function(
      BuildContext context,
      VenireSettingSectionSpec spec,
      Color color,
      double size,
    );

/// 移动端与长设置页顶部的 MD3 Expressive「吸顶可展开目录胶囊（Sticky Outline Pill）」。
///
/// 提取自 Rossi 设置系统，供 Rossi / Ptilo / Unified 共享：
/// - 收起态：常驻展示当前 Scroll Spy 命中的分组序号与标题（如 `1/4 · 主题`）；
/// - 展开态：通过 [OverlayPortal] 弹出圆角容器目录，点击任意分组立即平滑滚动至目标位置并触发脉冲高亮；
/// - 仅在当前页分组数 `>= 2` 时渲染，绝不给单分组短页增加多余高度。
class VenireSettingStickyOutlineBar extends StatefulWidget {
  const VenireSettingStickyOutlineBar({
    super.key,
    required this.controller,
    this.maxWidth = 768,
    this.compact = false,
    this.instantTransitions = false,
    this.pillKey = const ValueKey('setting-sticky-outline-pill'),
    this.iconBuilder,
    this.padding,
  });

  final VenireSettingPageScrollSpyController controller;
  final double maxWidth;
  final bool compact;
  final bool instantTransitions;
  final Key? pillKey;
  final VenireSettingSectionIconBuilder? iconBuilder;
  final EdgeInsetsGeometry? padding;

  @override
  State<VenireSettingStickyOutlineBar> createState() =>
      _VenireSettingStickyOutlineBarState();
}

class _VenireSettingStickyOutlineBarState
    extends State<VenireSettingStickyOutlineBar> {
  final OverlayPortalController _portalController = OverlayPortalController();
  final LayerLink _layerLink = LayerLink();
  Timer? _hideOverlayTimer;
  bool _expanded = false;
  bool _pressed = false;
  double _triggerWidth = 320.0;

  @override
  void dispose() {
    _hideOverlayTimer?.cancel();
    super.dispose();
  }

  Duration _motionDuration(BuildContext context, Duration base) {
    if (widget.instantTransitions || MediaQuery.disableAnimationsOf(context)) {
      return Duration.zero;
    }
    return base;
  }

  void _toggle() {
    HapticFeedback.selectionClick();
    final box = context.findRenderObject();
    if (box is RenderBox && box.hasSize) {
      _triggerWidth = box.size.width;
    }
    if (_expanded) {
      _close();
      return;
    }
    _hideOverlayTimer?.cancel();
    setState(() {
      _expanded = true;
      _portalController.show();
    });
  }

  void _close() {
    if (!_expanded) return;
    _hideOverlayTimer?.cancel();
    setState(() => _expanded = false);
    final delay = _motionDuration(context, VenireMotion.fastEffects);
    if (delay == Duration.zero) {
      _portalController.hide();
      return;
    }
    _hideOverlayTimer = Timer(delay, () {
      if (mounted && !_expanded) {
        _portalController.hide();
      }
    });
  }

  Widget? _buildSpecIcon(
    BuildContext context,
    VenireSettingSectionSpec spec,
    Color color,
    double size,
  ) {
    final custom = widget.iconBuilder?.call(context, spec, color, size);
    if (custom != null) return custom;
    if (spec.icon != null) {
      return Icon(spec.icon, size: size, color: color);
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<List<VenireSettingSectionSpec>>(
      valueListenable: widget.controller.sections,
      builder: (context, sections, _) {
        if (sections.length < 2) {
          return const SizedBox.shrink();
        }
        return ValueListenableBuilder<String?>(
          valueListenable: widget.controller.activeSectionId,
          builder: (context, activeId, _) {
            final theme = Theme.of(context);
            final scheme = theme.colorScheme;
            final activeIndex = math.max(
              0,
              sections.indexWhere((s) => s.id == activeId),
            );
            final activeSpec = sections[activeIndex];
            final radius = BorderRadius.circular(
              _expanded
                  ? 18
                  : _pressed
                  ? 16
                  : 999,
            );
            final rawScale = MediaQuery.textScalerOf(context).scale(16) / 16;
            final pillMediaQuery = MediaQuery.of(context).copyWith(
              textScaler: TextScaler.linear(rawScale.clamp(1.0, 1.15)),
            );
            final activeIcon = _buildSpecIcon(
              context,
              activeSpec,
              _expanded ? scheme.onSecondaryContainer : scheme.primary,
              15,
            );

            final pill = MediaQuery(
              data: pillMediaQuery,
              child: CompositedTransformTarget(
                link: _layerLink,
                child: OverlayPortal(
                  controller: _portalController,
                  overlayChildBuilder: (overlayContext) => _buildOverlayMenu(
                    overlayContext,
                    sections: sections,
                    activeId: activeSpec.id,
                  ),
                  child: Semantics(
                    button: true,
                    expanded: _expanded,
                    label:
                        '${activeSpec.title} (${activeIndex + 1}/${sections.length})',
                    child: AnimatedContainer(
                      key: widget.pillKey,
                      duration: _motionDuration(
                        context,
                        VenireMotion.fastEffects,
                      ),
                      curve: Curves.easeOutCubic,
                      decoration: BoxDecoration(
                        color: _expanded
                            ? scheme.secondaryContainer
                            : scheme.surfaceContainerHigh,
                        borderRadius: radius,
                        border: Border.all(
                          color: _expanded
                              ? scheme.primary.withValues(alpha: 0.4)
                              : scheme.outlineVariant.withValues(alpha: 0.35),
                          width: 1,
                        ),
                      ),
                      child: Material(
                        type: MaterialType.transparency,
                        child: InkWell(
                          borderRadius: radius,
                          onHighlightChanged: (v) {
                            if (_pressed != v) setState(() => _pressed = v);
                          },
                          onTap: _toggle,
                          child: Padding(
                            padding: EdgeInsets.symmetric(
                              horizontal: widget.compact ? 10 : 14,
                              vertical: widget.compact ? 5 : 7,
                            ),
                            child: Row(
                              mainAxisSize: widget.compact
                                  ? MainAxisSize.min
                                  : MainAxisSize.max,
                              children: [
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 8,
                                    vertical: 2,
                                  ),
                                  decoration: ShapeDecoration(
                                    color: _expanded
                                        ? scheme.primary
                                        : scheme.primaryContainer,
                                    shape: const StadiumBorder(),
                                  ),
                                  child: Text(
                                    '${activeIndex + 1}/${sections.length}',
                                    style: theme.textTheme.labelSmall?.copyWith(
                                      color: _expanded
                                          ? scheme.onPrimary
                                          : scheme.onPrimaryContainer,
                                      fontWeight: FontWeight.w700,
                                      fontFeatures: const [
                                        FontFeature.tabularFigures(),
                                      ],
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                if (activeIcon != null) ...[
                                  activeIcon,
                                  const SizedBox(width: 6),
                                ],
                                Flexible(
                                  fit: widget.compact
                                      ? FlexFit.loose
                                      : FlexFit.tight,
                                  child: AnimatedSwitcher(
                                    duration: _motionDuration(
                                      context,
                                      VenireMotion.fastEffects,
                                    ),
                                    transitionBuilder: (child, animation) =>
                                        FadeTransition(
                                          opacity: animation,
                                          child: SlideTransition(
                                            position: animation.drive(
                                              Tween<Offset>(
                                                begin: const Offset(0, 0.22),
                                                end: Offset.zero,
                                              ).chain(
                                                CurveTween(
                                                  curve: Curves.easeOutCubic,
                                                ),
                                              ),
                                            ),
                                            child: child,
                                          ),
                                        ),
                                    layoutBuilder: (current, previous) => Stack(
                                      alignment: Alignment.centerLeft,
                                      children: [...previous, ?current],
                                    ),
                                    child: Text(
                                      '· ${activeSpec.title}',
                                      key: ValueKey<String>(activeSpec.id),
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: theme.textTheme.labelLarge
                                          ?.copyWith(
                                            color: _expanded
                                                ? scheme.onSecondaryContainer
                                                : scheme.onSurface,
                                            fontWeight: FontWeight.w700,
                                          ),
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 6),
                                AnimatedRotation(
                                  turns: _expanded ? 0.25 : 0.0,
                                  duration: _motionDuration(
                                    context,
                                    VenireMotion.defaultEffects,
                                  ),
                                  curve: VenireMotion.standardSpatialCurve,
                                  child: Icon(
                                    Icons.chevron_right_rounded,
                                    size: 18,
                                    color: _expanded
                                        ? scheme.onSecondaryContainer
                                        : scheme.onSurfaceVariant,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            );

            if (widget.compact) {
              return ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 220),
                child: pill,
              );
            }

            return Align(
              alignment: Alignment.topCenter,
              child: ConstrainedBox(
                constraints: BoxConstraints(maxWidth: widget.maxWidth),
                child: Padding(
                  padding:
                      widget.padding ?? const EdgeInsets.fromLTRB(16, 2, 16, 4),
                  child: pill,
                ),
              ),
            );
          },
        );
      },
    );
  }

  Widget _buildOverlayMenu(
    BuildContext overlayContext, {
    required List<VenireSettingSectionSpec> sections,
    required String activeId,
  }) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final menuWidth = widget.compact
        ? math.min(280.0, MediaQuery.sizeOf(context).width - 32)
        : math.max(240.0, _triggerWidth);

    return Stack(
      children: [
        Positioned.fill(
          child: GestureDetector(
            behavior: HitTestBehavior.translucent,
            onTap: _close,
          ),
        ),
        CompositedTransformFollower(
          link: _layerLink,
          showWhenUnlinked: false,
          targetAnchor: widget.compact
              ? Alignment.bottomRight
              : Alignment.bottomLeft,
          followerAnchor: widget.compact
              ? Alignment.topRight
              : Alignment.topLeft,
          offset: const Offset(0, 6),
          child: ConstrainedBox(
            constraints: BoxConstraints(
              maxWidth: menuWidth,
              maxHeight: math.min(
                360.0,
                MediaQuery.sizeOf(context).height * 0.55,
              ),
            ),
            child: AnimatedOpacity(
              opacity: _expanded ? 1.0 : 0.0,
              duration: _motionDuration(context, VenireMotion.fastEffects),
              curve: Curves.easeOutCubic,
              child: Material(
                elevation: 4,
                shadowColor: scheme.shadow.withValues(alpha: 0.16),
                color: scheme.surfaceContainerHigh,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(24),
                  side: BorderSide(
                    color: scheme.outlineVariant.withValues(alpha: 0.4),
                    width: 1,
                  ),
                ),
                clipBehavior: Clip.antiAlias,
                child: Container(
                  key: const ValueKey('setting-sticky-outline-menu'),
                  padding: const EdgeInsets.all(8),
                  child: SingleChildScrollView(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        for (var i = 0; i < sections.length; i++) ...[
                          if (i > 0) const SizedBox(height: 2),
                          _OutlineMenuItem(
                            index: i,
                            spec: sections[i],
                            selected: sections[i].id == activeId,
                            duration: _motionDuration(
                              context,
                              VenireMotion.fastEffects,
                            ),
                            icon: _buildSpecIcon(
                              context,
                              sections[i],
                              sections[i].id == activeId
                                  ? scheme.onSecondaryContainer
                                  : scheme.onSurfaceVariant,
                              16,
                            ),
                            onTap: () {
                              final targetId = sections[i].id;
                              _close();
                              HapticFeedback.lightImpact();
                              unawaited(
                                widget.controller.scrollToSection(
                                  targetId,
                                  fallbackContext: context,
                                ),
                              );
                            },
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _OutlineMenuItem extends StatelessWidget {
  const _OutlineMenuItem({
    required this.index,
    required this.spec,
    required this.selected,
    required this.duration,
    required this.onTap,
    this.icon,
  });

  final int index;
  final VenireSettingSectionSpec spec;
  final bool selected;
  final Duration duration;
  final VoidCallback onTap;
  final Widget? icon;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final radius = BorderRadius.circular(selected ? 999 : 14);

    return AnimatedContainer(
      duration: duration,
      decoration: BoxDecoration(
        color: selected ? scheme.secondaryContainer : Colors.transparent,
        borderRadius: radius,
      ),
      child: Material(
        type: MaterialType.transparency,
        child: InkWell(
          key: ValueKey('outline-item:${spec.id}'),
          borderRadius: radius,
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            child: Row(
              children: [
                Container(
                  width: 22,
                  height: 22,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: selected
                        ? scheme.primary
                        : scheme.surfaceContainerHighest,
                    borderRadius: BorderRadius.circular(selected ? 11 : 7),
                  ),
                  child: Text(
                    '${index + 1}',
                    style: theme.textTheme.labelSmall?.copyWith(
                      color: selected
                          ? scheme.onPrimary
                          : scheme.onSurfaceVariant,
                      fontWeight: FontWeight.w700,
                      fontFeatures: const [FontFeature.tabularFigures()],
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                if (icon != null) ...[icon!, const SizedBox(width: 8)],
                Expanded(
                  child: Text(
                    spec.title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: theme.textTheme.bodyMedium?.copyWith(
                      color: selected
                          ? scheme.onSecondaryContainer
                          : scheme.onSurface,
                      fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                    ),
                  ),
                ),
                if (selected)
                  Container(
                    width: 6,
                    height: 6,
                    decoration: BoxDecoration(
                      color: scheme.primary,
                      shape: BoxShape.circle,
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// 独立设置页或详情页内用于吸顶展示 [VenireSettingStickyOutlineBar] 的 Sliver。
class VenireSettingStickyOutlineSliver extends StatelessWidget {
  const VenireSettingStickyOutlineSliver({
    super.key,
    required this.maxWidth,
    required this.backgroundColor,
    this.instantTransitions = false,
    this.pillKey = const ValueKey('setting-sticky-outline-pill'),
    this.iconBuilder,
    this.padding,
    this.extent = 46.0,
  });

  final double maxWidth;
  final Color backgroundColor;
  final bool instantTransitions;
  final Key? pillKey;
  final VenireSettingSectionIconBuilder? iconBuilder;
  final EdgeInsetsGeometry? padding;
  final double extent;

  @override
  Widget build(BuildContext context) {
    final controller = VenireSettingScrollSpyScope.maybeOf(context);
    if (controller == null) {
      return const SliverToBoxAdapter(child: SizedBox.shrink());
    }
    return ValueListenableBuilder<List<VenireSettingSectionSpec>>(
      valueListenable: controller.sections,
      builder: (context, sections, _) {
        if (sections.length < 2) {
          return const SliverToBoxAdapter(child: SizedBox.shrink());
        }
        return SliverPersistentHeader(
          pinned: true,
          delegate: _StickyOutlineHeaderDelegate(
            extent: extent,
            backgroundColor: backgroundColor,
            child: VenireSettingStickyOutlineBar(
              controller: controller,
              maxWidth: maxWidth,
              instantTransitions: instantTransitions,
              pillKey: pillKey,
              iconBuilder: iconBuilder,
              padding: padding,
            ),
          ),
        );
      },
    );
  }
}

class _StickyOutlineHeaderDelegate extends SliverPersistentHeaderDelegate {
  const _StickyOutlineHeaderDelegate({
    required this.extent,
    required this.backgroundColor,
    required this.child,
  });

  final double extent;
  final Color backgroundColor;
  final Widget child;

  @override
  double get minExtent => extent;

  @override
  double get maxExtent => extent;

  @override
  Widget build(
    BuildContext context,
    double shrinkOffset,
    bool overlapsContent,
  ) {
    return ColoredBox(
      color: backgroundColor,
      child: Align(alignment: Alignment.center, child: child),
    );
  }

  @override
  bool shouldRebuild(covariant _StickyOutlineHeaderDelegate oldDelegate) =>
      oldDelegate.extent != extent ||
      oldDelegate.backgroundColor != backgroundColor ||
      oldDelegate.child != child;
}
