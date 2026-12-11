import 'package:flutter/material.dart';
import 'package:night_reader_kernel/night_reader_kernel.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_settings_kit/venire_settings_kit.dart';
import 'package:venire_shapes/venire_shapes.dart';

import 'novel_typography.dart';

/// 九宫格区域名称（按行优先 0..8）。
const List<String> kNovelTapZoneNames = [
  '左上',
  '中上',
  '右上',
  '左中',
  '正中',
  '右中',
  '左下',
  '中下',
  '右下',
];

/// 九宫格动作的简体中文展示名。
String novelTapActionLabel(ReaderTapAction action) => switch (action) {
  ReaderTapAction.menu => '唤起菜单',
  ReaderTapAction.nextPage => '下一页',
  ReaderTapAction.prevPage => '上一页',
  ReaderTapAction.nextChapter => '下一章',
  ReaderTapAction.prevChapter => '上一章',
  ReaderTapAction.toggleTts => '朗读',
  ReaderTapAction.openChapters => '目录',
  ReaderTapAction.toggleAutoPage => '自动翻页',
  ReaderTapAction.toggleDayNight => '日夜切换',
};

IconData novelTapActionIcon(ReaderTapAction action) => switch (action) {
  ReaderTapAction.menu => Icons.tune_rounded,
  ReaderTapAction.nextPage => Icons.arrow_forward_rounded,
  ReaderTapAction.prevPage => Icons.arrow_back_rounded,
  ReaderTapAction.nextChapter => Icons.skip_next_rounded,
  ReaderTapAction.prevChapter => Icons.skip_previous_rounded,
  ReaderTapAction.toggleTts => Icons.graphic_eq_rounded,
  ReaderTapAction.openChapters => Icons.toc_rounded,
  ReaderTapAction.toggleAutoPage => Icons.auto_stories_rounded,
  ReaderTapAction.toggleDayNight => Icons.contrast_rounded,
};

/// 统一的 M3E 滑块设置卡片（委托至 `venire_settings_kit` 的 [VenireSettingSliderCard]）。
class NovelExpressiveSliderCard extends StatelessWidget {
  const NovelExpressiveSliderCard({
    super.key,
    required this.label,
    required this.valueText,
    required this.value,
    required this.min,
    required this.max,
    required this.onChanged,
    this.divisions,
    this.trailing,
  });

  final String label;
  final String valueText;
  final double value;
  final double min;
  final double max;
  final ValueChanged<double> onChanged;
  final int? divisions;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return VenireSettingSliderCard(
      label: label,
      valueText: valueText,
      value: value,
      min: min,
      max: max,
      onChanged: onChanged,
      divisions: divisions,
      trailing: trailing,
    );
  }
}

/// 统一的 M3E 单选连接按钮组卡片（委托至 `venire_settings_kit` 的 [VenireSettingOptionCard]）。
class NovelExpressiveOptionCard<T> extends StatelessWidget {
  const NovelExpressiveOptionCard({
    super.key,
    required this.label,
    required this.selected,
    required this.options,
    required this.onSelected,
    this.optionIconBuilder,
    this.displayMode = ConnectedButtonDisplayMode.expanded,
  });

  final String label;
  final T selected;
  final List<(T, String)> options;
  final ValueChanged<T> onSelected;
  final Widget? Function(T value)? optionIconBuilder;
  final ConnectedButtonDisplayMode displayMode;

  @override
  Widget build(BuildContext context) {
    return VenireSettingOptionCard<T>(
      label: label,
      selected: selected,
      options: options,
      onSelected: onSelected,
      optionIconBuilder: optionIconBuilder,
      displayMode: displayMode,
    );
  }
}

/// 九宫格点击区域自定义卡片：点击任意格子弹出统一 M3E 对话框选择动作。
class NovelTapActionGridCard extends StatelessWidget {
  const NovelTapActionGridCard({super.key, required this.preferences});

  final NovelReaderTypographyPreferences preferences;

