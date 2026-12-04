import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

import 'ptilo_vector_icons.dart';

/// 1:1 对齐 Ptilo `SidebarMetrics` 几何常量，并兼容第 3 种 Fushi Expressive 侧栏。
abstract final class PtiloSidebarMetrics {
  static const double edge = 16.0;
  static const double collapsedWidth = 80.0;
  static const double expandedTabletWidth = 200.0;
  static const double expandedDesktopWidth = 228.0;
  static const double iconTarget = 48.0;
  static const double cornerRadius = 24.0;
  static const double elevation = 2.0;

  static double width({required bool expanded, required bool isTablet}) =>
      expanded
          ? (isTablet ? expandedTabletWidth : expandedDesktopWidth)
          : collapsedWidth;

  static double contentInset({
    required bool expanded,
    required bool isTablet,
  }) => edge + width(expanded: expanded, isTablet: isTablet) + 8.0;
}

/// 桌面/平板三形态可切换侧栏（ADR-0009）：
/// 1. `fushiExpressiveRail`：参考 Fushi MD3E 侧栏（分组层次、通透分层、弹簧药丸形变）；
/// 2. `floatingIslands`：原版 Ptilo 双独立悬浮岛；
/// 3. `classicRail`：原版 Ptilo 经典通栏左侧轨。
enum PtiloSidebarStyle {
  fushiExpressiveRail('Fushi 侧栏'),
  floatingIslands('双悬浮岛'),
  classicRail('经典左侧轨');

  const PtiloSidebarStyle(this.label);

  final String label;

  PtiloSidebarStyle get next => switch (this) {
    PtiloSidebarStyle.fushiExpressiveRail => PtiloSidebarStyle.floatingIslands,
    PtiloSidebarStyle.floatingIslands => PtiloSidebarStyle.classicRail,
    PtiloSidebarStyle.classicRail => PtiloSidebarStyle.fushiExpressiveRail,
  };
}

/// 1:1 对齐原版 `PtiloNavigationDock.kt` 的全部 Tab 与原生 XML 矢量图标。
enum PtiloTab {
  recommend('推荐', PtiloVectorIconData.recommend),
  discover('发现', PtiloVectorIconData.gridView),
  ranking(
    '榜单',
    PtiloVectorIconData.leaderboard,
    PtiloVectorIconData.leaderboardFilled,
  ),
  following('动态', PtiloVectorIconData.viewDay),
  search('搜索', PtiloVectorIconData.search),
  library('收藏', PtiloVectorIconData.favorite),
  quickReview('回顾', PtiloVectorIconData.play),
  stats(
    '数据',
    PtiloVectorIconData.monitoring,
    PtiloVectorIconData.monitoringFilled,
  ),
  me('我的', PtiloVectorIconData.person, PtiloVectorIconData.personFilled),
  downloads('下载', PtiloVectorIconData.download),
  settings(
    '设置',
    PtiloVectorIconData.settings,
    PtiloVectorIconData.settingsFilled,
  );

  const PtiloTab(this.label, this.icon, [PtiloVectorIconData? selectedIcon])
    : selectedIcon = selectedIcon ?? icon;

  final String label;
  final PtiloVectorIconData icon;
  final PtiloVectorIconData selectedIcon;

  bool get isPrimaryIsland =>
      this == recommend ||
      this == discover ||
      this == ranking ||
      this == following ||
      this == search ||
      this == library;

  bool get isBrowseGroup =>
      this == recommend ||
      this == discover ||
      this == ranking ||
      this == search;

  bool get isLibraryGroup =>
      this == following ||
      this == library ||
      this == quickReview ||
      this == stats ||
      this == me;

  bool get isUtilityGroup => this == downloads || this == settings;
}

