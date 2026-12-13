import 'package:material_ui/material_ui.dart';
import 'package:venire_design_system/venire_design_system.dart';

import '../i18n/strings.g.dart';

/// Shared controls for detail images. The host owns the settings store.
class VenireImageLoadSettings extends StatelessWidget {
  const VenireImageLoadSettings({
    super.key,
    required this.config,
    required this.onChanged,
    this.languageCode,
    this.showPreview = true,
  });

  final VenireImageLoadFrameConfig config;
  final ValueChanged<VenireImageLoadFrameConfig> onChanged;
  final String? languageCode;
  final bool showPreview;

  static Translations$imageLoad$zh_CN _strings(
    BuildContext context,
    String? languageCode,
  ) {
    final code = languageCode ?? Localizations.localeOf(context).languageCode;
    return (code == 'en' ? AppLocale.enUs : AppLocale.zhCn)
        .translations.imageLoad;
  }

  static String title(BuildContext context, {String? languageCode}) =>
      _strings(context, languageCode).title;

  @override
  Widget build(BuildContext context) {
    final labels = _strings(context, languageCode);
    final styles = {
      VenireImageLoadIndicatorStyle.wavyRing: labels.wavyRing,
      VenireImageLoadIndicatorStyle.circularRing: labels.ring,
      VenireImageLoadIndicatorStyle.wavyBar: labels.wavyBar,
      VenireImageLoadIndicatorStyle.morphShape: labels.morph,
      VenireImageLoadIndicatorStyle.percentOnly: labels.percentOnly,
      VenireImageLoadIndicatorStyle.wavyAndCircularPercent: labels.duo,
    };
    final borders = {
      VenireImageLoadFrameStyle.auto: labels.auto,
      VenireImageLoadFrameStyle.energy: labels.energy,
      VenireImageLoadFrameStyle.expressive: labels.expressive,
      VenireImageLoadFrameStyle.staticBorder: labels.still,
    };
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (showPreview) ...[
          SizedBox(
            height: 102,
            child: VenireImageLoadFrameScope(
              config: config,
              child: const VenireImageLoadFrame(
                key: ValueKey('detail_image_load_frame_preview'),
                showBadgeWhenDisabled: true,
                progress: 0.68,
                borderRadius: 16,
                child: VenireStageArtworkTile(seed: 1, radius: 16),
              ),
            ),
          ),
          const SizedBox(height: 12),
        ],
        LayoutBuilder(
          builder: (context, constraints) {
            final scale = MediaQuery.textScalerOf(context).scale(12) / 12;
            final width = constraints.maxWidth / scale;
            final columns = width >= 648 ? 6 : width >= 312 ? 3 : width >= 200 ? 2 : 1;
            return Column(
              children: [
                for (var i = 0; i < styles.length; i += columns)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 4),
                    child: ConnectedButtonGroup.singleSelect<VenireImageLoadIndicatorStyle>(
                      size: ConnectedButtonSize.s,
                      height: 66 + 16 * scale,
                      outerCornerSize: 22,
                      selectedCornerSize: 28,
                      equalWidth: true,
                      selected: config.indicatorStyle,
                      onChanged: (style) => onChanged(config.copyWith(indicatorStyle: style)),
                      options: [
                        for (final option in styles.entries.skip(i).take(columns))
                          ConnectedButtonOption(
                            key: ValueKey('detail_image_load_indicator_style_${option.key}'),
                            value: option.key,
                            tooltip: option.value,
                            label: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                SizedBox(
                                  height: 44,
                                  child: ExcludeSemantics(
                                    child: FittedBox(
                                      fit: BoxFit.scaleDown,
                                      child: VenireImageLoadProgressBadge(
                                        progress: 0.68,
                                        indicatorStyle: option.key,
                                        showPercentage: config.showPercentage,
                                        animate: option.key == config.indicatorStyle,
                                      ),
                                    ),
                                  ),
                                ),
                                const SizedBox(height: 4),
                                FittedBox(
                                  fit: BoxFit.scaleDown,
                                  child: Text(option.value),
                                ),
                              ],
                            ),
                          ),
                      ],
                    ),
                  ),
              ],
            );
          },
        ),
        if (config.indicatorStyle != VenireImageLoadIndicatorStyle.percentOnly)
          VenireSwitchListTile(
            key: const ValueKey('detail_image_load_frame_percent_switch'),
            contentPadding: EdgeInsets.zero,
            title: Text(labels.percent),
            value: config.showPercentage,
            onChanged: (v) => onChanged(config.copyWith(showPercentage: v)),
          ),
        VenireSwitchListTile(
          key: const ValueKey('detail_image_load_frame_toggle'),
          contentPadding: EdgeInsets.zero,
          title: Text(labels.border),
          value: config.enabled,
          onChanged: (v) => onChanged(config.copyWith(enabled: v)),
        ),
        if (config.enabled) ...[
          Wrap(
            spacing: 6,
            runSpacing: 4,
            children: [
              for (final option in borders.entries)
                VenireAnimatedPill(
                  key: ValueKey('detail_image_load_frame_style_${option.key}'),
                  label: Text(option.value),
                  selected: config.style == option.key,
                  onSelected: (_) => onChanged(config.copyWith(style: option.key)),
                ),
            ],
          ),
          VenireSwitchListTile(
            key: const ValueKey('detail_image_load_frame_center_switch'),
            contentPadding: EdgeInsets.zero,
            title: Text(labels.center),
            value: config.showCenterIndicator,
            onChanged: (v) => onChanged(config.copyWith(showCenterIndicator: v)),
          ),
        ],
      ],
    );
  }
}