  Future<void> _pickAction(BuildContext context, int zoneIndex) async {
    final current = ReaderTapAction.fromCode(
      preferences.clickActions[zoneIndex],
    );
    final zoneName = kNovelTapZoneNames[zoneIndex];
    final chosen = await showVenireDialog<ReaderTapAction>(
      context: context,
      title: '点击区域 · $zoneName',
      subtitle: '轻触阅读区「$zoneName」位置时执行的操作',
      icon: Icons.touch_app_rounded,
      maxWidth: 420,
      builder: (dialogContext) {
        final scheme = Theme.of(dialogContext).colorScheme;
        return M3EList(
          itemCount: ReaderTapAction.values.length,
          outerRadius: VenireShapeTokens.large,
          innerRadius: VenireShapeTokens.extraSmall,
          onTap: (index) =>
              Navigator.of(dialogContext).pop(ReaderTapAction.values[index]),
          itemBuilder: (context, index) {
            final action = ReaderTapAction.values[index];
            final selected = action == current;
            return M3EListItem(
              key: ValueKey('novel_tap_action_option_${action.name}'),
              leading: VenireAutoGlyphIcon.fromIconData(novelTapActionIcon(action), size: 20, color: selected ? scheme.primary : scheme.onSurfaceVariant),
              headline: novelTapActionLabel(action),
              trailing: selected
                  ? GlyphIcon(AppGlyphs.check, size: 20, color: scheme.primary)
                  : null,
            );
          },
        );
      },
      actionsBuilder: (dialogContext) => [
        M3EButton(
          style: M3EButtonStyle.text,
          onPressed: () => Navigator.of(dialogContext).pop(),
          child: const Text('取消'),
        ),
      ],
    );
    if (chosen != null) {
      preferences.setClickAction(zoneIndex, chosen.code);
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final actions = preferences.clickActions;
    return M3ECard(
      variant: M3ECardVariant.filled,
      color: scheme.surfaceContainer,
      borderRadius: BorderRadius.circular(VenireShapeTokens.large),
      elevation: 0,
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '点击区域（九宫格）',
                      style: Theme.of(context).textTheme.labelLarge?.copyWith(
                        fontWeight: FontWeight.w700,
                        color: scheme.onSurface,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '点击格子自定义手势，支持翻页、目录、朗读与日夜切换',
                      style: Theme.of(context).textTheme.bodySmall
                          ?.copyWith(color: scheme.onSurfaceVariant),
                    ),
                  ],
                ),
              ),
              if (!preferences.isClickActionsDefault) ...[
                const SizedBox(width: 8),
                M3EButton(
                  key: const ValueKey('novel_tap_grid_reset_btn'),
                  style: M3EButtonStyle.tonal,
                  size: M3EButtonSize.xs,
                  onPressed: preferences.resetClickActions,
                  child: const Text('重置'),
                ),
              ],
            ],
          ),
          const SizedBox(height: 12),
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: 9,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 3,
              mainAxisSpacing: 6,
              crossAxisSpacing: 6,
              childAspectRatio: 1.45,
            ),
            itemBuilder: (context, index) {
              final action = ReaderTapAction.fromCode(actions[index]);
              final isCustom = action != ReaderTapAction.menu;
              final tileBg = isCustom
                  ? scheme.secondaryContainer
                  : scheme.surfaceContainerHigh;
              final tileFg = isCustom
                  ? scheme.onSecondaryContainer
                  : scheme.onSurface;
              return Material(
                color: tileBg,
                shape: VenireShapeTokens.all(
                  VenireShapeTokens.medium,
                  side: BorderSide(
                    color: isCustom
                        ? scheme.secondary.withValues(alpha: 0.35)
                        : scheme.outlineVariant.withValues(alpha: 0.30),
                  ),
                ),
                clipBehavior: Clip.antiAlias,
                child: InkWell(
                  key: ValueKey('novel_tap_zone_$index'),
                  onTap: () => _pickAction(context, index),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 6,
                      vertical: 6,
                    ),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(
                          kNovelTapZoneNames[index],
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.labelSmall
                              ?.copyWith(
                                color: tileFg.withValues(alpha: 0.68),
                                fontSize: 10,
                              ),
                        ),
                        const SizedBox(height: 3),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            VenireAutoGlyphIcon.fromIconData(novelTapActionIcon(action), size: 13, color: tileFg),
                            const SizedBox(width: 3),
                            Flexible(
                              child: Text(
                                novelTapActionLabel(action),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: Theme.of(context).textTheme.labelSmall
                                    ?.copyWith(
                                      color: tileFg,
                                      fontWeight: FontWeight.w700,
                                    ),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}
