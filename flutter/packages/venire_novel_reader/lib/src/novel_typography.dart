import 'dart:async';
import 'dart:convert';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:night_reader/core/fonts/app_font.dart';
import 'package:night_reader/features/reader/features/settings/reader_page_turn_speed.dart';
import 'package:night_reader_kernel/night_reader_kernel.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// 阅读翻页模式（ADR-0025 §3：滚动 / 仿真分页 / 宽屏双页）。
enum NovelReadingMode {
  scroll('连续滚动'),
  paginated('左右分页'),
  dualPage('宽屏双页');

  const NovelReadingMode(this.label);
  final String label;
}

/// 护眼纸张预设（对齐 CMP 原版 7 套纸张/夜间配色 + 跟随主题；默认深色避免纯黑刺眼）。
enum NovelPaperPreset {
  followTheme('跟随主题', null, null),
  sepia('羊皮纸', Color(0xFFF5E8CF), Color(0xFF5A4A38)),
  kraft('牛皮纸', Color(0xFFD9C49B), Color(0xFF3F3322)),
  warmPaper('牛油纸', Color(0xFFFDF6E3), Color(0xFF5C5343)),
  pureWhite('纯白', Color(0xFFFFFFFF), Color(0xFF333333)),
  eyeGreen('护眼绿', Color(0xFFC7EDCC), Color(0xFF2E3A2F)),
  softNight('柔暗夜', Color(0xFF1B1B1B), Color(0xFFBDBDBD)),
  inkBlack('炭黑', Color(0xFF000000), Color(0xFF9E9E9E));

  const NovelPaperPreset(this.label, this.paperColor, this.inkColor);

  final String label;
  final Color? paperColor;
  final Color? inkColor;

  bool isDarkFor(ColorScheme scheme) {
    final p = resolvePaper(scheme);
    return ThemeData.estimateBrightnessForColor(p) == Brightness.dark;
  }

  Color resolvePaper(ColorScheme scheme) {
    if (paperColor != null) return paperColor!;
    if (scheme.brightness == Brightness.dark) {
      // 避免纯黑背景导致正文孤立难读，提供柔和纸感深色底面。
      final s = scheme.surface;
      final lum = s.computeLuminance();
      return lum < 0.01 ? const Color(0xFF1B1D24) : s;
    }
    return scheme.surface;
  }

  Color resolveInk(ColorScheme scheme) {
    if (inkColor != null) return inkColor!;
    return scheme.onSurface;
  }
}

/// 阅读排版与超集偏好（ADR-0025 §2.4，包内自有，不依赖任何 module_*）。
/// 默认值与夹取范围照 Night Reader `reader_prefs_repository.dart` /
/// `reader_layout_constants.dart`。
final class NovelReaderTypographyPreferences extends ChangeNotifier {
  static const double minLineHeight = 1.2;
  static const double maxLineHeight = 3.0;
  static const double minTitleSpacing = 0.0;
  static const double maxTitleSpacing = 3.0;
  static const double minChapterSpacing = 0.0;
  static const double maxChapterSpacing = 5.0;
  static const int minLineChars = 10;
  static const int maxLineChars = 60;

  NovelReadingMode _readingMode = NovelReadingMode.dualPage;
  NovelPaperPreset _themePreset = NovelPaperPreset.followTheme;
  double _fontSize = 18.0;
  double _titleFontSize = 22.0;
  double _titleSpacing = 0.5;
  double _lineHeight = 1.65;
  double _paragraphSpacing = 0.6;
  double _chapterSpacing = 1.0;
  double _letterSpacing = 0.2;
  double _horizontalPadding = 24.0;
  int _indentChars = 2;
  int _lineChars = maxLineChars;
  bool _justifyText = true;
  bool _bodyBold = false;
  bool _titleBold = true;
  bool _titleCenter = false;
  AppFont _readerFont = AppFont.system;
  int _pageTurnOverlap = 1;
  ReaderPageTurnSpeed _pageTurnSpeed = ReaderPageTurnSpeed.normal;
  int _chineseConvert = 0;
  bool _showIllustrations = false;
  bool _volumeKeyPage = true;
  bool _volumeKeyReversed = false;
  List<int> _clickActions = ReaderTapAction.defaultGrid();
  double _maxContentWidth = 760.0;
  double _dimLevel = 0.0;
  double _ttsSpeed = 1.0;
  double _autoScrollSpeed = 48.0;
  bool _tapToTranslateEnabled = false;
  int _eyeCareMinutes = 0;
  Color? _paper;
  Color? _ink;

