import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_settings_kit/src/venire_settings_focus_accordion.dart';
import 'package:venire_settings_kit/src/venire_settings_horizontal_pager.dart';
import 'package:venire_settings_kit/src/venire_settings_scroll_spy.dart';

/// 设置分组容器的呈现模式。
enum VenireSettingsLayoutMode {
  /// 横向滚动胶囊切换 + 左右滑动分页。
  horizontal,

  /// 聚焦展开当前分组 + 其余分组自动折叠。
  accordion,
}

/// 统一设置分组项（同时适配 [VenireSettingsHorizontalPager] 与 [VenireSettingsFocusAccordion]）。
class VenireSettingDeckItem {
  const VenireSettingDeckItem({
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

/// 组合「横向分页切换」与「聚焦+自动折叠」双模式的统一设置分组容器。
///
/// 切换模式时自动保持当前聚焦分组 ID，并统一接管全局搜索跳转（[venireSettingSectionJumpRequest]）。
class VenireSettingsSectionDeck extends StatefulWidget {
  const VenireSettingsSectionDeck({
    super.key,
    required this.items,
    this.initialMode = VenireSettingsLayoutMode.horizontal,
    this.initialFocusedId,
    this.showModeToggle = true,
    this.expand = true,
    this.scrollablePages = true,
    this.pagePadding = const EdgeInsets.only(bottom: 24),
    this.headerPadding = const EdgeInsets.only(bottom: 10),
    this.accordionSpacing = 10,
    this.instantTransitions = false,
    this.pageId,
    this.onFocusEntry,
    this.onModeChanged,
    this.onActiveSectionChanged,
    this.pillBarKey,
  });

  final List<VenireSettingDeckItem> items;
  final VenireSettingsLayoutMode initialMode;
  final String? initialFocusedId;
  final bool showModeToggle;
  final bool expand;
  final bool scrollablePages;
  final EdgeInsetsGeometry pagePadding;
  final EdgeInsetsGeometry headerPadding;
  final double accordionSpacing;
  final bool instantTransitions;
  final String? pageId;
  final ValueChanged<String>? onFocusEntry;
  final ValueChanged<VenireSettingsLayoutMode>? onModeChanged;
  final ValueChanged<String>? onActiveSectionChanged;
  final Key? pillBarKey;

  @override
  State<VenireSettingsSectionDeck> createState() =>
      _VenireSettingsSectionDeckState();
}

class _VenireSettingsSectionDeckState extends State<VenireSettingsSectionDeck> {
  late VenireSettingsLayoutMode _mode;
  String? _activeId;
  String? _accordionExpandedId;

  String? get _effectiveActiveId {
    if (_activeId != null && widget.items.any((e) => e.id == _activeId)) {
      return _activeId;
    }
    return widget.items.isNotEmpty ? widget.items.first.id : null;
  }

  int get _effectiveActiveIndex {
    final id = _effectiveActiveId;
    if (id == null) return 0;
    final idx = widget.items.indexWhere((e) => e.id == id);
    return idx < 0 ? 0 : idx;
  }

  @override
  void initState() {
    super.initState();
    _mode = widget.initialMode;
    _activeId =
        widget.initialFocusedId ??
        (widget.items.isNotEmpty ? widget.items.first.id : null);
    _accordionExpandedId = _activeId;
    if (widget.pageId != null) {
      venireSettingSectionJumpRequest.addListener(_maybeClaimJump);
      SchedulerBinding.instance.addPostFrameCallback((_) => _maybeClaimJump());
    }
  }

  @override
  void didUpdateWidget(covariant VenireSettingsSectionDeck oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.pageId != widget.pageId) {
      if (oldWidget.pageId != null) {
        venireSettingSectionJumpRequest.removeListener(_maybeClaimJump);
      }
      if (widget.pageId != null) {
        venireSettingSectionJumpRequest.addListener(_maybeClaimJump);
      }
    }
  }

  @override
  void dispose() {
    if (widget.pageId != null) {
      venireSettingSectionJumpRequest.removeListener(_maybeClaimJump);
    }
    super.dispose();
  }

  void _maybeClaimJump() {
    final target = venireSettingSectionJumpRequest.value;
    if (target == null || !mounted) return;
    if (target.pageId != null &&
        widget.pageId != null &&
        target.pageId != widget.pageId) {
      return;
    }
    final matched = widget.items.where((e) => e.id == target.sectionId);
    if (matched.isEmpty && target.pageId != widget.pageId) return;

    venireSettingSectionJumpRequest.value = null;
    if (matched.isNotEmpty) {
      _setActiveId(matched.first.id);
    }
    if (target.entryId != null && target.entryId!.isNotEmpty) {
      widget.onFocusEntry?.call(target.entryId!);
    }
  }

  void _setActiveId(String id) {
    if (_activeId == id && _accordionExpandedId == id) return;
    setState(() {
      _activeId = id;
      _accordionExpandedId = id;
    });
    widget.onActiveSectionChanged?.call(id);
  }

  void _toggleMode() {
    HapticFeedback.selectionClick();
    final next = _mode == VenireSettingsLayoutMode.horizontal
        ? VenireSettingsLayoutMode.accordion
        : VenireSettingsLayoutMode.horizontal;
    setState(() {
      _mode = next;
      if (next == VenireSettingsLayoutMode.accordion) {
        _accordionExpandedId = _effectiveActiveId;
      }
    });
    widget.onModeChanged?.call(next);
  }

  Widget _buildModeToggleButton(BuildContext context) {
    final isHorizontal = _mode == VenireSettingsLayoutMode.horizontal;
    return IconButton.filledTonal(
      key: const ValueKey('settings_deck_mode_toggle'),
      visualDensity: VisualDensity.compact,
      constraints: const BoxConstraints.tightFor(width: 34, height: 34),
      padding: EdgeInsets.zero,
      tooltip: isHorizontal ? '切换为聚焦折叠模式' : '切换为横向分页模式',
      onPressed: _toggleMode,
      icon: VenireAutoGlyphIcon.fromIconData(
        isHorizontal ? Icons.view_agenda_rounded : Icons.view_carousel_rounded,
        size: 17,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (widget.items.isEmpty) return const SizedBox.shrink();

    if (_mode == VenireSettingsLayoutMode.horizontal) {
      return VenireSettingsHorizontalPager(
        pages: [
          for (final item in widget.items)
            VenireSettingPageItem(
              id: item.id,
              title: item.title,
              subtitle: item.subtitle,
              icon: item.icon,
              summary: item.summary,
              child: item.child,
              builder: item.builder,
              keepAlive: item.keepAlive,
            ),
        ],
        activeIndex: _effectiveActiveIndex,
        onPageChanged: (idx) {
          if (idx >= 0 && idx < widget.items.length) {
            _setActiveId(widget.items[idx].id);
          }
        },
        instantTransitions: widget.instantTransitions,
        expand: widget.expand,
        scrollablePages: widget.scrollablePages,
        pagePadding: widget.pagePadding,
        headerPadding: widget.headerPadding,
        showIndexBadge: true,
        pillBarKey: widget.pillBarKey,
        trailingHeaderAction: widget.showModeToggle && widget.items.length > 1
            ? _buildModeToggleButton(context)
            : null,
      );
    }

    final accordion = VenireSettingsFocusAccordion(
      sections: [
        for (final item in widget.items)
          VenireFocusAccordionSection(
            id: item.id,
            title: item.title,
            icon: item.icon,
            summary: item.summary ?? '',
            builder: item.buildContent,
          ),
      ],
      expandedId: _accordionExpandedId,
      onExpandedChanged: (id) {
        setState(() {
          _accordionExpandedId = id;
          if (id != null) _activeId = id;
        });
        if (id != null) widget.onActiveSectionChanged?.call(id);
      },
      spacing: widget.accordionSpacing,
    );

    final headerBar = widget.showModeToggle && widget.items.length > 1
        ? Padding(
            padding: widget.headerPadding,
            child: Row(
              key: widget.pillBarKey,
              children: [
                Expanded(
                  child: Text(
                    '聚焦展开 · ${widget.items[_effectiveActiveIndex].title} (${_effectiveActiveIndex + 1}/${widget.items.length})',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.labelMedium?.copyWith(
                      color: Theme.of(context).colorScheme.onSurfaceVariant,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                _buildModeToggleButton(context),
              ],
            ),
          )
        : const SizedBox.shrink();

    if (!widget.expand) {
      return Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [headerBar, accordion],
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        headerBar,
        Expanded(
          child: SingleChildScrollView(
            padding: widget.pagePadding,
            child: accordion,
          ),
        ),
      ],
    );
  }
}
