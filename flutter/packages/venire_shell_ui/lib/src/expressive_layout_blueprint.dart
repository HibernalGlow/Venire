import 'dart:ui' show DisplayFeature, DisplayFeatureState, DisplayFeatureType;

import 'package:flutter/material.dart';

/// Material 3 Expressive 5 档设备形态断点（对齐 M3E Screen UI 规范，供 Rossi 与 Ptilo 共享）。
enum ExpressiveFormFactor {
  /// 手机窄屏（< 600dp）：单栏主内容 + 底部悬浮胶囊栏
  compact,

  /// 小平板 / 竖屏展开态（600..839dp）：紧凑左侧轨 + 单栏主内容
  medium,

  /// 折叠屏展开态 / 书本双屏（存在物理铰链或 840..1023dp 双栏态）
  foldable,

  /// 横屏平板 / 紧凑桌面（1024..1439dp）：左侧轨 + 主副双栏
  expanded,

  /// 宽屏桌面（>= 1440dp）：展开式侧栏 + 宽松双栏与节奏留白
  desktop;

  bool get isCompact => this == ExpressiveFormFactor.compact;
  bool get supportsNavigationRail => this != ExpressiveFormFactor.compact;
  bool get supportsDualPane =>
      this == ExpressiveFormFactor.foldable ||
      this == ExpressiveFormFactor.expanded ||
      this == ExpressiveFormFactor.desktop;
}

/// 双栏分屏策略：适配 Rossi（书库/阅读器 + 侧边检查器）与 Ptilo（瀑布流 + 便当详情/画师气泡）。
enum ExpressivePaneSplitMode {
  /// 始终单栏，忽略 `supportingPane`（或由业务层以弹窗/路由承接）
  single,

  /// 宽度达到 `dualPaneBreakpoint` 时并排展示主副双栏
  dualPane,

  /// 优先贴合折叠屏物理铰链 (`DisplayFeatureType.hinge` / `fold`) 避让分屏，
  /// 无物理铰链时自动回退到 `dualPane` 断点策略
  hingeAware,
}

/// 屏幕布局节奏令牌（对应 M3E Screen UI 的 Layout Rhythm：外边距 gutter、组件间距、分栏间距与最大阅读宽度）。
@immutable
final class ExpressiveLayoutRhythm {
  const ExpressiveLayoutRhythm({
    required this.name,
    required this.compactGutter,
    required this.mediumGutter,
    required this.expandedGutter,
    required this.desktopGutter,
    required this.componentGap,
    required this.sectionGap,
    required this.paneGap,
    this.maxContentWidth,
  });

  final String name;
  final double compactGutter;
  final double mediumGutter;
  final double expandedGutter;
  final double desktopGutter;
  final double componentGap;
  final double sectionGap;
  final double paneGap;

  /// 可选内容最大宽度（设置页、阅读简介、小说正文等可设为 960/1120；瀑布流与漫画画布留 null 全幅铺开）。
  final double? maxContentWidth;

  /// 标准 M3E 节奏：16dp 外边距基准、8dp 组件内距、16dp 分栏间距。
  static const ExpressiveLayoutRhythm standard = ExpressiveLayoutRhythm(
    name: 'standard',
    compactGutter: 12,
    mediumGutter: 16,
    expandedGutter: 20,
    desktopGutter: 24,
    componentGap: 8,
    sectionGap: 16,
    paneGap: 16,
  );

  /// 高密度节奏：适合 Rossi 漫画书架、Ptilo 多列瀑布流等大信息量浏览页。
  static const ExpressiveLayoutRhythm dense = ExpressiveLayoutRhythm(
    name: 'dense',
    compactGutter: 10,
    mediumGutter: 12,
    expandedGutter: 16,
    desktopGutter: 18,
    componentGap: 8,
    sectionGap: 12,
    paneGap: 12,
  );

