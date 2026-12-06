import 'package:flutter/material.dart';

import 'fushi_novel_reader_preferences.dart';

/// Fushi 原地嵌入式小说阅读器设置面板（供 Ptilo「阅读器与操作」设置页与阅读器内底栏共用）。
class FushiEmbeddedNovelReaderSettingsPanel extends StatelessWidget {
  const FushiEmbeddedNovelReaderSettingsPanel({
    super.key,
    required this.preferences,
  });

  final FushiNovelReaderPreferences preferences;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return ListenableBuilder(
      listenable: preferences,
      builder: (context, _) => Card(
        margin: EdgeInsets.zero,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(
                    Icons.auto_stories_rounded,
                    size: 20,
                    color: scheme.primary,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Fushi 小说阅读器排版与朗读（统一配置源）',
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  const Chip(
                    visualDensity: VisualDensity.compact,
                    label: Text('Fushi 直连'),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              Text(
                '字号、行距、护眼配色、页边距、TTS 语速与断点恢复实时同步至嵌入式小说阅读器。',
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: scheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final preset in FushiNovelThemePreset.values)
                    ChoiceChip(
                      key: ValueKey('fushi_novel_theme_${preset.name}'),
                      label: Text(preset.label),
                      selected: preferences.themePreset == preset,
                      onSelected: (_) => preferences.setThemePreset(preset),
                    ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  const SizedBox(width: 68, child: Text('正文字号')),
                  Expanded(
                    child: Slider(
                      value: preferences.fontSize,
                      min: 13,
                      max: 28,
                      divisions: 15,
                      label: '${preferences.fontSize.round()}sp',
                      onChanged: preferences.setFontSize,
                    ),
                  ),
                  SizedBox(
                    width: 44,
                    child: Text(
                      '${preferences.fontSize.round()}sp',
                      textAlign: TextAlign.end,
                    ),
                  ),
                ],
              ),
              Row(
                children: [
                  const SizedBox(width: 68, child: Text('行间距')),
                  Expanded(
                    child: Slider(
                      value: preferences.lineHeight,
                      min: 1.4,
                      max: 2.4,
                      divisions: 10,
                      label: preferences.lineHeight.toStringAsFixed(2),
                      onChanged: preferences.setLineHeight,
                    ),
                  ),
                  SizedBox(
                    width: 44,
                    child: Text(
                      preferences.lineHeight.toStringAsFixed(2),
                      textAlign: TextAlign.end,
                    ),
                  ),
                ],
              ),
              Row(
                children: [
                  const SizedBox(width: 68, child: Text('左右页距')),
                  Expanded(
                    child: Slider(
                      value: preferences.horizontalPadding,
                      min: 14,
                      max: 56,
                      divisions: 14,
                      label: '${preferences.horizontalPadding.round()}dp',
                      onChanged: preferences.setHorizontalPadding,
                    ),
                  ),
                  SizedBox(
                    width: 44,
                    child: Text(
                      '${preferences.horizontalPadding.round()}dp',
                      textAlign: TextAlign.end,
                    ),
                  ),
                ],
              ),
              Row(
                children: [
                  const SizedBox(width: 68, child: Text('朗读语速')),
                  Expanded(
                    child: Slider(
                      value: preferences.ttsSpeed,
                      min: 0.75,
                      max: 2.0,
                      divisions: 5,
                      label: '${preferences.ttsSpeed.toStringAsFixed(2)}x',
                      onChanged: preferences.setTtsSpeed,
                    ),
                  ),
                  SizedBox(
                    width: 44,
                    child: Text(
                      '${preferences.ttsSpeed.toStringAsFixed(2)}x',
                      textAlign: TextAlign.end,
                    ),
                  ),
                ],
              ),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('每次静默自动恢复上次阅读进度'),
                value: preferences.autoRestoreProgress,
                onChanged: preferences.setAutoRestoreProgress,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
