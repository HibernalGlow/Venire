import 'package:flutter/material.dart';

import '../../ui/venire_chips_and_badges.dart';
import '../../ui/venire_surface.dart';
import '../../venire_theme.dart';
import '../venire_energy_theme.dart';
import 'energy_decorators.dart';
import 'energy_playground_view.dart';

import 'package:venire_design_system/icons.dart';
/// 共享界面风格选项（可用于 Ptilo / Rossi / Unified 等任意模块）。
@immutable
class VenireThemeStyleOption<T> {
  const VenireThemeStyleOption({
    required this.value,
    required this.label,
    required this.description,
    this.icon,
    this.isEnergy = false,
  });

  final T value;
  final String label;
  final String description;
  final IconData? icon;
  final bool isEnergy;
}

/// 跨模块共享的「界面设计风格（Expressive / EnergyUI / CalmUI）」切换卡片。
///
/// 由 `venire_design_system` 统一提供，Ptilo、Rossi 与 Unified 宿主直接复用，
/// 无需各自重复适配切换 UI 与内置光学实验台入口：
/// - 切到 EnergyUI 时自动启用多色分段胶囊、6 色能量色豆预览与中性发丝边框；
/// - 切回 Expressive / CalmUI 时自动还原原版表现力 / 清透样式；
/// - 内置「打开内置 EnergyUI 光学实验台 (Playground)」按钮，可自定义回调或直接推入共享实验台。
class VenireThemeStyleSwitcherCard<T> extends StatelessWidget {
  const VenireThemeStyleSwitcherCard({
    super.key,
    required this.selected,
    required this.options,
    required this.onSelected,
    this.title = '界面设计风格（Expressive / EnergyUI）',
    this.subtitle = '在原版动态配色风格与固定官方配色的 Venire EnergyUI 之间切换',
    this.showPlaygroundButton = true,
    this.playgroundButtonKey,
    this.playgroundButtonLabel = '打开内置 EnergyUI 光学实验台 (Playground)',
    this.onOpenPlayground,
    this.onToggleBrightnessInPlayground,
    this.onToggleStyleInPlayground,
    this.wrapInCard = true,
  });

  /// 快捷构造：标准的 `ExpressiveThemePack` ↔ `EnergyThemePack` 双风格切换卡片。
  static VenireThemeStyleSwitcherCard<String> standard({
    Key? key,
    required String activeThemePackId,
    required ValueChanged<String> onSelected,
    String title = '界面设计风格（Expressive / EnergyUI）',
    String subtitle = '在原版 Material 3 Expressive 与固定官方配色的 Venire EnergyUI 之间切换',
    String expressiveDescription =
        '当前：Material 3 Expressive（原版表现力色板、动态取色、超椭圆形状与物理弹簧动效）',
    String energyDescription =
        '当前：Venire EnergyUI（固定官方配色，不接受动态取色；纯中性灰度基底 + 中性墨色常规控件 + 官方四色多色导航）',
    bool showPlaygroundButton = true,
    Key? playgroundButtonKey,
    String playgroundButtonLabel = '打开内置 EnergyUI 光学实验台 (Playground)',
    VoidCallback? onOpenPlayground,
    VoidCallback? onToggleBrightnessInPlayground,
    VoidCallback? onToggleStyleInPlayground,
    bool wrapInCard = true,
  }) {
    return VenireThemeStyleSwitcherCard<String>(
      key: key,
      selected: activeThemePackId,
      onSelected: onSelected,
      title: title,
      subtitle: subtitle,
      showPlaygroundButton: showPlaygroundButton,
      playgroundButtonKey: playgroundButtonKey,
      playgroundButtonLabel: playgroundButtonLabel,
      onOpenPlayground: onOpenPlayground,
      onToggleBrightnessInPlayground: onToggleBrightnessInPlayground,
      onToggleStyleInPlayground: onToggleStyleInPlayground,
      wrapInCard: wrapInCard,
      options: [
        VenireThemeStyleOption<String>(
          value: ExpressiveThemePack.packId,
          label: 'Material 3 Expressive',
          icon: Icons.palette_outlined,
          description: expressiveDescription,
        ),
        VenireThemeStyleOption<String>(
          value: EnergyThemePack.packId,
          label: 'Venire EnergyUI',
          icon: Icons.auto_awesome_rounded,
          description: energyDescription,
          isEnergy: true,
        ),
      ],
    );
  }