/// 融合 Ptilo 双悬浮岛 / 经典左侧轨 与 Fushi MD3E 分组侧栏 + 弹簧悬浮药丸底栏。
class PtiloNavigationShell extends StatelessWidget {
  const PtiloNavigationShell({
    super.key,
    required this.activeTab,
    required this.sidebarStyle,
    required this.sidebarExpanded,
    required this.bubbleController,
    required this.onTabSelect,
    required this.onToggleSidebarExpand,
    required this.onToggleSidebarStyle,
    required this.onSelectBubble,
    required this.onDismissBubble,
    required this.body,
  });

  final PtiloTab activeTab;
  final PtiloSidebarStyle sidebarStyle;
  final bool sidebarExpanded;
  final WorkspaceBubbleController bubbleController;
  final ValueChanged<PtiloTab> onTabSelect;
  final VoidCallback onToggleSidebarExpand;
  final VoidCallback onToggleSidebarStyle;
  final ValueChanged<String> onSelectBubble;
  final ValueChanged<String> onDismissBubble;
  final Widget body;

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final isPhone = width < 640;
    final isTablet = width >= 640 && width < 1080;

    if (isPhone) {
      return Scaffold(
        body: Stack(
          children: [
            Positioned.fill(child: SafeArea(bottom: false, child: body)),
            Positioned(
              left: 0,
              right: 0,
              bottom: 0,
              child: _PtiloFloatingBottomDock(
                activeTab: activeTab,
                onTabSelect: onTabSelect,
              ),
            ),
          ],
        ),
      );
    }

    if (sidebarStyle == PtiloSidebarStyle.fushiExpressiveRail) {
      final scheme = Theme.of(context).colorScheme;
      return Scaffold(
        backgroundColor: scheme.surfaceContainer,
        body: Row(
          children: [
            _FushiExpressiveSidebar(
              activeTab: activeTab,
              expanded: sidebarExpanded,
              isTablet: isTablet,
              bubbleController: bubbleController,
              onTabSelect: onTabSelect,
              onToggleExpand: onToggleSidebarExpand,
              onToggleStyle: onToggleSidebarStyle,
              onSelectBubble: onSelectBubble,
              onDismissBubble: onDismissBubble,
            ),
            // 参考 Fushi MD3E 桌面壳：去掉 1px 硬分割线（BUG-786），用柔和圆角内容画布与侧栏自然分层
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(0, 10, 10, 10),
                child: Material(
                  color: scheme.surface,
                  borderRadius: BorderRadius.circular(24),
                  clipBehavior: Clip.antiAlias,
                  child: body,
                ),
              ),
            ),
          ],
        ),
      );
    }

    if (sidebarStyle == PtiloSidebarStyle.classicRail) {
      return Scaffold(
        body: Row(
          children: [
            _PtiloClassicRail(
              activeTab: activeTab,
              expanded: sidebarExpanded,
              isTablet: isTablet,
              bubbleController: bubbleController,
              onTabSelect: onTabSelect,
              onToggleExpand: onToggleSidebarExpand,
              onToggleStyle: onToggleSidebarStyle,
              onSelectBubble: onSelectBubble,
              onDismissBubble: onDismissBubble,
            ),
            Expanded(child: body),
          ],
        ),
      );
    }

    final inset = PtiloSidebarMetrics.contentInset(
      expanded: sidebarExpanded,
      isTablet: isTablet,
    );

    return Scaffold(
      body: Stack(
        children: [
          AnimatedPadding(
            duration: VenireMotion.sidebarTransition,
            curve: VenireMotion.standardSpatialCurve,
            padding: EdgeInsets.only(left: inset),
            child: body,
          ),
          Positioned(
            left: PtiloSidebarMetrics.edge,
            top: PtiloSidebarMetrics.edge,
            bottom: PtiloSidebarMetrics.edge,
            child: _PtiloFloatingIslands(
              activeTab: activeTab,
              expanded: sidebarExpanded,
              isTablet: isTablet,
              bubbleController: bubbleController,
              onTabSelect: onTabSelect,
              onToggleExpand: onToggleSidebarExpand,
              onToggleStyle: onToggleSidebarStyle,
              onSelectBubble: onSelectBubble,
              onDismissBubble: onDismissBubble,
            ),
          ),
        ],
      ),
    );
  }
}

