import 'package:flutter/material.dart' hide WidgetSpan;
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_widget_board/venire_widget_board.dart';
import 'package:venire_widget_grid/venire_widget_grid.dart';

import 'venire_setting_entry.dart';

/// 面向用户的固定设置小组件文案，由调用方经 slang 传入。
@immutable
class VenireSettingWidgetStrings {
  const VenireSettingWidgetStrings({
    this.onLabel = '已开启',
    this.offLabel = '已关闭',
    this.openInSettingsTooltip = '在设置中打开',
    this.nativeModeLabel = '原样',
    this.widgetModeLabel = '小组件',
  });

  final String onLabel;
  final String offLabel;
  final String openInSettingsTooltip;
  final String nativeModeLabel;
  final String widgetModeLabel;
}

/// 将单个 [VenireSettingEntry] 渲染为 Venire 统一小组件（ADR-0029）。
///
/// - `scope.presentation == WidgetPresentation.native`：在标准小组件外壳内直接展示 `entry.editorBuilder`；
/// - `scope.presentation == WidgetPresentation.widget`：优先调用 `entry.widgetBuilder`，
///   未专门定制时按控件形态自动降级（选项 -> 分段按钮、数值 -> 滑块、开关 -> 状态卡）。
class VenireSettingWidget extends StatelessWidget {
  const VenireSettingWidget({
    super.key,
    required this.entry,
    required this.scope,
    required this.editControls,
    this.accentRole = WidgetAccentRole.primary,
    this.strings = const VenireSettingWidgetStrings(),
    this.onOpenEntry,
  });

  final VenireSettingEntry entry;
  final VenireWidgetScope scope;
  final Widget editControls;
  final WidgetAccentRole accentRole;
  final VenireSettingWidgetStrings strings;
  final VoidCallback? onOpenEntry;

  @override
  Widget build(BuildContext context) {
    final openCallback = onOpenEntry ?? entry.onOpenInSettings;
    return VenireWidgetCardShell(
      title: entry.label,
      subtitle: entry.subtitle ?? entry.sectionLabel,
      icon: entry.icon,
      accentRole: accentRole,
      surfaceStyle: scope.surfaceStyle,
      chromeMode: scope.chromeMode,
      shapeToken: scope.shapeToken,
      seedKey: scope.id,
      isEditing: scope.isEditing,
      editControls: editControls,
      onOpenFullView: openCallback,
      openFullViewTooltip: strings.openInSettingsTooltip,
      useCardLayoutScope: true,
      child: scope.presentation == WidgetPresentation.native
          ? _buildNativeBody(context)
          : _buildWidgetizedBody(context),
    );
  }

