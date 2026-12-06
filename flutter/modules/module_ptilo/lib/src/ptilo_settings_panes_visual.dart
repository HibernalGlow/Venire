import 'package:flutter/material.dart';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'package:venire_bento_detail/venire_bento_detail.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

import 'ptilo_extra_dialogs.dart';
import 'ptilo_extra_pages_and_panes.dart';
import 'ptilo_masonry_grid.dart';
import 'ptilo_navigation_shell.dart';
import 'ptilo_settings_schema_catalog.dart';
import 'ptilo_settings_schema_model.dart';
import 'ptilo_settings_sections.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_workspace_controller.dart';

part 'ptilo_settings_panes_visual_reading.dart';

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
          title: t.ptilo.section_title_full_advanced_fields(ph1: section.title),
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
      Align(
        alignment: Alignment.centerRight,
        child: FilledButton.tonalIcon(
          key: const ValueKey('settings_open_card_customize_dialog'),
          onPressed: () => showPtiloCardCustomizeDialog(
            context,
            controller,
            settingsStore,
          ),
          icon: const Icon(Icons.tune_rounded, size: 16),
          label: const Text('打开卡片预览弹窗'),
        ),
      ),
      PtiloSettingsGroupCard(
        title: t.ptilo.flow_layout_card_ratio,
        subtitle: t
            .ptilo
            .takes_effect_immediately_and_persists_to_kotlin_ptilosettings_in_sync,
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
                Text(t.ptilo.waterfall_column_density_offset),
                Expanded(
                  child: M3ESlider(
                    value: controller.densityOffset.toDouble(),
                    min: -1,
                    max: 2,
                    divisions: 3,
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
        title: t.ptilo.card_info_overlay_multi_image_carousel,
        subtitle: t
            .ptilo
            .aligned_with_original_ptilocardssettingspane_overlay_bottom_bar_pure_image,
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
                  title:
                      t.ptilo.waterfall_multi_image_carousel_espresso_carousel,
                  value: controller.masonryMultiImageCarousel,
                  onChanged: (v) {
                    controller.setMasonryMultiImageCarousel(v);
                    settingsStore.setValue('cards.multiImageCarousel', v);
                  },
                ),
                VenireSettingToggle(
                  title: t.ptilo.show_artwork_title,
                  value: showTitle,
                  onChanged: (v) =>
                      settingsStore.setValue('cards.cardShowTitle', v),
                ),
                VenireSettingToggle(
                  title: t.ptilo.show_artist_name,
                  value: showAuthor,
                  onChanged: (v) =>
                      settingsStore.setValue('cards.cardShowAuthor', v),
                ),
                VenireSettingToggle(
                  title: t.ptilo.quick_download_button_at_the_card_s_top_right,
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
        title: t.ptilo.real_time_theme_scale_preview,
        subtitle:
            t.ptilo.primary_secondary_tertiary_semantic_swatches_update_live,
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
        title: t.ptilo.light_dark_mode_theme_palette_presets,
        subtitle: t
            .ptilo
            .system_colors_apply_across_venire_moss_green_is_used_when_color_extraction_is_unsupported,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            VenireSettingsToggleList(
              toggles: [
                VenireSettingToggle(
                  key: const ValueKey('ptilo_settings_dark_mode'),
                  title: t.ptilo.dark_mode,
                  description: isDark
                      ? t.ptilo.current_dark
                      : t.ptilo.current_light,
                  value: isDark,
                  onChanged: (v) {
                    if (shell != null && shell.isDarkMode != v) {
                      shell.toggleThemeMode();
                    }
                    settingsStore.setValue('ui.theme', v ? 'dark' : 'light');
                  },
                ),
                VenireSettingToggle(
                  title: t.ptilo.amoled_pure_black_background,
                  description:
                      t.ptilo.enable_pure_black_base_surfaces_in_dark_mode,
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
                for (final lvl in [
                  ('standard', t.ptilo.standard_contrast),
                  ('medium', t.ptilo.medium_contrast),
                  ('high', t.ptilo.high_contrast),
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
    final hideDetailTopClose = settingsStore.boolValue(
      'appearance.detailHideTopCloseButton',
      false,
    );

    return [
      PtiloSettingsGroupCard(
        title: t.ptilo.interface_language_language,
        subtitle: t.ptilo.writes_to_kotlin_ui_language_in_sync,
        child: Wrap(
          spacing: 8,
          children: [
            for (final item in [
              ('zh', t.ptilo.simplified_chinese),
              ('en', 'English'),
              ('ja', t.ptilo.japanese),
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
        title: t.ptilo.artwork_detail_expansion_expressive_motion,
        subtitle: t
            .ptilo
            .floating_center_by_default_on_mobile_desktop_supports_docked_sidebar_and_bento_wingspan,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final item in [
                  ('floating_center', t.ptilo.floating_center),
                  ('docked_right', t.ptilo.dock_right),
                  ('docked_left', t.ptilo.dock_left),
                  ('dome_expand', t.ptilo.dome_expand),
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
                  title: t.ptilo.md3e_shape_morphing_motion,
                  value: shapeMorph,
                  onChanged: (v) =>
                      settingsStore.setValue('appearance.shapeMorphEnabled', v),
                ),
                VenireSettingToggle(
                  title: t.ptilo.reduce_motion_reduced_motion,
                  value: reducedMotion,
                  onChanged: (v) =>
                      settingsStore.setValue('appearance.reducedMotion', v),
                ),
                VenireSettingToggle(
                  key: const ValueKey('settings_detail_hide_top_close_btn'),
                  title: '隐藏详情页顶部关闭按钮',
                  description: '隐藏后可通过系统返回或详情右上角「更多 → 关闭作品详情」退出',
                  value: hideDetailTopClose,
                  onChanged: (v) => settingsStore.setValue(
                    'appearance.detailHideTopCloseButton',
                    v,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                FilledButton.tonalIcon(
                  key: const ValueKey('settings_open_thumbnail_customize'),
                  onPressed: () => showPtiloThumbnailBarCustomizeDialog(
                    context,
                    settingsStore,
                  ),
                  icon: const Icon(Icons.view_carousel_rounded, size: 16),
                  label: const Text('缩略图底栏定制'),
                ),
                FilledButton.tonalIcon(
                  key: const ValueKey('settings_open_danmaku_sheet'),
                  onPressed: () =>
                      showPtiloDanmakuControlSheet(context, controller),
                  icon: const Icon(Icons.subtitles_rounded, size: 16),
                  label: const Text('弹幕控制抽屉'),
                ),
              ],
            ),
          ],
        ),
      ),
      PtiloSettingsGroupCard(
        title: t.ptilo.artwork_comment_danmaku_sources_spam_filter,
        subtitle: t
            .ptilo
            .control_detail_page_scrolling_danmaku_sources_and_shaft_spam_interception,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            VenireSwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(
                t.ptilo.enable_shaft_spam_non_text_comment_filter,
              ),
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
    final floatingStageStyle = settingsStore.stringValue(
      'navigation.floatingStageStyle',
      'floating',
    );
    return [
      PtiloSettingsGroupCard(
        title: t.ptilo.desktop_tablet_three_form_sidebar_adr_0009,
        subtitle: t
            .ptilo
            .fushi_grouped_sidebar_dual_floating_islands_classic_left_rail_switchable_live,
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
            VenireSwitchListTile(
              contentPadding: EdgeInsets.zero,
              value: sidebarExpanded,
              onChanged: (_) {
                onToggleSidebarExpanded();
                settingsStore.setValue(
                  'navigation.sidebarExpanded',
                  !sidebarExpanded,
                );
              },
              title: Text(t.ptilo.expand_desktop_sidebar_text_labels),
              subtitle: Text(
                sidebarExpanded
                    ? t.ptilo.show_group_labels_and_text_titles
                    : t.ptilo.compact_icon_mode,
              ),
            ),
            const SizedBox(height: 8),
            FilledButton.tonalIcon(
              key: const ValueKey('settings_open_dock_customize'),
              onPressed: () => showPtiloDockCustomizeDialog(
                context,
                currentStyle: sidebarStyle,
                expanded: sidebarExpanded,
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
              label: const Text('打开 Dock 定制弹窗'),
            ),
          ],
        ),
      ),
      PtiloSettingsGroupCard(
        title: t.ptilo.third_bubble_special_surface_back_gesture,
        subtitle: t
            .ptilo
            .control_search_quick_review_and_other_special_panels_opening_as_single_instance_floating_bubbles,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final item in const [
                  ('floating', '悬浮卡片舞台 (Floating)'),
                  ('fused', '无缝融合舞台 (Fused)'),
                ])
                  ChoiceChip(
                    key: ValueKey('settings_floating_stage_${item.$1}'),
                    label: Text(item.$2),
                    selected: floatingStageStyle == item.$1,
                    onSelected: (_) => settingsStore.setValue(
                      'navigation.floatingStageStyle',
                      item.$1,
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 8),
            VenireSettingsToggleList(
              toggles: [
                VenireSettingToggle(
                  title:
                      t.ptilo.quick_review_opens_in_a_floating_bubble_by_default,
                  value: quickReviewInBubble,
                  onChanged: (v) => settingsStore.setValue(
                    'navigation.quickReviewInBubble',
                    v,
                  ),
                ),
                VenireSettingToggle(
                  title: t
                      .ptilo
                      .allow_the_search_panel_to_open_as_a_bubble_workspace,
                  value: searchInBubble,
                  onChanged: (v) =>
                      settingsStore.setValue('navigation.searchInBubble', v),
                ),
                VenireSettingToggle(
                  title:
                      t.ptilo.enable_predictive_back_gesture_predictive_back,
                  value: predictiveBack,
                  onChanged: (v) => settingsStore.setValue(
                    'navigation.predictiveBackEnabled',
                    v,
                  ),
                ),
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
