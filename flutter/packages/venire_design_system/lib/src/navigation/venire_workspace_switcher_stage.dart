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

part 'venire_workspace_switcher_tiles.dart';

/// Display mode for the Venire Workspace Switcher overlay.
enum VenireWorkspaceSwitcherMode {
  /// Full-screen Material 3 Expressive workspace stage (responsive Bento grid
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

  return Navigator.of(context, rootNavigator: true)
      .push<VenireWorkspaceSwitcherResult>(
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
  late int _focusedIndex;
  final FocusNode _focusNode = FocusNode(debugLabel: 'VenireWorkspaceSwitcher');
  bool _committing = false;

  @override
  void initState() {
    super.initState();
    _mode = widget.initialMode;
    final activeIdx = widget.workspaces.indexWhere(
      (w) => w.id == widget.activeWorkspaceId,
    );
    _focusedIndex = activeIdx >= 0 ? activeIdx : 0;

    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _focusNode.requestFocus();
    });
  }

  @override
  void dispose() {
    _focusNode.dispose();
    super.dispose();
  }

  void _focusWorkspace(int index) {
    final clamped = index.clamp(0, widget.workspaces.length - 1);
    if (clamped == _focusedIndex) return;
    setState(() => _focusedIndex = clamped);
  }

  void _commitWorkspace(int index) {
    if (_committing) return;
    _committing = true;
    final clamped = index.clamp(0, widget.workspaces.length - 1);
    final item = widget.workspaces[clamped];
    HapticFeedback.lightImpact();
    Navigator.of(context).pop(VenireWorkspaceSwitcherResult.select(item.id));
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

  KeyEventResult _handleKeyEvent(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent) return KeyEventResult.ignored;
    final key = event.logicalKey;
    if (key == LogicalKeyboardKey.escape) {
      Navigator.of(context).pop();
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowRight ||
        key == LogicalKeyboardKey.arrowDown) {
      _focusWorkspace((_focusedIndex + 1) % widget.workspaces.length);
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowLeft ||
        key == LogicalKeyboardKey.arrowUp) {
      _focusWorkspace(
        (_focusedIndex - 1 + widget.workspaces.length) %
            widget.workspaces.length,
      );
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.enter || key == LogicalKeyboardKey.space) {
      _commitWorkspace(_focusedIndex);
      return KeyEventResult.handled;
    }
    final digit = key.keyLabel;
    if (digit.length == 1) {
      final parsed = int.tryParse(digit);
      if (parsed != null &&
          parsed >= 1 &&
          parsed <= widget.workspaces.length) {
        _commitWorkspace(parsed - 1);
        return KeyEventResult.handled;
      }
    }
    return KeyEventResult.ignored;
  }

  Color _accentFor(VenireSidebarWorkspaceItem item, ColorScheme scheme) =>
      item.accentColor ?? scheme.primary;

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
                      // Pure Material 3 Expressive solid tonal canvas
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
                      // Clean M3 scrim + anchored Expressive floating panel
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
    required bool showKeyboardHint,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    return Padding(
      padding: EdgeInsets.fromLTRB(
        isLandscape ? 32 : 20,
        isLandscape ? 24 : 14,
        isLandscape ? 32 : 16,
        isLandscape ? 12 : 8,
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
                    style: (isLandscape
                            ? textTheme.headlineMedium
                            : textTheme.headlineSmall)
                        ?.copyWith(
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.5,
                        ),
                  ),
                ),
                const SizedBox(width: 10),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 4,
                  ),
                  decoration: ShapeDecoration(
                    color: scheme.secondaryContainer,
                    shape: VenireShapes.pillShape,
                  ),
                  child: Text(
                    '${widget.workspaces.length}',
                    style: textTheme.labelMedium?.copyWith(
                      color: scheme.onSecondaryContainer,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                if (showKeyboardHint) ...[
                  const SizedBox(width: 14),
                  Text(
                    '← → 切换 · Enter 进入 · Esc 关闭',
                    style: textTheme.labelMedium?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(width: 12),
          M3EIconButton(
            key: const ValueKey('venire_ws_switcher_mode_toggle'),
            variant: M3EIconButtonVariant.tonal,
            size: M3EIconButtonSize.sm,
            shape: M3EIconButtonShapeVariant.round,
            tooltip: '切换为局部浮层模式',
            icon: const GlyphIcon(AppGlyphs.compress, size: 18),
            onPressed: _toggleMode,
          ),
          const SizedBox(width: 8),
          M3EIconButton(
            key: const ValueKey('venire_ws_switcher_close'),
            variant: M3EIconButtonVariant.tonal,
            size: M3EIconButtonSize.sm,
            shape: M3EIconButtonShapeVariant.round,
            tooltip: '关闭',
            icon: const GlyphIcon(AppGlyphs.close, size: 18),
            onPressed: () => Navigator.of(context).pop(),
          ),
        ],
      ),
    );
  }

  Widget _buildLandscapeStage(BuildContext context, Size size) {
    final count = widget.workspaces.length;
    final horizontalPad = size.width >= 1040 ? 40.0 : 24.0;
    final columns = count <= 2
        ? count
        : (count == 3 ? 3 : (size.width >= 1080 ? 4 : 2));
    const spacing = 16.0;
    final maxGridWidth = columns >= 4 ? 1140.0 : (columns == 3 ? 980.0 : 760.0);

    return Column(
      children: [
        _buildTopBar(
          context,
          isLandscape: true,
          showKeyboardHint: size.width >= 960,
        ),
        Expanded(
          child: Center(
            child: ConstrainedBox(
              constraints: BoxConstraints(maxWidth: maxGridWidth),
              child: LayoutBuilder(
                builder: (context, gridBox) {
                  final gridW = gridBox.maxWidth - horizontalPad * 2;
                  final itemW =
                      (gridW - spacing * (columns - 1)) /
                      math.max(1, columns);
                  final rows = (count / columns).ceil();
                  final idealH = rows == 1
                      ? (size.height * 0.46).clamp(220.0, 320.0)
                      : 210.0;
                  final aspectRatio = (itemW / idealH).clamp(0.85, 2.2);

                  return GridView.builder(
                    key: const ValueKey('venire_ws_landscape_carousel'),
                    shrinkWrap: true,
                    padding: EdgeInsets.symmetric(
                      horizontal: horizontalPad,
                      vertical: 12,
                    ),
                    gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: columns,
                      mainAxisSpacing: spacing,
                      crossAxisSpacing: spacing,
                      childAspectRatio: aspectRatio,
                    ),
                    itemCount: count,
                    itemBuilder: (context, index) {
                      final ws = widget.workspaces[index];
                      final isCurrent = ws.id == widget.activeWorkspaceId;
                      final isFocused = index == _focusedIndex;
                      final card = _ExpressiveLandscapeTile(
                        item: ws,
                        index: index,
                        isCurrent: isCurrent,
                        isFocused: isFocused,
                        currentBadgeLabel: widget.currentBadgeLabel,
                        activeLeading: isCurrent ? widget.activeLeading : null,
                        reduceMotion: widget.reduceMotion,
                        onTap: () => _commitWorkspace(index),
                        onHover: () => _focusWorkspace(index),
                      );
                      if (widget.reduceMotion) return card;
                      return VenireStaggeredEntrance(index: index, child: card);
                    },
                  );
                },
              ),
            ),
          ),
        ),
        _buildFloatingToolbar(context, isLandscape: true),
      ],
    );
  }

  Widget _buildPortraitStage(BuildContext context) {
    final count = widget.workspaces.length;
    return Column(
      children: [
        _buildTopBar(context, isLandscape: false, showKeyboardHint: false),
        Expanded(
          child: ListView.separated(
            key: const ValueKey('venire_ws_portrait_deck'),
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
            itemCount: count,
            separatorBuilder: (_, _) => const SizedBox(height: 3),
            itemBuilder: (context, index) {
              final ws = widget.workspaces[index];
              final isCurrent = ws.id == widget.activeWorkspaceId;
              final isFocused = index == _focusedIndex;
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
                onTap: () => _commitWorkspace(index),
                onHover: () => _focusWorkspace(index),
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

  Widget _buildFloatingToolbar(
    BuildContext context, {
    required bool isLandscape,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    return Padding(
      padding: EdgeInsets.fromLTRB(16, 4, 16, isLandscape ? 24 : 16),
      child: Material(
        color: scheme.surfaceContainerHigh,
        shape: VenireShapes.pillShape.copyWith(
          side: BorderSide(
            color: scheme.outlineVariant.withValues(alpha: 0.45),
          ),
        ),
        elevation: 2,
        shadowColor: scheme.shadow.withValues(alpha: 0.14),
        clipBehavior: Clip.antiAlias,
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              for (final (index, ws) in widget.workspaces.indexed)
                () {
                  final accent = _accentFor(ws, scheme);
                  final isFocused = index == _focusedIndex;
                  final isCurrent = ws.id == widget.activeWorkspaceId;
                  final initials = ws.iconText
                      .substring(0, ws.iconText.length.clamp(0, 2))
                      .toUpperCase();
                  return Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 3),
                    child: Tooltip(
                      message: ws.name,
                      child: Material(
                        color: isFocused
                            ? scheme.secondaryContainer
                            : Colors.transparent,
                        shape: VenireShapes.pillShape,
                        clipBehavior: Clip.antiAlias,
                        child: InkWell(
                          onTap: () => _focusWorkspace(index),
                          onDoubleTap: () => _commitWorkspace(index),
                          child: AnimatedContainer(
                            duration: VenireMotion.fastEffects,
                            curve: VenireMotion.standardSpatialCurve,
                            height: 36,
                            padding: EdgeInsets.symmetric(
                              horizontal: isFocused ? 14 : 10,
                            ),
                            alignment: Alignment.center,
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Container(
                                  width: isCurrent ? 8 : 6,
                                  height: isCurrent ? 8 : 6,
                                  decoration: BoxDecoration(
                                    color: accent,
                                    shape: BoxShape.circle,
                                  ),
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  initials,
                                  style: textTheme.labelMedium?.copyWith(
                                    fontWeight: isFocused || isCurrent
                                        ? FontWeight.w800
                                        : FontWeight.w600,
                                    color: isFocused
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
                  );
                }(),
              if (widget.showManageAction) ...[
                Container(
                  width: 1,
                  height: 20,
                  margin: const EdgeInsets.symmetric(horizontal: 6),
                  color: scheme.outlineVariant.withValues(alpha: 0.55),
                ),
                M3EButton(
                  key: const ValueKey('venire_sidebar_ws_menu_manage'),
                  style: M3EButtonStyle.tonal,
                  size: M3EButtonSize.sm,
                  shape: M3EButtonShape.round,
                  icon: const GlyphIcon(AppGlyphs.sliders, size: 15),
                  label: Text(widget.manageLabel),
                  onPressed: _openManage,
                ),
              ],
            ],
          ),
        ),
      ),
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
    final panelWidth = math.min(332.0, viewport.width - 24.0);
    final maxPanelHeight = math.min(
      460.0,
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
              color: scheme.surfaceContainer,
              shape: VenireShapes.allShape(28).copyWith(
                side: BorderSide(
                  color: scheme.outlineVariant.withValues(alpha: 0.45),
                ),
              ),
              elevation: 6,
              shadowColor: scheme.shadow.withValues(alpha: 0.18),
              clipBehavior: Clip.antiAlias,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Padding(
                    padding: const EdgeInsets.fromLTRB(18, 12, 10, 8),
                    child: Row(
                      children: [
                        Expanded(
                          child: Text(
                            widget.menuTitle,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: textTheme.titleSmall?.copyWith(
                              fontWeight: FontWeight.w800,
                            ),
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
                      padding: const EdgeInsets.fromLTRB(10, 2, 10, 10),
                      itemCount: count,
                      separatorBuilder: (_, _) => const SizedBox(height: 3),
                      itemBuilder: (context, index) {
                        final ws = widget.workspaces[index];
                        final isCurrent = ws.id == widget.activeWorkspaceId;
                        final isFocused = index == _focusedIndex;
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
                          onTap: () => _commitWorkspace(index),
                          onHover: () => _focusWorkspace(index),
                        );
                      },
                    ),
                  ),
                  if (widget.showManageAction)
                    Padding(
                      padding: const EdgeInsets.fromLTRB(10, 0, 10, 10),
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
