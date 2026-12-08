import 'package:flutter/material.dart';

/// Fushi 小说阅读器护眼配色预设（对齐原版 Ptilo 小说阅读器排版定制）。
enum FushiNovelThemePreset {
  system('跟随系统'),
  sepia('暖纸护眼'),
  sage('豆沙柔绿'),
  amoled('暗夜纯黑');

  const FushiNovelThemePreset(this.label);
  final String label;

  Color? backgroundColor(ColorScheme scheme) => switch (this) {
    FushiNovelThemePreset.system => null,
    FushiNovelThemePreset.sepia => const Color(0xFFF6EFE2),
    FushiNovelThemePreset.sage => const Color(0xFFE7F0E5),
    FushiNovelThemePreset.amoled => const Color(0xFF0A0A0A),
  };

  Color? foregroundColor(ColorScheme scheme) => switch (this) {
    FushiNovelThemePreset.system => null,
    FushiNovelThemePreset.sepia => const Color(0xFF33291E),
    FushiNovelThemePreset.sage => const Color(0xFF1F3021),
    FushiNovelThemePreset.amoled => const Color(0xFFE6E6E6),
  };

  Color resolvePaper(ColorScheme scheme) =>
      backgroundColor(scheme) ?? scheme.surface;

  Color resolveInk(ColorScheme scheme) =>
      foregroundColor(scheme) ?? scheme.onSurface;
}

/// 小说阅读引擎开关 `novelReader.engine`（ADR-0025 §2.4），未配置默认 legacy。
enum FushiNovelReaderEngine { legacy, rust }

/// 兼容 `fushi_novel_reader_panels.dart` 的纸张主题类型别名。
typedef FushiNovelPaperTheme = FushiNovelThemePreset;

/// Fushi 小说阅读器排版、护眼配色、TTS 语速、段距、翻译开关与断点进度单源状态：
/// 设置页、Expressive 面板与嵌入式小说阅读器实时双向同步。
final class FushiNovelReaderPreferences extends ChangeNotifier {
  double _fontSize = 17.0;
  double _lineHeight = 1.85;
  double _paragraphSpacing = 12.0;
  double _horizontalPadding = 28.0;
  double _ttsSpeed = 1.0;
  bool _autoRestoreProgress = true;
  bool _tapToTranslateEnabled = false;
  FushiNovelThemePreset _themePreset = FushiNovelThemePreset.system;
  FushiNovelReaderEngine _engine = FushiNovelReaderEngine.legacy;
  final Map<String, int> _savedPageByUri = <String, int>{};

  double get fontSize => _fontSize;
  double get lineHeight => _lineHeight;
  double get paragraphSpacing => _paragraphSpacing;
  double get horizontalPadding => _horizontalPadding;
  double get ttsSpeed => _ttsSpeed;
  bool get autoRestoreProgress => _autoRestoreProgress;
  bool get tapToTranslateEnabled => _tapToTranslateEnabled;
  FushiNovelThemePreset get themePreset => _themePreset;
  FushiNovelPaperTheme get paperTheme => _themePreset;
  FushiNovelReaderEngine get engine => _engine;

  int? savedPageFor(String uri) => _savedPageByUri[uri];

  void savePageFor(String uri, int page) {
    if (uri.trim().isEmpty || page < 0) return;
    _savedPageByUri[uri] = page;
  }

  void setFontSize(double value) {
    final next = value.clamp(13.0, 28.0);
    if ((next - _fontSize).abs() < 0.01) return;
    _fontSize = next;
    notifyListeners();
  }

  void setLineHeight(double value) {
    final next = value.clamp(1.4, 2.4);
    if ((next - _lineHeight).abs() < 0.01) return;
    _lineHeight = next;
    notifyListeners();
  }

  void setParagraphSpacing(double value) {
    final next = value.clamp(6.0, 28.0);
    if ((next - _paragraphSpacing).abs() < 0.5) return;
    _paragraphSpacing = next;
    notifyListeners();
  }

  void setHorizontalPadding(double value) {
    final next = value.clamp(12.0, 56.0);
    if ((next - _horizontalPadding).abs() < 0.5) return;
    _horizontalPadding = next;
    notifyListeners();
  }

  void setTtsSpeed(double value) {
    final next = value.clamp(0.75, 2.0);
    if ((next - _ttsSpeed).abs() < 0.01) return;
    _ttsSpeed = next;
    notifyListeners();
  }

  void setThemePreset(FushiNovelThemePreset preset) {
    if (preset == _themePreset) return;
    _themePreset = preset;
    notifyListeners();
  }

  void setPaperTheme(FushiNovelPaperTheme preset) => setThemePreset(preset);

  void setAutoRestoreProgress(bool value) {
    if (value == _autoRestoreProgress) return;
    _autoRestoreProgress = value;
    notifyListeners();
  }

  void setTapToTranslateEnabled(bool value) {
    if (value == _tapToTranslateEnabled) return;
    _tapToTranslateEnabled = value;
    notifyListeners();
  }

  void setEngine(FushiNovelReaderEngine value) {
    if (value == _engine) return;
    _engine = value;
    notifyListeners();
  }
}
