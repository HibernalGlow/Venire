import 'package:venire_design_system/venire_design_system.dart';

/// 侧栏详情多图展示模式。
enum VenireDetailMediaMode {
  /// 按宽度自动：`width >= tabsMinWidth` 用顶部标签页，否则用底部缩略条。
  auto,

  /// 强制顶部内嵌标签页。
  tabs,

  /// 强制底部缩略条。
  strip,
}

/// tabs 模式下标签栏的位置。
enum VenireDetailTabsPlacement {
  /// 半透明胶囊叠加在图片左上角（默认）。
  overlay,

  /// 放在图片外：宿主经 `outsideTabsBuilder` 指定详情页区域，缺省置于图片下方。
  outside,
}

/// 宿主提供的配置。阈值不设默认值：各宿主传入自己已有的断点
/// （Ptilo 640 = 紧凑判断；Rossi 760 = 内联详情双栏判断）。
class VenireSideDetailConfig {
  const VenireSideDetailConfig({
    required this.tabsMinWidth,
    this.mediaMode = VenireDetailMediaMode.auto,
    this.tabsPlacement = VenireDetailTabsPlacement.overlay,
    this.imageLoadFrame = const VenireImageLoadFrameConfig(),
    this.wheelScrollsHorizontally = true,
    this.carouselSwipe = const VenireCarouselSwipeConfig(),
  });

  final double tabsMinWidth;
  final VenireDetailMediaMode mediaMode;
  final VenireDetailTabsPlacement tabsPlacement;
  final VenireImageLoadFrameConfig imageLoadFrame;
  final bool wheelScrollsHorizontally;
  final VenireCarouselSwipeConfig carouselSwipe;

  VenireSideDetailConfig copyWith({
    double? tabsMinWidth,
    VenireDetailMediaMode? mediaMode,
    VenireDetailTabsPlacement? tabsPlacement,
    VenireImageLoadFrameConfig? imageLoadFrame,
    bool? wheelScrollsHorizontally,
    VenireCarouselSwipeConfig? carouselSwipe,
  }) => VenireSideDetailConfig(
    tabsMinWidth: tabsMinWidth ?? this.tabsMinWidth,
    mediaMode: mediaMode ?? this.mediaMode,
    tabsPlacement: tabsPlacement ?? this.tabsPlacement,
    imageLoadFrame: imageLoadFrame ?? this.imageLoadFrame,
    wheelScrollsHorizontally:
        wheelScrollsHorizontally ?? this.wheelScrollsHorizontally,
    carouselSwipe: carouselSwipe ?? this.carouselSwipe,
  );
}

/// 解析最终模式（纯函数，便于单测）。单图时返回 [VenireDetailMediaMode.tabs]，
/// 但视图层在单图时不画任何切换控件。
VenireDetailMediaMode resolveVenireDetailMediaMode(
  VenireSideDetailConfig config, {
  required double width,
  required int count,
}) {
  if (count <= 1) return VenireDetailMediaMode.tabs;
  if (config.mediaMode != VenireDetailMediaMode.auto) return config.mediaMode;
  return width >= config.tabsMinWidth
      ? VenireDetailMediaMode.tabs
      : VenireDetailMediaMode.strip;
}
