import 'package:flutter/material.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

import 'ptilo_masonry_grid.dart';
import 'ptilo_navigation_shell.dart';
import 'ptilo_settings_schema_catalog.dart';
import 'ptilo_settings_schema_model.dart';
import 'ptilo_settings_sections.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_workspace_controller.dart';

/// 视觉、交互与阅读类 9 个设置详情面板（全部真实持久化至 `PtiloSettingsStore` → Kotlin 后端）：
/// `cards` / `theme` / `appearance` / `navigation` / `pulseHub` / `reader` / `browse` / `quickReview` / `stackReview`。
class PtiloVisualSettingsDetailPane extends StatelessWidget {
  const PtiloVisualSettingsDetailPane({
    super.key,
    required this.section,
    required this.controller,
    required this.settingsStore,
    required this.sidebarStyle,
    required this.sidebarExpanded,
    required this.onSelectSidebarStyle,
    required this.onToggleSidebarExpanded,
    this.onBack,
  });

  final PtiloSettingSection section;
  final PtiloWorkspaceController controller;
  final PtiloSettingsStore settingsStore;
  final PtiloSidebarStyle sidebarStyle;
  final bool sidebarExpanded;
  final ValueChanged<PtiloSidebarStyle> onSelectSidebarStyle;
  final VoidCallback onToggleSidebarExpanded;
  final VoidCallback? onBack;

  @override
  Widget build(BuildContext context) {
    final children = switch (section) {
      PtiloSettingSection.cards => _buildCardsPane(context),
      PtiloSettingSection.theme => _buildThemePane(context),
      PtiloSettingSection.appearance => _buildAppearancePane(context),
      PtiloSettingSection.navigation => _buildNavigationPane(context),
      PtiloSettingSection.pulseHub => _buildPulseHubPane(context),
      PtiloSettingSection.reader => _buildReaderPane(context),
      PtiloSettingSection.browse => _buildBrowsePane(context),
      PtiloSettingSection.quickReview => _buildQuickReviewPane(context),
      PtiloSettingSection.stackReview => _buildStackReviewPane(context),
      _ => const <Widget>[],
    };

    return ListView(
      key: ValueKey('settings_pane_${section.name}'),
      padding: const EdgeInsets.fromLTRB(22, 20, 22, 110),
      children: [
        PtiloSettingsPaneHeader(section: section, onBack: onBack),
        for (final w in children) ...[w, const SizedBox(height: 14)],
        PtiloSchemaSettingsSection(
          title: '${section.title}完整高级字段',
          fields: ptiloSettingFieldsForSection(section.name),
          settingsStore: settingsStore,
        ),
      ],
    );
  }