  /// 编排/阅读节奏：适合 Rossi 洞察/详情面板、Ptilo 发现书架与小说阅读区。
  static const ExpressiveLayoutRhythm editorial = ExpressiveLayoutRhythm(
    name: 'editorial',
    compactGutter: 16,
    mediumGutter: 20,
    expandedGutter: 24,
    desktopGutter: 28,
    componentGap: 12,
    sectionGap: 20,
    paneGap: 20,
    maxContentWidth: 1280,
  );

  double gutterFor(ExpressiveFormFactor formFactor) => switch (formFactor) {
    ExpressiveFormFactor.compact => compactGutter,
    ExpressiveFormFactor.medium => mediumGutter,
    ExpressiveFormFactor.foldable => mediumGutter,
    ExpressiveFormFactor.expanded => expandedGutter,
    ExpressiveFormFactor.desktop => desktopGutter,
  };
}

/// 经断点与物理铰链求解后的确定性布局度量结果，供 `ExpressiveScreenLayout` 及子组件共享。
@immutable
final class ExpressiveResolvedLayout {
  const ExpressiveResolvedLayout({
    required this.viewportSize,
    required this.formFactor,
    required this.outerGutter,
    required this.componentGap,
    required this.sectionGap,
    required this.paneGap,
    required this.showNavigationRail,
    required this.showFloatingBottomBar,
    required this.showDualPane,
    required this.hasVerticalHinge,
    this.primaryPaneWidth,
    this.secondaryPaneWidth,
  });

  final Size viewportSize;
  final ExpressiveFormFactor formFactor;
  final double outerGutter;
  final double componentGap;
  final double sectionGap;
  final double paneGap;
  final bool showNavigationRail;
  final bool showFloatingBottomBar;
  final bool showDualPane;
  final bool hasVerticalHinge;

  /// 当 `hasVerticalHinge == true` 或启用固定副栏宽度时给出精确像素宽度；为 null 时由 Flex 比例分配。
  final double? primaryPaneWidth;
  final double? secondaryPaneWidth;

  bool get isCompact => formFactor.isCompact;
  bool get isDesktop => formFactor == ExpressiveFormFactor.desktop;

  /// 导出与 M3E Screen UI 同构的可读布局蓝图描述，方便调试或跨端对齐。
  String toBlueprintSummary({
    required String screenTitle,
    required bool hasTopBar,
    required bool hasSupportingPane,
    required bool hasFab,
  }) {
    final buffer = StringBuffer()
      ..writeln('Screen: $screenTitle (${formFactor.name}, ${viewportSize.width.round()}x${viewportSize.height.round()})')
      ..writeln(
        'Layout Rhythm: ${outerGutter.round()}dp outer gutters, '
        '${componentGap.round()}dp intra-component spacing, '
        '${paneGap.round()}dp pane gap',
      )
      ..writeln('COMPONENTS HIERARCHY:');
    var idx = 1;
    if (showNavigationRail) {
      buffer.writeln('${idx++}. NavigationRail (Adaptive left rail)');
    }
    if (hasTopBar) {
      buffer.writeln('${idx++}. TopAppBar (Surface header slot)');
    }
    if (showDualPane && hasSupportingPane) {
      buffer.writeln(
        '${idx++}. DualPaneContainer (${hasVerticalHinge ? 'HingeAwareSplit' : 'ResponsiveSplit'}: Primary + SupportingPane)',
      );
    } else {
      buffer.writeln('${idx++}. PrimaryPaneContainer (Single pane)');
    }
    if (showFloatingBottomBar) {
      buffer.writeln('${idx++}. FloatingBottomBar (M3E floating pill)');
    }
    if (hasFab) {
      buffer.writeln('${idx++}. FloatingActionButton (Primary action slot)');
    }
    return buffer.toString().trimRight();
  }
}

