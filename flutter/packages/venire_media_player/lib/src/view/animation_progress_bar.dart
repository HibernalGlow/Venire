import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_media_player/i18n/strings.g.dart';

Translations animationStrings(BuildContext context) =>
    (Localizations.localeOf(context).languageCode == 'zh'
            ? AppLocale.zhCn
            : AppLocale.enUs)
        .translations;

/// Frame numbers are zero-based at the boundary, one-based in the UI.
class AnimationProgressBar extends StatelessWidget {
  const AnimationProgressBar({
    super.key,
    required this.frame,
    required this.frameCount,
    required this.playing,
    required this.speed,
    required this.onToggle,
    required this.onSeek,
    required this.onChangeSpeed,
    this.overlay = false,
    this.toggleKey,
    this.counterKey,
    this.sliderKey,
    this.speedKey,
  });

  final int frame;
  final int frameCount;
  final bool playing;
  final bool overlay;
  final double speed;
  final VoidCallback onToggle;
  final ValueChanged<int> onSeek;
  final VoidCallback onChangeSpeed;
  final Key? toggleKey;
  final Key? counterKey;
  final Key? sliderKey;
  final Key? speedKey;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final strings = animationStrings(context);
    final action = playing ? strings.animationPause : strings.animationPlay;
    final total = frameCount < 1 ? 1 : frameCount;
    final current = frame.clamp(0, total - 1);
    final value = total == 1 ? 0.0 : current / (total - 1);
    final wave = playing && !MediaQuery.disableAnimationsOf(context);
    final counter = '${current + 1}/$total';
    int index(double v) => (v * (total - 1)).round();
    String describe(double v) =>
        strings.animationFrame(frame: index(v) + 1, total: total);
    void seek(double v) => onSeek(index(v));

    return VenireExpressiveThemeBridge(
      child: Material(
        color: overlay
            ? colors.surfaceContainerHigh.withValues(alpha: 0.96)
            : colors.surfaceContainer,
        shape: overlay ? const StadiumBorder() : null,
        elevation: overlay ? 2 : 0,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
          child: LayoutBuilder(
            builder: (context, constraints) {
              final compact = constraints.maxWidth < 260;
              return Row(
                children: [
                  M3EIconButton(
                    key: toggleKey,
                    variant: M3EIconButtonVariant.filled,
                    tooltip: action,
                    semanticLabel: action,
                    onPressed: onToggle,
                    icon: GlyphIcon(
                      playing ? AppGlyphs.pause : AppGlyphs.play,
                      size: 20,
                    ),
                  ),
                  const SizedBox(width: 6),
                  Expanded(
                    child: wave
                        ? M3ESlider.wavy(
                            key: sliderKey,
                            value: value,
                            size: M3ESliderSize.xs,
                            trackThickness: 6,
                            wavelength: 28,
                            waveSpeed: 22,
                            amplitude: 0.6,
                            label: counter,
                            semanticLabel: describe(value),
                            semanticFormatterCallback: describe,
                            onChanged: total > 1 ? seek : null,
                          )
                        : M3ESlider(
                            key: sliderKey,
                            value: value,
                            size: M3ESliderSize.xs,
                            trackThickness: 6,
                            label: counter,
                            semanticLabel: describe(value),
                            semanticFormatterCallback: describe,
                            onChanged: total > 1 ? seek : null,
                          ),
                  ),
                  SizedBox(
                    width: compact ? 51 : 74,
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Text(
                        counter,
                        key: counterKey,
                        style: theme.textTheme.labelMedium?.copyWith(
                          color: colors.onSurfaceVariant,
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                      ),
                    ),
                  ),
                  Tooltip(
                    message: strings.animationSpeed,
                    child: TextButton(
                      key: speedKey,
                      style: TextButton.styleFrom(
                        minimumSize: const Size(48, 40),
                        padding: const EdgeInsets.symmetric(horizontal: 4),
                        backgroundColor: colors.secondaryContainer,
                        foregroundColor: colors.onSecondaryContainer,
                      ),
                      onPressed: onChangeSpeed,
                      child: SizedBox(
                        width: 38,
                        child: FittedBox(
                          fit: BoxFit.scaleDown,
                          child: Text(
                            '${speed.toStringAsFixed(speed % 1 == 0 ? 0 : 1)}×',
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              );
            },
          ),
        ),
      ),
    );
  }
}
