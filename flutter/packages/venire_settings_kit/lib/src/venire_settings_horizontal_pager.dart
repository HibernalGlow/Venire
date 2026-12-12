import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_settings_kit/src/venire_settings_scroll_spy.dart';

/// 横向切换设置容器的单页描述。
class VenireSettingPageItem {
  const VenireSettingPageItem({
    required this.id,
    required this.title,
    this.subtitle,
    this.icon,
    this.summary,
    this.child,
    this.builder,
    this.keepAlive = true,
  }) : assert(
         child != null || builder != null,
         'Either child or builder must be provided.',
       );

  final String id;
  final String title;
  final String? subtitle;
  final IconData? icon;
  final String? summary;
  final Widget? child;
  final WidgetBuilder? builder;
  final bool keepAlive;

  Widget buildContent(BuildContext context) =>
      builder != null ? builder!(context) : child!;
}

/// 横向滚动切换 / 左右滑动分页设置容器（避免超长纵向设置瀑布）：
/// - 顶部为可横向滚动的 MD3E 胶囊导航条（选中态自动居中滚入视口，支持图标与页码进度）；
/// - 主体为保活（Keep-Alive）[PageView]，左右滑动或点击顶部胶囊平滑切换，切换后不丢失各页滚动位置与状态；
/// - 可选 [trailingHeaderAction]（例如放置「横向分页 / 聚焦折叠」模式切换按钮）；
/// - 配置 [pageId] 时自动响应 [venireSettingSectionJumpRequest] 全局搜索跳转并直达目标横向页。
class VenireSettingsHorizontalPager extends StatefulWidget {
  const VenireSettingsHorizontalPager({
    super.key,
    required this.pages,
    this.initialIndex = 0,
    this.activeIndex,
    this.onPageChanged,
    this.pageId,
    this.onFocusEntry,
    this.instantTransitions = false,
    this.expand = true,
    this.scrollablePages = true,
    this.pagePadding = const EdgeInsets.only(bottom: 16),
    this.headerPadding = const EdgeInsets.only(bottom: 10),
    this.trailingHeaderAction,
    this.showIndexBadge = false,
    this.pillBarKey,
  });

  final List<VenireSettingPageItem> pages;
  final int initialIndex;
  final int? activeIndex;
  final ValueChanged<int>? onPageChanged;
  final String? pageId;
  final ValueChanged<String>? onFocusEntry;
  final bool instantTransitions;

  /// `true` 时使用 [Expanded] 承载 [PageView]（适用于有界高度面板或整页详情）；
  /// `false` 时直接渲染当前页并配合平滑过渡（适用于无界高度紧凑嵌入场景）。
  final bool expand;

  /// [expand] 为 `true` 时，是否自动为每页包裹 [SingleChildScrollView]。
  final bool scrollablePages;
  final EdgeInsetsGeometry pagePadding;
  final EdgeInsetsGeometry headerPadding;
  final Widget? trailingHeaderAction;
  final bool showIndexBadge;
  final Key? pillBarKey;

  @override
  State<VenireSettingsHorizontalPager> createState() =>
      _VenireSettingsHorizontalPagerState();
}

