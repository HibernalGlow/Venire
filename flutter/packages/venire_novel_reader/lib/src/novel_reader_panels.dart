import 'package:flutter/material.dart';

import 'novel_typography.dart';

/// 自适应 Material 3 Expressive 面板容器（1:1 对齐 CMP 原版 `ReaderExpressiveSheet`）：
/// - 宽屏（>= 720dp）：右侧悬浮大圆角侧卡（实时预览左侧正文排版与纸张变化，不遮挡阅读区）；
/// - 窄屏（< 720dp）：底部 32dp 圆顶抽屉 + 顶部拖拽胶囊。
class NovelExpressiveSheet extends StatelessWidget {
  const NovelExpressiveSheet({
    super.key,
    required this.title,
    required this.isWide,
    required this.onClose,
    required this.child,
  });

  final String title;
  final bool isWide;
  final VoidCallback onClose;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final media = MediaQuery.of(context);

    final cardShape = isWide
        ? RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(28),
            side: BorderSide(
              color: scheme.outlineVariant.withValues(alpha: 0.30),
            ),
          )
        : const RoundedRectangleBorder(
            borderRadius: BorderRadius.vertical(top: Radius.circular(32)),
          );

    final card = Material(
      color: scheme.surfaceContainerLow,
      elevation: 16,
      shadowColor: Colors.black.withValues(alpha: 0.28),
      shape: cardShape,
      clipBehavior: Clip.antiAlias,
      child: Padding(
        padding: EdgeInsets.fromLTRB(
          20,
          14,
          20,
          isWide ? 16 : media.padding.bottom + 16,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            if (!isWide) ...[
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: scheme.onSurfaceVariant.withValues(alpha: 0.34),
                    borderRadius: BorderRadius.circular(999),
                  ),
                ),
              ),
              const SizedBox(height: 10),
            ],
            Row(
              children: [
                Expanded(
                  child: Text(
                    title,
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w700,
                      color: scheme.onSurface,
                    ),
                  ),
                ),
                Tooltip(
                  message: '关闭',
                  child: Material(
                    color: scheme.secondaryContainer,
                    shape: const CircleBorder(),
                    clipBehavior: Clip.antiAlias,
                    child: InkWell(
                      key: const ValueKey('novel_reader_sheet_close_btn'),
                      onTap: onClose,
                      child: SizedBox(
                        width: 34,
                        height: 34,
                        child: Icon(
                          Icons.close_rounded,
                          size: 18,
                          color: scheme.onSecondaryContainer,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Expanded(child: child),
          ],
        ),
      ),
    );

    return Positioned.fill(
      child: Stack(
        children: [
          GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: onClose,
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              color: Colors.black.withValues(alpha: isWide ? 0.22 : 0.45),
            ),
          ),
          Align(
            alignment: isWide ? Alignment.centerRight : Alignment.bottomCenter,
            child: Padding(
              padding: isWide
                  ? EdgeInsets.fromLTRB(
                      18,
                      media.padding.top + 18,
                      18,
                      media.padding.bottom + 18,
                    )
                  : EdgeInsets.only(bottom: media.viewInsets.bottom),
              child: ConstrainedBox(
                constraints: BoxConstraints(
                  maxWidth: isWide ? 380 : 680,
                  maxHeight: isWide
                      ? media.size.height * 0.88
                      : media.size.height * 0.72,
                ),
                child: SizedBox(
                  width: isWide ? 380 : double.infinity,
                  height: isWide
                      ? media.size.height * 0.88
                      : media.size.height * 0.68,
                  child: card,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// M3E 分段胶囊切换条（选中时圆角形变为全圆胶囊 + primaryContainer）。
class NovelExpressiveSegmentedTabs extends StatelessWidget {
  const NovelExpressiveSegmentedTabs({
    super.key,
    required this.labels,
    required this.selectedIndex,
    required this.onSelect,
  });

  final List<String> labels;
  final int selectedIndex;
  final ValueChanged<int> onSelect;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Row(
      children: [
        for (var i = 0; i < labels.length; i++) ...[
          if (i > 0) const SizedBox(width: 4),
          Expanded(
            child: _SegmentPillItem(
              label: labels[i],
              selected: i == selectedIndex,
              isFirst: i == 0,
              isLast: i == labels.length - 1,
              scheme: scheme,
              onTap: () => onSelect(i),
            ),
          ),
        ],
      ],
    );
  }
}

class _SegmentPillItem extends StatelessWidget {
  const _SegmentPillItem({
    required this.label,
    required this.selected,
    required this.isFirst,
    required this.isLast,
    required this.scheme,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final bool isFirst;
  final bool isLast;
  final ColorScheme scheme;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final radius = selected
        ? BorderRadius.circular(999)
        : BorderRadius.horizontal(
            left: Radius.circular(isFirst ? 20 : 8),
            right: Radius.circular(isLast ? 20 : 8),
          );
    return AnimatedContainer(
      duration: const Duration(milliseconds: 200),
      curve: const Cubic(0.22, 1.0, 0.36, 1.0),
      decoration: BoxDecoration(
        color: selected ? scheme.primaryContainer : scheme.surfaceContainer,
        borderRadius: radius,
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: radius,
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
            child: Text(
              label,
              textAlign: TextAlign.center,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.labelMedium?.copyWith(
                fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                color: selected
                    ? scheme.onPrimaryContainer
                    : scheme.onSurfaceVariant,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// CMP 原版 3 分页 Material 3 Expressive 排版与主题面板（外观主题 / 排版参数 / 朗读与辅助）。
class NovelTypographySettingsPanel extends StatefulWidget {
  const NovelTypographySettingsPanel({
    super.key,
    required this.preferences,
    this.initialSection = 0,
    this.compact = false,
  });

  final NovelReaderTypographyPreferences preferences;
  final int initialSection;
  final bool compact;

  @override
  State<NovelTypographySettingsPanel> createState() =>
      _NovelTypographySettingsPanelState();
}

class _NovelTypographySettingsPanelState
    extends State<NovelTypographySettingsPanel> {
  late int _section;

  @override
  void initState() {
    super.initState();
    _section = widget.initialSection.clamp(0, 2);
  }

  @override
  void didUpdateWidget(covariant NovelTypographySettingsPanel oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.initialSection != widget.initialSection) {
      _section = widget.initialSection.clamp(0, 2);
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.preferences,
      builder: (context, _) {
        final content = switch (_section) {
          0 => _buildAppearanceSection(context),
          1 => _buildTypographySection(context),
          _ => _buildAssistSection(context),
        };
        if (widget.compact) {
          return Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              NovelExpressiveSegmentedTabs(
                labels: const ['外观主题', '排版参数', '朗读与辅助'],
                selectedIndex: _section,
                onSelect: (i) => setState(() => _section = i),
              ),
              const SizedBox(height: 12),
              content,
            ],
          );
        }
        return Column(
          children: [
            NovelExpressiveSegmentedTabs(
              labels: const ['外观主题', '排版参数', '朗读与辅助'],
              selectedIndex: _section,
              onSelect: (i) => setState(() => _section = i),
            ),
            const SizedBox(height: 12),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.only(bottom: 12),
                child: content,
              ),
            ),
          ],
        );
      },
    );
  }

  Widget _buildAppearanceSection(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final prefs = widget.preferences;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          '纸张与夜间主题',
          style: Theme.of(context).textTheme.titleSmall?.copyWith(
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 10),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              for (final preset in NovelPaperPreset.values) ...[
                _PaperThemeSwatch(
                  preset: preset,
                  selected: prefs.themePreset == preset,
                  paperColor: preset.resolvePaper(scheme),
                  inkColor: preset.resolveInk(scheme),
                  onTap: () => prefs.setThemePreset(preset),
                ),
                const SizedBox(width: 8),
              ],
            ],
          ),
        ),
        const SizedBox(height: 14),
        _PillOptionsGroup<NovelReadingMode>(
          label: '翻页与版面模式',
          selected: prefs.readingMode,
          options: [for (final m in NovelReadingMode.values) (m, m.label)],
          onSelected: prefs.setReadingMode,
        ),
        const SizedBox(height: 12),
        _ExpressiveSliderCard(
          label: '夜间压暗',
          valueText: '${(prefs.dimLevel * 100).round()}%',
          value: prefs.dimLevel,
          min: 0,
          max: 0.65,
          onChanged: prefs.setDimLevel,
        ),
        const SizedBox(height: 10),
        _ExpressiveSwitchCard(
          label: '双击段落弹出原文/翻译',
          value: prefs.tapToTranslateEnabled,
          onChanged: prefs.setTapToTranslateEnabled,
        ),
      ],
    );
  }

  Widget _buildTypographySection(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final prefs = widget.preferences;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: scheme.surfaceContainer,
            borderRadius: BorderRadius.circular(16),
          ),
          child: Column(
            children: [
              Row(
                children: [
                  Text(
                    '字号',
                    style: Theme.of(context).textTheme.labelLarge?.copyWith(
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const Spacer(),
                  FilledButton.tonal(
                    style: FilledButton.styleFrom(
                      shape: const StadiumBorder(),
                      minimumSize: const Size(44, 32),
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                    ),
                    onPressed: () => prefs.setFontSize(prefs.fontSize - 1),
                    child: const Text('A-'),
                  ),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 10),
                    child: Text(
                      '${prefs.fontSize.round()} sp',
                      style: Theme.of(context).textTheme.labelLarge?.copyWith(
                        color: scheme.primary,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  FilledButton.tonal(
                    style: FilledButton.styleFrom(
                      shape: const StadiumBorder(),
                      minimumSize: const Size(44, 32),
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                    ),
                    onPressed: () => prefs.setFontSize(prefs.fontSize + 1),
                    child: const Text('A+'),
                  ),
                ],
              ),
              Slider(
                value: prefs.fontSize.clamp(12, 40),
                min: 12,
                max: 40,
                onChanged: (v) => prefs.setFontSize(v.roundToDouble()),
              ),
            ],
          ),
        ),
        const SizedBox(height: 10),
        _ExpressiveSliderCard(
          label: '行距',
          valueText: '${prefs.lineHeight.toStringAsFixed(2)}x',
          value: prefs.lineHeight,
          min: NovelReaderTypographyPreferences.minLineHeight,
          max: NovelReaderTypographyPreferences.maxLineHeight,
          onChanged: prefs.setLineHeight,
        ),
        const SizedBox(height: 10),
        _ExpressiveSliderCard(
          label: '段距',
          valueText: prefs.paragraphSpacing.toStringAsFixed(2),
          value: prefs.paragraphSpacing,
          min: 0,
          max: 2.0,
          onChanged: prefs.setParagraphSpacing,
        ),
        const SizedBox(height: 10),
        _ExpressiveSliderCard(
          label: '字距',
          valueText: '${prefs.letterSpacing.toStringAsFixed(1)} sp',
          value: prefs.letterSpacing,
          min: -1,
          max: 4,
          onChanged: prefs.setLetterSpacing,
        ),
        const SizedBox(height: 10),
        _ExpressiveSliderCard(
          label: '首行缩进',
          valueText: '${prefs.indentChars} 字',
          value: prefs.indentChars.toDouble(),
          min: 0,
          max: 4,
          divisions: 4,
          onChanged: (v) => prefs.setIndentChars(v.round()),
        ),
        const SizedBox(height: 10),
        _ExpressiveSliderCard(
          label: '左右边距',
          valueText: '${prefs.horizontalPadding.round()} dp',
          value: prefs.horizontalPadding,
          min: 0,
          max: 96,
          onChanged: prefs.setHorizontalPadding,
        ),
        const SizedBox(height: 10),
        _ExpressiveSliderCard(
          label: '正文最大宽度',
          valueText: '${prefs.maxContentWidth.round()} dp',
          value: prefs.maxContentWidth,
          min: 420,
          max: 1200,
          onChanged: prefs.setMaxContentWidth,
        ),
      ],
    );
  }

  Widget _buildAssistSection(BuildContext context) {
    final prefs = widget.preferences;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _ExpressiveSliderCard(
          label: '朗读语速',
          valueText: '${prefs.ttsSpeed.toStringAsFixed(2)}x',
          value: prefs.ttsSpeed,
          min: 0.5,
          max: 2.5,
          onChanged: prefs.setTtsSpeed,
        ),
        const SizedBox(height: 10),
        _ExpressiveSliderCard(
          label: '自动滚动速度',
          valueText: '${prefs.autoScrollSpeed.round()} dp/s',
          value: prefs.autoScrollSpeed,
          min: 16,
          max: 180,
          onChanged: prefs.setAutoScrollSpeed,
        ),
        const SizedBox(height: 10),
        _ExpressiveSliderCard(
          label: '护眼休息提醒',
          valueText: prefs.eyeCareMinutes == 0
              ? '已关闭'
              : '${prefs.eyeCareMinutes} 分钟',
          value: prefs.eyeCareMinutes.toDouble(),
          min: 0,
          max: 120,
          divisions: 12,
          onChanged: (v) => prefs.setEyeCareMinutes(v.round()),
        ),
        const SizedBox(height: 14),
        Align(
          alignment: Alignment.centerRight,
          child: OutlinedButton(
            style: OutlinedButton.styleFrom(shape: const StadiumBorder()),
            onPressed: prefs.resetDefaults,
            child: const Text('恢复默认阅读设置'),
          ),
        ),
      ],
    );
  }
}