  NovelReadingMode get readingMode => _readingMode;
  NovelPaperPreset get themePreset => _themePreset;
  double get fontSize => _fontSize;
  double get titleFontSize => _titleFontSize;
  double get titleSpacing => _titleSpacing;
  double get lineHeight => _lineHeight;
  double get paragraphSpacing => _paragraphSpacing;
  double get chapterSpacing => _chapterSpacing;
  double get letterSpacing => _letterSpacing;
  double get horizontalPadding => _horizontalPadding;
  int get indentChars => _indentChars;
  int get lineChars => _lineChars;
  bool get justifyText => _justifyText;
  bool get bodyBold => _bodyBold;
  bool get titleBold => _titleBold;
  bool get titleCenter => _titleCenter;
  AppFont get readerFont => _readerFont;
  int get pageTurnOverlap => _pageTurnOverlap;
  ReaderPageTurnSpeed get pageTurnSpeed => _pageTurnSpeed;
  int get chineseConvert => _chineseConvert;
  bool get showIllustrations => _showIllustrations;
  bool get volumeKeyPage => _volumeKeyPage;
  bool get volumeKeyReversed => _volumeKeyReversed;
  List<int> get clickActions => List<int>.unmodifiable(_clickActions);
  bool get isClickActionsDefault {
    final defaults = ReaderTapAction.defaultGrid();
    for (var i = 0; i < defaults.length; i++) {
      if (_clickActions[i] != defaults[i]) return false;
    }
    return true;
  }

  double get maxContentWidth => _maxContentWidth;
  double get dimLevel => _dimLevel;
  double get ttsSpeed => _ttsSpeed;
  double get autoScrollSpeed => _autoScrollSpeed;
  bool get tapToTranslateEnabled => _tapToTranslateEnabled;
  int get eyeCareMinutes => _eyeCareMinutes;
  Color? get paper => _paper;
  Color? get ink => _ink;

  Color resolvePaper(ColorScheme scheme) =>
      _paper ?? _themePreset.resolvePaper(scheme);

  Color resolveInk(ColorScheme scheme) =>
      _ink ?? _themePreset.resolveInk(scheme);

  bool isDarkFor(ColorScheme scheme) =>
      ThemeData.estimateBrightnessForColor(resolvePaper(scheme)) ==
      Brightness.dark;

  static double normalizeLineHeight(double v) =>
      v.isFinite ? v.clamp(minLineHeight, maxLineHeight).toDouble() : 1.5;

  void _set(void Function() apply) {
    apply();
    notifyListeners();
    _scheduleSave();
  }

  static const String storageKey = 'venire.novel_reader.typography.v1';
  bool _restoring = false;
  bool _savePending = false;

  /// 同一轮事件里的多次修改合并成一次写入；不用 Timer，避免测试残留计时器。
  void _scheduleSave() {
    if (_restoring || _savePending) return;
    _savePending = true;
    scheduleMicrotask(() {
      _savePending = false;
      unawaited(_saveNow());
    });
  }

  Future<void> _saveNow() async {
    try {
      final sp = await SharedPreferences.getInstance();
      await sp.setString(storageKey, jsonEncode(toJson()));
    } catch (_) {}
  }

  /// 启动时恢复上次保存的偏好；读取失败保持默认值。
  Future<void> load() async {
    try {
      final sp = await SharedPreferences.getInstance();
      final raw = sp.getString(storageKey);
      if (raw == null) return;
      final m = jsonDecode(raw);
      if (m is Map<String, dynamic>) applyJson(m);
    } catch (_) {}
  }

  Map<String, dynamic> toJson() => {
    'readingMode': _readingMode.name,
    'themePreset': _themePreset.name,
    'fontSize': _fontSize,
    'titleFontSize': _titleFontSize,
    'titleSpacing': _titleSpacing,
    'lineHeight': _lineHeight,
    'paragraphSpacing': _paragraphSpacing,
    'chapterSpacing': _chapterSpacing,
    'letterSpacing': _letterSpacing,
    'horizontalPadding': _horizontalPadding,
    'indentChars': _indentChars,
    'lineChars': _lineChars,
    'justifyText': _justifyText,
    'bodyBold': _bodyBold,
    'titleBold': _titleBold,
    'titleCenter': _titleCenter,
    'readerFont': _readerFont.name,
    'pageTurnOverlap': _pageTurnOverlap,
    'pageTurnSpeed': _pageTurnSpeed.name,
    'chineseConvert': _chineseConvert,
    'showIllustrations': _showIllustrations,
    'volumeKeyPage': _volumeKeyPage,
    'volumeKeyReversed': _volumeKeyReversed,
    'clickActions': _clickActions,
    'maxContentWidth': _maxContentWidth,
    'dimLevel': _dimLevel,
    'ttsSpeed': _ttsSpeed,
    'autoScrollSpeed': _autoScrollSpeed,
    'tapToTranslateEnabled': _tapToTranslateEnabled,
    'eyeCareMinutes': _eyeCareMinutes,
    'paper': _paper?.toARGB32(),
    'ink': _ink?.toARGB32(),
  };

