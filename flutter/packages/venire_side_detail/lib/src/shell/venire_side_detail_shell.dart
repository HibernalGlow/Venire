import 'package:flutter/gestures.dart'
    show
        GestureBinding,
        PointerScrollEvent,
        PointerSignalEvent,
        kMiddleMouseButton;
import 'package:material_ui/material_ui.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// 侧栏详情内嵌标签项（领域无关：可用于 Ptilo 多作品切换、Rossi 面板/书签页切换等）。
@immutable
class VenireSideDetailTab {
  const VenireSideDetailTab({
    required this.id,
    required this.label,
    this.icon,
    this.leading,
    this.tooltip,
    this.closable = false,
    this.itemKey,
  });

  final String id;
  final String label;
  final IconData? icon;

  /// 标签左侧的小封面/缩略图（如 Rossi 发现页封面标签）。
  ///
  /// 宿主传入 [VenireSideDetailTabCover] 保持公共视觉；纯文字标签留空。
  final Widget? leading;
  final String? tooltip;
  final bool closable;
  final Key? itemKey;
}

/// 详情标签外观（封面/标题组合与密度），由 [VenireSideDetailTabStrip] 统一下发。
enum VenireSideDetailTabStyle {
  /// 封面 + 标题，常规高度（默认，对齐 Rossi 发现页封面标签）。
  standard,

  /// 紧凑：更矮的胶囊、更小的封面与字号，横向可容纳更多标签。
  compact,

  /// 仅封面/图标，不显示标题；没有封面时回退为标题。
  coverOnly,

  /// 仅标题，隐藏封面。
  labelOnly,
}

/// 向下传递当前标签外观，让宿主构造的 [VenireSideDetailTabCover] 自动匹配密度。
class VenireSideDetailTabStyleScope extends InheritedWidget {
  const VenireSideDetailTabStyleScope({
    super.key,
    required this.style,
    required super.child,
  });

  final VenireSideDetailTabStyle style;

  static VenireSideDetailTabStyle? maybeStyleOf(BuildContext context) => context
      .dependOnInheritedWidgetOfExactType<VenireSideDetailTabStyleScope>()
      ?.style;

  @override
  bool updateShouldNotify(VenireSideDetailTabStyleScope oldWidget) =>
      oldWidget.style != style;
}

/// 标签左侧的圆角小封面，提取自 Rossi 发现页封面标签：
/// 有图用图，无图给渐变底板 + 图标兜底，选中/悬停只改描边不重挂子树。
///
/// 尺寸默认跟随 [VenireSideDetailTabStyleScope]；显式传入 [size] / [radius] 可覆盖。
class VenireSideDetailTabCover extends StatelessWidget {
  const VenireSideDetailTabCover({
    super.key,
    this.child,
    this.fallbackIcon,
    this.selected = false,
    this.size,
    this.radius,
  });

  final Widget? child;
  final IconData? fallbackIcon;
  final bool selected;
  final Size? size;
  final BorderRadius? radius;

  static const Size defaultSize = Size(26, 32);
  static const BorderRadius defaultRadius = BorderRadius.all(
    Radius.circular(5),
  );

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final compact =
        size == null &&
        VenireSideDetailTabStyleScope.maybeStyleOf(context) ==
            VenireSideDetailTabStyle.compact;
    final resolvedSize = size ?? (compact ? const Size(20, 24) : defaultSize);
    final resolvedRadius =
        radius ??
        (compact ? const BorderRadius.all(Radius.circular(4)) : defaultRadius);
    return ClipRRect(
      borderRadius: resolvedRadius,
      child: SizedBox.fromSize(
        size: resolvedSize,
        child: Stack(
          fit: StackFit.expand,
          children: [
            DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [
                    scheme.primaryContainer.withValues(alpha: 0.9),
                    scheme.surfaceContainerHighest,
                  ],
                ),
              ),
            ),
            if (child != null) child!,
            if (fallbackIcon != null && child == null)
              Center(
                child: VenireAutoGlyphIcon.fromIconData(
                  fallbackIcon!,
                  size: 14,
                  color: scheme.onPrimaryContainer,
                ),
              ),
            if (selected)
              DecoratedBox(
                decoration: BoxDecoration(
                  border: Border.all(
                    color: scheme.primary.withValues(alpha: 0.8),
                    width: 1.5,
                  ),
                  borderRadius: resolvedRadius,
                ),
              ),
          ],
        ),
      ),
    );
  }
}