class _PaperThemeSwatch extends StatelessWidget {
  const _PaperThemeSwatch({
    required this.preset,
    required this.selected,
    required this.paperColor,
    required this.inkColor,
    required this.onTap,
  });

  final NovelPaperPreset preset;
  final bool selected;
  final Color paperColor;
  final Color inkColor;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return InkWell(
      borderRadius: BorderRadius.circular(14),
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.all(4),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            AnimatedContainer(
              duration: const Duration(milliseconds: 180),
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                color: paperColor,
                shape: BoxShape.circle,
                border: Border.all(
                  width: selected ? 2.5 : 1.0,
                  color: selected ? scheme.primary : scheme.outlineVariant,
                ),
              ),
              alignment: Alignment.center,
              child: Text(
                selected ? '✓' : '文',
                style: Theme.of(context).textTheme.titleSmall?.copyWith(
                  color: inkColor,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
            const SizedBox(height: 4),
            Text(
              preset.label,
              maxLines: 1,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                color: selected ? scheme.primary : scheme.onSurfaceVariant,
                fontWeight: selected ? FontWeight.w700 : null,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _PillOptionsGroup<T> extends StatelessWidget {
  const _PillOptionsGroup({
    required this.label,
    required this.selected,
    required this.options,
    required this.onSelected,
  });

  final String label;
  final T selected;
  final List<(T, String)> options;
  final ValueChanged<T> onSelected;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: Theme.of(context).textTheme.labelLarge?.copyWith(
            fontWeight: FontWeight.w600,
          ),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final (value, title) in options)
              FilterChip(
                selected: selected == value,
                shape: const StadiumBorder(),
                label: Text(title),
                onSelected: (_) => onSelected(value),
              ),
          ],
        ),
      ],
    );
  }
}