  List<Widget> _buildCardsPane(BuildContext context) {
    final showTitle = settingsStore.boolValue('cards.cardShowTitle', true);
    final showAuthor = settingsStore.boolValue('cards.cardShowAuthor', true);
    final showQuickDl = settingsStore.boolValue(
      'cards.cardShowQuickDownload',
      true,
    );
    return [
      PtiloSettingsGroupCard(
        title: '流式布局与卡片比例',
        subtitle: '立即生效并同步持久化至 Kotlin PtiloSettings',
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final mode in PtiloFeedLayoutMode.values)
                  ChoiceChip(
                    label: Text(mode.label),
                    selected: controller.layoutMode == mode,
                    onSelected: (_) {
                      controller.setLayoutMode(mode);
                      settingsStore.setValue('cards.feedLayoutMode', mode.name);
                    },
                  ),
              ],
            ),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final aspect in PtiloCardAspectMode.values)
                  ChoiceChip(
                    label: Text(aspect.label),
                    selected: controller.cardAspectMode == aspect,
                    onSelected: (_) {
                      controller.setCardAspectMode(aspect);
                      settingsStore.setValue(
                        'cards.cardAspectMode',
                        aspect.name,
                      );
                    },
                  ),
              ],
            ),
            const SizedBox(height: 10),
            Row(
              children: [
                const Text('瀑布流列密度偏移'),
                Expanded(
                  child: Slider(
                    value: controller.densityOffset.toDouble(),
                    min: -1,
                    max: 2,
                    divisions: 3,
                    label: '${controller.densityOffset}',
                    onChanged: (v) {
                      final off = v.round();
                      controller.setDensityOffset(off);
                      settingsStore.setValue('cards.densityOffset', off);
                    },
                  ),
                ),
                Text('${controller.densityOffset}'),
              ],
            ),
          ],
        ),
      ),
      PtiloSettingsGroupCard(
        title: '卡片信息叠层与多图轮播',
        subtitle: '对齐原版 PtiloCardsSettingsPane（叠层 / 下方栏 / 纯图）',
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final style in PtiloCardInfoStyle.values)
                  ChoiceChip(
                    label: Text(style.label),
                    selected: controller.cardInfoStyle == style,
                    onSelected: (_) {
                      controller.setCardInfoStyle(style);
                      settingsStore.setValue('cards.cardInfoStyle', style.name);
                    },
                  ),
              ],
            ),
            const SizedBox(height: 8),
            VenireSettingsToggleList(
              toggles: [
                VenireSettingToggle(
                  title: '瀑布流多图轮播（Espresso Carousel）',
                  value: controller.masonryMultiImageCarousel,
                  onChanged: (v) {
                    controller.setMasonryMultiImageCarousel(v);
                    settingsStore.setValue('cards.multiImageCarousel', v);
                  },
                ),
                VenireSettingToggle(
                  title: '显示作品标题',
                  value: showTitle,
                  onChanged: (v) =>
                      settingsStore.setValue('cards.cardShowTitle', v),
                ),
                VenireSettingToggle(
                  title: '显示画师名称',
                  value: showAuthor,
                  onChanged: (v) =>
                      settingsStore.setValue('cards.cardShowAuthor', v),
                ),
                VenireSettingToggle(
                  title: '卡片右上角快捷下载按钮',
                  value: showQuickDl,
                  onChanged: (v) =>
                      settingsStore.setValue('cards.cardShowQuickDownload', v),
                ),
              ],
            ),
          ],
        ),
      ),
    ];
  }

  List<Widget> _buildThemePane(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final shell = VenireShellScope.maybeOf(context);
    final isDark =
        shell?.isDarkMode ?? (Theme.of(context).brightness == Brightness.dark);
    final amoled = settingsStore.boolValue('appearance.blackTheme', false);
    final contrast = settingsStore.stringValue(
      'appearance.themeContrastLevel',
      'standard',
    );

    return [
      PtiloSettingsGroupCard(
        title: '实时主题色阶预览',
        subtitle: 'Primary / Secondary / Tertiary 语义色块实时联动',
        child: Row(
          children: [
            Expanded(
              child: _ThemeSwatchBox(
                'Primary',
                scheme.primaryContainer,
                scheme.onPrimaryContainer,
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _ThemeSwatchBox(
                'Secondary',
                scheme.secondaryContainer,
                scheme.onSecondaryContainer,
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _ThemeSwatchBox(
                'Tertiary',
                scheme.tertiaryContainer,
                scheme.onTertiaryContainer,
              ),
            ),
          ],
        ),
      ),
      PtiloSettingsGroupCard(
        title: '明暗模式与主题色板预设',
        subtitle: '系统配色应用到整个 Venire；不支持取色时使用苔青绿',
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            VenireSettingsToggleList(
              toggles: [
                VenireSettingToggle(
                  key: const ValueKey('ptilo_settings_dark_mode'),
                  title: '深色模式',
                  description: isDark ? '当前：深色' : '当前：浅色',
                  value: isDark,
                  onChanged: (v) {
                    if (shell != null && shell.isDarkMode != v) {
                      shell.toggleThemeMode();
                    }
                    settingsStore.setValue('ui.theme', v ? 'dark' : 'light');
                  },
                ),
                VenireSettingToggle(
                  title: 'AMOLED 纯黑背景',
                  description: '深色模式下启用纯黑底层表面',
                  value: amoled,
                  onChanged: (v) =>
                      settingsStore.setValue('appearance.blackTheme', v),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final preset in VenirePalettePreset.values)
                  ChoiceChip(
                    key: ValueKey('ptilo_settings_preset_${preset.name}'),
                    label: Text(preset.label),
                    selected:
                        (shell?.preset ?? VenirePalettePreset.values.first) ==
                        preset,
                    onSelected: (_) {
                      shell?.setPreset(preset);
                      if (preset != VenirePalettePreset.system) {
                        settingsStore.setValue(
                          'appearance.activeThemePresetId',
                          preset.name,
                        );
                      }
                    },
                  ),
              ],
            ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              children: [
                for (final lvl in const [
                  ('standard', '标准对比度'),
                  ('medium', '中等对比度'),
                  ('high', '高对比度'),
                ])
                  ChoiceChip(
                    label: Text(lvl.$2),
                    selected: contrast == lvl.$1,
                    onSelected: (_) => settingsStore.setValue(
                      'appearance.themeContrastLevel',
                      lvl.$1,
                    ),
                  ),
              ],
            ),
          ],
        ),
      ),
    ];
  }

  List<Widget> _buildAppearancePane(BuildContext context) {
    final lang = settingsStore.stringValue('ui.language', 'zh');
    final detailMode = settingsStore.stringValue(
      'appearance.detailPresentation',
      'floating_center',
    );
    final shapeMorph = settingsStore.boolValue(
      'appearance.shapeMorphEnabled',
      true,
    );
    final reducedMotion = settingsStore.boolValue(
      'appearance.reducedMotion',
      false,
    );

    return [
      PtiloSettingsGroupCard(
        title: '界面语言（Language）',
        subtitle: '同步写入 Kotlin `ui.language`',
        child: Wrap(
          spacing: 8,
          children: [
            for (final item in const [
              ('zh', '简体中文'),
              ('en', 'English'),
              ('ja', '日本語'),
            ])
              ChoiceChip(
                label: Text(item.$2),
                selected: lang == item.$1,
                onSelected: (_) =>
                    settingsStore.setValue('ui.language', item.$1),
              ),
          ],
        ),
      ),
      PtiloSettingsGroupCard(
        title: '作品详情展开方式与 Expressive 动效',
        subtitle: '移动端默认悬浮居中，桌面支持停靠侧栏与 Bento 翼展',
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final item in const [
                  ('floating_center', '悬浮居中'),
                  ('docked_right', '右侧停靠'),
                  ('docked_left', '左侧停靠'),
                  ('dome_expand', '圆顶展开'),
                ])
                  ChoiceChip(
                    label: Text(item.$2),
                    selected: detailMode == item.$1,
                    onSelected: (_) => settingsStore.setValue(
                      'appearance.detailPresentation',
                      item.$1,
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 8),
            VenireSettingsToggleList(
              toggles: [
                VenireSettingToggle(
                  title: 'MD3E 形状形变动效',
                  value: shapeMorph,
                  onChanged: (v) =>
                      settingsStore.setValue('appearance.shapeMorphEnabled', v),
                ),
                VenireSettingToggle(
                  title: '减弱动态效果（Reduced Motion）',
                  value: reducedMotion,
                  onChanged: (v) =>
                      settingsStore.setValue('appearance.reducedMotion', v),
                ),
              ],
            ),
          ],
        ),
      ),
      PtiloSettingsGroupCard(
        title: '作品评论弹幕数据源与垃圾过滤',
        subtitle: '控制详情页滚动弹幕来源与 Shaft 垃圾评论拦截',
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('启用 Shaft 垃圾评论与非文字评论过滤'),
              value: controller.danmakuSpamFilterEnabled,
              onChanged: (v) {
                controller.toggleDanmakuSpamFilter(v);
                settingsStore.setValue('danmaku.spamFilterEnabled', v);
              },
            ),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                for (final src in DanmakuSource.values)
                  FilterChip(
                    label: Text(src.label),
                    selected: controller.danmakuSources.contains(src),
                    onSelected: (v) {
                      controller.toggleDanmakuSource(src, v);
                      settingsStore.setValue('danmaku.source.${src.name}', v);
                    },
                  ),
              ],
            ),
          ],
        ),
      ),
    ];
  }

  List<Widget> _buildNavigationPane(BuildContext context) {
    final searchInBubble = settingsStore.boolValue(
      'navigation.searchInBubble',
      false,
    );
    final quickReviewInBubble = settingsStore.boolValue(
      'navigation.quickReviewInBubble',
      true,
    );
    final predictiveBack = settingsStore.boolValue(
      'navigation.predictiveBackEnabled',
      true,
    );
    return [
      PtiloSettingsGroupCard(
        title: '桌面/平板三形态侧栏（ADR-0009）',
        subtitle: 'Fushi 分组侧栏 / 双悬浮岛 / 经典左侧轨实时切换',
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final style in PtiloSidebarStyle.values)
                  ChoiceChip(
                    label: Text(style.label),
                    selected: style == sidebarStyle,
                    onSelected: (_) {
                      onSelectSidebarStyle(style);
                      settingsStore.setValue(
                        'navigation.dockStyle',
                        style.name,
                      );
                    },
                  ),
              ],
            ),
            const SizedBox(height: 10),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              value: sidebarExpanded,
              onChanged: (_) {
                onToggleSidebarExpanded();
                settingsStore.setValue(
                  'navigation.sidebarExpanded',
                  !sidebarExpanded,
                );
              },
              title: const Text('展开桌面侧栏文字标签'),
              subtitle: Text(sidebarExpanded ? '显示分组标签与文字标题' : '紧凑图标模式'),
            ),
          ],
        ),
      ),
      PtiloSettingsGroupCard(
        title: '第三种气泡（特殊界面）与返回手势',
        subtitle: '控制搜索、快速回顾等特殊面板以单实例悬浮气泡打开',
        child: VenireSettingsToggleList(
          toggles: [
            VenireSettingToggle(
              title: '快速回顾默认在悬浮气泡中打开',
              value: quickReviewInBubble,
              onChanged: (v) =>
                  settingsStore.setValue('navigation.quickReviewInBubble', v),
            ),
            VenireSettingToggle(
              title: '搜索面板允许以气泡工作区打开',
              value: searchInBubble,
              onChanged: (v) =>
                  settingsStore.setValue('navigation.searchInBubble', v),
            ),
            VenireSettingToggle(
              title: '启用预测性返回手势（Predictive Back）',
              value: predictiveBack,
              onChanged: (v) =>
                  settingsStore.setValue('navigation.predictiveBackEnabled', v),
            ),
          ],
        ),
      ),
    ];
  }

  List<Widget> _buildPulseHubPane(BuildContext context) {
    final enabled = settingsStore.boolValue('navigation.pulseHubEnabled', true);
    final autoCarousel = settingsStore.boolValue(
      'navigation.pulseHubAutoCarousel',
      true,
    );
    final interval = settingsStore.intValue(
      'navigation.pulseHubCarouselIntervalSeconds',
      6,
    );
    return [
      PtiloSettingsGroupCard(
        title: '通知与脉搏中枢配置',
        subtitle: '桌面侧栏中部通知、移动端顶栏微胶囊与自动轮播节奏',
        child: Column(
          children: [
            VenireSettingsToggleList(
              toggles: [
                VenireSettingToggle(
                  title: '启用脉搏中枢（Pulse Hub）',
                  value: enabled,
                  onChanged: (v) =>
                      settingsStore.setValue('navigation.pulseHubEnabled', v),
                ),
                VenireSettingToggle(
                  title: '自动轮播通知与快捷组件',
                  value: autoCarousel,
                  onChanged: (v) => settingsStore.setValue(
                    'navigation.pulseHubAutoCarousel',
                    v,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                const Text('轮播间隔'),
                Expanded(
                  child: Slider(
                    value: interval.toDouble().clamp(3, 20),
                    min: 3,
                    max: 20,
                    divisions: 17,
                    label: '${interval}s',
                    onChanged: (v) => settingsStore.setValue(
                      'navigation.pulseHubCarouselIntervalSeconds',
                      v.round(),
                    ),
                  ),
                ),
                Text('${interval}s'),
              ],
            ),
          ],
        ),
      ),
    ];
  }

  List<Widget> _buildReaderPane(BuildContext context) {
    return [
      VenireImageReaderSettingsHost(
        fallback: (_) => _buildStandaloneImageReaderFallback(),
      ),
      VenireNovelReaderSettingsHost(
        fallback: (_) => _buildStandaloneNovelReaderFallback(),
      ),
    ];
  }

  Widget _buildStandaloneImageReaderFallback() {
    final readerMode = settingsStore.stringValue('reader.mode', 'paged');
    final rtl = settingsStore.boolValue('reader.rightToLeft', false);
    return PtiloSettingsGroupCard(
      title: '多图与漫画阅读器引擎（独立回退）',
      subtitle: '当前未装配 Rossi 模块时使用 Ptilo 本地回退配置',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Wrap(
            spacing: 8,
            children: [
              for (final m in const [
                ('paged', '分页浏览'),
                ('adaptive', '自适应长条'),
                ('v3_shaft', 'V3 阅读器'),
              ])
                ChoiceChip(
                  label: Text(m.$2),
                  selected: readerMode == m.$1,
                  onSelected: (_) =>
                      settingsStore.setValue('reader.mode', m.$1),
                ),
            ],
          ),
          const SizedBox(height: 8),
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            title: const Text('右开漫画阅读方向（RTL）'),
            value: rtl,
            onChanged: (v) => settingsStore.setValue('reader.rightToLeft', v),
          ),
        ],
      ),
    );
  }

  Widget _buildStandaloneNovelReaderFallback() {
    final novelFont = settingsStore.intValue('novelReader.fontSizeSp', 17);
    final autoRestore = settingsStore.boolValue(
      'novelReader.autoRestoreProgress',
      true,
    );
    return PtiloSettingsGroupCard(
      title: '小说阅读器排版（独立回退）',
      subtitle: '当前未装配 Fushi 模块时使用 Ptilo 本地回退配置',
      child: Column(
        children: [
          Row(
            children: [
              const Text('正文字号'),
              Expanded(
                child: Slider(
                  value: novelFont.toDouble().clamp(13, 28),
                  min: 13,
                  max: 28,
                  divisions: 15,
                  label: '${novelFont}sp',
                  onChanged: (v) => settingsStore.setValue(
                    'novelReader.fontSizeSp',
                    v.round(),
                  ),
                ),
              ),
              Text('${novelFont}sp'),
            ],
          ),
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            title: const Text('每次静默自动恢复上次阅读进度'),
            value: autoRestore,
            onChanged: (v) =>
                settingsStore.setValue('novelReader.autoRestoreProgress', v),
          ),
        ],
      ),
    );
  }

  List<Widget> _buildBrowsePane(BuildContext context) {
    final recordHistory = settingsStore.boolValue(
      'browsing.recordHistory',
      true,
    );
    final privateBookmark = settingsStore.boolValue(
      'bookmark.privateByDefault',
      false,
    );
    final filterRankBookmarked = settingsStore.boolValue(
      'browsing.filterRankBookmarked',
      false,
    );
    final filterRecmdBookmarked = settingsStore.boolValue(
      'browsing.filterRecmdBookmarked',
      false,
    );
    final resumeFeed = settingsStore.boolValue(
      'browsing.rememberFeedProgress',
      true,
    );

    return [
      PtiloSettingsGroupCard(
        title: '足迹历史、收藏与已收藏过滤',
        subtitle: '对齐原版 PtiloBrowseSettingsPane 核心开关',
        child: VenireSettingsToggleList(
          toggles: [
            VenireSettingToggle(
              title: '记录浏览足迹历史',
              value: recordHistory,
              onChanged: (v) =>
                  settingsStore.setValue('browsing.recordHistory', v),
            ),
            VenireSettingToggle(
              title: '默认以私密方式收藏作品',
              value: privateBookmark,
              onChanged: (v) =>
                  settingsStore.setValue('bookmark.privateByDefault', v),
            ),
            VenireSettingToggle(
              title: '榜单中隐藏已收藏作品',
              value: filterRankBookmarked,
              onChanged: (v) =>
                  settingsStore.setValue('browsing.filterRankBookmarked', v),
            ),
            VenireSettingToggle(
              title: '推荐流中隐藏已收藏作品',
              value: filterRecmdBookmarked,
              onChanged: (v) =>
                  settingsStore.setValue('browsing.filterRecmdBookmarked', v),
            ),
            VenireSettingToggle(
              title: '记住瀑布流浏览进度与断点接力',
              value: resumeFeed,
              onChanged: (v) =>
                  settingsStore.setValue('browsing.rememberFeedProgress', v),
            ),
          ],
        ),
      ),
    ];
  }

  List<Widget> _buildQuickReviewPane(BuildContext context) {
    final batchSize = settingsStore.intValue('quickReview.batchSize', 20);
    final autoAdvance = settingsStore.boolValue(
      'ptiloExtensions.completeBatchAdvances',
      true,
    );
    return [
      PtiloSettingsGroupCard(
        title: '快速回顾批次与已读流控',
        subtitle: '同步控制快速回顾页批次大小与自动前进策略',
        child: Column(
          children: [
            Row(
              children: [
                const Text('每批作品数量'),
                Expanded(
                  child: Slider(
                    value: batchSize.toDouble().clamp(5, 60),
                    min: 5,
                    max: 60,
                    divisions: 11,
                    label: '$batchSize 张',
                    onChanged: (v) => settingsStore.setValue(
                      'quickReview.batchSize',
                      v.round(),
                    ),
                  ),
                ),
                Text('$batchSize 张'),
              ],
            ),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('完成当前批次后自动前进至下一批'),
              value: autoAdvance,
              onChanged: (v) => settingsStore.setValue(
                'ptiloExtensions.completeBatchAdvances',
                v,
              ),
            ),
          ],
        ),
      ),
    ];
  }

  List<Widget> _buildStackReviewPane(BuildContext context) {
    final enabled = settingsStore.boolValue(
      'ptiloExtensions.quickReviewUseStackMode',
      true,
    );
    final switchThreshold = settingsStore.doubleValue(
      'stackReview.switchThresholdFraction',
      0.22,
    );
    final expandThreshold = settingsStore.doubleValue(
      'stackReview.expandThresholdFraction',
      0.38,
    );
    return [
      PtiloSettingsGroupCard(
        title: '卡片栈空间回顾引擎（StackReviewEngine）',
        subtitle: '临界阻尼弹簧（dampingRatio ≥ 1.0）与双阈值展开调节',
        child: Column(
          children: [
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('启用卡片栈空间回顾模式'),
              value: enabled,
              onChanged: (v) => settingsStore.setValue(
                'ptiloExtensions.quickReviewUseStackMode',
                v,
              ),
            ),
            Row(
              children: [
                const Text('切卡阈值'),
                Expanded(
                  child: Slider(
                    value: switchThreshold.clamp(0.10, 0.45),
                    min: 0.10,
                    max: 0.45,
                    divisions: 7,
                    label: '${(switchThreshold * 100).round()}%',
                    onChanged: (v) => settingsStore.setValue(
                      'stackReview.switchThresholdFraction',
                      v,
                    ),
                  ),
                ),
                Text('${(switchThreshold * 100).round()}%'),
              ],
            ),
            Row(
              children: [
                const Text('展开栈阈值'),
                Expanded(
                  child: Slider(
                    value: expandThreshold.clamp(0.25, 0.60),
                    min: 0.25,
                    max: 0.60,
                    divisions: 7,
                    label: '${(expandThreshold * 100).round()}%',
                    onChanged: (v) => settingsStore.setValue(
                      'stackReview.expandThresholdFraction',
                      v,
                    ),
                  ),
                ),
                Text('${(expandThreshold * 100).round()}%'),
              ],
            ),
          ],
        ),
      ),
    ];
  }
}

class _ThemeSwatchBox extends StatelessWidget {
  const _ThemeSwatchBox(this.label, this.bg, this.fg);

  final String label;
  final Color bg;
  final Color fg;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 54,
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(14),
      ),
      alignment: Alignment.center,
      child: Text(
        label,
        style: Theme.of(context).textTheme.labelMedium
            ?.copyWith(color: fg, fontWeight: FontWeight.w700),
      ),
    );
  }
}