/// 第 3 种侧栏形态：参考 Fushi MD3E 侧栏设计（ADR-0009）。
/// - 柔和通透表面分层 + 清晰右侧微轮廓线；
/// - 语义分组（探索 / 资产 / 工具），展开态展示轻量分组标题，折叠态以柔和短线区隔；
/// - 选中态采用弹簧圆角形变胶囊 + 左侧微强调指示条；
/// - 底部原生嵌入保活气泡工作区与一键展开/换风格控件。
class _FushiExpressiveSidebar extends StatelessWidget {
  const _FushiExpressiveSidebar({
    required this.activeTab,
    required this.expanded,
    required this.isTablet,
    required this.bubbleController,
    required this.onTabSelect,
    required this.onToggleExpand,
    required this.onToggleStyle,
    required this.onSelectBubble,
    required this.onDismissBubble,
  });

  final PtiloTab activeTab;
  final bool expanded;
  final bool isTablet;
  final WorkspaceBubbleController bubbleController;
  final ValueChanged<PtiloTab> onTabSelect;
  final VoidCallback onToggleExpand;
  final VoidCallback onToggleStyle;
  final ValueChanged<String> onSelectBubble;
  final ValueChanged<String> onDismissBubble;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final targetWidth = PtiloSidebarMetrics.width(
      expanded: expanded,
      isTablet: isTablet,
    );
    final browseTabs = PtiloTab.values.where((t) => t.isBrowseGroup).toList();
    final libraryTabs = PtiloTab.values.where((t) => t.isLibraryGroup).toList();
    final utilityTabs = PtiloTab.values.where((t) => t.isUtilityGroup).toList();

    return AnimatedContainer(
      duration: VenireMotion.sidebarTransition,
      curve: VenireMotion.standardSpatialCurve,
      width: targetWidth,
      color: scheme.surfaceContainer,
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(0, 14, 0, 6),
            child: _SidebarBrand(expanded: expanded, isTablet: isTablet),
          ),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.symmetric(vertical: 2),
              children: [
                _FushiSectionHeader(title: '探索', expanded: expanded),
                for (final tab in browseTabs)
                  _SidebarNavItem(
                    tab: tab,
                    selected: tab == activeTab,
                    expanded: expanded,
                    fushiPillStyle: true,
                    onTap: () => onTabSelect(tab),
                  ),
                const SizedBox(height: 2),
                _FushiSectionHeader(title: '个人资产', expanded: expanded),
                for (final tab in libraryTabs)
                  _SidebarNavItem(
                    tab: tab,
                    selected: tab == activeTab,
                    expanded: expanded,
                    fushiPillStyle: true,
                    onTap: () => onTabSelect(tab),
                  ),
                const SizedBox(height: 2),
                _FushiSectionHeader(title: '工具', expanded: expanded),
                for (final tab in utilityTabs)
                  _SidebarNavItem(
                    tab: tab,
                    selected: tab == activeTab,
                    expanded: expanded,
                    fushiPillStyle: true,
                    onTap: () => onTabSelect(tab),
                  ),
              ],
            ),
          ),
          SidebarWorkspaceBubbles(
            controller: bubbleController,
            sidebarExpanded: expanded,
            onSelectWorkspace: onSelectBubble,
            onDismissWorkspace: onDismissBubble,
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(0, 4, 0, 14),
            child: _SidebarToggleButton(
              expanded: expanded,
              onToggleExpand: onToggleExpand,
              onLongPressCustomize: onToggleStyle,
            ),
          ),
        ],
      ),
    );
  }
}

class _FushiSectionHeader extends StatelessWidget {
  const _FushiSectionHeader({
    required this.title,
    required this.expanded,
  });