class _ExpressiveSliderCard extends StatelessWidget {
  const _ExpressiveSliderCard({
    required this.label,
    required this.valueText,
    required this.value,
    required this.min,
    required this.max,
    required this.onChanged,
    this.divisions,
  });

  final String label;
  final String valueText;
  final double value;
  final double min;
  final double max;
  final ValueChanged<double> onChanged;
  final int? divisions;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.fromLTRB(14, 10, 14, 6),
      decoration: BoxDecoration(
        color: scheme.surfaceContainer,
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        children: [
          Row(
            children: [
              Text(
                label,
                style: Theme.of(context).textTheme.labelLarge?.copyWith(
                  fontWeight: FontWeight.w600,
                ),
              ),
              const Spacer(),
              Text(
                valueText,
                style: Theme.of(context).textTheme.labelMedium?.copyWith(
                  color: scheme.primary,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
          Slider(
            value: value.clamp(min, max).toDouble(),
            min: min,
            max: max,
            divisions: divisions,
            onChanged: onChanged,
          ),
        ],
      ),
    );
  }
}

class _ExpressiveSwitchCard extends StatelessWidget {
  const _ExpressiveSwitchCard({
    required this.label,
    required this.value,
    required this.onChanged,
  });

  final String label;
  final bool value;
  final ValueChanged<bool> onChanged;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
      decoration: BoxDecoration(
        color: scheme.surfaceContainer,
        borderRadius: BorderRadius.circular(16),
      ),
      child: Row(
        children: [
          Expanded(
            child: Text(label, style: Theme.of(context).textTheme.bodyMedium),
          ),
          Switch(value: value, onChanged: onChanged),
        ],
      ),
    );
  }
}
