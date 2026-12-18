import 'dart:math' as math;
import 'dart:ui' show lerpDouble;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:material_3_expressive/material_3_expressive.dart';

import 'package:venire_design_system/icons.dart';

import '../expressive_motion.dart';
import '../expressive_shapes.dart';
import '../venire_motion_tier.dart';
import '../venire_prism_motion.dart';
import 'venire_sidebar.dart';
import 'venire_workspace_emblem.dart';

part 'venire_workspace_switcher_bento.dart';
part 'venire_workspace_switcher_tiles.dart';

/// Display mode for the Venire Workspace Switcher overlay.
enum VenireWorkspaceSwitcherMode {
  /// Full-screen Material 3 Expressive workspace stage (asymmetric Bento stage
  /// in landscape, connected grouped list deck in portrait).
  fullscreen,

  /// Compact anchored floating menu near the trigger, with one-tap expansion
  /// into fullscreen Expressive stage mode.
  compact,
}

/// Result returned by [showVenireWorkspaceSwitcher].
@immutable
class VenireWorkspaceSwitcherResult {
  const VenireWorkspaceSwitcherResult._({
    this.selectedWorkspaceId,
    this.manageRequested = false,
  });

  const VenireWorkspaceSwitcherResult.select(String id)
    : this._(selectedWorkspaceId: id);

  const VenireWorkspaceSwitcherResult.manage() : this._(manageRequested: true);

  final String? selectedWorkspaceId;
  final bool manageRequested;
}

/// Opens the Material 3 Expressive Venire Workspace Switcher in fullscreen or
/// compact local mode, with live mode toggling, keyboard navigation, and
/// orientation-adaptive Expressive layouts (zero shaders).
Future<VenireWorkspaceSwitcherResult?> showVenireWorkspaceSwitcher(
  BuildContext context, {
  required List<VenireSidebarWorkspaceItem> workspaces,
  required String activeWorkspaceId,
  VenireWorkspaceSwitcherMode initialMode =
      VenireWorkspaceSwitcherMode.fullscreen,
  Rect? anchorRect,
  String menuTitle = '切换工作空间',
  String manageLabel = '管理 / 新建工作空间…',
  String currentBadgeLabel = '当前',
  bool showManageAction = true,
  Widget? activeLeading,
  bool? reduceMotion,
}) {
  if (workspaces.isEmpty) return Future.value(null);
  final effectiveReduceMotion =
      reduceMotion ??
      (MediaQuery.disableAnimationsOf(context) ||
          VenireMotionScope.isOff(context));

  return Navigator.of(
    context,
    rootNavigator: true,
  ).push<VenireWorkspaceSwitcherResult>(
    PageRouteBuilder<VenireWorkspaceSwitcherResult>(
      opaque: false,
      barrierDismissible: true,
      barrierColor: Colors.transparent,
      transitionDuration: effectiveReduceMotion
          ? Duration.zero
          : const Duration(milliseconds: 300),
      reverseTransitionDuration: effectiveReduceMotion
          ? Duration.zero
          : const Duration(milliseconds: 220),
      pageBuilder: (routeContext, animation, secondaryAnimation) {
        return _VenireExpressiveWorkspaceStage(
          workspaces: workspaces,
          activeWorkspaceId: activeWorkspaceId,
          initialMode: initialMode,
          anchorRect: anchorRect,
          menuTitle: menuTitle,
          manageLabel: manageLabel,
          currentBadgeLabel: currentBadgeLabel,
          showManageAction: showManageAction,
          activeLeading: activeLeading,
          routeAnimation: animation,
          reduceMotion: effectiveReduceMotion,
        );
      },
    ),
  );
}

class _VenireExpressiveWorkspaceStage extends StatefulWidget {
  const _VenireExpressiveWorkspaceStage({
    required this.workspaces,
    required this.activeWorkspaceId,
    required this.initialMode,
    required this.anchorRect,
    required this.menuTitle,
    required this.manageLabel,
    required this.currentBadgeLabel,
    required this.showManageAction,
    required this.activeLeading,
    required this.routeAnimation,
    required this.reduceMotion,
  });

