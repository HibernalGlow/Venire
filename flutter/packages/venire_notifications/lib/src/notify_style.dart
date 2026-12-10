import 'package:flutter/widgets.dart';

/// 提示条九宫格停靠位置（提取自 Rossi `ToastPosition`）。
enum VenireToastPosition {
  topLeft('topLeft', Alignment.topLeft),
  topCenter('topCenter', Alignment.topCenter),
  topRight('topRight', Alignment.topRight),
  middleLeft('middleLeft', Alignment.centerLeft),
  center('center', Alignment.center),
  middleRight('middleRight', Alignment.centerRight),
  bottomLeft('bottomLeft', Alignment.bottomLeft),
  bottomCenter('bottomCenter', Alignment.bottomCenter),
  bottomRight('bottomRight', Alignment.bottomRight);

  const VenireToastPosition(this.storageValue, this.alignment);

  final String storageValue;
  final Alignment alignment;

  static VenireToastPosition fromStorage(
    String? raw, {
    VenireToastPosition fallback = VenireToastPosition.topRight,
  }) {
    if (raw == null || raw.isEmpty) return fallback;
    for (final value in values) {
      if (value.storageValue == raw || value.name == raw) return value;
    }
    // 兼容原版 Ptilo `TopNotificationPosition` 枚举值。
    return switch (raw.toUpperCase()) {
      'TOP_BAR_OVERLAY' || 'BELOW_TOP_BAR' => VenireToastPosition.topCenter,
      'TOP_END' => VenireToastPosition.topRight,
      _ => fallback,
    };
  }
}

/// 提示条各样式参数的合法区间（读入时统一钳制，防止同步/旧配置越界）。
abstract final class VenireToastStyleLimits {
  static const int minEdgePadding = 0;
  static const int maxEdgePadding = 64;
  static const int minDurationMs = 0; // 0 = 常驻，需手动关闭
  static const int maxDurationMs = 20000;
  static const int minWidth = 220;
  static const int maxWidth = 720;
  static const int minOpacityPercent = 30;
  static const int maxOpacityPercent = 100;
  static const int minVisible = 1;
  static const int maxVisible = 8;
  static const int minAnimationMs = 0;
  static const int maxAnimationMs = 800;
}

/// 用户可配置的提示条外观与行为偏好。
@immutable
class VenireToastStyleConfig {
  const VenireToastStyleConfig({
    this.position = VenireToastPosition.topRight,
    this.edgePadding = 16,
    this.topInsetOffset = 0,
    this.durationMs = 4000,
    this.maxWidth = 380,
    this.opacityPercent = 100,
    this.maxVisible = 4,
    this.animationDurationMs = 240,
    this.showProgressBar = true,
    this.showIcon = true,
    this.showCloseButton = true,
  });

  final VenireToastPosition position;
  final int edgePadding;

  /// 额外顶部避让偏移（如原版 Ptilo 的 `BELOW_TOP_BAR` 对应 56px 顶栏高度）。
  final double topInsetOffset;

  final int durationMs;
  final int maxWidth;
  final int opacityPercent;
  final int maxVisible;
  final int animationDurationMs;
  final bool showProgressBar;
  final bool showIcon;
  final bool showCloseButton;

  VenireToastStyleConfig copyWith({
    VenireToastPosition? position,
    int? edgePadding,
    double? topInsetOffset,
    int? durationMs,
    int? maxWidth,
    int? opacityPercent,
    int? maxVisible,
    int? animationDurationMs,
    bool? showProgressBar,
    bool? showIcon,
    bool? showCloseButton,
  }) => VenireToastStyleConfig(
    position: position ?? this.position,
    edgePadding: edgePadding ?? this.edgePadding,
    topInsetOffset: topInsetOffset ?? this.topInsetOffset,
    durationMs: durationMs ?? this.durationMs,
    maxWidth: maxWidth ?? this.maxWidth,
    opacityPercent: opacityPercent ?? this.opacityPercent,
    maxVisible: maxVisible ?? this.maxVisible,
    animationDurationMs: animationDurationMs ?? this.animationDurationMs,
    showProgressBar: showProgressBar ?? this.showProgressBar,
    showIcon: showIcon ?? this.showIcon,
    showCloseButton: showCloseButton ?? this.showCloseButton,
  );
}

/// 经合法区间钳制后的最终渲染规格（纯数据，便于单测直接断言）。
@immutable
class VenireToastOverlaySpec {
  const VenireToastOverlaySpec({
    required this.alignment,
    required this.edgePadding,
    required this.topInsetOffset,
    required this.duration,
    required this.maxWidth,
    required this.opacity,
    required this.maxVisible,
    required this.animationDuration,
    required this.showProgressBar,
    required this.showIcon,
    required this.showClose,
  });

  final Alignment alignment;
  final double edgePadding;
  final double topInsetOffset;
  final Duration duration;
  final double maxWidth;
  final double opacity;
  final int maxVisible;
  final Duration animationDuration;
  final bool showProgressBar;
  final bool showIcon;
  final bool showClose;

  bool get permanent => duration == Duration.zero;
  bool get showsCountdown => showProgressBar && !permanent;

  /// 调用点显式指定时长时覆盖；覆盖为常驻时强制补上关闭按钮。
  VenireToastOverlaySpec withDuration(Duration value) => VenireToastOverlaySpec(
    alignment: alignment,
    edgePadding: edgePadding,
    topInsetOffset: topInsetOffset,
    duration: value,
    maxWidth: maxWidth,
    opacity: opacity,
    maxVisible: maxVisible,
    animationDuration: animationDuration,
    showProgressBar: showProgressBar,
    showIcon: showIcon,
    showClose: showClose || value == Duration.zero,
  );
}

/// 将用户配置解析为可直接渲染的 [VenireToastOverlaySpec]。
VenireToastOverlaySpec resolveVenireToastOverlaySpec(
  VenireToastStyleConfig config,
) {
  final durationMs = config.durationMs.clamp(
    VenireToastStyleLimits.minDurationMs,
    VenireToastStyleLimits.maxDurationMs,
  );
  final permanent = durationMs == 0;
  return VenireToastOverlaySpec(
    alignment: config.position.alignment,
    edgePadding: config.edgePadding
        .clamp(
          VenireToastStyleLimits.minEdgePadding,
          VenireToastStyleLimits.maxEdgePadding,
        )
        .toDouble(),
    topInsetOffset: config.topInsetOffset.clamp(0.0, 120.0),
    duration: Duration(milliseconds: durationMs),
    maxWidth: config.maxWidth
        .clamp(
          VenireToastStyleLimits.minWidth,
          VenireToastStyleLimits.maxWidth,
        )
        .toDouble(),
    opacity:
        config.opacityPercent.clamp(
          VenireToastStyleLimits.minOpacityPercent,
          VenireToastStyleLimits.maxOpacityPercent,
        ) /
        100.0,
    maxVisible: config.maxVisible.clamp(
      VenireToastStyleLimits.minVisible,
      VenireToastStyleLimits.maxVisible,
    ),
    animationDuration: Duration(
      milliseconds: config.animationDurationMs.clamp(
        VenireToastStyleLimits.minAnimationMs,
        VenireToastStyleLimits.maxAnimationMs,
      ),
    ),
    showProgressBar: config.showProgressBar,
    showIcon: config.showIcon,
    showClose: permanent || config.showCloseButton,
  );
}