  final String title;
  final bool expanded;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return LayoutBuilder(
      builder: (context, constraints) {
        if (!expanded || constraints.maxWidth < 120) {
          return Padding(
            padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 6),
            child: Divider(
              height: 1,
              color: scheme.outlineVariant.withValues(alpha: 0.4),
            ),
          );
        }
        return Padding(
          padding: const EdgeInsets.fromLTRB(18, 6, 14, 4),
          child: Text(
            title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: Theme.of(context).textTheme.labelSmall?.copyWith(
              color: scheme.onSurfaceVariant.withValues(alpha: 0.78),
              fontWeight: FontWeight.w700,
              letterSpacing: 0.4,
            ),
          ),
        );
      },
    );
  }
}

class _PtiloFloatingIslands extends StatelessWidget {
  const _PtiloFloatingIslands({
    required this.activeTab,
    required this.expanded,
    required this.isTablet,
    required this.bubbleController,
    required this.onTabSelect,
    required this.onToggleExpand,
    required this.onToggleStyle,
    required this.onSelectBubble,
    required this.onDismissBubble,
  });

  final PtiloTab activeTab;
  final bool expanded;
  final bool isTablet;
  final WorkspaceBubbleController bubbleController;
  final ValueChanged<PtiloTab> onTabSelect;
  final VoidCallback onToggleExpand;
  final VoidCallback onToggleStyle;
  final ValueChanged<String> onSelectBubble;
  final ValueChanged<String> onDismissBubble;

