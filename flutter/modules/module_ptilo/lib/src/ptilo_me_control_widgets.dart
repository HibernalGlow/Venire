import 'package:flutter/material.dart' hide WidgetSpan;

import 'package:module_ptilo/i18n/strings.g.dart';

import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_network_direct/venire_network_direct.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';
import 'package:venire_widget_board/venire_widget_board.dart';

import 'ptilo_masonry_grid.dart';
import 'ptilo_me_content_widgets.dart';
import 'ptilo_navigation_shell.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_workspace_controller.dart';

/// 3. 插画卡片小组件（`me_card_style`，2×1 默认，就地切换卡片比例与信息风格）。
class MeCardStyleWidget extends StatelessWidget {
  const MeCardStyleWidget({
    super.key,
    required this.scope,
    required this.controller,
    required this.settingsStore,
    required this.onOpenCardSettings,
    this.editControls,
  });

  final VenireWidgetScope scope;
  final PtiloWorkspaceController controller;
  final PtiloSettingsStore settingsStore;
  final VoidCallback onOpenCardSettings;
  final Widget? editControls;

  @override
  Widget build(BuildContext context) {
    final currentAspect = controller.cardAspectMode;
    final currentInfo = controller.cardInfoStyle;

    return PtiloMeWidgetCardShell(
      scope: scope,
      icon: Icons.grid_view_rounded,
      title: t.ptilo.illustration_card,
      subtitle: scope.isCompact
          ? null
          : '${currentAspect.label} · ${currentInfo.label}',
      badgeText: scope.isWide ? currentInfo.label : null,
      accentRole: WidgetAccentRole.secondary,
      iconShape: M3EShapeKind.clover4Leaf,
      onCardTap: scope.isCompact ? onOpenCardSettings : null,
      onOpenFullView: scope.isCompact ? null : onOpenCardSettings,
      editControls: editControls,
      child: Column(
        mainAxisAlignment: MainAxisAlignment.end,
        children: [
          Row(
            children: [
              for (final mode in PtiloCardAspectMode.values) ...[
                Expanded(
                  child: MeSelectablePill(
                    text: switch (mode) {
                      PtiloCardAspectMode.masonry => '瀑布流',
                      PtiloCardAspectMode.square => '1:1',
                      PtiloCardAspectMode.portrait => '3:4',
                      PtiloCardAspectMode.landscape => '4:3',
                    },
                    selected: currentAspect == mode,
                    onTap: () {
                      controller.setCardAspectMode(mode);
                      settingsStore.setValue('cards.cardAspectMode', mode.name);
                    },
                  ),
                ),
                if (mode != PtiloCardAspectMode.values.last)
                  const SizedBox(width: 5),
              ],
            ],
          ),
          if (scope.isMedium || scope.isExpanded) ...[
            const SizedBox(height: 8),
            Row(
              children: [
                for (final style in PtiloCardInfoStyle.values) ...[
                  Expanded(
                    child: MeSelectablePill(
                      text: style.label,
                      selected: currentInfo == style,
                      onTap: () {
                        controller.setCardInfoStyle(style);
                        settingsStore.setValue(
                          'cards.cardInfoStyle',
                          style.name,
                        );
                      },
                    ),
                  ),
                  if (style != PtiloCardInfoStyle.values.last)
                    const SizedBox(width: 5),
                ],
              ],
            ),
          ],
        ],
      ),
    );
  }
}

/// 4. 外观与主题小组件（`me_appearance`，2×2 默认，就地切明暗与 6 套色板预设）。
class MeAppearanceWidget extends StatelessWidget {
  const MeAppearanceWidget({
    super.key,
    required this.scope,
    required this.settingsStore,
    required this.onOpenThemeSettings,
    this.editControls,
  });

  final VenireWidgetScope scope;
  final PtiloSettingsStore settingsStore;
  final VoidCallback onOpenThemeSettings;
  final Widget? editControls;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final shell = VenireShellScope.maybeOf(context);
    final isDark =
        shell?.isDarkMode ?? (Theme.of(context).brightness == Brightness.dark);
    final activePreset = shell?.preset ?? VenirePalettePreset.values.first;
    final amoled = settingsStore.boolValue('appearance.blackTheme', false);
    final shapeMorph = settingsStore.boolValue(
      'appearance.shapeMorphEnabled',
      true,
    );

