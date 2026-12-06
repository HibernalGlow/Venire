part of 'ptilo_settings_panes_visual.dart';

extension _PtiloVisualSettingsNavPane on _PtiloVisualSettingsDetailPaneState {
  List<Widget> _buildNavigationPane(
    BuildContext context, {
    required int navTabIndex,
    required ValueChanged<int> onNavTabChanged,
    required String targetPlatform,
    required ValueChanged<String> onTargetPlatformChanged,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final searchInBubble = settingsStore.boolValue(
      'navigation.searchInBubble',
      false,
    );
    final quickReviewInBubble = settingsStore.boolValue(
      'navigation.quickReviewInBubble',
      true,
    );
    final recommendedArtistsInBubble = settingsStore.boolValue(
      'navigation.recommendedArtistsInBubble',
      false,
    );
    final settingsInBubble = settingsStore.boolValue(
      'navigation.settingsInBubble',
      false,
    );
    final tagSearchInBubble = settingsStore.boolValue(
      'navigation.tagSearchInBubble',
      true,
    );
    final predictiveBack = settingsStore.boolValue(
      'navigation.predictiveBackEnabled',
      true,
    );
    final floatingStageStyle = settingsStore.stringValue(
      'navigation.floatingStageStyle',
      'floating',
    );
    final dockMorph = settingsStore.stringValue(
      'navigation.dockMorphology',
      sidebarStyle == PtiloSidebarStyle.fushiExpressiveRail
          ? 'island'
          : 'bottom_bar',
    );
    final compactTopBar = settingsStore.boolValue(
      'navigation.compactTopBar',
      false,
    );
    final showBubbleBar = settingsStore.boolValue(
      'navigation.showWorkspaceBubbleBar',
      true,
    );

    final platformLabel = targetPlatform == 'mobile'
        ? ptiloL10n(context, '移动端', 'Mobile')
        : ptiloL10n(context, '桌面端', 'Desktop');
    final dockBadge =
        '${sidebarStyle.label} · 7${ptiloL10n(context, '入口', ' items')} · ${quickReviewInBubble ? ptiloL10n(context, '气泡开', 'Bubbles On') : ptiloL10n(context, '气泡关', 'Bubbles Off')}';

    return [
      // 实时结构线框预览卡（1:1 对齐 baseline_31）
      M3ECard(
        variant: M3ECardVariant.filled,
        color: ptiloSettingsCardBackground(scheme),
        borderRadius: BorderRadius.circular(24),
        elevation: 0,
        padding: const EdgeInsets.all(14),
        child: Material(
          type: MaterialType.transparency,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(
                      '${ptiloL10n(context, '实时结构预览', 'Live Structure Preview')} · $platformLabel',
                      style: tt.labelLarge?.copyWith(
                        color: scheme.primary,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: scheme.surfaceContainerHigh,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      dockBadge,
                      style: tt.labelSmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Container(
                height: 112,
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: scheme.surfaceContainerLow,
                  borderRadius: BorderRadius.circular(18),
                ),
                child: Row(
                  children: [
                    // 迷你侧栏（或左轨）
                    Container(
                      width: sidebarExpanded ? 64 : 34,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 6,
                        vertical: 6,
                      ),
                      decoration: BoxDecoration(
                        color: scheme.surfaceContainerHigh,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Container(
                            height: 14,
                            decoration: BoxDecoration(
                              color: scheme.primaryContainer,
                              borderRadius: BorderRadius.circular(999),
                            ),
                            alignment: Alignment.center,
                            child: Text(
                              sidebarExpanded
                                  ? ptiloL10n(context, '推荐', 'Rec')
                                  : '•',
                              style: tt.labelSmall?.copyWith(
                                fontSize: 9,
                                color: scheme.onPrimaryContainer,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                          for (final lbl in [
                            ptiloL10n(context, '发现', 'Disc'),
                            ptiloSettingTranslations(context).ptilo.tab_following,
                            ptiloL10n(context, '回顾', 'Rev'),
                          ])
                            Text(
                              sidebarExpanded ? lbl : '·',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: tt.labelSmall?.copyWith(
                                fontSize: 9,
                                color: scheme.onSurfaceVariant,
                              ),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        children: [
                          Container(
                            height: 22,
                            padding: const EdgeInsets.symmetric(horizontal: 8),
                            decoration: BoxDecoration(
                              color: scheme.surfaceContainerHighest,
                              borderRadius: BorderRadius.circular(999),
                            ),
                            alignment: Alignment.centerLeft,
                            child: Text(
                              ptiloL10n(
                                context,
                                '搜索作品或画师',
                                'Search artworks or artists',
                              ),
                              style: tt.labelSmall?.copyWith(
                                fontSize: 9,
                                color: scheme.onSurfaceVariant,
                              ),
                            ),
                          ),
                          const SizedBox(height: 8),
                          Expanded(
                            child: Row(
                              children: [
                                Expanded(
                                  child: Container(
                                    decoration: BoxDecoration(
                                      color: scheme.primaryContainer,
                                      borderRadius: BorderRadius.circular(10),
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 6),
                                Expanded(
                                  child: Container(
                                    decoration: BoxDecoration(
                                      color: scheme.surfaceContainerHigh,
                                      borderRadius: BorderRadius.circular(10),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),

      // 4 Tab 连通切换条
      PtiloConnectedPillGroup<int>(
        keyPrefix: 'nav_tab',
        selectedValue: navTabIndex,
        onSelected: onNavTabChanged,
        options: [
          (
            value: 0,
            label: ptiloL10n(context, 'Dock 与形态', 'Dock & Shape'),
            icon: null,
          ),
          (
            value: 1,
            label: ptiloL10n(context, '顶部标题栏', 'Top Bar'),
            icon: null,
          ),
          (
            value: 2,
            label: ptiloL10n(context, '第三种气泡', 'Bubbles'),
            icon: null,
          ),
          (
            value: 3,
            label: ptiloL10n(context, 'Tab 与手势', 'Tabs & Gestures'),
            icon: null,
          ),
        ],
      ),

      if (navTabIndex == 0) ...[
        PtiloSettingsSectionHeading(
          title: ptiloL10n(context, '目标平台', 'Target Platform'),
          trailing: TextButton(
            onPressed: () {
              onSelectSidebarStyle(PtiloSidebarStyle.fushiExpressiveRail);
              settingsStore.setValue(
                'navigation.dockStyle',
                PtiloSidebarStyle.fushiExpressiveRail.name,
              );
              settingsStore.setValue('navigation.dockMorphology', 'island');
            },
            child: Text(
              targetPlatform == 'mobile'
                  ? ptiloL10n(context, '重置移动端', 'Reset Mobile')
                  : ptiloL10n(context, '重置桌面端', 'Reset Desktop'),
            ),
          ),
        ),
        PtiloConnectedPillGroup<String>(
          keyPrefix: 'nav_platform',
          selectedValue: targetPlatform,
          onSelected: onTargetPlatformChanged,
          options: [
            (
              value: 'mobile',
              label: ptiloL10n(context, '移动端', 'Mobile'),
              icon: null,
            ),
            (
              value: 'desktop',
              label: ptiloL10n(context, '桌面端（当前）', 'Desktop (Active)'),
              icon: null,
            ),
          ],
        ),
        PtiloSettingsSectionHeading(
          title: ptiloL10n(
            context,
            'Dock 形态（左右滑动预览）',
            'Dock Morphology',
          ),
        ),
        Row(
          children: [
            Expanded(
              child: _DockMorphCard(
                key: const ValueKey('nav_morph_floating_pill'),
                title: ptiloL10n(context, '底部悬浮胶囊', 'Floating Pill'),
                subtitle: ptiloL10n(
                  context,
                  '漂浮在内容上方，轻盈不遮挡边角',
                  'Floating capsule over content',
                ),
                selected: dockMorph == 'floating_pill',
                isBottom: true,
                onTap: () {
                  settingsStore.setValue(
                    'navigation.dockMorphology',
                    'floating_pill',
                  );
                  onSelectSidebarStyle(PtiloSidebarStyle.floatingIslands);
                },
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _DockMorphCard(
                key: const ValueKey('nav_morph_bottom_bar'),
                title: ptiloL10n(context, '底部通栏', 'Bottom Bar'),
                subtitle: ptiloL10n(
                  context,
                  '全宽贴底停靠，单手点击面积最大',
                  'Full-width docked bar',
                ),
                selected: dockMorph == 'bottom_bar',
                isBottom: true,
                onTap: () {
                  settingsStore.setValue(
                    'navigation.dockMorphology',
                    'bottom_bar',
                  );
                  onSelectSidebarStyle(PtiloSidebarStyle.classicRail);
                },
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _DockMorphCard(
                key: const ValueKey('nav_morph_island'),
                title: ptiloL10n(context, '悬浮导航岛', 'Floating Island'),
                subtitle: ptiloL10n(
                  context,
                  '平板/桌面左侧独立胶囊群组',
                  'Desktop/tablet left island',
                ),
                selected: dockMorph == 'island',
                isBottom: false,
                onTap: () {
                  settingsStore.setValue('navigation.dockMorphology', 'island');
                  onSelectSidebarStyle(PtiloSidebarStyle.fushiExpressiveRail);
                },
              ),
            ),
          ],
        ),
        PtiloSettingsGroupCard(
          title: ptiloL10n(context, '悬浮导航岛样式', 'Floating Rail Style'),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              PtiloConnectedPillGroup<PtiloSidebarStyle>(
                keyPrefix: 'nav_sidebar_style',
                selectedValue: sidebarStyle,
                onSelected: (style) {
                  onSelectSidebarStyle(style);
                  settingsStore.setValue('navigation.dockStyle', style.name);
                },
                options: [
                  for (final style in PtiloSidebarStyle.values)
                    (value: style, label: style.label, icon: null),
                ],
              ),
              const SizedBox(height: 10),
              PtiloSegmentedSwitchTile(
                index: 0,
                count: 1,
                title: t.ptilo.expand_desktop_sidebar_text_labels,
                subtitle: sidebarExpanded
                    ? t.ptilo.show_group_labels_and_text_titles
                    : t.ptilo.compact_icon_mode,
                value: sidebarExpanded,
                onChanged: (_) {
                  onToggleSidebarExpanded();
                  settingsStore.setValue(
                    'navigation.sidebarExpanded',
                    !sidebarExpanded,
                  );
                },
              ),
              const SizedBox(height: 10),
              FilledButton.tonalIcon(
                key: const ValueKey('settings_open_dock_customize'),
                onPressed: () => showPtiloDockCustomizeDialog(
                  context,
                  currentStyle: sidebarStyle,
                  expanded: sidebarExpanded,
                  settingsStore: settingsStore,
                  onSelectStyle: (style) {
                    onSelectSidebarStyle(style);
                    settingsStore.setValue('navigation.dockStyle', style.name);
                  },
                  onToggleExpanded: () {
                    onToggleSidebarExpanded();
                    settingsStore.setValue(
                      'navigation.sidebarExpanded',
                      !sidebarExpanded,
                    );
                  },
                ),
                icon: const Icon(Icons.dock_rounded, size: 16),
                label: Text(
                  ptiloL10n(
                    context,
                    '自定义 Dock 与 Tab 顺序',
                    'Customize Dock & Tab Order',
                  ),
                ),
              ),
            ],
          ),
        ),
      ] else if (navTabIndex == 1) ...[
        Column(
          children: [
            PtiloSegmentedSwitchTile(
              index: 0,
              count: 2,
              icon: Icons.view_headline_rounded,
              title: ptiloL10n(context, '紧凑顶栏样式', 'Compact Top Bar'),
              subtitle: ptiloL10n(
                context,
                '收紧主界面顶部标签栏与搜索条高度',
                'Compact height for main top bar',
              ),
              value: compactTopBar,
              onChanged: (v) =>
                  settingsStore.setValue('navigation.compactTopBar', v),
            ),
            PtiloSegmentedSwitchTile(
              index: 1,
              count: 2,
              icon: Icons.workspaces_rounded,
              title: ptiloL10n(
                context,
                '在顶栏展示工作区气泡胶囊',
                'Show Workspace Bubble Pills in Top Bar',
              ),
              subtitle: ptiloL10n(
                context,
                '一键切换已打开的画师、搜索与回顾工作区',
                'Quick-switch open artist/search/review workspaces',
              ),
              value: showBubbleBar,
              onChanged: (v) =>
                  settingsStore.setValue('navigation.showWorkspaceBubbleBar', v),
            ),
          ],
        ),
      ] else if (navTabIndex == 2) ...[
        PtiloSettingsGroupCard(
          title: t.ptilo.third_bubble_special_surface_back_gesture,
          subtitle: t
              .ptilo
              .control_search_quick_review_and_other_special_panels_opening_as_single_instance_floating_bubbles,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              PtiloConnectedPillGroup<String>(
                keyPrefix: 'settings_floating_stage',
                selectedValue: floatingStageStyle,
                onSelected: (v) =>
                    settingsStore.setValue('navigation.floatingStageStyle', v),
                options: [
                  (
                    value: 'floating',
                    label: ptiloL10n(
                      context,
                      '悬浮卡片舞台 (Floating)',
                      'Floating Card Stage',
                    ),
                    icon: null,
                  ),
                  (
                    value: 'fused',
                    label: ptiloL10n(
                      context,
                      '无缝融合舞台 (Fused)',
                      'Fused Stage',
                    ),
                    icon: null,
                  ),
                ],
              ),
              const SizedBox(height: 10),
              PtiloSegmentedSwitchTile(
                index: 0,
                count: 5,
                title:
                    t.ptilo.quick_review_opens_in_a_floating_bubble_by_default,
                value: quickReviewInBubble,
                onChanged: (v) =>
                    settingsStore.setValue('navigation.quickReviewInBubble', v),
              ),
              PtiloSegmentedSwitchTile(
                index: 1,
                count: 5,
                title:
                    t.ptilo.allow_the_search_panel_to_open_as_a_bubble_workspace,
                value: searchInBubble,
                onChanged: (v) =>
                    settingsStore.setValue('navigation.searchInBubble', v),
              ),
              PtiloSegmentedSwitchTile(
                index: 2,
                count: 5,
                title: ptiloL10n(
                  context,
                  '推荐画师面板以气泡打开',
                  'Open recommended artists in bubble',
                ),
                value: recommendedArtistsInBubble,
                onChanged: (v) => settingsStore.setValue(
                  'navigation.recommendedArtistsInBubble',
                  v,
                ),
              ),
              PtiloSegmentedSwitchTile(
                index: 3,
                count: 5,
                title: ptiloL10n(
                  context,
                  '设置中心以气泡打开',
                  'Open settings in bubble',
                ),
                value: settingsInBubble,
                onChanged: (v) =>
                    settingsStore.setValue('navigation.settingsInBubble', v),
              ),
              PtiloSegmentedSwitchTile(
                index: 4,
                count: 5,
                title: ptiloL10n(
                  context,
                  '标签菜单搜索以浮动气泡打开',
                  'Open tag menu search in floating bubble',
                ),
                value: tagSearchInBubble,
                onChanged: (v) =>
                    settingsStore.setValue('navigation.tagSearchInBubble', v),
              ),
            ],
          ),
        ),
      ] else ...[
        Column(
          children: [
            PtiloSegmentedSwitchTile(
              index: 0,
              count: 1,
              icon: Icons.gesture_rounded,
              title: t.ptilo.enable_predictive_back_gesture_predictive_back,
              value: predictiveBack,
              onChanged: (v) =>
                  settingsStore.setValue('navigation.predictiveBackEnabled', v),
            ),
          ],
        ),
      ],
    ];
  }
}

class _DockMorphCard extends StatelessWidget {
  const _DockMorphCard({
    super.key,
    required this.title,
    required this.subtitle,
    required this.selected,
    required this.isBottom,
    required this.onTap,
  });

  final String title;
  final String subtitle;
  final bool selected;
  final bool isBottom;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    return M3ECard(
      variant: M3ECardVariant.filled,
      color: selected
          ? scheme.primaryContainer
          : ptiloSettingsCardBackground(scheme),
      borderRadius: BorderRadius.circular(20),
      border: selected
          ? BorderSide(color: scheme.primary, width: 2)
          : null,
      elevation: 0,
      padding: const EdgeInsets.all(10),
      onPressed: onTap,
      child: Material(
        type: MaterialType.transparency,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              height: 46,
              width: double.infinity,
              padding: const EdgeInsets.all(6),
              decoration: BoxDecoration(
                color: scheme.surfaceContainerHigh,
                borderRadius: BorderRadius.circular(12),
              ),
              child: isBottom
                  ? Align(
                      alignment: Alignment.bottomCenter,
                      child: Container(
                        height: 12,
                        width: 48,
                        decoration: BoxDecoration(
                          color: selected
                              ? scheme.primary
                              : scheme.onSurfaceVariant.withValues(alpha: 0.4),
                          borderRadius: BorderRadius.circular(999),
                        ),
                      ),
                    )
                  : Align(
                      alignment: Alignment.centerLeft,
                      child: Container(
                        width: 12,
                        height: double.infinity,
                        decoration: BoxDecoration(
                          color: selected
                              ? scheme.primary
                              : scheme.onSurfaceVariant.withValues(alpha: 0.4),
                          borderRadius: BorderRadius.circular(999),
                        ),
                      ),
                    ),
            ),
            const SizedBox(height: 8),
            Text(
              title,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: tt.labelMedium?.copyWith(fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 2),
            Text(
              subtitle,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: tt.labelSmall?.copyWith(
                fontSize: 10,
                color: scheme.onSurfaceVariant,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