/// 桌面平台默认有可悬停的指针；移动端始终显示关闭按钮并保留滑动滚动。
bool _supportsHover(BuildContext context) =>
    switch (Theme.of(context).platform) {
      TargetPlatform.macOS ||
      TargetPlatform.windows ||
      TargetPlatform.linux => true,
      TargetPlatform.android ||
      TargetPlatform.iOS ||
      TargetPlatform.fuchsia => false,
    };

/// 浏览器式标签操作项（右键菜单 / 长按菜单）。
///
/// 由宿主提供文案与动作，标签条本身不关心具体业务；`id` 同时用作
/// [VenireMoreMenuItem] 的稳定 Key 后缀，便于测试定位。
@immutable
class VenireSideDetailTabMenuAction {
  const VenireSideDetailTabMenuAction({
    required this.id,
    required this.label,
    required this.onInvoke,
    this.icon,
    this.enabled = true,
    this.danger = false,
    this.dividerBefore = false,
  });

  final String id;
  final String label;
  final VoidCallback onInvoke;
  final IconData? icon;
  final bool enabled;
  final bool danger;
  final bool dividerBefore;
}

/// 内嵌在侧栏详情顶部的可滚动胶囊标签条（不再在侧栏外部另起一条外置标签栏）。
///
/// 特性：
/// - 选中/新增标签时自动平滑滚动到视口内；
/// - 浏览器式操作：悬停显示关闭按钮、中键关闭、右键/长按弹出标签菜单、
///   拖拽调序、滚轮横向滚动标签条；
/// - 关闭按钮内聚在标签胶囊右侧，避免悬浮割裂并节省窄屏横向空间；
/// - 支持通过 [contentPadding] 避让停靠侧栏的边缘调宽手柄。
class VenireSideDetailTabStrip extends StatefulWidget {
  const VenireSideDetailTabStrip({
    super.key,
    required this.tabs,
    required this.activeTabId,
    required this.onSelectTab,
    this.onCloseTab,
    this.tabMenuActionsOf,
    this.onReorderTabs,
    this.closeTooltip,
    this.leading,
    this.trailing = const [],
    this.stripKey,
    this.height = 42,
    this.maxTabWidth = 176,
    this.maxLabelWidth,
    this.tabStyle = VenireSideDetailTabStyle.standard,
    this.backgroundColor,
    this.showBottomBorder = true,
    this.contentPadding,
  });

  final List<VenireSideDetailTab> tabs;
  final String? activeTabId;
  final ValueChanged<String> onSelectTab;
  final ValueChanged<String>? onCloseTab;

  /// 返回指定标签的右键菜单项；为空则该标签不弹菜单。
  final List<VenireSideDetailTabMenuAction> Function(
    VenireSideDetailTab tab,
    int index,
  )?
  tabMenuActionsOf;

  /// 非空时启用拖拽调序（传出的索引已按 Flutter 约定修正）。
  final ReorderCallback? onReorderTabs;
  final String? closeTooltip;
  final Widget? leading;
  final List<Widget> trailing;
  final Key? stripKey;
  final double height;
  final double maxTabWidth;

  /// 单个标签文字的最大宽度；为空时按 [maxTabWidth] 预留封面与关闭按钮。
  final double? maxLabelWidth;
  final VenireSideDetailTabStyle tabStyle;
  final Color? backgroundColor;
  final bool showBottomBorder;
  final EdgeInsetsGeometry? contentPadding;