  @visibleForTesting
  void applyJson(Map<String, dynamic> m) {
    T? en<T extends Enum>(List<T> values, Object? v) {
      for (final e in values) {
        if (e.name == v) return e;
      }
      return null;
    }

    double d(String k, double cur) => (m[k] as num?)?.toDouble() ?? cur;
    int i(String k, int cur) => (m[k] as num?)?.toInt() ?? cur;
    bool b(String k, bool cur) => m[k] is bool ? m[k] as bool : cur;
    _restoring = true;
    try {
      _set(() {
        _readingMode =
            en(NovelReadingMode.values, m['readingMode']) ?? _readingMode;
        _themePreset =
            en(NovelPaperPreset.values, m['themePreset']) ?? _themePreset;
        _fontSize = d('fontSize', _fontSize);
        _titleFontSize = d('titleFontSize', _titleFontSize);
        _titleSpacing = d('titleSpacing', _titleSpacing);
        _lineHeight = normalizeLineHeight(d('lineHeight', _lineHeight));
        _paragraphSpacing = d('paragraphSpacing', _paragraphSpacing);
        _chapterSpacing = d('chapterSpacing', _chapterSpacing);
        _letterSpacing = d('letterSpacing', _letterSpacing);
        _horizontalPadding = d('horizontalPadding', _horizontalPadding);
        _indentChars = i('indentChars', _indentChars);
        _lineChars = i(
          'lineChars',
          _lineChars,
        ).clamp(minLineChars, maxLineChars);
        _justifyText = b('justifyText', _justifyText);
        _bodyBold = b('bodyBold', _bodyBold);
        _titleBold = b('titleBold', _titleBold);
        _titleCenter = b('titleCenter', _titleCenter);
        _readerFont = en(AppFont.values, m['readerFont']) ?? _readerFont;
        _pageTurnOverlap = i('pageTurnOverlap', _pageTurnOverlap);
        _pageTurnSpeed =
            en(ReaderPageTurnSpeed.values, m['pageTurnSpeed']) ??
            _pageTurnSpeed;
        _chineseConvert = i('chineseConvert', _chineseConvert);
        _showIllustrations = b('showIllustrations', _showIllustrations);
        _volumeKeyPage = b('volumeKeyPage', _volumeKeyPage);
        _volumeKeyReversed = b('volumeKeyReversed', _volumeKeyReversed);
        final ca = m['clickActions'];
        if (ca is List && ca.length == _clickActions.length) {
          _clickActions = [
            for (final v in ca)
              ReaderTapAction.fromCode((v as num).toInt()).code,
          ];
        }
        _maxContentWidth = d('maxContentWidth', _maxContentWidth);
        _dimLevel = d('dimLevel', _dimLevel);
        _ttsSpeed = d('ttsSpeed', _ttsSpeed);
        _autoScrollSpeed = d('autoScrollSpeed', _autoScrollSpeed);
        _tapToTranslateEnabled = b(
          'tapToTranslateEnabled',
          _tapToTranslateEnabled,
        );
        _eyeCareMinutes = i('eyeCareMinutes', _eyeCareMinutes);
        final pv = m['paper'], iv = m['ink'];
        _paper = pv is int ? Color(pv) : null;
        _ink = iv is int ? Color(iv) : null;
      });
    } finally {
      _restoring = false;
    }
  }

  void setReadingMode(NovelReadingMode mode) {
    if (mode != _readingMode) _set(() => _readingMode = mode);
  }

  void setThemePreset(NovelPaperPreset preset) {
    if (preset != _themePreset || _paper != null || _ink != null) {
      _set(() {
        _themePreset = preset;
        _paper = null;
        _ink = null;
      });
    }
  }

  void toggleDayNight(Brightness currentBrightness) {
    if (currentBrightness == Brightness.dark) {
      setThemePreset(NovelPaperPreset.warmPaper);
    } else {
      setThemePreset(NovelPaperPreset.softNight);
    }
  }

  void setFontSize(double v) {
    final n = v.clamp(12.0, 40.0).toDouble();
    if ((n - _fontSize).abs() >= 0.01) _set(() => _fontSize = n);
  }

