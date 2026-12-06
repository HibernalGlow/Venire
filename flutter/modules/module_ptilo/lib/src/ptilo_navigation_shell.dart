import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:module_ptilo/i18n/strings.g.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

import 'ptilo_settings_store.dart';
import 'ptilo_vector_icons.dart';

/// 1:1 对齐 Ptilo `SidebarMetrics` 几何常量，并兼容第 3 种 Fushi Expressive 侧栏。
abstract final class PtiloSidebarMetrics {
  static const double edge = 16.0;
  static const double collapsedWidth = 80.0;
  static const double expandedTabletWidth = 200.0;
  static const double expandedDesktopWidth = 220.0;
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

  /// 本地化标签（运行时解析，供 UI 显示；enum 常量本身不能是翻译）。
  String get labelT => switch (this) {
    PtiloTab.recommend => t.ptilo.tab_recommend,
    PtiloTab.discover => t.ptilo.tab_discover,
    PtiloTab.ranking => t.ptilo.tab_ranking,
    PtiloTab.following => t.ptilo.tab_following,
    PtiloTab.search => t.ptilo.tab_search,
    PtiloTab.library => t.ptilo.tab_library,
    PtiloTab.quickReview => t.ptilo.tab_review,
    PtiloTab.stats => t.ptilo.tab_data,
    PtiloTab.me => t.ptilo.tab_me,
    PtiloTab.downloads => t.ptilo.tab_downloads,
    PtiloTab.settings => t.ptilo.tab_settings,
  };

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

/// 从 [PtiloSettingsStore] 解析出的侧栏 / Dock 定制配置（顺序、显隐、形态、展开与标签策略）。
final class PtiloDockConfig {
  const PtiloDockConfig({
    required this.visibleTabs,
    required this.hasCustomOrder,
    required this.sidebarStyle,
    required this.sidebarExpanded,
    required this.labelDisplayMode,
  });

  final List<PtiloTab> visibleTabs;
  final bool hasCustomOrder;
  final PtiloSidebarStyle sidebarStyle;
  final bool sidebarExpanded;
  final String labelDisplayMode;

  factory PtiloDockConfig.fromSettings(
    PtiloSettingsStore store, {
    PtiloSidebarStyle fallbackStyle = PtiloSidebarStyle.fushiExpressiveRail,
    bool fallbackExpanded = true,
  }) {
    final byName = {for (final tab in PtiloTab.values) tab.name: tab};
    final ordered = <PtiloTab>[];
    var hasCustomOrder = false;
    final rawOrder = store.stringValue('navigation.dockTabOrder', '').trim();
    if (rawOrder.isNotEmpty) {
      try {
        final decoded = jsonDecode(rawOrder);
        if (decoded is List) {
          for (final entry in decoded.whereType<String>()) {
            final tab = byName[entry];
            if (tab != null && !ordered.contains(tab)) ordered.add(tab);
          }
        }
      } catch (_) {}
    }
    for (final tab in PtiloTab.values) {
      if (!ordered.contains(tab)) ordered.add(tab);
    }
    for (var i = 0; i < PtiloTab.values.length; i++) {
      if (ordered[i] != PtiloTab.values[i]) {
        hasCustomOrder = true;
        break;
      }
    }

    final hidden = <PtiloTab>{};
    final rawHidden = store.stringValue('navigation.dockHiddenTabs', '').trim();
    if (rawHidden.isNotEmpty) {
      try {
        final decoded = jsonDecode(rawHidden);
        if (decoded is List) {
          for (final entry in decoded.whereType<String>()) {
            final tab = byName[entry];
            if (tab != null) hidden.add(tab);
          }
        }
      } catch (_) {}
    }

    final visible = [for (final tab in ordered) if (!hidden.contains(tab)) tab];
    final safeVisible = visible.isNotEmpty ? visible : <PtiloTab>[PtiloTab.settings];

    final styleRaw = store.stringValue('navigation.dockStyle', '');
    final style = PtiloSidebarStyle.values.firstWhere(
      (s) => s.name == styleRaw,
      orElse: () => fallbackStyle,
    );
    final expanded = store.hasKey('navigation.sidebarExpanded')
        ? store.boolValue('navigation.sidebarExpanded', fallbackExpanded)
        : fallbackExpanded;
    final labelMode = store.stringValue('navigation.labelDisplayMode', 'always');

    return PtiloDockConfig(
      visibleTabs: safeVisible,
      hasCustomOrder: hasCustomOrder,
      sidebarStyle: style,
      sidebarExpanded: expanded,
      labelDisplayMode: labelMode,
    );
  }
}

/// 融合 Ptilo 双悬浮岛 / 经典左侧轨 与 Fushi MD3E 分组侧栏 + 悬浮药丸底栏。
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
    this.visibleTabs = PtiloTab.values,
    this.hasCustomTabOrder = false,
    this.labelDisplayMode = 'auto',
    this.embedded = false,
    this.reduceDockMotion = false,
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
  final List<PtiloTab> visibleTabs;
  final bool hasCustomTabOrder;
  final String labelDisplayMode;