  @override
  State<VenireSideDetailTabStrip> createState() =>
      _VenireSideDetailTabStripState();
}

class _VenireSideDetailTabStripState extends State<VenireSideDetailTabStrip> {
  final Map<String, GlobalKey> _tabKeys = {};
  final ScrollController _scrollController = ScrollController();
  bool _fadeLeft = false;
  bool _fadeRight = false;

  GlobalKey _keyFor(String id) =>
      _tabKeys.putIfAbsent(id, () => GlobalKey(debugLabel: 'detail_tab_$id'));

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_syncEdgeFades);
    _scheduleScrollActiveIntoView(animate: false);
  }

  @override
  void didUpdateWidget(covariant VenireSideDetailTabStrip oldWidget) {
    super.didUpdateWidget(oldWidget);
    final validIds = widget.tabs.map((t) => t.id).toSet();
    _tabKeys.removeWhere((id, _) => !validIds.contains(id));
    if (widget.activeTabId != oldWidget.activeTabId ||
        widget.tabs.length != oldWidget.tabs.length) {
      _scheduleScrollActiveIntoView(animate: true);
    } else {
      WidgetsBinding.instance.addPostFrameCallback((_) => _syncEdgeFades());
    }
  }

  @override
  void dispose() {
    _scrollController
      ..removeListener(_syncEdgeFades)
      ..dispose();
    super.dispose();
  }

  void _syncEdgeFades() {
    if (!mounted || !_scrollController.hasClients) return;
    final pos = _scrollController.position;
    final nextLeft = pos.pixels > 2.0;
    final nextRight = pos.maxScrollExtent - pos.pixels > 2.0;
    if (nextLeft != _fadeLeft || nextRight != _fadeRight) {
      setState(() {
        _fadeLeft = nextLeft;
        _fadeRight = nextRight;
      });
    }
  }

  void _scheduleScrollActiveIntoView({required bool animate}) {
    final activeId = widget.activeTabId;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      if (activeId != null) {
        final ctx = _tabKeys[activeId]?.currentContext;
        if (ctx != null) {
          final spec = ctx.venireMotionRole(VenireMotionRole.navTab);
          // A strip inside a scrollable detail module must only move its own axis.
          _scrollController.position.ensureVisible(
            ctx.findRenderObject()!,
            alignment: 0.5,
            duration: !animate ? Duration.zero : spec.duration,
            curve: spec.curve,
          );
        }
      }
      _syncEdgeFades();
    });
  }

  /// 滚轮在标签条上横向滚动（浏览器习惯），避免把整页详情一起滚走。
  void _handlePointerSignal(PointerSignalEvent event) {
    if (event is! PointerScrollEvent || !_scrollController.hasClients) return;
    final pos = _scrollController.position;
    if (pos.maxScrollExtent <= 0) return;
    final delta = event.scrollDelta.dy != 0.0
        ? event.scrollDelta.dy
        : event.scrollDelta.dx;
    if (delta == 0.0) return;
    GestureBinding.instance.pointerSignalResolver.register(event, (_) {
      final target = (pos.pixels + delta).clamp(
        pos.minScrollExtent,
        pos.maxScrollExtent,
      );
      if (target != pos.pixels) _scrollController.jumpTo(target);
    });
  }

  Widget _buildChip(int index) {
    final tab = widget.tabs[index];
    return VenireSideDetailTabStyleScope(
      style: widget.tabStyle,
      child: KeyedSubtree(
        key: _keyFor(tab.id),
        child: _VenireSideDetailTabChip(
          tab: tab,
          selected: tab.id == widget.activeTabId,
          maxWidth: widget.maxTabWidth,
          maxLabelWidth:
              widget.maxLabelWidth ??
              (widget.maxTabWidth - 36).clamp(48, 240).toDouble(),
          tabStyle: widget.tabStyle,
          closeTooltip: widget.closeTooltip,
          menuActions: widget.tabMenuActionsOf?.call(tab, index),
          longPressMenuEnabled:
              widget.onReorderTabs == null || _supportsHover(context),
          onSelect: () => widget.onSelectTab(tab.id),
          onClose: tab.closable && widget.onCloseTab != null
              ? () => widget.onCloseTab!(tab.id)
              : null,
        ),
      ),
    );
  }

  Widget _buildInteractiveChip(BuildContext context, int index) {
    final chip = _buildChip(index);
    // 拖拽调序只在桌面指针环境下启用：移动端保留横向滑动滚动，
    // 也避免与详情画布的长按右键菜单抢手势。
    if (widget.onReorderTabs == null || !_supportsHover(context)) {
      return chip;
    }
    Widget draggable = Draggable<int>(
      data: index,
      dragAnchorStrategy: pointerDragAnchorStrategy,
      ignoringFeedbackPointer: true,
      feedback: _buildDragFeedback(context, index),
      childWhenDragging: Opacity(opacity: 0.35, child: chip),
      child: chip,
    );
    return DragTarget<int>(
      onWillAcceptWithDetails: (details) => details.data != index,
      onAcceptWithDetails: (details) =>
          widget.onReorderTabs!(details.data, index),
      builder: (context, candidate, rejected) {
        if (candidate.isEmpty) return draggable;
        return DecoratedBox(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(12),
            boxShadow: [
              BoxShadow(
                color: Theme.of(context).colorScheme.primary
                    .withValues(alpha: 0.28),
                blurRadius: 0,
                spreadRadius: 2,
              ),
            ],
          ),
          child: draggable,
        );
      },
    );
  }

  Widget _buildDragFeedback(BuildContext context, int index) {
    final tab = widget.tabs[index];
    final scheme = Theme.of(context).colorScheme;
    return Container(
      constraints: BoxConstraints(maxWidth: widget.maxTabWidth),
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: scheme.secondaryContainer,
        borderRadius: BorderRadius.circular(18),
      ),
      child: Text(
        tab.label,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: TextStyle(
          fontSize: 12,
          height: 1.2,
          fontWeight: FontWeight.w600,
          color: scheme.onSecondaryContainer,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (widget.tabs.isEmpty &&
        widget.leading == null &&
        widget.trailing.isEmpty) {
      return const SizedBox.shrink();
    }
    final scheme = Theme.of(context).colorScheme;
    final padding =
        widget.contentPadding ?? const EdgeInsets.symmetric(horizontal: 8);
    Widget scrollRow = SingleChildScrollView(
      controller: _scrollController,
      scrollDirection: Axis.horizontal,
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.symmetric(vertical: 1),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (var i = 0; i < widget.tabs.length; i++) ...[
            if (i > 0) const SizedBox(width: 6),
            _buildInteractiveChip(context, i),
          ],
        ],
      ),
    );
    scrollRow = Listener(
      onPointerSignal: _handlePointerSignal,
      child: scrollRow,
    );
    if (_fadeLeft || _fadeRight) {
      scrollRow = ShaderMask(
        blendMode: BlendMode.dstIn,
        shaderCallback: (bounds) => LinearGradient(
          begin: Alignment.centerLeft,
          end: Alignment.centerRight,
          colors: [
            _fadeLeft ? Colors.transparent : Colors.white,
            Colors.white,
            Colors.white,
            _fadeRight ? Colors.transparent : Colors.white,
          ],
          stops: const [0.0, 0.06, 0.94, 1.0],
        ).createShader(bounds),
        child: scrollRow,
      );
    }
    return Material(
      key:
          widget.stripKey ??
          const ValueKey('venire_side_detail_embedded_tab_strip'),
      color: widget.backgroundColor ?? scheme.surfaceContainerLow,
      surfaceTintColor: Colors.transparent,
      child: DecoratedBox(
        decoration: BoxDecoration(
          border: widget.showBottomBorder
              ? Border(
                  bottom: BorderSide(
                    color: scheme.outlineVariant.withValues(alpha: 0.2),
                  ),
                )
              : null,
        ),
        child: SizedBox(
          height: widget.height,
          child: Padding(
            padding: padding,
            child: Row(
              children: [
                if (widget.leading != null) ...[
                  widget.leading!,
                  const SizedBox(width: 6),
                ],
                Expanded(child: scrollRow),
                if (widget.trailing.isNotEmpty) ...[
                  const SizedBox(width: 6),
                  ...widget.trailing,
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _VenireSideDetailTabChip extends StatefulWidget {
  const _VenireSideDetailTabChip({
    required this.tab,
    required this.selected,
    required this.maxWidth,
    required this.maxLabelWidth,
    required this.tabStyle,
    required this.onSelect,
    this.onClose,
    this.closeTooltip,
    this.menuActions,
    this.longPressMenuEnabled = true,
  });

  final VenireSideDetailTab tab;
  final bool selected;
  final double maxWidth;
  final double maxLabelWidth;
  final VenireSideDetailTabStyle tabStyle;
  final VoidCallback onSelect;
  final VoidCallback? onClose;
  final String? closeTooltip;
  final List<VenireSideDetailTabMenuAction>? menuActions;
  final bool longPressMenuEnabled;

  @override
  State<_VenireSideDetailTabChip> createState() =>
      _VenireSideDetailTabChipState();
}

class _VenireSideDetailTabChipState extends State<_VenireSideDetailTabChip> {
  bool _hovered = false;

  void _setHovered(bool value) {
    if (value != _hovered) setState(() => _hovered = value);
  }

  void _showMenu(BuildContext context) {
    final actions = widget.menuActions;
    if (actions == null || actions.isEmpty) return;
    final box = context.findRenderObject() as RenderBox?;
    if (box == null || !box.hasSize || !box.attached) return;
    final anchor = box.localToGlobal(Offset.zero) & box.size;
    showVenireAnchoredMenu(
      context: context,
      anchorOf: () => anchor,
      items: [
        for (final action in actions)
          VenireMoreMenuItem(
            key: ValueKey(
              'venire_side_detail_tab_menu_${widget.tab.id}_${action.id}',
            ),
            label: action.label,
            icon: action.icon,
            danger: action.danger,
            dividerBefore: action.dividerBefore,
            onPressed: action.enabled ? action.onInvoke : null,
          ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final tab = widget.tab;
    final selected = widget.selected;
    final onClose = widget.onClose;
    final scheme = Theme.of(context).colorScheme;
    final canHover = _supportsHover(context);
    final showClose = onClose != null && (!canHover || selected || _hovered);
    final style = widget.tabStyle;
    final compact = style == VenireSideDetailTabStyle.compact;
    final hasCover = tab.leading != null || tab.icon != null;
    final showCover = style != VenireSideDetailTabStyle.labelOnly;
    // 仅封面模式在没有封面/图标时回退为标题，避免出现空标签。
    final showLabel = style != VenireSideDetailTabStyle.coverOnly || !hasCover;
    // 视觉对齐 Rossi 发现页的封面标签（紧凑书卡）：小封面 + 标题 + 关闭。
    final radius = BorderRadius.circular(compact ? 7 : 8);
    final bgColor = selected
        ? scheme.surfaceContainerHighest
        : (_hovered ? scheme.surfaceContainerHigh : scheme.surfaceContainerLow);
    final fgColor = selected ? scheme.onSurface : scheme.onSurfaceVariant;
    final borderColor = selected
        ? scheme.primary
        : (_hovered
              ? scheme.outline.withValues(alpha: 0.6)
              : Colors.transparent);

    Widget chip = ConstrainedBox(
      constraints: BoxConstraints(maxWidth: widget.maxWidth),
      child: AnimatedContainer(
        duration: context
            .venireMotionRole(VenireMotionRole.microEffect)
            .duration,
        curve: context.venireMotionRole(VenireMotionRole.microEffect).curve,
        height: compact ? 32 : 40,
        padding: EdgeInsets.only(
          left: compact ? 3 : 4,
          right: onClose == null ? (compact ? 8 : 10) : (compact ? 2 : 3),
        ),
        decoration: BoxDecoration(
          color: bgColor,
          borderRadius: radius,
          border: Border.all(color: borderColor, width: selected ? 2.0 : 1.0),
        ),
        clipBehavior: Clip.antiAlias,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Flexible(
              child: InkWell(
                key:
                    tab.itemKey ?? ValueKey('venire_side_detail_tab_${tab.id}'),
                onTap: widget.onSelect,
                borderRadius: radius,
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 1),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (showCover && tab.leading != null) ...[
                        tab.leading!,
                        SizedBox(width: compact ? 6 : 8),
                      ] else if (showCover && tab.icon != null) ...[
                        VenireAutoGlyphIcon.fromIconData(
                          tab.icon!,
                          size: compact ? 12 : 14,
                          color: fgColor,
                        ),
                        SizedBox(width: compact ? 4 : 6),
                      ],
                      if (showLabel)
                        Flexible(
                          child: ConstrainedBox(
                            constraints: BoxConstraints(
                              maxWidth: widget.maxLabelWidth,
                            ),
                            child: Text(
                              tab.label,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: compact ? 12 : 13,
                                height: 1.2,
                                fontWeight: selected
                                    ? FontWeight.w700
                                    : FontWeight.w500,
                                color: fgColor,
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ),
            if (onClose != null)
              AnimatedOpacity(
                opacity: showClose ? 1 : 0,
                duration: context
                    .venireMotionRole(VenireMotionRole.microEffect)
                    .duration,
                curve: context
                    .venireMotionRole(VenireMotionRole.microEffect)
                    .curve,
                child: IgnorePointer(
                  ignoring: !showClose,
                  child: Tooltip(
                    message: widget.closeTooltip ?? 'Close',
                    child: InkWell(
                      key: ValueKey('venire_side_detail_tab_close_${tab.id}'),
                      onTap: onClose,
                      customBorder: const CircleBorder(),
                      child: SizedBox(
                        width: compact ? 16 : 18,
                        height: compact ? 16 : 18,
                        child: Center(
                          child: VenireAutoGlyphIcon.fromIconData(
                            Icons.close_rounded,
                            size: compact ? 10 : 12,
                            color: fgColor.withValues(
                              alpha: selected ? 0.82 : 0.65,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );

    if (tab.tooltip != null && tab.tooltip!.isNotEmpty) {
      chip = Tooltip(message: tab.tooltip!, child: chip);
    }

    chip = Semantics(
      button: true,
      selected: selected,
      label: tab.label,
      child: chip,
    );

    // 中键关闭：浏览器习惯，不会触发选中。
    chip = Listener(
      onPointerDown: (event) {
        if (event.buttons == kMiddleMouseButton) onClose?.call();
      },
      child: chip,
    );

    // 右键 / 长按：弹出标签菜单（关闭、关闭其他、关闭右侧、关闭全部）。
    final hasMenu = widget.menuActions?.isNotEmpty ?? false;
    chip = GestureDetector(
      behavior: HitTestBehavior.opaque,
      onSecondaryTapDown: hasMenu ? (_) => _showMenu(context) : null,
      onLongPressStart: hasMenu && widget.longPressMenuEnabled
          ? (_) => _showMenu(context)
          : null,
      child: chip,
    );

    return MouseRegion(
      onEnter: (_) => _setHovered(true),
      onExit: (_) => _setHovered(false),
      child: chip,
    );
  }
}

/// 统一侧栏详情容器：将内嵌标签页、可选头部动作与正文融为一体，
/// 供 Ptilo 气泡侧栏、Rossi 内联/边缘侧栏与泳道详情复用。
class VenireSideDetailShell extends StatelessWidget {
  const VenireSideDetailShell({
    super.key,
    required this.body,
    this.tabs = const [],
    this.activeTabId,
    this.onSelectTab,
    this.onCloseTab,
    this.tabMenuActionsOf,
    this.onReorderTabs,
    this.closeTooltip,
    this.leading,
    this.trailing = const [],
    this.footer,
    this.stripKey,
    this.showTabsWhenSingle = false,
    this.stripHeight = 42,
    this.maxTabWidth = 176,
    this.maxLabelWidth,
    this.tabStyle = VenireSideDetailTabStyle.standard,
    this.backgroundColor,
    this.stripPadding,
  });

  final Widget body;
  final List<VenireSideDetailTab> tabs;
  final String? activeTabId;
  final ValueChanged<String>? onSelectTab;
  final ValueChanged<String>? onCloseTab;
  final List<VenireSideDetailTabMenuAction> Function(
    VenireSideDetailTab tab,
    int index,
  )?
  tabMenuActionsOf;
  final ReorderCallback? onReorderTabs;
  final String? closeTooltip;
  final Widget? leading;
  final List<Widget> trailing;
  final Widget? footer;
  final Key? stripKey;
  final bool showTabsWhenSingle;
  final double stripHeight;
  final double maxTabWidth;
  final double? maxLabelWidth;
  final VenireSideDetailTabStyle tabStyle;
  final Color? backgroundColor;
  final EdgeInsetsGeometry? stripPadding;

  bool get _hasEmbeddedTabBar =>
      (tabs.length > 1 || (showTabsWhenSingle && tabs.isNotEmpty)) &&
      onSelectTab != null;

  @override
  Widget build(BuildContext context) {
    final showStrip = _hasEmbeddedTabBar;
    if (!showStrip && footer == null) {
      return body;
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (showStrip)
          VenireSideDetailTabStrip(
            stripKey: stripKey,
            tabs: tabs,
            activeTabId: activeTabId,
            onSelectTab: onSelectTab!,
            onCloseTab: onCloseTab,
            tabMenuActionsOf: tabMenuActionsOf,
            onReorderTabs: onReorderTabs,
            closeTooltip: closeTooltip,
            leading: leading,
            trailing: trailing,
            height: stripHeight,
            maxTabWidth: maxTabWidth,
            maxLabelWidth: maxLabelWidth,
            tabStyle: tabStyle,
            backgroundColor: backgroundColor,
            contentPadding: stripPadding,
          ),
        Expanded(child: body),
        ?footer,
      ],
    );
  }
}

/// Place at the top of a detail stack. Only the visible controls hit-test.
class VenireHoverDetailTabs extends StatefulWidget {
  const VenireHoverDetailTabs({
    super.key,
    required this.strip,
    required this.showLabel,
    required this.hideLabel,
    required this.count,
  });

  final Widget strip;
  final String showLabel;
  final String hideLabel;
  final int count;

  @override
  State<VenireHoverDetailTabs> createState() => _VenireHoverDetailTabsState();
}

class _VenireHoverDetailTabsState extends State<VenireHoverDetailTabs> {
  bool _open = false;

  void _setOpen(bool value) {
    if (value != _open) setState(() => _open = value);
  }

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: Alignment.topCenter,
      child: MouseRegion(
        onEnter: (_) => _setOpen(true),
        onExit: (_) => _setOpen(false),
        child: _open
            ? Material(
                color: Theme.of(context).colorScheme.surfaceContainerLow,
                child: Row(
                  children: [
                    Expanded(child: widget.strip),
                    IconButton(
                      tooltip: widget.hideLabel,
                      onPressed: () => _setOpen(false),
                      icon: const Icon(Icons.keyboard_arrow_up_rounded),
                    ),
                  ],
                ),
              )
            : IconButton.filledTonal(
                tooltip: widget.showLabel,
                onPressed: () => _setOpen(true),
                icon: widget.count > 1
                    ? Badge.count(
                        count: widget.count,
                        child: const Icon(Icons.tab_rounded),
                      )
                    : const Icon(Icons.tab_rounded),
              ),
      ),
    );
  }
}