  void setTitleFontSize(double v) {
    final n = v.clamp(14.0, 48.0).toDouble();
    if ((n - _titleFontSize).abs() >= 0.01) _set(() => _titleFontSize = n);
  }

  void setTitleSpacing(double v) {
    final n = v.clamp(minTitleSpacing, maxTitleSpacing).toDouble();
    if ((n - _titleSpacing).abs() >= 0.05) _set(() => _titleSpacing = n);
  }

  void setLineHeight(double v) {
    final n = normalizeLineHeight(v);
    if ((n - _lineHeight).abs() >= 0.01) _set(() => _lineHeight = n);
  }

  void setParagraphSpacing(double v) {
    final n = v.clamp(0.0, 2.0).toDouble();
    if ((n - _paragraphSpacing).abs() >= 0.01) {
      _set(() => _paragraphSpacing = n);
    }
  }

  void setChapterSpacing(double v) {
    final n = v.clamp(minChapterSpacing, maxChapterSpacing).toDouble();
    if ((n - _chapterSpacing).abs() >= 0.05) _set(() => _chapterSpacing = n);
  }

  void setLetterSpacing(double v) {
    final n = v.clamp(-1.0, 4.0).toDouble();
    if ((n - _letterSpacing).abs() >= 0.01) _set(() => _letterSpacing = n);
  }

  void setHorizontalPadding(double v) {
    final n = v.clamp(0.0, 96.0).toDouble();
    if ((n - _horizontalPadding).abs() >= 0.5) {
      _set(() => _horizontalPadding = n);
    }
  }

  void setIndentChars(int chars) {
    final n = chars.clamp(0, 4);
    if (n != _indentChars) _set(() => _indentChars = n);
  }

  void setLineChars(int chars) {
    final n = chars.clamp(minLineChars, maxLineChars);
    if (n != _lineChars) _set(() => _lineChars = n);
  }

  void setJustifyText(bool enabled) {
    if (enabled != _justifyText) _set(() => _justifyText = enabled);
  }

  void setBodyBold(bool enabled) {
    if (enabled != _bodyBold) _set(() => _bodyBold = enabled);
  }

  void setTitleBold(bool enabled) {
    if (enabled != _titleBold) _set(() => _titleBold = enabled);
  }

  void setTitleCenter(bool enabled) {
    if (enabled != _titleCenter) _set(() => _titleCenter = enabled);
  }

  void setReaderFont(AppFont font) {
    if (font != _readerFont) _set(() => _readerFont = font);
  }

  void setPageTurnOverlap(int lines) {
    final n = lines.clamp(0, 3);
    if (n != _pageTurnOverlap) _set(() => _pageTurnOverlap = n);
  }

  void setPageTurnSpeed(ReaderPageTurnSpeed speed) {
    if (speed != _pageTurnSpeed) _set(() => _pageTurnSpeed = speed);
  }

  void setChineseConvert(int mode) {
    final n = mode.clamp(0, 2);
    if (n != _chineseConvert) _set(() => _chineseConvert = n);
  }

  void setShowIllustrations(bool enabled) {
    if (enabled != _showIllustrations) {
      _set(() => _showIllustrations = enabled);
    }
  }

  void setVolumeKeyPage(bool enabled) {
    if (enabled != _volumeKeyPage) _set(() => _volumeKeyPage = enabled);
  }

  void setVolumeKeyReversed(bool enabled) {
    if (enabled != _volumeKeyReversed) {
      _set(() => _volumeKeyReversed = enabled);
    }
  }

  void setClickAction(int zone, int actionCode) {
    if (zone < 0 || zone >= _clickActions.length) return;
    final normalized = ReaderTapAction.fromCode(actionCode).code;
    if (_clickActions[zone] == normalized) return;
    _set(() {
      _clickActions = List<int>.from(_clickActions)..[zone] = normalized;
    });
  }

  void resetClickActions() {
    if (isClickActionsDefault) return;
    _set(() => _clickActions = ReaderTapAction.defaultGrid());
  }

  void setMaxContentWidth(double v) {
    final n = v.clamp(420.0, 1200.0).toDouble();
    if ((n - _maxContentWidth).abs() >= 1.0) _set(() => _maxContentWidth = n);
  }

  void setDimLevel(double v) {
    final n = v.clamp(0.0, 0.65).toDouble();
    if ((n - _dimLevel).abs() >= 0.01) _set(() => _dimLevel = n);
  }

  void setTtsSpeed(double v) {
    final n = v.clamp(0.5, 2.5).toDouble();
    if ((n - _ttsSpeed).abs() >= 0.01) _set(() => _ttsSpeed = n);
  }

