import 'package:flutter/material.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_novel_reader/venire_novel_reader.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

/// 小说阅读隔离模块（ADR-0025 §2.4）：只装配 `venire_novel_reader`，
/// 排版偏好由包内 [NovelReaderTypographyPreferences] 持有，不依赖 Fushi。
final class NovelModule
    implements VenireUiModule, VenireEmbeddedNovelReaderProvider {
  NovelModule();

  final NovelReaderTypographyPreferences _preferences =
      NovelReaderTypographyPreferences();

  @visibleForTesting
  NovelReaderTypographyPreferences get preferencesForTest => _preferences;

  @override
  ModuleDescriptor get descriptor => const ModuleDescriptor(
    id: 'novel',
    displayName: '小说',
    summary: 'Rust 分页小说阅读器（venire_novel_core）',
    capabilities: {ModuleCapability.novelReader},
  );

  @override
  IconData get icon => Icons.menu_book_rounded;

  @override
  Future<void> initialize(CapabilityDispatcher dispatcher) async {}

  @override
  Future<void> dispose() async => _preferences.dispose();

  @override
  Widget? buildNovelReader(BuildContext context, OpenNovelRequest request) =>
      NovelReaderView(
        contentText: request.contentText,
        preferences: _preferences,
      );

  @override
  Widget? buildNovelReaderSettings(BuildContext context) =>
      ListenableBuilder(
        listenable: _preferences,
        builder: (context, _) => ListView(
          shrinkWrap: true,
          padding: const EdgeInsets.all(16),
          children: [
            _slider('字号', _preferences.fontSize, 12, 40,
                _preferences.setFontSize, (v) => v.toStringAsFixed(0)),
            _slider('行高', _preferences.lineHeight,
                NovelReaderTypographyPreferences.minLineHeight,
                NovelReaderTypographyPreferences.maxLineHeight,
                _preferences.setLineHeight, (v) => v.toStringAsFixed(2)),
            _slider('字距', _preferences.letterSpacing, -1, 4,
                _preferences.setLetterSpacing, (v) => v.toStringAsFixed(1)),
            _slider('左右边距', _preferences.horizontalPadding, 0, 96,
                _preferences.setHorizontalPadding, (v) => v.toStringAsFixed(0)),
          ],
        ),
      );

  Widget _slider(
    String label,
    double value,
    double min,
    double max,
    ValueChanged<double> onChanged,
    String Function(double) fmt,
  ) => Row(
    children: [
      SizedBox(width: 72, child: Text(label)),
      Expanded(
        child: Slider(
          value: value.clamp(min, max).toDouble(),
          min: min,
          max: max,
          label: fmt(value),
          onChanged: onChanged,
        ),
      ),
      SizedBox(width: 44, child: Text(fmt(value), textAlign: TextAlign.end)),
    ],
  );

  @override
  Future<CapabilityResult> handleCapability(CapabilityRequest request) async {
    if (request is OpenNovelRequest) {
      return CapabilityResult.ok(
        handledByModuleId: descriptor.id,
        payload: {'uri': request.uri, 'title': request.title},
      );
    }
    return CapabilityResult.unhandled('Novel 暂不处理 ${request.runtimeType}');
  }

  @override
  Widget buildWorkspace(BuildContext context, CapabilityDispatcher dispatcher) =>
      Center(child: Text(descriptor.summary));
}