  /// 作为宿主泳道内的嵌入式面板运行：不画侧栏，改用顶部紧凑标签条。
  final bool embedded;
  final bool reduceDockMotion;

  @override
  Widget build(BuildContext context) {
    // ADR-0015：按容器实际宽度（VenireViewportScope）在手机/平板/桌面三套 UI 间切换。
    final width = VenireViewportScope.widthOf(context);
    final isPhone = width < 600;
    final isTablet = width >= 600 && width < 1024;
    final effectiveExpanded = (embedded && isTablet) ? false : sidebarExpanded;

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
                visibleTabs: visibleTabs,
                hasCustomTabOrder: hasCustomTabOrder,
                reduceMotion: reduceDockMotion,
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
              visibleTabs: visibleTabs,
              hasCustomTabOrder: hasCustomTabOrder,
              labelDisplayMode: labelDisplayMode,
              expanded: effectiveExpanded,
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
              visibleTabs: visibleTabs,
              labelDisplayMode: labelDisplayMode,
              expanded: effectiveExpanded,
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
      expanded: effectiveExpanded,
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
              visibleTabs: visibleTabs,
              hasCustomTabOrder: hasCustomTabOrder,
              labelDisplayMode: labelDisplayMode,
              expanded: effectiveExpanded,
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
    required this.visibleTabs,
    required this.hasCustomTabOrder,
    required this.labelDisplayMode,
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
  final List<PtiloTab> visibleTabs;
  final bool hasCustomTabOrder;
  final String labelDisplayMode;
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
    final tabs = visibleTabs.isNotEmpty ? visibleTabs : PtiloTab.values;
    final browseTabs = tabs.where((t) => t.isBrowseGroup).toList();
    final libraryTabs = tabs.where((t) => t.isLibraryGroup).toList();
    final utilityTabs = tabs.where((t) => t.isUtilityGroup).toList();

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
              children: hasCustomTabOrder
                  ? [
                      for (final tab in tabs)
                        _SidebarNavItem(
                          tab: tab,
                          selected: tab == activeTab,
                          expanded: expanded,
                          labelDisplayMode: labelDisplayMode,
                          fushiPillStyle: true,
                          onTap: () => onTabSelect(tab),
                        ),
                    ]
                  : [
                      if (browseTabs.isNotEmpty) ...[
                        _FushiSectionHeader(title: t.ptilo.explore, expanded: expanded),
                        for (final tab in browseTabs)
                          _SidebarNavItem(
                            tab: tab,
                            selected: tab == activeTab,
                            expanded: expanded,
                            labelDisplayMode: labelDisplayMode,
                            fushiPillStyle: true,
                            onTap: () => onTabSelect(tab),
                          ),
                      ],
                      if (libraryTabs.isNotEmpty) ...[
                        const SizedBox(height: 2),
                        _FushiSectionHeader(title: t.ptilo.personal_assets, expanded: expanded),
                        for (final tab in libraryTabs)
                          _SidebarNavItem(
                            tab: tab,
                            selected: tab == activeTab,
                            expanded: expanded,
                            labelDisplayMode: labelDisplayMode,
                            fushiPillStyle: true,
                            onTap: () => onTabSelect(tab),
                          ),
                      ],
                      if (utilityTabs.isNotEmpty) ...[
                        const SizedBox(height: 2),
                        _FushiSectionHeader(title: t.ptilo.tools, expanded: expanded),
                        for (final tab in utilityTabs)
                          _SidebarNavItem(
                            tab: tab,
                            selected: tab == activeTab,
                            expanded: expanded,
                            labelDisplayMode: labelDisplayMode,
                            fushiPillStyle: true,
                            onTap: () => onTabSelect(tab),
                          ),
                      ],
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
  const _FushiSectionHeader({required this.title, required this.expanded});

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
    required this.visibleTabs,
    required this.hasCustomTabOrder,
    required this.labelDisplayMode,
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
  final List<PtiloTab> visibleTabs;
  final bool hasCustomTabOrder;
  final String labelDisplayMode;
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
    final tabs = visibleTabs.isNotEmpty ? visibleTabs : PtiloTab.values;
    final List<PtiloTab> primaryTabs;
    final List<PtiloTab> actionTabs;
    if (hasCustomTabOrder) {
      final splitAt = (tabs.length * 0.55).ceil().clamp(1, tabs.length);
      primaryTabs = tabs.take(splitAt).toList(growable: false);
      actionTabs = tabs.skip(splitAt).toList(growable: false);
    } else {
      primaryTabs = tabs.where((t) => t.isPrimaryIsland).toList(growable: false);
      actionTabs = tabs.where((t) => !t.isPrimaryIsland).toList(growable: false);
    }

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
                          labelDisplayMode: labelDisplayMode,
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
                                labelDisplayMode: labelDisplayMode,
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
    required this.visibleTabs,
    required this.labelDisplayMode,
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
  final List<PtiloTab> visibleTabs;
  final String labelDisplayMode;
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
    final tabs = visibleTabs.isNotEmpty ? visibleTabs : PtiloTab.values;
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
                for (final tab in tabs)
                  _SidebarNavItem(
                    tab: tab,
                    selected: tab == activeTab,
                    expanded: expanded,
                    labelDisplayMode: labelDisplayMode,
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
    this.labelDisplayMode = 'always',
    this.fushiPillStyle = false,
  });

  final PtiloTab tab;
  final bool selected;
  final bool expanded;
  final VoidCallback onTap;
  final String labelDisplayMode;
  final bool fushiPillStyle;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final bg = selected
        ? (fushiPillStyle ? scheme.primaryContainer : scheme.secondaryContainer)
        : Colors.transparent;
    final fg = selected
        ? (fushiPillStyle
              ? scheme.onPrimaryContainer
              : scheme.onSecondaryContainer)
        : scheme.onSurfaceVariant;
    final item = LayoutBuilder(
      builder: (context, constraints) {
        final allowsLabel = switch (labelDisplayMode) {
          'none' => false,
          'selected' => selected,
          _ => true,
        };
        final showLabel = expanded && allowsLabel && constraints.maxWidth >= 110;
        return Padding(
          padding: EdgeInsets.symmetric(
            horizontal: showLabel ? 10 : 0,
            vertical: fushiPillStyle ? 1.5 : 2.5,
          ),
          child: SizedBox(
            width: showLabel ? double.infinity : PtiloSidebarMetrics.iconTarget,
            child: M3EButton(
              style: M3EButtonStyle.text,
              shape: M3EButtonShape.square,
              isSelected: selected,
              semanticLabel: tab.labelT,
              onPressed: onTap,
              size: fushiPillStyle ? M3EButtonSize.sm : _sidebarButtonSize,
              decoration: M3EButtonDecoration(
                backgroundColor: WidgetStatePropertyAll(bg),
                foregroundColor: WidgetStatePropertyAll(fg),
                padding: const EdgeInsets.symmetric(horizontal: 12),
                tapTargetSize: venireCompactM3ETapTarget,
                unselectedRadius: VenireShapes.medium,
                selectedRadius: fushiPillStyle
                    ? VenireShapes.full
                    : VenireShapes.large,
              ),
              child: _SidebarButtonContent(
                icon: selected ? tab.selectedIcon : tab.icon,
                iconKey: ValueKey('${tab.name}:$selected'),
                label: showLabel ? tab.labelT : null,
                selected: selected,
              ),
            ),
          ),
        );
      },
    );

    if (expanded) return item;
    return Tooltip(
      message: tab.labelT,
      child: Center(child: item),
    );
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
    return Padding(
      padding: EdgeInsets.symmetric(horizontal: expanded ? 10 : 0),
      child: Tooltip(
        message: expanded ? t.ptilo.collapse_sidebar_long_press_right_click_to_switch_forms : t.ptilo.expand_sidebar_long_press_right_click_to_switch_forms,
        child: LayoutBuilder(
          builder: (context, constraints) => SizedBox(
            width: expanded ? double.infinity : PtiloSidebarMetrics.iconTarget,
            // The button owns tap/long press; only desktop context click needs an adapter.
            child: GestureDetector(
              onSecondaryTap: onLongPressCustomize,
              // M3EButton 1.2.3 keeps a pointer listener after this long press
              // replaces the sidebar. Use the SDK button for this action so the
              // following pointer-up cannot reach a disposed upstream notifier.
              child: FilledButton.tonal(
                key: const ValueKey('ptilo_sidebar_toggle'),
                onPressed: onToggleExpand,
                onLongPress: onLongPressCustomize,
                style: FilledButton.styleFrom(
                  minimumSize: const Size.square(
                    PtiloSidebarMetrics.iconTarget,
                  ),
                  backgroundColor: scheme.surfaceContainerHighest.withValues(
                    alpha: 0.65,
                  ),
                  foregroundColor: scheme.onSurfaceVariant,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(VenireShapes.medium),
                  ),
                ),
                child: _SidebarButtonContent(
                  icon: PtiloVectorIconData.menu,
                  label: expanded && constraints.maxWidth >= 110 ? t.ptilo.collapse : null,
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

final _sidebarButtonSize = M3EButtonSize.sm.copyWith(
  height: PtiloSidebarMetrics.iconTarget,
);

class _SidebarButtonContent extends StatelessWidget {
  const _SidebarButtonContent({
    required this.icon,
    required this.label,
    this.iconKey,
    this.selected = false,
  });

  final PtiloVectorIconData icon;
  final Key? iconKey;
  final String? label;
  final bool selected;

  @override
  Widget build(BuildContext context) {
    final glyph = FadeBox(child: PtiloVectorIcon(icon, key: iconKey, size: 21));
    if (label == null) return glyph;
    return Row(
      children: [
        glyph,
        const SizedBox(width: 12),
        Expanded(
          child: Text(
            label!,
            maxLines: 1,
            overflow: TextOverflow.fade,
            softWrap: false,
            style: TextStyle(
              fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
            ),
          ),
        ),
      ],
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
    required this.visibleTabs,
    required this.hasCustomTabOrder,
    required this.reduceMotion,
    required this.onTabSelect,
  });

  final PtiloTab activeTab;
  final List<PtiloTab> visibleTabs;
  final bool hasCustomTabOrder;
  final bool reduceMotion;
  final ValueChanged<PtiloTab> onTabSelect;

  static const _defaultMobileTabs = [
    PtiloTab.recommend,
    PtiloTab.discover,
    PtiloTab.following,
    PtiloTab.me,
  ];

  @override
  Widget build(BuildContext context) {
    final List<PtiloTab> finalTabs;
    if (hasCustomTabOrder) {
      finalTabs = visibleTabs.take(5).toList(growable: false);
    } else {
      final mobileTabs = [
        for (final tab in visibleTabs)
          if (_defaultMobileTabs.contains(tab)) tab,
      ];
      finalTabs = mobileTabs.isNotEmpty
          ? mobileTabs
          : (visibleTabs.isNotEmpty ? visibleTabs.take(4).toList() : _defaultMobileTabs);
    }
    final selected = finalTabs.indexOf(activeTab);
    return VenireFloatingNavigation(
      reduceMotion: reduceMotion,
      selectedIndex: selected < 0 ? null : selected,
      onDestinationSelected: (index) => onTabSelect(finalTabs[index]),
      destinations: [
        for (final tab in finalTabs)
          VenireFloatingDestination(
            label: tab.labelT,
            icon: PtiloVectorIcon(tab.icon, size: 24),
            selectedIcon: PtiloVectorIcon(tab.selectedIcon, size: 24),
          ),
      ],
    );
  }
}
