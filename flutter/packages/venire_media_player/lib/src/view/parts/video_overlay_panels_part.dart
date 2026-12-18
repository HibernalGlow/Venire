part of '../video_control_overlay.dart';

class _RatePanel extends StatelessWidget {
  const _RatePanel({
    required this.snapshot,
    required this.controller,
    required this.labels,
  });

  final ReaderVideoSnapshot snapshot;
  final ReaderVideoController controller;
  final VideoLabels labels;

  @override
  Widget build(BuildContext context) {
    final selectedIndex = kPlaybackRatePresets.indexWhere(
      (preset) => (preset - snapshot.playbackRate).abs() < 0.001,
    );
    return Padding(
      padding: const EdgeInsets.all(12),
      child: SizedBox(
        width: 260,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            SizedBox(
              width: 236,
              height: 44,
              child: M3ESlider(
                min: snapshot.minimumPlaybackRate,
                max: snapshot.maximumPlaybackRate,
                divisions:
                    ((snapshot.maximumPlaybackRate -
                                snapshot.minimumPlaybackRate) /
                            snapshot.playbackRateStep)
                        .round()
                        .clamp(1, 200),
                value: snapshot.playbackRate.clamp(
                  snapshot.minimumPlaybackRate,
                  snapshot.maximumPlaybackRate,
                ),
                semanticLabel: labels.speed,
                label: '${_rateText(snapshot.playbackRate)}x',
                size: M3ESliderSize.xs,
                onChanged: (v) => controller.setPlaybackRate(v),
              ),
            ),
            const SizedBox(height: 8),
            SizedBox(
              width: 236,
              height: 36,
              child: M3EButtonGroup(
                type: M3EButtonGroupType.connected,
                size: M3EButtonSize.xs,
                selectedIndex: selectedIndex >= 0 ? selectedIndex : null,
                onSelectedIndexChanged: (index) {
                  if (index != null) {
                    controller.setPlaybackRate(kPlaybackRatePresets[index]);
                  }
                },
                actions: <M3EButtonGroupAction>[
                  for (final preset in kPlaybackRatePresets)
                    M3EButtonGroupAction(label: Text('${preset}x')),
                ],
              ),
            ),
            const SizedBox(height: 6),
            Align(
              alignment: Alignment.centerLeft,
              child: M3EButton(
                style: M3EButtonStyle.tonal,
                size: M3EButtonSize.xs,
                onPressed: controller.toggleSpeed,
                child: const Text('1x ⇄'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _VolumePanel extends StatelessWidget {
  const _VolumePanel({required this.controller, required this.labels});

  final ReaderVideoController controller;
  final VideoLabels labels;

  @override
  Widget build(BuildContext context) {
    final snapshot = controller.snapshot;
    return Padding(
      padding: const EdgeInsets.all(12),
      child: SizedBox(
        width: 220,
        child: Row(
          children: <Widget>[
            SizedBox(
              width: 48,
              height: 48,
              child: Tooltip(
                message: snapshot.muted ? labels.muted : labels.volume,
                child: M3EIconButton(
                  key: const ValueKey('video-toggle-mute'),
                  semanticLabel: snapshot.muted ? labels.muted : labels.volume,
                  variant: M3EIconButtonVariant.tonal,
                  size: M3EIconButtonSize.sm,
                  isSelected: snapshot.muted,
                  icon: const GlyphIcon(AppGlyphs.volume),
                  selectedIcon: const GlyphIcon(AppGlyphs.volumeOff),
                  onPressed: () => controller.toggleMute(),
                ),
              ),
            ),
            const SizedBox(width: 8),
            SizedBox(
              width: 144,
              height: 44,
              child: M3ESlider(
                value: snapshot.volume,
                divisions: 20,
                size: M3ESliderSize.xs,
                semanticLabel: labels.volume,
                label: '${(snapshot.volume * 100).round()}%',
                onChanged: (v) => controller.setVolume(v),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SubtitlePanel extends StatelessWidget {
  const _SubtitlePanel({
    required this.tracks,
    required this.labels,
    required this.style,
    required this.onStyleChanged,
    required this.onSelected,
    this.subtitleDelay = Duration.zero,
    this.onSubtitleDelayChanged,
  });

  final List<VideoMediaTrack> tracks;
  final VideoLabels labels;
  final VideoSubtitleStyle style;
  final ValueChanged<VideoSubtitleStyle>? onStyleChanged;
  final ValueChanged<String?> onSelected;
  final Duration subtitleDelay;
  final ValueChanged<Duration>? onSubtitleDelayChanged;

  String _formatDelay(Duration delay) {
    final ms = delay.inMilliseconds;
    if (ms == 0) return '0 ms';
    final sign = ms > 0 ? '+' : '-';
    final absMs = ms.abs();
    if (absMs >= 1000) {
      return '$sign${(absMs / 1000).toStringAsFixed(1)} s';
    }
    return '$sign$absMs ms';
  }

  @override
  Widget build(BuildContext context) {
    final selectedId = tracks.where((t) => t.selected).firstOrNull?.id;
    final items = <VideoMediaTrack?>[null, ...tracks];
    return Padding(
      padding: const EdgeInsets.all(12),
      child: SizedBox(
        width: 280,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            M3EList(
              itemCount: items.length,
              onTap: (index) => onSelected(items[index]?.id),
              itemBuilder: (context, index) {
                final track = items[index];
                final isSelected = track?.id == selectedId;
                return M3EListItem(
                  headline: track?.title ?? labels.subtitleOff,
                  supportingText: track?.language,
                  selected: isSelected,
                  leading: VenireAutoGlyphIcon.fromIconData(isSelected
                        ? Icons.radio_button_checked
                        : Icons.radio_button_unchecked),
                );
              },
            ),
            if (onSubtitleDelayChanged != null) ...<Widget>[
              const VenireDivider(height: 16),
              Row(
                children: <Widget>[
                  Expanded(
                    child: Text(
                      'Sub delay',
                      style: Theme.of(context).textTheme.labelLarge,
                    ),
                  ),
                  Text(
                    _formatDelay(subtitleDelay),
                    key: const ValueKey('subtitle-delay-value'),
                    style: Theme.of(context).textTheme.labelLarge?.copyWith(
                      color: Theme.of(context).colorScheme.onSurfaceVariant,
                      fontFeatures: const <FontFeature>[
                        FontFeature.tabularFigures(),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: <Widget>[
                  M3EButton(
                    key: const ValueKey('subtitle-delay-minus-500'),
                    style: M3EButtonStyle.tonal,
                    size: M3EButtonSize.xs,
                    onPressed: () => onSubtitleDelayChanged!(
                      subtitleDelay - const Duration(milliseconds: 500),
                    ),
                    child: const Text('-0.5s'),
                  ),
                  M3EButton(
                    key: const ValueKey('subtitle-delay-minus-100'),
                    style: M3EButtonStyle.tonal,
                    size: M3EButtonSize.xs,
                    onPressed: () => onSubtitleDelayChanged!(
                      subtitleDelay - const Duration(milliseconds: 100),
                    ),
                    child: const Text('-0.1s'),
                  ),
                  M3EButton(
                    key: const ValueKey('subtitle-delay-reset'),
                    style: M3EButtonStyle.text,
                    size: M3EButtonSize.xs,
                    onPressed: () => onSubtitleDelayChanged!(Duration.zero),
                    child: const Text('0'),
                  ),
                  M3EButton(
                    key: const ValueKey('subtitle-delay-plus-100'),
                    style: M3EButtonStyle.tonal,
                    size: M3EButtonSize.xs,
                    onPressed: () => onSubtitleDelayChanged!(
                      subtitleDelay + const Duration(milliseconds: 100),
                    ),
                    child: const Text('+0.1s'),
                  ),
                  M3EButton(
                    key: const ValueKey('subtitle-delay-plus-500'),
                    style: M3EButtonStyle.tonal,
                    size: M3EButtonSize.xs,
                    onPressed: () => onSubtitleDelayChanged!(
                      subtitleDelay + const Duration(milliseconds: 500),
                    ),
                    child: const Text('+0.5s'),
                  ),
                ],
              ),
            ],
            if (onStyleChanged != null) ...<Widget>[
              const VenireDivider(height: 16),
              _LabeledSlider(
                label: labels.subSize,
                value: style.sizeEm,
                min: 0.5,
                max: 3,
                onChanged: (v) => onStyleChanged!(
                  VideoSubtitleStyle(
                    sizeEm: v,
                    colorHex: style.colorHex,
                    backgroundOpacityPercent: style.backgroundOpacityPercent,
                    bottomPercent: style.bottomPercent,
                  ),
                ),
              ),
              _LabeledSlider(
                label: labels.subBg,
                value: style.backgroundOpacityPercent.toDouble(),
                min: 0,
                max: 100,
                onChanged: (v) => onStyleChanged!(
                  VideoSubtitleStyle(
                    sizeEm: style.sizeEm,
                    colorHex: style.colorHex,
                    backgroundOpacityPercent: v.round(),
                    bottomPercent: style.bottomPercent,
                  ),
                ),
              ),
              _LabeledSlider(
                label: labels.subBottom,
                value: style.bottomPercent.toDouble(),
                min: 0,
                max: 30,
                onChanged: (v) => onStyleChanged!(
                  VideoSubtitleStyle(
                    sizeEm: style.sizeEm,
                    colorHex: style.colorHex,
                    backgroundOpacityPercent: style.backgroundOpacityPercent,
                    bottomPercent: v.round(),
                  ),
                ),
              ),
              const SizedBox(height: 6),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: <Widget>[
                  for (final color in const <String>[
                    'ffffff',
                    'ffe066',
                    '7cc4ff',
                    'ff8a8a',
                    'a6e3a1',
                  ]) ...[
                    _ColorDot(
                      hex: color,
                      selected: style.colorHex == color,
                      onTap: () => onStyleChanged!(
                        VideoSubtitleStyle(
                          sizeEm: style.sizeEm,
                          colorHex: color,
                          backgroundOpacityPercent:
                              style.backgroundOpacityPercent,
                          bottomPercent: style.bottomPercent,
                        ),
                      ),
                    ),
                    if (color != 'a6e3a1') const SizedBox(width: 6),
                  ],
                ],
              ),
              const SizedBox(height: 6),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: <Widget>[
                  SizedBox(
                    width: 132,
                    height: 36,
                    child: M3EButton(
                      style: M3EButtonStyle.tonal,
                      size: M3EButtonSize.xs,
                      onPressed: () => onStyleChanged!(
                        const VideoSubtitleStyle(
                          sizeEm: 1.6,
                          colorHex: 'ffe066',
                          backgroundOpacityPercent: 70,
                          bottomPercent: 5,
                        ),
                      ),
                      child: Text(labels.subLargeYellow),
                    ),
                  ),
                  const SizedBox(width: 8),
                  SizedBox(
                    width: 88,
                    height: 36,
                    child: M3EButton(
                      style: M3EButtonStyle.text,
                      size: M3EButtonSize.xs,
                      onPressed: () =>
                          onStyleChanged!(const VideoSubtitleStyle()),
                      child: Text(labels.reset),
                    ),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _ColorDot extends StatelessWidget {
  const _ColorDot({
    required this.hex,
    required this.selected,
    required this.onTap,
  });

  final String hex;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final parsed = int.tryParse(hex, radix: 16) ?? 0xFFFFFF;
    final color = Color(0xFF000000 | parsed);
    return SizedBox(
      width: 40,
      height: 40,
      child: Tooltip(
        message: '#$hex',
        child: M3EIconButton(
          semanticLabel: '#$hex',
          variant: selected
              ? M3EIconButtonVariant.tonal
              : M3EIconButtonVariant.outlined,
          size: M3EIconButtonSize.xs,
          isSelected: selected,
          onPressed: onTap,
          icon: CircleAvatar(radius: 10, backgroundColor: color),
          selectedIcon: CircleAvatar(
            radius: 10,
            backgroundColor: color,
            child: GlyphIcon(AppGlyphs.check, size: 14, color: ThemeData.estimateBrightnessForColor(color) ==
                      Brightness.light
                  ? Colors.black
                  : Colors.white),
          ),
        ),
      ),
    );
  }
}

class _FilterPanel extends StatelessWidget {
  const _FilterPanel({
    required this.filter,
    required this.labels,
    required this.onChanged,
  });

  final VideoFilterState filter;
  final VideoLabels labels;
  final ValueChanged<VideoFilterState> onChanged;

  @override
  Widget build(BuildContext context) {
    Widget row(String label, int value, void Function(int) set) =>
        _LabeledSlider(
          label: label,
          value: value.toDouble(),
          min: 0,
          max: 200,
          onChanged: (v) => set(v.round()),
        );
    return Padding(
      padding: const EdgeInsets.all(12),
      child: SizedBox(
        width: 260,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            row(
              labels.brightness,
              filter.brightness,
              (v) => onChanged(filter.copyWith(brightness: v)),
            ),
            row(
              labels.contrast,
              filter.contrast,
              (v) => onChanged(filter.copyWith(contrast: v)),
            ),
            row(
              labels.saturation,
              filter.saturation,
              (v) => onChanged(filter.copyWith(saturation: v)),
            ),
            const SizedBox(height: 6),
            Align(
              alignment: Alignment.centerLeft,
              child: M3EButton(
                style: M3EButtonStyle.text,
                size: M3EButtonSize.xs,
                onPressed: () => onChanged(VideoFilterState.neutral),
                child: Text(labels.resetFilters),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _LabeledSlider extends StatelessWidget {
  const _LabeledSlider({
    required this.label,
    required this.value,
    required this.min,
    required this.max,
    required this.onChanged,
  });

  final String label;
  final double value;
  final double min;
  final double max;
  final ValueChanged<double> onChanged;

  @override
  Widget build(BuildContext context) {
    final textValue = value == value.roundToDouble()
        ? '${value.round()}'
        : value.toStringAsFixed(2);
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 4),
          child: Row(
            children: <Widget>[
              Expanded(
                child: Text(
                  label,
                  style: Theme.of(context).textTheme.labelLarge,
                ),
              ),
              Text(
                textValue,
                style: Theme.of(context).textTheme.labelLarge?.copyWith(
                  color: Theme.of(context).colorScheme.onSurfaceVariant,
                ),
              ),
            ],
          ),
        ),
        SizedBox(
          width: 240,
          height: 44,
          child: M3ESlider(
            value: value.clamp(min, max),
            min: min,
            max: max,
            size: M3ESliderSize.xs,
            semanticLabel: label,
            label: textValue,
            onChanged: onChanged,
          ),
        ),
      ],
    );
  }
}