  final T selected;
  final List<VenireThemeStyleOption<T>> options;
  final ValueChanged<T> onSelected;
  final String title;
  final String subtitle;
  final bool showPlaygroundButton;
  final Key? playgroundButtonKey;
  final String playgroundButtonLabel;
  final VoidCallback? onOpenPlayground;
  final VoidCallback? onToggleBrightnessInPlayground;
  final VoidCallback? onToggleStyleInPlayground;
  final bool wrapInCard;

  VenireThemeStyleOption<T>? get _activeOption {
    for (final opt in options) {
      if (opt.value == selected) return opt;
    }
    return options.isEmpty ? null : options.first;
  }

  void _defaultOpenPlayground(BuildContext context, bool isEnergyActive) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (routeContext) => Builder(
          builder: (innerContext) {
            final isDark = Theme.of(innerContext).brightness == Brightness.dark;
            final liveEnergy =
                Theme.of(innerContext).extension<VenireEnergyTheme>() != null;
            return VenireEnergyPlaygroundView(
              brightness: isDark ? Brightness.dark : Brightness.light,
              isEnergyStyle: liveEnergy || isEnergyActive,
              onToggleBrightness: onToggleBrightnessInPlayground,
              onToggleThemeStyle: onToggleStyleInPlayground,
            );
          },
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final active = _activeOption;
    final isEnergyActive =
        (active?.isEnergy ?? false) ||
        Theme.of(context).extension<VenireEnergyTheme>() != null;

    final body = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (title.isNotEmpty) ...[
          Row(
            children: [
              if (isEnergyActive) ...[
                const VenireEnergyOverlapBadge(
                  icon: Icons.auto_awesome_rounded,
                  family: VenireEnergyAccentFamily.blue,
                  size: 28,
                ),
                const SizedBox(width: 10),
              ],
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w800,
                        color: isEnergyActive
                            ? scheme.onSurface
                            : scheme.primary,
                      ),
                    ),
                    if (subtitle.isNotEmpty) ...[
                      const SizedBox(height: 2),
                      Text(
                        subtitle,
                        style: textTheme.bodySmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
        ],
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: VenireSegmentedTabs<T>(
            items: [
              for (final opt in options)
                VenireSegmentItem<T>(
                  value: opt.value,
                  label: opt.label,
                  icon: opt.icon,
                ),
            ],
            selected: selected,
            onSelected: onSelected,
          ),
        ),
        if (active != null && active.description.isNotEmpty) ...[
          const SizedBox(height: 10),
          Text(
            active.description,
            style: textTheme.bodySmall?.copyWith(
              color: scheme.onSurfaceVariant,
            ),
          ),
        ],
        if (isEnergyActive) ...[
          const SizedBox(height: 10),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              for (final family in VenireEnergyAccentFamily.values)
                Container(
                  width: 18,
                  height: 8,
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(999),
                    gradient: LinearGradient(colors: family.pillGradient),
                  ),
                ),
              Text(
                '4 官方主色 + 2 辅色多色能量家族',
                style: textTheme.labelSmall?.copyWith(
                  color: scheme.onSurfaceVariant,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ],
        if (showPlaygroundButton) ...[
          const SizedBox(height: 12),
          OutlinedButton.icon(
            key: playgroundButtonKey,
            onPressed:
                onOpenPlayground ??
                () => _defaultOpenPlayground(context, isEnergyActive),
            icon: const GlyphIcon(AppGlyphs.science, size: 16),
            label: Text(playgroundButtonLabel),
          ),
        ],
      ],
    );

    if (!wrapInCard) {
      return Padding(
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
        child: body,
      );
    }

    return VenireSurfaceCard(
      padding: const EdgeInsets.all(16),
      child: body,
    );
  }
}