    final themePref = settingsStore.stringValue('ui.theme', 'system');
    const presetDots = <Color>[
      Color(0xFF7B61FF),
      Color(0xFFEC7FA9),
      Color(0xFF4F7A5A),
      Color(0xFF2B7CE9),
      Color(0xFFD9822B),
      Color(0xFF6B72E0),
    ];
    return PtiloMeWidgetCardShell(
      scope: scope,
      icon: Icons.palette_rounded,
      title: t.ptilo.appearance_theme,
      subtitle: scope.isCompact
          ? null
          : '${themePref == 'system' ? '跟随系统' : (isDark ? '深色' : t.ptilo.light)} · ${activePreset.label}',
      accentRole: WidgetAccentRole.primary,
      iconShape: M3EShapeKind.cookie9Sided,
      onCardTap: scope.isCompact ? onOpenThemeSettings : null,
      onOpenFullView: scope.isCompact ? null : onOpenThemeSettings,
      editControls: editControls,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            children: [
              Expanded(
                child: MeSelectablePill(
                  text: '自动',
                  selected: themePref == 'system',
                  onTap: () => settingsStore.setValue('ui.theme', 'system'),
                ),
              ),
              const SizedBox(width: 5),
              Expanded(
                child: MeSelectablePill(
                  text: '浅色',
                  selected: themePref == 'light',
                  onTap: () {
                    if (isDark) shell?.toggleThemeMode();
                    settingsStore.setValue('ui.theme', 'light');
                  },
                ),
              ),
              const SizedBox(width: 5),
              Expanded(
                child: MeSelectablePill(
                  text: t.ptilo.dark,
                  selected: themePref == 'dark',
                  onTap: () {
                    if (!isDark) shell?.toggleThemeMode();
                    settingsStore.setValue('ui.theme', 'dark');
                  },
                ),
              ),
            ],
          ),
          if (!scope.isCompact) ...[
            const SizedBox(height: 6),
            Expanded(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  for (var row = 0; row < 2; row++) ...[
                    if (row > 0) const SizedBox(height: 5),
                    Row(
                      children: [
                        for (
                          var col = 0;
                          col < 3 &&
                              row * 3 + col < VenirePalettePreset.values.length;
                          col++
                        ) ...[
                          if (col > 0) const SizedBox(width: 5),
                          Expanded(
                            child: Builder(
                              builder: (context) {
                                final idx = row * 3 + col;
                                final preset = VenirePalettePreset.values[idx];
                                return MeSelectablePill(
                                  text: preset.label,
                                  leadingDotColor:
                                      presetDots[idx % presetDots.length],
                                  selected: activePreset == preset,
                                  onTap: () {
                                    shell?.setPreset(preset);
                                    settingsStore.setValue(
                                      'appearance.activeThemePresetId',
                                      preset.name,
                                    );
                                  },
                                );
                              },
                            ),
                          ),
                        ],
                      ],
                    ),
                  ],
                ],
              ),
            ),
          ],
          if (scope.isMedium || scope.isExpanded) ...[
            const SizedBox(height: 6),
            Row(
              children: [
                Expanded(
                  child: MeMiniToggle(
                    label: t.ptilo.amoled_pure_black,
                    checked: amoled,
                    onToggle: (v) =>
                        settingsStore.setValue('appearance.blackTheme', v),
                  ),
                ),
                const SizedBox(width: 6),
                Expanded(
                  child: MeMiniToggle(
                    label: t.ptilo.m3e_morph,
                    checked: shapeMorph,
                    onToggle: (v) => settingsStore.setValue(
                      'appearance.shapeMorphEnabled',
                      v,
                    ),
                  ),
                ),
              ],
            ),
          ] else
            Align(
              alignment: Alignment.centerRight,
              child: Text(
                t.ptilo.follow_system_colors_in_theme_settings,
                style: Theme.of(context).textTheme.labelSmall
                    ?.copyWith(color: scheme.onSurfaceVariant),
              ),
            ),
        ],
      ),
    );
  }
}

/// 5. Dock 与导航小组件（`me_dock_nav`，2×1 默认，就地切三形态侧栏）。
class MeDockNavWidget extends StatelessWidget {
  const MeDockNavWidget({
    super.key,
    required this.scope,
    required this.sidebarStyle,
    required this.sidebarExpanded,
    required this.onSelectSidebarStyle,
    required this.onToggleSidebarExpanded,
    required this.settingsStore,
    required this.onOpenNavSettings,
    this.editControls,
  });

