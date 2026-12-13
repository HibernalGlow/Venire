import 'package:flutter/foundation.dart';

/// 桌面窗口标题栏档位。
///
/// 与 Rossi 的两档开关（`transparentDesktopTitleBar` + `transparentTitleBarFused`）
/// 和 FlClash 的 `TitleBarStyle.hidden` 对齐，但这里明确拆成三档，避免
/// 「透明」与「内嵌」两个概念被一个布尔值揉在一起。
enum VenireTitleBarStyle {
  /// 系统原生标题栏：占一行、有底色、内容从标题栏下方开始。
  native,

  /// 透明标题栏：仍占一行，但不画底色，内容背景透上来，红绿灯留在原位。
  transparent,

  /// 内嵌标题栏：不占行，内容顶到窗口最上方，红绿灯浮在内容之上。
  fused;

  /// 是否需要把窗口的原生标题栏收起来（透明档与内嵌档都要）。
  bool get hidesNativeTitleBar => this != VenireTitleBarStyle.native;

  /// 内容是否会顶到窗口最上方（只有内嵌档会）。
  bool get contentUnderTitleBar => this == VenireTitleBarStyle.fused;

  /// 是否需要在内容顶部为红绿灯让出高度并补回拖拽区。
  ///
  /// 透明档与内嵌档在 macOS 下都会启用 `fullSizeContentView`（内容从窗口
  /// 最顶部 `y = 0` 开始绘制），红绿灯浮在左上角且原生标题栏拖拽区被遮盖，
  /// 因此两档都需要让位并补回拖拽区；区别在于透明档保留独立顶栏行，
  /// 内嵌档则让侧栏自行避让红绿灯（参考 FlClash）。
  bool get reservesTrafficLightInset => this != VenireTitleBarStyle.native;
}

/// 解析持久化的两档布尔开关，得到三档标题栏。
///
/// 口径照 Rossi：`transparent` 关着时是原生栏；开着但 `fused` 关着是
/// 「独立行透明栏」；两个都开才是「融合浮层」。
VenireTitleBarStyle resolveVenireTitleBarStyle({
  required bool transparent,
  required bool fused,
}) {
  if (!transparent) return VenireTitleBarStyle.native;
  return fused ? VenireTitleBarStyle.fused : VenireTitleBarStyle.transparent;
}

/// 把三档标题栏拆回两档布尔开关，供持久化使用。
({bool transparent, bool fused}) splitVenireTitleBarStyle(
  VenireTitleBarStyle style,
) {
  return switch (style) {
    VenireTitleBarStyle.native => (transparent: false, fused: false),
    VenireTitleBarStyle.transparent => (transparent: true, fused: false),
    VenireTitleBarStyle.fused => (transparent: true, fused: true),
  };
}

/// 当前平台是否支持桌面窗口外观控制。
///
/// Web 与移动端恒为 false，调用方据此跳过窗口操作。
bool get venireWindowChromeSupported {
  if (kIsWeb) return false;
  return defaultTargetPlatform == TargetPlatform.macOS ||
      defaultTargetPlatform == TargetPlatform.windows ||
      defaultTargetPlatform == TargetPlatform.linux;
}
