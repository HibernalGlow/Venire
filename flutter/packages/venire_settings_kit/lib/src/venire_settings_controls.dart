import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// 统一的 M3E / EnergyUI 滑块设置卡片（提取自阅读器与 Ptilo 设置，供全仓复用）。
///
/// 顶部展示标题 + 可选前置图标/尾部扩展控件 + 主色调胶囊当前值，下方为 [VenireSlider]。
class VenireSettingSliderCard extends StatelessWidget {
  const VenireSettingSliderCard({
    super.key,
    required this.label,
    required this.valueText,
    required this.value,
    required this.min,
    required this.max,
    required this.onChanged,
    this.divisions,
    this.leadingIcon,
    this.trailing,
    this.padding = const EdgeInsets.fromLTRB(14, 12, 14, 6),
  });

  final String label;
  final String valueText;
  final double value;
  final double min;
  final double max;
  final ValueChanged<double> onChanged;
  final int? divisions;
  final IconData? leadingIcon;
  final Widget? trailing;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final isEnergy = Theme.of(context).extension<VenireEnergyTheme>() != null;
    final isDark = scheme.brightness == Brightness.dark;
    final safeDivisions = (divisions != null && divisions! > 0)
        ? divisions
        : null;

    return M3ECard(
      variant: M3ECardVariant.filled,
      color: isEnergy
          ? (isDark ? const Color(0xFF0D0E10) : Colors.white)
          : scheme.surfaceContainer,
      border: isEnergy ? BorderSide(color: scheme.outlineVariant) : null,
      borderRadius: BorderRadius.circular(20),
      elevation: 0,
      padding: padding,
      child: Material(
        type: MaterialType.transparency,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                if (leadingIcon != null) ...[
                  VenireAutoGlyphIcon.fromIconData(leadingIcon, size: 17, color: scheme.primary),
                  const SizedBox(width: 8),
                ],
                Expanded(
                  child: Text(
                    label,
                    style: Theme.of(context).textTheme.labelLarge?.copyWith(
                      fontWeight: FontWeight.w600,
                      color: scheme.onSurface,
                    ),
                  ),
                ),
                if (trailing != null) ...[trailing!, const SizedBox(width: 8)],
                VenireSettingSummaryChip(text: valueText, emphasized: true),
              ],
            ),
            const SizedBox(height: 2),
            VenireSlider(
              value: value.clamp(min, max).toDouble(),
              min: min,
              max: max,
              divisions: safeDivisions,
              onChanged: onChanged,
            ),
          ],
        ),
      ),
    );
  }
}

/// 统一的 M3E / EnergyUI 单选连接按钮组卡片。
class VenireSettingOptionCard<T> extends StatelessWidget {
  const VenireSettingOptionCard({
    super.key,
    required this.label,
    required this.selected,
    required this.options,
    required this.onSelected,
    this.optionIconBuilder,
    this.displayMode = ConnectedButtonDisplayMode.expanded,
    this.leadingIcon,
    this.subtitle,
    this.expand = true,
  });

  final String label;
  final String? subtitle;
  final IconData? leadingIcon;
  final T selected;
  final List<(T, String)> options;
  final ValueChanged<T> onSelected;
  final Widget? Function(T value)? optionIconBuilder;
  final ConnectedButtonDisplayMode displayMode;
  final bool expand;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final isEnergy = Theme.of(context).extension<VenireEnergyTheme>() != null;
    final isDark = scheme.brightness == Brightness.dark;

    return M3ECard(
      variant: M3ECardVariant.filled,
      color: isEnergy
          ? (isDark ? const Color(0xFF0D0E10) : Colors.white)
          : scheme.surfaceContainer,
      border: isEnergy ? BorderSide(color: scheme.outlineVariant) : null,
      borderRadius: BorderRadius.circular(20),
      elevation: 0,
      padding: const EdgeInsets.all(14),
      child: Material(
        type: MaterialType.transparency,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                if (leadingIcon != null) ...[
                  VenireAutoGlyphIcon.fromIconData(leadingIcon, size: 17, color: scheme.primary),
                  const SizedBox(width: 8),
                ],
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        label,
                        style: Theme.of(context).textTheme.labelLarge?.copyWith(
                          fontWeight: FontWeight.w600,
                          color: scheme.onSurface,
                        ),
                      ),
                      if (subtitle != null && subtitle!.isNotEmpty) ...[
                        const SizedBox(height: 2),
                        Text(
                          subtitle!,
                          style: Theme.of(context).textTheme.bodySmall
                              ?.copyWith(color: scheme.onSurfaceVariant),
                        ),
                      ],
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            if (expand)
              ConnectedButtonGroup.singleSelect<T>(
                equalWidth: true,
                size: ConnectedButtonSize.s,
                style: ConnectedButtonStyle.tonal,
                displayMode: displayMode,
                selected: selected,
                onChanged: onSelected,
                options: [
                  for (final (value, title) in options)
                    ConnectedButtonOption<T>(
                      value: value,
                      icon: optionIconBuilder?.call(value),
                      label: Text(
                        title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                ],
              )
            else
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  for (final (value, title) in options)
                    VenireAnimatedPill(
                      label: title,
                      selected: value == selected,
                      onTap: () => onSelected(value),
                    ),
                ],
              ),
          ],
        ),
      ),
    );
  }
}

/// 统一的 M3E 分段胶囊切换条（接入 [ConnectedButtonGroup.singleSelect]）。
class VenireSettingSegmentedTabs extends StatelessWidget {
  const VenireSettingSegmentedTabs({
    super.key,
    required this.labels,
    required this.selectedIndex,
    required this.onSelect,
    this.icons,
    this.glyphs,
    this.displayMode = ConnectedButtonDisplayMode.expanded,
  });

  final List<String> labels;
  final List<IconData?>? icons;
  final List<Glyph?>? glyphs;
  final int selectedIndex;
  final ValueChanged<int> onSelect;
  final ConnectedButtonDisplayMode displayMode;

  Widget? _resolveIcon(int i) {
    if (glyphs != null && i < glyphs!.length && glyphs![i] != null) {
      return GlyphIcon(glyphs![i]!, size: 15);
    }
    if (icons != null && i < icons!.length && icons![i] != null) {
      return VenireAutoGlyphIcon.fromIconData(icons![i], size: 15);
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    return ConnectedButtonGroup.singleSelect<int>(
      equalWidth: true,
      size: ConnectedButtonSize.s,
      style: ConnectedButtonStyle.tonal,
      displayMode: displayMode,
      selected: selectedIndex,
      onChanged: onSelect,
      options: [
        for (var i = 0; i < labels.length; i++)
          ConnectedButtonOption<int>(
            value: i,
            icon: _resolveIcon(i),
            label: Text(
              labels[i],
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
      ],
    );
  }
}

/// 折叠态摘要或参数当前值胶囊。
class VenireSettingSummaryChip extends StatelessWidget {
  const VenireSettingSummaryChip({
    super.key,
    required this.text,
    this.emphasized = false,
  });

  final String text;
  final bool emphasized;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2.5),
      decoration: ShapeDecoration(
        color: emphasized
            ? scheme.primaryContainer.withValues(alpha: 0.78)
            : scheme.surfaceContainerHighest.withValues(alpha: 0.9),
        shape: const StadiumBorder(),
      ),
      child: Text(
        text,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: Theme.of(context).textTheme.labelSmall?.copyWith(
          color: emphasized
              ? scheme.onPrimaryContainer
              : scheme.onSurfaceVariant,
          fontWeight: FontWeight.w700,
          fontFeatures: const [FontFeature.tabularFigures()],
        ),
      ),
    );
  }
}
