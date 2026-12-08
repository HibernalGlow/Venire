import 'dart:ui' show Size;

import 'package:flutter/foundation.dart';

/// 桌面窗口外观的几何常量。
///
/// 数值来源：
/// - macOS 红绿灯实测跨度 9..69（FlClash `macOSTrafficLightsArea = Size(78, 32)`，
///   见 `vendor/FlClash/lib/common/layout.dart:47`），这里取同一组数；
/// - Windows 11 标题栏高 32、caption 按钮宽 46（FlClash `captionButtonWidth`）；
/// - Linux 沿用 32 高的自绘标题栏。
abstract final class VenireWindowChromeMetrics {
  /// 红绿灯（macOS）/ caption 按钮（Windows）所在标题栏的高度。
  static const double titleBarHeight = 32;

  /// macOS 红绿灯占据的水平宽度，含左侧留白与按钮之间的间距。
  static const double trafficLightsWidth = 78;

  /// 红绿灯安全区：内容顶部需要让出的矩形尺寸。
  static const Size trafficLightsArea = Size(trafficLightsWidth, titleBarHeight);

  /// Windows 11 单个 caption 按钮宽度。
  static const double captionButtonWidth = 46;

  /// 内嵌标题栏下，内容顶部需要让出的高度。
  static double topInsetFor(
    TargetPlatform platform, {
    required bool reserveTrafficLights,
  }) {
    if (!reserveTrafficLights) return 0;
    return switch (platform) {
      // macOS 的红绿灯浮在内容之上，必须让位，否则内容会被三个按钮压住。
      TargetPlatform.macOS => titleBarHeight,
      // Windows / Linux 的内嵌档由自绘标题栏接管，高度由调用方决定，
      // 这里不额外加安全区，避免和自绘栏重复留白。
      _ => 0,
    };
  }
}
