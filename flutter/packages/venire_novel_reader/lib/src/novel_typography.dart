import 'dart:ui' as ui;

import 'package:flutter/widgets.dart';

/// 阅读排版偏好（ADR-0025 §2.4，包内自有，不依赖任何 module_*）。
/// 默认值与夹取范围照 Night Reader `reader_prefs_repository.dart` /
/// `reader_layout_constants.dart`。
final class NovelReaderTypographyPreferences extends ChangeNotifier {
  static const double minLineHeight = 1.2;
  static const double maxLineHeight = 3.0;

  double _fontSize = 18.0;
  double _lineHeight = 1.2;
  double _paragraphSpacing = 0.2;
  double _letterSpacing = 0.2;
  double _horizontalPadding = 24.0;
  Color? _paper;
  Color? _ink;

  double get fontSize => _fontSize;
  double get lineHeight => _lineHeight;
  double get paragraphSpacing => _paragraphSpacing;
  double get letterSpacing => _letterSpacing;
  double get horizontalPadding => _horizontalPadding;
  Color? get paper => _paper;
  Color? get ink => _ink;

  static double normalizeLineHeight(double v) =>
      v.isFinite ? v.clamp(minLineHeight, maxLineHeight).toDouble() : 1.5;

  void _set(void Function() apply) {
    apply();
    notifyListeners();
  }

  void setFontSize(double v) {
    final n = v.clamp(12.0, 40.0).toDouble();
    if ((n - _fontSize).abs() >= 0.01) _set(() => _fontSize = n);
  }

  void setLineHeight(double v) {
    final n = normalizeLineHeight(v);
    if ((n - _lineHeight).abs() >= 0.01) _set(() => _lineHeight = n);
  }

  void setParagraphSpacing(double v) {
    final n = v.clamp(0.0, 2.0).toDouble();
    if ((n - _paragraphSpacing).abs() >= 0.01) _set(() => _paragraphSpacing = n);
  }

  void setLetterSpacing(double v) {
    final n = v.clamp(-1.0, 4.0).toDouble();
    if ((n - _letterSpacing).abs() >= 0.01) _set(() => _letterSpacing = n);
  }

  void setHorizontalPadding(double v) {
    final n = v.clamp(0.0, 96.0).toDouble();
    if ((n - _horizontalPadding).abs() >= 0.5) _set(() => _horizontalPadding = n);
  }

  void setColors({Color? paper, Color? ink}) =>
      _set(() {
        _paper = paper;
        _ink = ink;
      });

  NovelTypography get typography => NovelTypography(
    fontSize: _fontSize,
    lineHeight: _lineHeight,
    letterSpacing: _letterSpacing,
  );
}

/// 测量与渲染共用的样式：照 Night Reader `reader_paragraph_layout.dart`
/// 的 `_paragraphStyle` / `_textStyle`——strut 强制行高、`fwid`、行高夹 1.2～3.0。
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

  ui.ParagraphStyle paragraphStyle() => ui.ParagraphStyle(
    textDirection: ui.TextDirection.ltr,
    fontSize: fontSize,
    height: lineHeight,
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
    fontFeatures: features,
  );

  TextStyle textStyle(Color color) => TextStyle(
    color: color,
    fontSize: fontSize,
    height: lineHeight,
    letterSpacing: letterSpacing,
    fontFeatures: features,
  );

  StrutStyle strutStyle() =>
      StrutStyle(fontSize: fontSize, height: lineHeight, forceStrutHeight: true);
}
