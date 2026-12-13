import 'package:material_ui/material_ui.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// 侧栏详情内嵌标签项（领域无关：可用于 Ptilo 多作品切换、Rossi 面板/书签页切换等）。
@immutable
class VenireSideDetailTab {
  const VenireSideDetailTab({
    required this.id,
    required this.label,
    this.icon,
    this.tooltip,
    this.closable = false,
    this.itemKey,
  });

  final String id;
  final String label;
  final IconData? icon;
  final String? tooltip;
  final bool closable;
  final Key? itemKey;
}

/// 内嵌在侧栏详情顶部的可滚动胶囊标签条（不再在侧栏外部另起一条外置标签栏）。
///
/// 特性：
/// - 选中/新增标签时自动平滑滚动到视口内；
/// - 关闭按钮内聚在标签胶囊右侧，避免悬浮割裂并节省窄屏横向空间；
/// - 支持通过 [contentPadding] 避让停靠侧栏的边缘调宽手柄。
class VenireSideDetailTabStrip extends StatefulWidget {
  const VenireSideDetailTabStrip({
    super.key,
    required this.tabs,
    required this.activeTabId,
    required this.onSelectTab,
    this.onCloseTab,
    this.leading,
    this.trailing = const [],
    this.stripKey,
    this.height = 42,
    this.maxTabWidth = 176,
    this.backgroundColor,
    this.showBottomBorder = true,
    this.contentPadding,
  });

  final List<VenireSideDetailTab> tabs;
  final String? activeTabId;
  final ValueChanged<String> onSelectTab;
  final ValueChanged<String>? onCloseTab;
  final Widget? leading;
  final List<Widget> trailing;
  final Key? stripKey;
  final double height;
  final double maxTabWidth;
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
          Scrollable.ensureVisible(
            ctx,
            alignment: 0.5,
            duration: !animate ? Duration.zero : spec.duration,
            curve: spec.curve,
          );
        }
      }
      _syncEdgeFades();
    });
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
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (var i = 0; i < widget.tabs.length; i++) ...[
            if (i > 0) const SizedBox(width: 6),
            KeyedSubtree(
              key: _keyFor(widget.tabs[i].id),
              child: _VenireSideDetailTabChip(
                tab: widget.tabs[i],
                selected: widget.tabs[i].id == widget.activeTabId,
                maxWidth: widget.maxTabWidth,
                onSelect: () => widget.onSelectTab(widget.tabs[i].id),
                onClose: widget.tabs[i].closable && widget.onCloseTab != null
                    ? () => widget.onCloseTab!(widget.tabs[i].id)
                    : null,
              ),
            ),
          ],
        ],
      ),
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

class _VenireSideDetailTabChip extends StatelessWidget {
  const _VenireSideDetailTabChip({
    required this.tab,
    required this.selected,
    required this.maxWidth,
    required this.onSelect,
    this.onClose,
  });

  final VenireSideDetailTab tab;
  final bool selected;
  final double maxWidth;
  final VoidCallback onSelect;
  final VoidCallback? onClose;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final radius = BorderRadius.circular(selected ? 12 : 18);
    final bgColor = selected
        ? scheme.secondaryContainer
        : scheme.surfaceContainerHigh.withValues(alpha: 0.65);
    final fgColor = selected
        ? scheme.onSecondaryContainer
        : scheme.onSurfaceVariant;
    final borderColor = selected
        ? scheme.primary.withValues(alpha: 0.22)
        : scheme.outlineVariant.withValues(alpha: 0.18);

    Widget chip = ConstrainedBox(
      constraints: BoxConstraints(maxWidth: maxWidth, minHeight: 30),
      child: AnimatedContainer(
        duration: context.venireMotionRole(VenireMotionRole.microEffect).duration,
        curve: context.venireMotionRole(VenireMotionRole.microEffect).curve,
        decoration: BoxDecoration(
          color: bgColor,
          borderRadius: radius,
          border: Border.all(color: borderColor, width: 0.8),
        ),
        clipBehavior: Clip.antiAlias,
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Flexible(
              child: InkWell(
                key:
                    tab.itemKey ?? ValueKey('venire_side_detail_tab_${tab.id}'),
                onTap: onSelect,
                borderRadius: radius,
                child: Padding(
                  padding: EdgeInsets.only(
                    left: 10,
                    right: onClose == null ? 10 : 4,
                    top: 5,
                    bottom: 5,
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (tab.icon != null) ...[
                        VenireAutoGlyphIcon.fromIconData(
                          tab.icon!,
                          size: 14,
                          color: fgColor,
                        ),
                        const SizedBox(width: 5),
                      ],
                      Flexible(
                        child: Text(
                          tab.label,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 12,
                            height: 1.2,
                            fontWeight: selected
                                ? FontWeight.w600
                                : FontWeight.w500,
                            color: fgColor,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            if (onClose != null)
              Padding(
                padding: const EdgeInsets.only(right: 4),
                child: InkWell(
                  key: ValueKey('venire_side_detail_tab_close_${tab.id}'),
                  onTap: onClose,
                  customBorder: const CircleBorder(),
                  child: SizedBox(
                    width: 22,
                    height: 22,
                    child: Center(
                      child: VenireAutoGlyphIcon.fromIconData(
                        Icons.close_rounded,
                        size: 13,
                        color: fgColor.withValues(alpha: selected ? 0.82 : 0.65),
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
    return chip;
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
    this.leading,
    this.trailing = const [],
    this.footer,
    this.stripKey,
    this.showTabsWhenSingle = false,
    this.stripHeight = 42,
    this.maxTabWidth = 176,
    this.backgroundColor,
    this.stripPadding,
  });

  final Widget body;
  final List<VenireSideDetailTab> tabs;
  final String? activeTabId;
  final ValueChanged<String>? onSelectTab;
  final ValueChanged<String>? onCloseTab;
  final Widget? leading;
  final List<Widget> trailing;
  final Widget? footer;
  final Key? stripKey;
  final bool showTabsWhenSingle;
  final double stripHeight;
  final double maxTabWidth;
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
            leading: leading,
            trailing: trailing,
            height: stripHeight,
            maxTabWidth: maxTabWidth,
            backgroundColor: backgroundColor,
            contentPadding: stripPadding,
          ),
        Expanded(child: body),
        ?footer,
      ],
    );
  }
}