  Widget _buildNativeBody(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    final hasSwitch = entry.visible != null && entry.onVisibleChanged != null;
    return SingleChildScrollView(
      key: ValueKey('venire-setting-widget-native-${entry.id}'),
      padding: const EdgeInsets.symmetric(horizontal: 2, vertical: 2),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (scope.chromeMode != WidgetChromeMode.header)
            Row(
              children: [
                VenireAutoGlyphIcon.fromIconData(entry.icon, size: 16),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    entry.label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: tt.labelLarge?.copyWith(fontWeight: FontWeight.w700),
                  ),
                ),
                if (hasSwitch)
                  VenireSwitch(
                    value: entry.visible!,
                    onChanged: entry.onVisibleChanged,
                  ),
              ],
            )
          else if (hasSwitch)
            Align(
              alignment: AlignmentDirectional.centerEnd,
              child: VenireSwitch(
                value: entry.visible!,
                onChanged: entry.onVisibleChanged,
              ),
            ),
          Builder(builder: entry.editorBuilder),
        ],
      ),
    );
  }

  Widget _buildWidgetizedBody(BuildContext context) {
    if (entry.widgetBuilder != null) {
      return KeyedSubtree(
        key: ValueKey('venire-setting-widget-custom-${entry.id}'),
        child: entry.widgetBuilder!(context, scope),
      );
    }
    if (entry.choiceSpec case final choice?) {
      return _buildAutoChoice(context, choice);
    }
    if (entry.sliderSpec case final slider?) {
      return _buildAutoSlider(context, slider);
    }
    if (entry.visible != null && entry.onVisibleChanged != null) {
      return _buildAutoToggle(context, entry.visible!, entry.onVisibleChanged!);
    }
    return _buildNativeBody(context);
  }

  Widget _buildAutoToggle(
    BuildContext context,
    bool value,
    ValueChanged<bool> onChanged,
  ) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final activeBg = scheme.primaryContainer;
    final activeFg = scheme.onPrimaryContainer;
    final inactiveBg = scheme.surfaceContainerHighest;
    final inactiveFg = scheme.onSurfaceVariant;
    final fg = value ? activeFg : inactiveFg;

    return InkWell(
      key: ValueKey('venire-setting-widget-toggle-${entry.id}'),
      borderRadius: BorderRadius.circular(18),
      onTap: scope.isEditing ? null : () => onChanged(!value),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
        child: scope.isCompact
            ? Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 34,
                    height: 34,
                    decoration: BoxDecoration(
                      color: value ? activeBg : inactiveBg,
                      shape: BoxShape.circle,
                    ),
                    alignment: Alignment.center,
                    child: VenireAutoGlyphIcon.fromIconData(
                      entry.icon,
                      size: 18,
                      color: fg,
                    ),
                  ),
                  const Spacer(),
                  Text(
                    entry.label,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: tt.labelLarge?.copyWith(fontWeight: FontWeight.w800),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    value ? strings.onLabel : strings.offLabel,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: tt.labelSmall?.copyWith(
                      color: value ? scheme.primary : scheme.onSurfaceVariant,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              )
            : Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: value ? activeBg : inactiveBg,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    alignment: Alignment.center,
                    child: VenireAutoGlyphIcon.fromIconData(
                      entry.icon,
                      size: 20,
                      color: fg,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          entry.label,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: tt.titleSmall?.copyWith(
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          value ? strings.onLabel : strings.offLabel,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: tt.labelSmall?.copyWith(
                            color: value
                                ? scheme.primary
                                : scheme.onSurfaceVariant,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
                  ),
                  IgnorePointer(
                    ignoring: scope.isEditing,
                    child: VenireSwitch(value: value, onChanged: onChanged),
                  ),
                ],
              ),
      ),
    );
  }

  Widget _buildAutoChoice(
    BuildContext context,
    VenireSettingChoiceSpec choice,
  ) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    return Column(
      key: ValueKey('venire-setting-widget-choice-${entry.id}'),
      mainAxisAlignment: MainAxisAlignment.center,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (scope.chromeMode != WidgetChromeMode.header) ...[
          Row(
            children: [
              VenireAutoGlyphIcon.fromIconData(
                entry.icon,
                size: 16,
                color: scheme.primary,
              ),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  entry.label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: tt.labelLarge?.copyWith(fontWeight: FontWeight.w800),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
        ],
        Wrap(
          spacing: 6,
          runSpacing: 6,
          children: [
            for (final opt in choice.options)
              ChoiceChip(
                label: Text(opt.label, maxLines: 1),
                selected: opt.value == choice.value,
                visualDensity: VisualDensity.compact,
                onSelected: scope.isEditing
                    ? null
                    : (selected) {
                        if (selected && opt.value != choice.value) {
                          choice.onChanged(opt.value);
                        }
                      },
              ),
          ],
        ),
      ],
    );
  }

  Widget _buildAutoSlider(
    BuildContext context,
    VenireSettingSliderSpec slider,
  ) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    return Column(
      key: ValueKey('venire-setting-widget-slider-${entry.id}'),
      mainAxisAlignment: MainAxisAlignment.center,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            VenireAutoGlyphIcon.fromIconData(
              entry.icon,
              size: 16,
              color: scheme.primary,
            ),
            const SizedBox(width: 6),
            Expanded(
              child: Text(
                entry.label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: tt.labelLarge?.copyWith(fontWeight: FontWeight.w800),
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
              decoration: BoxDecoration(
                color: scheme.primaryContainer,
                borderRadius: BorderRadius.circular(999),
              ),
              child: Text(
                slider.formattedValue(),
                style: tt.labelSmall?.copyWith(
                  color: scheme.onPrimaryContainer,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 6),
        IgnorePointer(
          ignoring: scope.isEditing,
          child: VenireSlider(
            value: slider.value.clamp(slider.min, slider.max),
            min: slider.min,
            max: slider.max,
            divisions: slider.divisions,
            onChanged: slider.onChanged,
          ),
        ),
      ],
    );
  }
}