class _VenireSettingsHorizontalPagerState
    extends State<VenireSettingsHorizontalPager> {
  late PageController _pageController;
  late int _currentIndex;
  final Map<String, GlobalKey> _tabKeys = <String, GlobalKey>{};

  int _clamped(int raw) =>
      widget.pages.isEmpty ? 0 : raw.clamp(0, widget.pages.length - 1);

  @override
  void initState() {
    super.initState();
    _currentIndex = _clamped(widget.activeIndex ?? widget.initialIndex);
    _pageController = PageController(initialPage: _currentIndex);
    if (widget.pageId != null) {
      venireSettingSectionJumpRequest.addListener(_maybeClaimJump);
      SchedulerBinding.instance.addPostFrameCallback((_) => _maybeClaimJump());
    }
  }

  @override
  void didUpdateWidget(covariant VenireSettingsHorizontalPager oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.pageId != widget.pageId) {
      if (oldWidget.pageId != null) {
        venireSettingSectionJumpRequest.removeListener(_maybeClaimJump);
      }
      if (widget.pageId != null) {
        venireSettingSectionJumpRequest.addListener(_maybeClaimJump);
      }
    }
    if (widget.activeIndex != null) {
      final target = _clamped(widget.activeIndex!);
      if (target != _currentIndex) {
        _jumpOrAnimateTo(target, notify: false);
      }
    } else if (_currentIndex >= widget.pages.length &&
        widget.pages.isNotEmpty) {
      _currentIndex = widget.pages.length - 1;
    }
  }

  @override
  void dispose() {
    if (widget.pageId != null) {
      venireSettingSectionJumpRequest.removeListener(_maybeClaimJump);
    }
    _pageController.dispose();
    super.dispose();
  }

  GlobalKey _keyForTab(String id) => _tabKeys.putIfAbsent(id, GlobalKey.new);

  void _maybeClaimJump() {
    final target = venireSettingSectionJumpRequest.value;
    if (target == null || !mounted) return;
    if (target.pageId != null &&
        widget.pageId != null &&
        target.pageId != widget.pageId) {
      return;
    }
    final idx = widget.pages.indexWhere((p) => p.id == target.sectionId);
    if (idx < 0 && target.pageId != widget.pageId) return;

    venireSettingSectionJumpRequest.value = null;
    if (idx >= 0) {
      _jumpOrAnimateTo(idx, notify: true);
    }
    if (target.entryId != null && target.entryId!.isNotEmpty) {
      widget.onFocusEntry?.call(target.entryId!);
    }
  }

  void _jumpOrAnimateTo(int index, {required bool notify}) {
    final target = _clamped(index);
    if (target == _currentIndex && !_pageController.hasClients) return;
    setState(() => _currentIndex = target);
    if (notify) {
      widget.onPageChanged?.call(target);
    }
    _ensureTabVisible(target);
    if (widget.expand && _pageController.hasClients) {
      final disableAnim =
          widget.instantTransitions ||
          (mounted && MediaQuery.disableAnimationsOf(context));
      if (disableAnim) {
        _pageController.jumpToPage(target);
      } else {
        unawaited(
          _pageController.animateToPage(
            target,
            duration: VenireMotion.defaultEffects,
            curve: VenireMotion.standardSpatialCurve,
          ),
        );
      }
    }
  }

  void _ensureTabVisible(int index) {
    if (index < 0 || index >= widget.pages.length) return;
    final id = widget.pages[index].id;
    SchedulerBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final ctx = _tabKeys[id]?.currentContext;
      if (ctx != null && ctx.mounted) {
        final disableAnim =
            widget.instantTransitions ||
            MediaQuery.disableAnimationsOf(context);
        unawaited(
          Scrollable.ensureVisible(
            ctx,
            alignment: 0.5,
            duration: disableAnim ? Duration.zero : VenireMotion.fastEffects,
            curve: Curves.easeOutCubic,
          ),
        );
      }
    });
  }

  Widget _buildHeader(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    return Padding(
      padding: widget.headerPadding,
      child: Row(
        key: widget.pillBarKey,
        children: [
          if (widget.showIndexBadge && widget.pages.length > 1) ...[
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
              decoration: ShapeDecoration(
                color: scheme.primaryContainer,
                shape: const StadiumBorder(),
              ),
              child: Text(
                '${_currentIndex + 1}/${widget.pages.length}',
                style: tt.labelSmall?.copyWith(
                  color: scheme.onPrimaryContainer,
                  fontWeight: FontWeight.w700,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
            ),
            const SizedBox(width: 8),
          ],
          Expanded(
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              physics: const BouncingScrollPhysics(),
              child: ConnectedButtonGroup.singleSelect<int>(
                key: const ValueKey('settings_pager_connected_tabs'),
                size: ConnectedButtonSize.s,
                selected: _currentIndex,
                onChanged: (index) {
                  HapticFeedback.selectionClick();
                  _jumpOrAnimateTo(index, notify: true);
                },
                options: [
                  for (var i = 0; i < widget.pages.length; i++)
                    ConnectedButtonOption<int>(
                      value: i,
                      key: _keyForTab(widget.pages[i].id),
                      icon: widget.pages[i].icon == null
                          ? null
                          : VenireAutoGlyphIcon.fromIconData(
                              widget.pages[i].icon!,
                              size: ConnectedButtonSize.s.iconSize,
                            ),
                      label: Text(
                        widget.pages[i].title,
                        key: ValueKey(
                          'settings_pager_tab_${widget.pages[i].id}',
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
          if (widget.trailingHeaderAction != null) ...[
            const SizedBox(width: 8),
            widget.trailingHeaderAction!,
          ],
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (widget.pages.isEmpty) return const SizedBox.shrink();
    final safeIndex = _clamped(_currentIndex);

    if (!widget.expand) {
      final disableAnim =
          widget.instantTransitions || MediaQuery.disableAnimationsOf(context);
      return Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (widget.pages.length > 1 || widget.trailingHeaderAction != null)
            _buildHeader(context),
          AnimatedSwitcher(
            duration: disableAnim ? Duration.zero : VenireMotion.fastEffects,
            switchInCurve: Curves.easeOutCubic,
            switchOutCurve: Curves.easeInCubic,
            child: KeyedSubtree(
              key: ValueKey(
                'settings_pager_inline_${widget.pages[safeIndex].id}',
              ),
              child: widget.pages[safeIndex].buildContent(context),
            ),
          ),
        ],
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (widget.pages.length > 1 || widget.trailingHeaderAction != null)
          _buildHeader(context),
        Expanded(
          child: PageView.builder(
            key: const ValueKey('settings_pager_view'),
            controller: _pageController,
            itemCount: widget.pages.length,
            onPageChanged: (index) {
              if (_currentIndex != index) {
                setState(() => _currentIndex = index);
                widget.onPageChanged?.call(index);
                _ensureTabVisible(index);
              }
            },
            itemBuilder: (context, index) {
              final item = widget.pages[index];
              final content = item.buildContent(context);
              final pageBody = widget.scrollablePages
                  ? SingleChildScrollView(
                      padding: widget.pagePadding,
                      child: content,
                    )
                  : Padding(padding: widget.pagePadding, child: content);
              if (!item.keepAlive) return pageBody;
              return _KeepAlivePage(child: pageBody);
            },
          ),
        ),
      ],
    );
  }
}

class _KeepAlivePage extends StatefulWidget {
  const _KeepAlivePage({required this.child});

  final Widget child;

  @override
  State<_KeepAlivePage> createState() => _KeepAlivePageState();
}

class _KeepAlivePageState extends State<_KeepAlivePage>
    with AutomaticKeepAliveClientMixin {
  @override
  bool get wantKeepAlive => true;

  @override
  Widget build(BuildContext context) {
    super.build(context);
    return widget.child;
  }
}