  @override
  Widget build(BuildContext context) {
    final targetWidth = PtiloSidebarMetrics.width(
      expanded: expanded,
      isTablet: isTablet,
    );
    final primaryTabs = PtiloTab.values
        .where((t) => t.isPrimaryIsland)
        .toList();
    final actionTabs = PtiloTab.values
        .where((t) => !t.isPrimaryIsland)
        .toList();

    return LayoutBuilder(
      builder: (context, constraints) {
        final maxH = constraints.maxHeight;
        final topMaxH = (maxH * 0.48).clamp(160.0, 520.0);
        final bottomMaxH = (maxH * 0.44).clamp(160.0, 460.0);

        return Column(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _IslandSurface(
              width: targetWidth,
              child: ConstrainedBox(
                constraints: BoxConstraints(maxHeight: topMaxH),
                child: SingleChildScrollView(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  child: Column(
                    children: [
                      _SidebarBrand(expanded: expanded, isTablet: isTablet),
                      const SizedBox(height: 8),
                      for (final tab in primaryTabs)
                        _SidebarNavItem(
                          tab: tab,
                          selected: tab == activeTab,
                          expanded: expanded,
                          onTap: () => onTabSelect(tab),
                        ),
                    ],
                  ),
                ),
              ),
            ),
            _IslandSurface(
              width: targetWidth,
              child: ConstrainedBox(
                constraints: BoxConstraints(maxHeight: bottomMaxH),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Flexible(
                      child: SingleChildScrollView(
                        padding: const EdgeInsets.only(top: 8, bottom: 4),
                        child: Column(
                          children: [
                            for (final tab in actionTabs)
                              _SidebarNavItem(
                                tab: tab,
                                selected: tab == activeTab,
                                expanded: expanded,
                                onTap: () => onTabSelect(tab),
                              ),
                            SidebarWorkspaceBubbles(
                              controller: bubbleController,
                              sidebarExpanded: expanded,
                              onSelectWorkspace: onSelectBubble,
                              onDismissWorkspace: onDismissBubble,
                            ),
                          ],
                        ),
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.only(top: 4, bottom: 8),
                      child: _SidebarToggleButton(
                        expanded: expanded,
                        onToggleExpand: onToggleExpand,
                        onLongPressCustomize: onToggleStyle,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}

class _PtiloClassicRail extends StatelessWidget {
  const _PtiloClassicRail({
    required this.activeTab,
    required this.expanded,
    required this.isTablet,
    required this.bubbleController,
    required this.onTabSelect,
    required this.onToggleExpand,
    required this.onToggleStyle,
    required this.onSelectBubble,
    required this.onDismissBubble,
  });

  final PtiloTab activeTab;
  final bool expanded;
  final bool isTablet;
  final WorkspaceBubbleController bubbleController;
  final ValueChanged<PtiloTab> onTabSelect;
  final VoidCallback onToggleExpand;
  final VoidCallback onToggleStyle;
  final ValueChanged<String> onSelectBubble;
  final ValueChanged<String> onDismissBubble;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final targetWidth = PtiloSidebarMetrics.width(
      expanded: expanded,
      isTablet: isTablet,
    );
    return AnimatedContainer(
      duration: VenireMotion.sidebarTransition,
      curve: VenireMotion.standardSpatialCurve,
      width: targetWidth,
      color: scheme.surfaceContainer,
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.only(top: 24, bottom: 12),
            child: _SidebarBrand(expanded: expanded, isTablet: isTablet),
          ),
          Expanded(
            child: ListView(
              children: [
                for (final tab in PtiloTab.values)
                  _SidebarNavItem(
                    tab: tab,
                    selected: tab == activeTab,
                    expanded: expanded,
                    onTap: () => onTabSelect(tab),
                  ),
              ],
            ),
          ),
          SidebarWorkspaceBubbles(
            controller: bubbleController,
            sidebarExpanded: expanded,
            onSelectWorkspace: onSelectBubble,
            onDismissWorkspace: onDismissBubble,
          ),
          Padding(
            padding: const EdgeInsets.only(bottom: 14, top: 6),
            child: _SidebarToggleButton(
              expanded: expanded,
              onToggleExpand: onToggleExpand,
              onLongPressCustomize: onToggleStyle,
            ),
          ),
        ],
      ),
    );
  }
}

class _IslandSurface extends StatelessWidget {
  const _IslandSurface({required this.width, required this.child});

  final double width;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return AnimatedContainer(
      duration: VenireMotion.sidebarTransition,
      curve: VenireMotion.standardSpatialCurve,
      width: width,
      decoration: BoxDecoration(
        color: scheme.surfaceContainerHigh.withValues(alpha: 0.92),
        borderRadius: VenireShapes.islandRadius,
        boxShadow: [
          BoxShadow(
            color: scheme.shadow.withValues(alpha: 0.08),
            blurRadius: 12,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: child,
    );
  }
}

class _SidebarBrand extends StatelessWidget {
  const _SidebarBrand({required this.expanded, required this.isTablet});

  final bool expanded;
  final bool isTablet;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final logoSize = isTablet ? 32.0 : 36.0;
    final collapsedStart = (PtiloSidebarMetrics.collapsedWidth - logoSize) / 2;

    return LayoutBuilder(
      builder: (context, constraints) {
        final showTitle = expanded && constraints.maxWidth >= 110;
        return AnimatedPadding(
          duration: VenireMotion.sidebarTransition,
          curve: VenireMotion.standardSpatialCurve,
          padding: EdgeInsets.only(left: showTitle ? 14 : collapsedStart),
          child: Row(
            children: [
              Container(
                width: logoSize,
                height: logoSize,
                decoration: BoxDecoration(
                  color: scheme.primaryContainer,
                  borderRadius: BorderRadius.circular(12),
                ),
                alignment: Alignment.center,
                child: PtiloVectorIcon(
                  PtiloVectorIconData.icLauncherMonochrome,
                  size: logoSize * 0.72,
                  color: scheme.onPrimaryContainer,
                ),
              ),
              if (showTitle) ...[
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'Ptilo',
                    maxLines: 1,
                    overflow: TextOverflow.fade,
                    softWrap: false,
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      color: scheme.primary,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ],
            ],
          ),
        );
      },
    );
  }
}

class _SidebarNavItem extends StatelessWidget {
  const _SidebarNavItem({
    required this.tab,
    required this.selected,
    required this.expanded,
    required this.onTap,
    this.fushiPillStyle = false,
  });

  final PtiloTab tab;
  final bool selected;
  final bool expanded;
  final VoidCallback onTap;
  final bool fushiPillStyle;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final bg = selected
        ? (fushiPillStyle
              ? scheme.primaryContainer
              : scheme.secondaryContainer)
        : Colors.transparent;
    final fg = selected
        ? (fushiPillStyle
              ? scheme.onPrimaryContainer
              : scheme.onSecondaryContainer)
        : scheme.onSurfaceVariant;
    final targetRadius = selected
        ? BorderRadius.circular(fushiPillStyle ? VenireShapes.full : VenireShapes.large)
        : BorderRadius.circular(VenireShapes.medium);

    final item = LayoutBuilder(
      builder: (context, constraints) {
        final showLabel = expanded && constraints.maxWidth >= 110;
        return Padding(
          padding: EdgeInsets.symmetric(
            horizontal: showLabel ? 10 : 0,
            vertical: fushiPillStyle ? 1.5 : 2.5,
          ),
          child: AnimatedContainer(
            duration: VenireMotion.navMorphTransition,
            curve: VenireMotion.fastSpatialCurve,
            decoration: BoxDecoration(
              color: bg,
              borderRadius: targetRadius,
            ),
            clipBehavior: Clip.antiAlias,
            child: Material(
              color: Colors.transparent,
              child: InkWell(
                onTap: onTap,
                child: SizedBox(
                  width: showLabel
                      ? double.infinity
                      : PtiloSidebarMetrics.iconTarget,
                  height: fushiPillStyle ? 40 : PtiloSidebarMetrics.iconTarget,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    child: Row(
                      mainAxisAlignment: showLabel
                          ? MainAxisAlignment.start
                          : MainAxisAlignment.center,
                      children: [
                        AnimatedSwitcher(
                          duration: VenireMotion.fastEffects,
                          child: PtiloVectorIcon(
                            selected ? tab.selectedIcon : tab.icon,
                            key: ValueKey('${tab.name}:$selected'),
                            color: fg,
                            size: 21,
                          ),
                        ),
                        if (showLabel) ...[
                          const SizedBox(width: 12),
                          Expanded(
                            child: Text(
                              tab.label,
                              maxLines: 1,
                              overflow: TextOverflow.fade,
                              softWrap: false,
                              style: Theme.of(context).textTheme.labelLarge
                                  ?.copyWith(
                                    color: fg,
                                    fontWeight: selected
                                        ? FontWeight.w700
                                        : FontWeight.w500,
                                  ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );

    if (expanded) return item;
    return Tooltip(message: tab.label, child: Center(child: item));
  }
}

class _SidebarToggleButton extends StatelessWidget {
  const _SidebarToggleButton({
    required this.expanded,
    required this.onToggleExpand,
    required this.onLongPressCustomize,
  });

  final bool expanded;
  final VoidCallback onToggleExpand;
  final VoidCallback onLongPressCustomize;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Tooltip(
      message: expanded ? '收起侧栏（长按/右键切换三形态）' : '展开侧栏（长按/右键切换三形态）',
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: expanded ? 10 : 0),
        child: Material(
          color: scheme.surfaceContainerHighest.withValues(alpha: 0.65),
          borderRadius: BorderRadius.circular(VenireShapes.medium),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            key: const ValueKey('ptilo_sidebar_toggle'),
            onTap: onToggleExpand,
            onLongPress: onLongPressCustomize,
            onSecondaryTap: onLongPressCustomize,
            child: LayoutBuilder(
              builder: (context, constraints) {
                final showLabel = expanded && constraints.maxWidth >= 110;
                return SizedBox(
                  width: expanded
                      ? double.infinity
                      : PtiloSidebarMetrics.iconTarget,
                  height: PtiloSidebarMetrics.iconTarget,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    child: Row(
                      mainAxisAlignment: showLabel
                          ? MainAxisAlignment.start
                          : MainAxisAlignment.center,
                      children: [
                        PtiloVectorIcon(
                          PtiloVectorIconData.menu,
                          size: 21,
                          color: scheme.onSurfaceVariant,
                        ),
                        if (showLabel) ...[
                          const SizedBox(width: 12),
                          Expanded(
                            child: Text(
                              '收起',
                              maxLines: 1,
                              overflow: TextOverflow.fade,
                              softWrap: false,
                              style: Theme.of(context).textTheme.labelLarge
                                  ?.copyWith(color: scheme.onSurfaceVariant),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
        ),
      ),
    );
  }
}

/// 1:1 复刻原版 Ptilo `HorizontalFloatingToolbar`（Vibrant 饱满悬浮药丸底栏）：
/// - 通过 `Stack` 真正悬浮叠于滚动内容之上，两侧透出底层卡片；
/// - 饱满 64dp 外胶囊（`primaryContainer`）+ 48dp 全圆选中药丸（`primary`）+ 23dp 原版矢量图标；
/// - 默认 4 枚核心 Tab（推荐 / 发现 / 动态 / 我的），选中项以物理弹簧展开文字。
class _PtiloFloatingBottomDock extends StatelessWidget {
  const _PtiloFloatingBottomDock({
    required this.activeTab,
    required this.onTabSelect,
  });

  final PtiloTab activeTab;
  final ValueChanged<PtiloTab> onTabSelect;

  static const _mobileTabs = [
    PtiloTab.recommend,
    PtiloTab.discover,
    PtiloTab.following,
    PtiloTab.me,
  ];

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 0, 20, 14),
        child: Center(
          heightFactor: 1,
          child: DecoratedBox(
            decoration: BoxDecoration(
              color: scheme.primaryContainer,
              borderRadius: BorderRadius.circular(VenireShapes.full),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.24),
                  blurRadius: 22,
                  offset: const Offset(0, 8),
                ),
              ],
            ),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  for (final tab in _mobileTabs)
                    _MobileDockPillItem(
                      tab: tab,
                      selected: tab == activeTab,
                      onTap: () => onTabSelect(tab),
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

class _MobileDockPillItem extends StatelessWidget {
  const _MobileDockPillItem({
    required this.tab,
    required this.selected,
    required this.onTap,
  });

  final PtiloTab tab;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 3),
      child: AnimatedContainer(
        duration: VenireMotion.navMorphTransition,
        curve: VenireMotion.fastSpatialCurve,
        height: 48,
        decoration: BoxDecoration(
          color: selected ? scheme.primary : Colors.transparent,
          borderRadius: BorderRadius.circular(
            selected ? VenireShapes.full : VenireShapes.medium,
          ),
        ),
        clipBehavior: Clip.antiAlias,
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            onTap: onTap,
            child: Padding(
              padding: EdgeInsets.symmetric(horizontal: selected ? 18 : 13),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  AnimatedSwitcher(
                    duration: VenireMotion.fastEffects,
                    child: PtiloVectorIcon(
                      selected ? tab.selectedIcon : tab.icon,
                      key: ValueKey('mobile:${tab.name}:$selected'),
                      size: 23,
                      color: selected
                          ? scheme.onPrimary
                          : scheme.onPrimaryContainer,
                    ),
                  ),
                  AnimatedSize(
                    duration: VenireMotion.navMorphTransition,
                    curve: VenireMotion.fastSpatialCurve,
                    child: selected
                        ? Padding(
                            padding: const EdgeInsets.only(left: 8),
                            child: Text(
                              tab.label,
                              style: Theme.of(context).textTheme.labelLarge
                                  ?.copyWith(
                                    fontSize: 13.5,
                                    color: scheme.onPrimary,
                                    fontWeight: FontWeight.w700,
                                  ),
                            ),
                          )
                        : const SizedBox.shrink(),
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