/// 纯函数求解器：根据视口尺寸、折叠屏 `DisplayFeature`、节奏令牌与分屏策略计算当前布局。
ExpressiveResolvedLayout resolveExpressiveLayoutMetrics({
  required Size viewportSize,
  List<DisplayFeature> displayFeatures = const [],
  ExpressiveLayoutRhythm rhythm = ExpressiveLayoutRhythm.standard,
  ExpressivePaneSplitMode paneSplitMode = ExpressivePaneSplitMode.hingeAware,
  bool hasNavigationRail = false,
  bool hasFloatingBottomBar = false,
  bool hasSupportingPane = false,
  double dualPaneBreakpoint = 840,
  double? fixedSecondaryPaneWidth,
}) {
  final verticalHinge = _findVerticalHinge(displayFeatures, viewportSize);
  final width = viewportSize.width;

  final ExpressiveFormFactor formFactor;
  if (verticalHinge != null && width >= 600) {
    formFactor = ExpressiveFormFactor.foldable;
  } else if (width < 600) {
    formFactor = ExpressiveFormFactor.compact;
  } else if (width < 840) {
    formFactor = ExpressiveFormFactor.medium;
  } else if (width < 1024) {
    formFactor = ExpressiveFormFactor.foldable;
  } else if (width < 1440) {
    formFactor = ExpressiveFormFactor.expanded;
  } else {
    formFactor = ExpressiveFormFactor.desktop;
  }

  final showRail = hasNavigationRail && formFactor.supportsNavigationRail;
  final showFloatingBottom = hasFloatingBottomBar && formFactor.isCompact;

  final canSplit =
      hasSupportingPane &&
      paneSplitMode != ExpressivePaneSplitMode.single &&
      (width >= dualPaneBreakpoint ||
          (paneSplitMode == ExpressivePaneSplitMode.hingeAware &&
              verticalHinge != null));

  double? primaryWidth;
  double? secondaryWidth;
  var effectivePaneGap = rhythm.paneGap;

  if (canSplit) {
    if (paneSplitMode == ExpressivePaneSplitMode.hingeAware &&
        verticalHinge != null) {
      final hingeLeft = verticalHinge.bounds.left;
      final hingeRight = verticalHinge.bounds.right;
      effectivePaneGap = (hingeRight - hingeLeft).clamp(rhythm.paneGap, 64.0);
      primaryWidth = (hingeLeft - rhythm.gutterFor(formFactor)).clamp(
        240.0,
        width,
      );
      secondaryWidth = (width - hingeRight - rhythm.gutterFor(formFactor))
          .clamp(240.0, width);
    } else if (fixedSecondaryPaneWidth != null) {
      secondaryWidth = fixedSecondaryPaneWidth.clamp(260.0, width * 0.48);
    }
  }

  return ExpressiveResolvedLayout(
    viewportSize: viewportSize,
    formFactor: formFactor,
    outerGutter: rhythm.gutterFor(formFactor),
    componentGap: rhythm.componentGap,
    sectionGap: rhythm.sectionGap,
    paneGap: effectivePaneGap,
    showNavigationRail: showRail,
    showFloatingBottomBar: showFloatingBottom,
    showDualPane: canSplit,
    hasVerticalHinge: verticalHinge != null,
    primaryPaneWidth: primaryWidth,
    secondaryPaneWidth: secondaryWidth,
  );
}

DisplayFeature? _findVerticalHinge(
  List<DisplayFeature> features,
  Size viewportSize,
) {
  for (final feature in features) {
    final isFoldOrHinge =
        feature.type == DisplayFeatureType.hinge ||
        feature.type == DisplayFeatureType.fold;
    if (!isFoldOrHinge) continue;
    final bounds = feature.bounds;
    final isVertical =
        bounds.height >= bounds.width &&
        bounds.left > 0 &&
        bounds.right < viewportSize.width;
    final isNotFlatOnly =
        feature.state != DisplayFeatureState.postureFlat ||
        feature.type == DisplayFeatureType.hinge;
    if (isVertical && isNotFlatOnly) {
      return feature;
    }
  }
  return null;
}