  final VenireWidgetScope scope;
  final PtiloSidebarStyle sidebarStyle;
  final bool sidebarExpanded;
  final ValueChanged<PtiloSidebarStyle> onSelectSidebarStyle;
  final VoidCallback onToggleSidebarExpanded;
  final PtiloSettingsStore settingsStore;
  final VoidCallback onOpenNavSettings;
  final Widget? editControls;

  @override
  Widget build(BuildContext context) {
    return PtiloMeWidgetCardShell(
      scope: scope,
      icon: Icons.view_sidebar_rounded,
      title: t.ptilo.dock_navigation,
      subtitle: scope.isCompact
          ? null
          : '${sidebarStyle.label} · ${sidebarExpanded ? '展开标签' : t.ptilo.compact_icons}',
      badgeText: scope.isWide ? (sidebarExpanded ? '始终显示' : '仅选中') : null,
      accentRole: WidgetAccentRole.tertiary,
      iconShape: M3EShapeKind.sunny,
      onCardTap: scope.isCompact ? onOpenNavSettings : null,
      onOpenFullView: scope.isCompact ? null : onOpenNavSettings,
      editControls: editControls,
      child: Column(
        mainAxisAlignment: MainAxisAlignment.end,
        children: [
          Row(
            children: [
              for (final style in PtiloSidebarStyle.values) ...[
                Expanded(
                  child: MeSelectablePill(
                    text: style.label,
                    selected: sidebarStyle == style,
                    onTap: () {
                      onSelectSidebarStyle(style);
                      settingsStore.setValue(
                        'navigation.dockStyle',
                        style.name,
                      );
                    },
                  ),
                ),
                if (style != PtiloSidebarStyle.values.last)
                  const SizedBox(width: 5),
              ],
            ],
          ),
          if (scope.isMedium || scope.isExpanded) ...[
            const SizedBox(height: 8),
            MeMiniToggle(
              label: t.ptilo.expand_desktop_sidebar_text_labels,
              checked: sidebarExpanded,
              onToggle: (_) {
                onToggleSidebarExpanded();
                settingsStore.setValue(
                  'navigation.sidebarExpanded',
                  !sidebarExpanded,
                );
              },
            ),
          ],
        ],
      ),
    );
  }
}

/// 6. 图床与系统小组件（`me_system_quick`，2×1 默认，就地切免代理直连通道）。
class MeSystemQuickWidget extends StatelessWidget {
  const MeSystemQuickWidget({
    super.key,
    required this.scope,
    required this.controller,
    required this.settingsStore,
    required this.onOpenNetworkSettings,
    this.editControls,
  });

  final VenireWidgetScope scope;
  final PtiloWorkspaceController controller;
  final PtiloSettingsStore settingsStore;
  final VoidCallback onOpenNetworkSettings;
  final Widget? editControls;

  @override
  Widget build(BuildContext context) {
    final currentMode = controller.directNetworkConfig.mode;
    return PtiloMeWidgetCardShell(
      scope: scope,
      icon: Icons.public_rounded,
      title: t.ptilo.image_host_system,
      subtitle: scope.isCompact ? null : currentMode.label,
      badgeText: scope.isWide ? (settingsStore.boolValue('network.direct_connect', false) ? '直连开' : '直连关') : null,
      accentRole: WidgetAccentRole.neutral,
      iconShape: M3EShapeKind.circle,
      onCardTap: scope.isCompact ? onOpenNetworkSettings : null,
      onOpenFullView: scope.isCompact ? null : onOpenNetworkSettings,
      editControls: editControls,
      child: Align(
        alignment: Alignment.bottomCenter,
        child: Row(
          children: [
            for (final mode in DirectTransportMode.values) ...[
              Expanded(
                child: MeSelectablePill(
                  text: mode.label.split(' ').first,
                  selected: currentMode == mode,
                  onTap: () {
                    controller.setDirectNetworkConfig(
                      DirectTransportConfig(
                        mode: mode,
                        dohPreset: controller.directNetworkConfig.dohPreset,
                      ),
                    );
                    settingsStore.setValue('network.direct_connect', true);
                  },
                ),
              ),
              if (mode != DirectTransportMode.values.last)
                const SizedBox(width: 5),
            ],
          ],
        ),
      ),
    );
  }
}
