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
class VenireSideDetailTabStrip extends StatelessWidget {
  const VenireSideDetailTabStrip({
    super.key,
    required this.tabs,
    required this.activeTabId,
    required this.onSelectTab,
    this.onCloseTab,
    this.leading,
    this.trailing = const [],
    this.stripKey,
    this.height = 44,
    this.maxTabWidth = 196,
    this.backgroundColor,
    this.showBottomBorder = true,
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

  @override
  Widget build(BuildContext context) {
    if (tabs.isEmpty && leading == null && trailing.isEmpty) {
      return const SizedBox.shrink();
    }
    final scheme = Theme.of(context).colorScheme;
    return Material(
      key: stripKey ?? const ValueKey('venire_side_detail_embedded_tab_strip'),
      color: backgroundColor ?? scheme.surfaceContainerLow,
      child: DecoratedBox(
        decoration: BoxDecoration(
          border: showBottomBorder
              ? Border(
                  bottom: BorderSide(
                    color: scheme.outlineVariant.withValues(alpha: 0.28),
                  ),
                )
              : null,
        ),
        child: SizedBox(
          height: height,
          child: Row(
            children: [
              if (leading != null) ...[
                const SizedBox(width: 6),
                leading!,
                const SizedBox(width: 4),
              ],
              Expanded(
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 4,
                  ),
                  itemCount: tabs.length,
                  separatorBuilder: (_, _) => const SizedBox(width: 6),
                  itemBuilder: (context, index) {
                    final tab = tabs[index];
                    final selected = tab.id == activeTabId;
                    Widget pill = ConstrainedBox(
                      constraints: BoxConstraints(maxWidth: maxTabWidth),
                      child: VenireAnimatedPill(
                        key:
                            tab.itemKey ??
                            ValueKey('venire_side_detail_tab_${tab.id}'),
                        icon: tab.icon,
                        label: tab.label,
                        selected: selected,
                        onTap: () => onSelectTab(tab.id),
                      ),
                    );
                    if (tab.closable && onCloseTab != null) {
                      pill = Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          pill,
                          IconButton(
                            key: ValueKey(
                              'venire_side_detail_tab_close_${tab.id}',
                            ),
                            visualDensity: VisualDensity.compact,
                            iconSize: 14,
                            constraints: const BoxConstraints.tightFor(
                              width: 24,
                              height: 24,
                            ),
                            padding: EdgeInsets.zero,
                            onPressed: () => onCloseTab!(tab.id),
                            icon: VenireAutoGlyphIcon.fromIconData(
                              Icons.close_rounded,
                              size: 14,
                              color: scheme.onSurfaceVariant,
                            ),
                          ),
                        ],
                      );
                    }
                    if (tab.tooltip != null && tab.tooltip!.isNotEmpty) {
                      pill = Tooltip(message: tab.tooltip!, child: pill);
                    }
                    return Center(child: pill);
                  },
                ),
              ),
              if (trailing.isNotEmpty) ...[
                const SizedBox(width: 4),
                ...trailing,
                const SizedBox(width: 6),
              ],
            ],
          ),
        ),
      ),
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
    this.leading,
    this.trailing = const [],
    this.footer,
    this.stripKey,
    this.showTabsWhenSingle = false,
    this.maxTabWidth = 196,
    this.backgroundColor,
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
  final double maxTabWidth;
  final Color? backgroundColor;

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
            maxTabWidth: maxTabWidth,
            backgroundColor: backgroundColor,
          ),
        Expanded(child: body),
        ?footer,
      ],
    );
  }
}