  final List<VenireSidebarWorkspaceItem> workspaces;
  final String activeWorkspaceId;
  final VenireWorkspaceSwitcherMode initialMode;
  final Rect? anchorRect;
  final String menuTitle;
  final String manageLabel;
  final String currentBadgeLabel;
  final bool showManageAction;
  final Widget? activeLeading;
  final Animation<double> routeAnimation;
  final bool reduceMotion;

  @override
  State<_VenireExpressiveWorkspaceStage> createState() =>
      _VenireExpressiveWorkspaceStageState();
}

class _VenireExpressiveWorkspaceStageState
    extends State<_VenireExpressiveWorkspaceStage> {
  late VenireWorkspaceSwitcherMode _mode;
  late String _focusedWorkspaceId;
  String? _selectedCategory;
  String _searchQuery = '';
  final TextEditingController _searchController = TextEditingController();
  final FocusNode _focusNode = FocusNode(debugLabel: 'VenireWorkspaceSwitcher');
  final FocusNode _searchFocusNode = FocusNode(
    debugLabel: 'VenireWorkspaceSwitcherSearch',
  );
  bool _committing = false;

  @override
  void initState() {
    super.initState();
    _mode = widget.initialMode;
    final activeIdx = widget.workspaces.indexWhere(
      (w) => w.id == widget.activeWorkspaceId,
    );
    _focusedWorkspaceId = activeIdx >= 0
        ? widget.workspaces[activeIdx].id
        : widget.workspaces.first.id;

    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _focusNode.requestFocus();
    });
  }

  @override
  void dispose() {
    _searchController.dispose();
    _focusNode.dispose();
    _searchFocusNode.dispose();
    super.dispose();
  }

  /// Extracts meaningful workspace categories from [badgeText] when at least
  /// two distinct semantic groups exist (ignoring per-workspace numeric counts
  /// like "1源"/"6源" on small 3-item setups).
  List<({String label, int count})> get _categories {
    if (widget.workspaces.length <= 3) return const [];
    final counts = <String, int>{};
    for (final ws in widget.workspaces) {
      final raw = (ws.badgeText ?? '').trim();
      final label = raw.isEmpty ? '其他' : raw;
      counts[label] = (counts[label] ?? 0) + 1;
    }
    if (counts.length < 2) return const [];
    if (!counts.values.any((c) => c >= 2)) return const [];
    return [
      for (final entry in counts.entries)
        (label: entry.key, count: entry.value),
    ];
  }

  String _categoryOf(VenireSidebarWorkspaceItem ws) {
    final raw = (ws.badgeText ?? '').trim();
    return raw.isEmpty ? '其他' : raw;
  }

  List<VenireSidebarWorkspaceItem> get _visibleWorkspaces {
    final query = _searchQuery.trim().toLowerCase();
    return [
      for (final ws in widget.workspaces)
        if ((_selectedCategory == null ||
                _categoryOf(ws) == _selectedCategory) &&
            (query.isEmpty ||
                ws.name.toLowerCase().contains(query) ||
                ws.subtitle.toLowerCase().contains(query) ||
                ws.id.toLowerCase().contains(query) ||
                (ws.badgeText ?? '').toLowerCase().contains(query)))
          ws,
    ];
  }

  int _originalIndexOf(String id) {
    final idx = widget.workspaces.indexWhere((w) => w.id == id);
    return idx < 0 ? 0 : idx;
  }

  void _focusWorkspaceById(String id) {
    if (_focusedWorkspaceId == id) return;
    setState(() => _focusedWorkspaceId = id);
  }

  void _commitWorkspaceById(String id) {
    if (_committing) return;
    _committing = true;
    HapticFeedback.lightImpact();
    Navigator.of(context).pop(VenireWorkspaceSwitcherResult.select(id));
  }

  void _openManage() {
    if (_committing) return;
    _committing = true;
    Navigator.of(context).pop(const VenireWorkspaceSwitcherResult.manage());
  }

  void _toggleMode() {
    HapticFeedback.selectionClick();
    setState(() {
      _mode = _mode == VenireWorkspaceSwitcherMode.fullscreen
          ? VenireWorkspaceSwitcherMode.compact
          : VenireWorkspaceSwitcherMode.fullscreen;
    });
  }

  void _selectCategory(String? category) {
    if (_selectedCategory == category) return;
    HapticFeedback.selectionClick();
    setState(() {
      _selectedCategory = category;
      final visible = _visibleWorkspaces;
      if (visible.isNotEmpty &&
          !visible.any((w) => w.id == _focusedWorkspaceId)) {
        _focusedWorkspaceId = visible.first.id;
      }
    });
  }

  void _updateSearch(String value) {
    setState(() {
      _searchQuery = value;
      final visible = _visibleWorkspaces;
      if (visible.isNotEmpty &&
          !visible.any((w) => w.id == _focusedWorkspaceId)) {
        _focusedWorkspaceId = visible.first.id;
      }
    });
  }

  void _resetFilters() {
    _searchController.clear();
    setState(() {
      _selectedCategory = null;
      _searchQuery = '';
      if (widget.workspaces.isNotEmpty) {
        _focusedWorkspaceId = widget.activeWorkspaceId;
      }
    });
  }

  KeyEventResult _handleKeyEvent(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent) return KeyEventResult.ignored;
    final key = event.logicalKey;
    final isTyping = _searchFocusNode.hasFocus;

    if (key == LogicalKeyboardKey.escape) {
      if (_searchQuery.isNotEmpty) {
        _searchController.clear();
        _updateSearch('');
        _focusNode.requestFocus();
        return KeyEventResult.handled;
      }
      Navigator.of(context).pop();
      return KeyEventResult.handled;
    }

    // Let focused controls such as the optional open-in-new-window action
    // receive Enter/Space and arrow keys. The stage shortcuts apply while the
    // stage itself or its search field owns keyboard focus.
    if (!_focusNode.hasPrimaryFocus && !_searchFocusNode.hasFocus) {
      return KeyEventResult.ignored;
    }

    final visible = _visibleWorkspaces;
    if (visible.isEmpty) return KeyEventResult.ignored;
    final currentIdx = visible.indexWhere((w) => w.id == _focusedWorkspaceId);
    final safeIdx = currentIdx >= 0 ? currentIdx : 0;

    if (key == LogicalKeyboardKey.arrowRight ||
        key == LogicalKeyboardKey.arrowDown) {
      final next = visible[(safeIdx + 1) % visible.length];
      _focusWorkspaceById(next.id);
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowLeft ||
        key == LogicalKeyboardKey.arrowUp) {
      final prev = visible[(safeIdx - 1 + visible.length) % visible.length];
      _focusWorkspaceById(prev.id);
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.enter ||
        (!isTyping && key == LogicalKeyboardKey.space)) {
      _commitWorkspaceById(visible[safeIdx].id);
      return KeyEventResult.handled;
    }
    if (!isTyping) {
      final digit = key.keyLabel;
      if (digit.length == 1) {
        final parsed = int.tryParse(digit);
        if (parsed != null && parsed >= 1 && parsed <= visible.length) {
          _commitWorkspaceById(visible[parsed - 1].id);
          return KeyEventResult.handled;
        }
      }
    }
    return KeyEventResult.ignored;
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;

    return Focus(
      focusNode: _focusNode,
      onKeyEvent: _handleKeyEvent,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final size = constraints.biggest;
          final aspect = size.height > 0 ? size.width / size.height : 1.0;
          final isLandscape = size.width >= 720 && aspect >= 1.08;

          return AnimatedBuilder(
            animation: widget.routeAnimation,
            builder: (context, _) {
              final raw = widget.routeAnimation.value.clamp(0.0, 1.0);
              final enter = widget.reduceMotion
                  ? raw
                  : VenireMotion.standardSpatialCurve.transform(raw);

              return Material(
                type: MaterialType.transparency,
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    if (_mode == VenireWorkspaceSwitcherMode.fullscreen) ...[
                      GestureDetector(
                        behavior: HitTestBehavior.opaque,
                        onTap: () => Navigator.of(context).pop(),
                        child: ColoredBox(
                          color: scheme.surfaceContainerLowest.withValues(
                            alpha: 0.96 * enter,
                          ),
                        ),
                      ),
                      Opacity(
                        opacity: enter,
                        child: Transform.scale(
                          scale: lerpDouble(0.96, 1.0, enter)!,
                          child: SafeArea(
                            child: isLandscape
                                ? _buildLandscapeStage(context, size)
                                : _buildPortraitStage(context),
                          ),
                        ),
                      ),
                    ] else ...[
                      GestureDetector(
                        behavior: HitTestBehavior.opaque,
                        onTap: () => Navigator.of(context).pop(),
                        child: ColoredBox(
                          color: scheme.scrim.withValues(alpha: 0.24 * enter),
                        ),
                      ),
                      _buildCompactPanel(context, viewport: size, enter: enter),
                    ],
                  ],
                ),
              );
            },
          );
        },
      ),
    );
  }

  Widget _buildTopBar(
    BuildContext context, {
    required bool isLandscape,
    required bool showSearchPill,
    required bool showKeyboardHint,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    return Padding(
      padding: EdgeInsets.fromLTRB(
        isLandscape ? 24 : 16,
        isLandscape ? 14 : 10,
        isLandscape ? 24 : 14,
        isLandscape ? 8 : 6,
      ),
      child: Row(
        children: [
          Expanded(
            child: Row(
              children: [
                Flexible(
                  child: Text(
                    widget.menuTitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style:
                        (isLandscape
                                ? textTheme.titleLarge
                                : textTheme.titleMedium)
                            ?.copyWith(
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.3,
                            ),
                  ),
                ),
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 2.5,
                  ),
                  decoration: ShapeDecoration(
                    color: scheme.secondaryContainer,
                    shape: VenireShapes.pillShape,
                  ),
                  child: Text(
                    '${widget.workspaces.length}',
                    style: textTheme.labelSmall?.copyWith(
                      color: scheme.onSecondaryContainer,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                if (showKeyboardHint) ...[
                  const SizedBox(width: 12),
                  Text(
                    '← → 切换 · Enter 进入 · Esc 关闭',
                    style: textTheme.labelSmall?.copyWith(
                      color: scheme.onSurfaceVariant.withValues(alpha: 0.78),
                    ),
                  ),
                ],
              ],
            ),
          ),
          if (showSearchPill) ...[
            const SizedBox(width: 10),
            SizedBox(
              width: 208,
              height: 34,
              child: Material(
                color: scheme.surfaceContainerHigh,
                shape: VenireShapes.pillShape.copyWith(
                  side: BorderSide(
                    color: scheme.outlineVariant.withValues(alpha: 0.42),
                  ),
                ),
                clipBehavior: Clip.antiAlias,
                child: Row(
                  children: [
                    const SizedBox(width: 10),
                    GlyphIcon(
                      AppGlyphs.search,
                      size: 15,
                      color: scheme.onSurfaceVariant,
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: TextField(
                        key: const ValueKey('venire_ws_switcher_search'),
                        controller: _searchController,
                        focusNode: _searchFocusNode,
                        onChanged: _updateSearch,
                        style: textTheme.bodySmall?.copyWith(
                          color: scheme.onSurface,
                        ),
                        decoration: InputDecoration(
                          isDense: true,
                          border: InputBorder.none,
                          hintText: '筛选站点…',
                          hintStyle: textTheme.bodySmall?.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                          contentPadding: const EdgeInsets.symmetric(
                            vertical: 8,
                          ),
                        ),
                      ),
                    ),
                    if (_searchQuery.isNotEmpty)
                      InkWell(
                        onTap: () {
                          _searchController.clear();
                          _updateSearch('');
                        },
                        customBorder: const CircleBorder(),
                        child: Padding(
                          padding: const EdgeInsets.all(5),
                          child: GlyphIcon(
                            AppGlyphs.close,
                            size: 13,
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                      )
                    else
                      const SizedBox(width: 8),
                  ],
                ),
              ),
            ),
          ],
          const SizedBox(width: 8),
          M3EIconButton(
            key: const ValueKey('venire_ws_switcher_mode_toggle'),
            variant: M3EIconButtonVariant.tonal,
            size: M3EIconButtonSize.sm,
            shape: M3EIconButtonShapeVariant.round,
            tooltip: '切换为局部浮层模式',
            icon: const GlyphIcon(AppGlyphs.compress, size: 17),
            onPressed: _toggleMode,
          ),
          const SizedBox(width: 6),
          M3EIconButton(
            key: const ValueKey('venire_ws_switcher_close'),
            variant: M3EIconButtonVariant.tonal,
            size: M3EIconButtonSize.sm,
            shape: M3EIconButtonShapeVariant.round,
            tooltip: '关闭',
            icon: const GlyphIcon(AppGlyphs.close, size: 17),
            onPressed: () => Navigator.of(context).pop(),
          ),
        ],
      ),
    );
  }

  Widget _buildPortraitStage(BuildContext context) {
    final visible = _visibleWorkspaces;
    final count = visible.length;
    return Column(
      children: [
        _buildTopBar(
          context,
          isLandscape: false,
          showSearchPill: false,
          showKeyboardHint: false,
        ),
        Expanded(
          child: visible.isEmpty
              ? _buildEmptyFilterState(context)
              : ListView.separated(
                  key: const ValueKey('venire_ws_portrait_deck'),
                  padding: const EdgeInsets.fromLTRB(12, 4, 12, 12),
                  itemCount: count,
                  separatorBuilder: (_, _) => const SizedBox(height: 2),
                  itemBuilder: (context, index) {
                    final ws = visible[index];
                    final isCurrent = ws.id == widget.activeWorkspaceId;
                    final isFocused = ws.id == _focusedWorkspaceId;
                    final row = _ExpressiveGroupedRow(
                      item: ws,
                      index: index,
                      totalCount: count,
                      isCurrent: isCurrent,
                      isFocused: isFocused,
                      currentBadgeLabel: widget.currentBadgeLabel,
                      activeLeading: isCurrent ? widget.activeLeading : null,
                      compact: false,
                      reduceMotion: widget.reduceMotion,
                      onTap: () => _commitWorkspaceById(ws.id),
                      onHover: () => _focusWorkspaceById(ws.id),
                    );
                    if (widget.reduceMotion) return row;
                    return VenireStaggeredEntrance(index: index, child: row);
                  },
                ),
        ),
        _buildFloatingToolbar(context, isLandscape: false),
      ],
    );
  }

  Widget _buildCompactPanel(
    BuildContext context, {
    required Size viewport,
    required double enter,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final safePad = MediaQuery.paddingOf(context);
    final panelWidth = math.min(340.0, viewport.width - 24.0);
    final maxPanelHeight = math.min(
      500.0,
      viewport.height - safePad.vertical - 32,
    );

    final anchor = widget.anchorRect;
    double left;
    double top;
    if (anchor != null) {
      left = anchor.left.clamp(
        12.0,
        math.max(12.0, viewport.width - panelWidth - 12.0),
      );
      final belowTop = anchor.bottom + 8.0;
      if (belowTop + 260.0 <= viewport.height - safePad.bottom) {
        top = belowTop;
      } else {
        top = (anchor.top - 260.0).clamp(
          safePad.top + 12.0,
          math.max(safePad.top + 12.0, viewport.height - 260.0),
        );
      }
    } else {
      left = (viewport.width - panelWidth) * 0.5;
      top =
          safePad.top +
          math.max(24.0, (viewport.height - maxPanelHeight) * 0.25);
    }

    final count = widget.workspaces.length;
    return Positioned(
      left: left,
      top: top,
      width: panelWidth,
      child: Opacity(
        opacity: enter,
        child: Transform.scale(
          scale: lerpDouble(0.94, 1.0, enter)!,
          alignment: anchor != null ? Alignment.topLeft : Alignment.center,
          child: ConstrainedBox(
            constraints: BoxConstraints(maxHeight: maxPanelHeight),
            child: Material(
              key: const ValueKey('venire_ws_compact_panel'),
              color: scheme.surfaceContainerLow,
              shape: VenireShapes.allShape(26).copyWith(
                side: BorderSide(
                  color: scheme.outlineVariant.withValues(alpha: 0.42),
                ),
              ),
              elevation: 6,
              shadowColor: scheme.shadow.withValues(alpha: 0.18),
              clipBehavior: Clip.antiAlias,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Padding(
                    padding: const EdgeInsets.fromLTRB(14, 10, 8, 6),
                    child: Row(
                      children: [
                        Expanded(
                          child: Row(
                            children: [
                              Flexible(
                                child: Text(
                                  widget.menuTitle,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: textTheme.titleSmall?.copyWith(
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 6),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 6,
                                  vertical: 1.5,
                                ),
                                decoration: ShapeDecoration(
                                  color: scheme.secondaryContainer,
                                  shape: VenireShapes.pillShape,
                                ),
                                child: Text(
                                  '$count',
                                  style: textTheme.labelSmall?.copyWith(
                                    color: scheme.onSecondaryContainer,
                                    fontWeight: FontWeight.w800,
                                    fontSize: 10,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                        M3EIconButton(
                          key: const ValueKey('venire_ws_switcher_mode_toggle'),
                          variant: M3EIconButtonVariant.tonal,
                          size: M3EIconButtonSize.xs,
                          shape: M3EIconButtonShapeVariant.round,
                          tooltip: '展开全屏舞台',
                          icon: const GlyphIcon(AppGlyphs.fullscreen, size: 15),
                          onPressed: _toggleMode,
                        ),
                      ],
                    ),
                  ),
                  Flexible(
                    child: ListView.separated(
                      shrinkWrap: true,
                      padding: const EdgeInsets.fromLTRB(8, 2, 8, 8),
                      itemCount: count,
                      separatorBuilder: (_, _) => const SizedBox(height: 2),
                      itemBuilder: (context, index) {
                        final ws = widget.workspaces[index];
                        final isCurrent = ws.id == widget.activeWorkspaceId;
                        final isFocused = ws.id == _focusedWorkspaceId;
                        return _ExpressiveGroupedRow(
                          item: ws,
                          index: index,
                          totalCount: count,
                          isCurrent: isCurrent,
                          isFocused: isFocused,
                          currentBadgeLabel: widget.currentBadgeLabel,
                          activeLeading: isCurrent
                              ? widget.activeLeading
                              : null,
                          compact: true,
                          reduceMotion: widget.reduceMotion,
                          onTap: () => _commitWorkspaceById(ws.id),
                          onHover: () => _focusWorkspaceById(ws.id),
                        );
                      },
                    ),
                  ),
                  if (widget.showManageAction)
                    Padding(
                      padding: const EdgeInsets.fromLTRB(8, 0, 8, 8),
                      child: SizedBox(
                        width: double.infinity,
                        child: M3EButton(
                          key: const ValueKey('venire_sidebar_ws_menu_manage'),
                          style: M3EButtonStyle.tonal,
                          size: M3EButtonSize.sm,
                          shape: M3EButtonShape.round,
                          icon: const GlyphIcon(AppGlyphs.sliders, size: 15),
                          label: Text(widget.manageLabel),
                          onPressed: _openManage,
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