  void setAutoScrollSpeed(double v) {
    final n = v.clamp(16.0, 180.0).toDouble();
    if ((n - _autoScrollSpeed).abs() >= 0.5) _set(() => _autoScrollSpeed = n);
  }

  void setTapToTranslateEnabled(bool enabled) {
    if (enabled != _tapToTranslateEnabled) {
      _set(() => _tapToTranslateEnabled = enabled);
    }
  }

  void setEyeCareMinutes(int minutes) {
    final n = minutes.clamp(0, 120);
    if (n != _eyeCareMinutes) _set(() => _eyeCareMinutes = n);
  }

  void setColors({Color? paper, Color? ink}) => _set(() {
    _paper = paper;
    _ink = ink;
  });

  void resetDefaults() => _set(() {
    _readingMode = NovelReadingMode.dualPage;
    _themePreset = NovelPaperPreset.followTheme;
    _fontSize = 18.0;
    _titleFontSize = 22.0;
    _titleSpacing = 0.5;
    _lineHeight = 1.65;
    _paragraphSpacing = 0.6;
    _chapterSpacing = 1.0;
    _letterSpacing = 0.2;
    _horizontalPadding = 24.0;
    _indentChars = 2;
    _lineChars = maxLineChars;
    _justifyText = true;
    _bodyBold = false;
    _titleBold = true;
    _titleCenter = false;
    _readerFont = AppFont.system;
    _pageTurnOverlap = 1;
    _pageTurnSpeed = ReaderPageTurnSpeed.normal;
    _chineseConvert = 0;
    _showIllustrations = false;
    _volumeKeyPage = true;
    _volumeKeyReversed = false;
    _clickActions = ReaderTapAction.defaultGrid();
    _maxContentWidth = 760.0;
    _dimLevel = 0.0;
    _ttsSpeed = 1.0;
    _autoScrollSpeed = 48.0;
    _tapToTranslateEnabled = false;
    _eyeCareMinutes = 0;
    _paper = null;
    _ink = null;
  });

  NovelTypography get typography => NovelTypography(
    fontSize: _fontSize,
    lineHeight: _lineHeight,
    letterSpacing: _letterSpacing,
  );
}

/// 测量与渲染共用的样式：直接复用 Night Reader `AppTextStyles.punctuationFontFamily`
/// 与 `reader_paragraph_layout.dart` 的 strut 强制行高、`fwid`、行高夹 1.2～3.0。
final class NovelTypography {
  NovelTypography({
    required double fontSize,
    required double lineHeight,
    this.letterSpacing = 0,
  }) : fontSize = fontSize.isFinite && fontSize > 0 ? fontSize : 18.0,
       lineHeight = NovelReaderTypographyPreferences.normalizeLineHeight(
         lineHeight,
       );

  final double fontSize;
  final double lineHeight;
  final double letterSpacing;

  static const List<ui.FontFeature> features = [ui.FontFeature.enable('fwid')];

  int get styleKey => Object.hash(fontSize, lineHeight, letterSpacing);

  BlockTextStyle toKernelBlockStyle({bool bold = false}) => BlockTextStyle(
    fontSize: fontSize,
    lineHeight: lineHeight,
    letterSpacing: letterSpacing,
    bold: bold,
  );

  ui.ParagraphStyle paragraphStyle() => ui.ParagraphStyle(
    textDirection: ui.TextDirection.ltr,
    fontSize: fontSize,
    height: lineHeight,
    fontFamily: AppTextStyles.punctuationFontFamily,
    strutStyle: ui.StrutStyle(
      fontSize: fontSize,
      height: lineHeight,
      forceStrutHeight: true,
    ),
  );

  ui.TextStyle uiTextStyle() => ui.TextStyle(
    fontSize: fontSize,
    height: lineHeight,
    letterSpacing: letterSpacing,
    fontFamily: AppTextStyles.punctuationFontFamily,
    fontFamilyFallback: readerFontFallback(null),
    locale: kReaderTextLocale,
    fontFeatures: features,
  );

  TextStyle textStyle(Color color) => TextStyle(
    color: color,
    fontSize: fontSize,
    height: lineHeight,
    letterSpacing: letterSpacing,
    fontFamily: AppTextStyles.punctuationFontFamily,
    fontFamilyFallback: readerFontFallback(null),
    locale: kReaderTextLocale,
    fontFeatures: features,
  );

  StrutStyle strutStyle() => StrutStyle(
    fontSize: fontSize,
    height: lineHeight,
    forceStrutHeight: true,
  );
}
