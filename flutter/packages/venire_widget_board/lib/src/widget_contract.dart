/// 融合 Rossi `WorkspaceCardDefinition` 与 Ptilo `PtiloWidgetContract` 的统一小组件契约（纯 Dart）。
library;

/// 小组件网格跨度（列 × 行）。
final class WidgetSpan {
  const WidgetSpan({required this.cols, required this.rows});

  final int cols;
  final int rows;

  static const WidgetSpan compact1x1 = WidgetSpan(cols: 1, rows: 1);
  static const WidgetSpan wide2x1 = WidgetSpan(cols: 2, rows: 1);
  static const WidgetSpan medium2x2 = WidgetSpan(cols: 2, rows: 2);
  static const WidgetSpan full4x1 = WidgetSpan(cols: 4, rows: 1);
  static const WidgetSpan expanded4x2 = WidgetSpan(cols: 4, rows: 2);

  @override
  bool operator ==(Object other) =>
      other is WidgetSpan && other.cols == cols && other.rows == rows;

  @override
  int get hashCode => Object.hash(cols, rows);

  @override
  String toString() => '${cols}x$rows';
}

/// 融合自 Ptilo `PtiloWidgetSizeClass`：小组件按实际分配跨度自动切换就地控件密度。
enum WidgetSizeClass {
  /// 1×1 紧凑磁贴：核心数值 / 快捷状态 / 一键触发
  compact,

  /// 2×1 或 4×1 宽条控制：标题 + 内联胶囊切换 / 实时进度条
  wide,

  /// 2×2 或 3×2 标准微面板：多组就地控件 / 缩略图条 / 迷你统计
  medium,

  /// 4×2 宽幅画布：完整横向预览 / 多列画师或发现模块
  expanded,
}

/// 融合自 Ptilo `PtiloWidgetAccentRole`：映射 `venire_design_system` MD3E 语义色阶。
enum WidgetAccentRole { primary, secondary, tertiary, neutral }

WidgetSizeClass resolveWidgetSizeClass(WidgetSpan effectiveSpan) {
  if (effectiveSpan.cols >= 4 && effectiveSpan.rows >= 2) {
    return WidgetSizeClass.expanded;
  }
  if (effectiveSpan.cols >= 2 && effectiveSpan.rows >= 2) {
    return WidgetSizeClass.medium;
  }
  if (effectiveSpan.cols >= 2) {
    return WidgetSizeClass.wide;
  }
  return WidgetSizeClass.compact;
}

/// 按当前可用列数（手机 2 列 / 平板桌面 4 列）过滤并排序小组件合法尺寸白名单。
List<WidgetSpan> availableSpansForColumns({
  required List<WidgetSpan> supportedSpans,
  required int columns,
}) {
  final filtered = supportedSpans.where((s) => s.cols <= columns).toList();
  final source = filtered.isNotEmpty
      ? filtered
      : [
          for (final s in supportedSpans)
            WidgetSpan(cols: s.cols.clamp(1, columns), rows: s.rows),
        ];
  final unique = <WidgetSpan>{...source}.toList();
  unique.sort((a, b) {
    final areaCmp = (a.cols * a.rows).compareTo(b.cols * b.rows);
    return areaCmp != 0 ? areaCmp : a.cols.compareTo(b.cols);
  });
  return unique;
}

/// 响应式看板度量（根据可用宽度自适应列数、单元格行高与间距）。
final class ResponsiveWidgetBoardMetrics {
  const ResponsiveWidgetBoardMetrics({
    required this.columns,
    required this.cellHeight,
    required this.spacing,
    required this.cellWidth,
  });

  final int columns;
  final double cellHeight;
  final double spacing;
  final double cellWidth;
}

/// 按容器可用宽度计算均衡的列数与行高，避免窄屏挤压、平板过窄或超宽屏过扁。
ResponsiveWidgetBoardMetrics resolveResponsiveBoardMetrics({
  required double availableWidth,
  int? preferredColumns,
  double? baseCellHeight,
  double? spacing,
  double minCellHeight = 128.0,
  double maxCellHeight = 224.0,
  double targetAspectRatio = 1.48,
}) {
  final safeWidth = availableWidth.isFinite && availableWidth > 0
      ? availableWidth
      : 360.0;
  final resolvedSpacing = spacing ?? (safeWidth < 560 ? 10.0 : 12.0);
  // 看板小组件跨度体系以 1/2/4 偶数列为主（2x1、2x2、4x1、4x2）；
  // 3 列会导致 2 列宽小组件无法并排而在右侧留下整列 1/3 死区，因此直接按 2 / 4 偶数列响应式切换。
  final maxReasonableCols = safeWidth < 680 ? 2 : 4;
  final cols = preferredColumns != null
      ? preferredColumns.clamp(1, maxReasonableCols)
      : maxReasonableCols;
  final rawCellW = (safeWidth - resolvedSpacing * (cols - 1)) / cols;
  final cellW = rawCellW.clamp(112.0, 480.0);
  final effectiveMaxH = baseCellHeight != null && baseCellHeight > maxCellHeight
      ? baseCellHeight
      : maxCellHeight;
  final effectiveMinH = baseCellHeight != null && baseCellHeight < minCellHeight
      ? baseCellHeight
      : minCellHeight;
  final aspectDerived = cellW / targetAspectRatio;
  final resolvedHeight = baseCellHeight != null
      ? (baseCellHeight * 0.62 + aspectDerived * 0.38).clamp(
          effectiveMinH,
          effectiveMaxH,
        )
      : aspectDerived.clamp(effectiveMinH, effectiveMaxH);
  return ResponsiveWidgetBoardMetrics(
    columns: cols,
    cellHeight: resolvedHeight,
    spacing: resolvedSpacing,
    cellWidth: cellW,
  );
}

/// 传给小组件渲染器的统一响应式上下文（融合 Rossi `WorkspaceCardChrome` + Ptilo `PtiloWidgetScope`）。
final class VenireWidgetScope {
  const VenireWidgetScope({
    required this.id,
    required this.effectiveSpan,
    required this.declaredSpan,
    required this.widthDp,
    required this.heightDp,
    this.isEditing = false,
    this.expanded = true,
    this.standalone = false,
    this.supported = true,
    this.unsupportedHint,
    this.surfaceStyle = WidgetSurfaceStyle.card,
    this.chromeMode = WidgetChromeMode.header,
    this.presentation = WidgetPresentation.widget,
    this.shapeToken,
    this.groupId,
    this.customHeightDp,
    this.isStacked = false,
    this.stackIndex = 0,
    this.stackCount = 1,
  });

  final String id;
  final WidgetSpan effectiveSpan;
  final WidgetSpan declaredSpan;
  final double widthDp;
  final double heightDp;
  final bool isEditing;
  final bool expanded;
  final bool standalone;
  final bool supported;
  final String? unsupportedHint;
  final WidgetSurfaceStyle surfaceStyle;
  final WidgetChromeMode chromeMode;
  final WidgetPresentation presentation;
  final String? shapeToken;
  final String? groupId;
  final double? customHeightDp;
  final bool isStacked;
  final int stackIndex;
  final int stackCount;

  WidgetSizeClass get sizeClass => resolveWidgetSizeClass(effectiveSpan);
  bool get isCompact => sizeClass == WidgetSizeClass.compact;
  bool get isWide => sizeClass == WidgetSizeClass.wide;
  bool get isMedium => sizeClass == WidgetSizeClass.medium;
  bool get isExpanded => sizeClass == WidgetSizeClass.expanded;
  bool get isAmbient => chromeMode == WidgetChromeMode.ambient;
  bool get isMinimalChrome => chromeMode == WidgetChromeMode.minimal;
  bool get supportsRichControls =>
      effectiveSpan.cols >= 2 || effectiveSpan.rows >= 2;
}

/// 统一小组件元数据定义（Rossi / Ptilo / 未来模块共用同一注册表）。
final class VenireWidgetMetadata {
  const VenireWidgetMetadata({
    required this.id,
    required this.title,
    required this.defaultPanelId,
    required this.defaultOrder,
    this.subtitle = '',
    this.defaultSpan = WidgetSpan.expanded4x2,
    this.supportedSpans = const [
      WidgetSpan.compact1x1,
      WidgetSpan.wide2x1,
      WidgetSpan.medium2x2,
      WidgetSpan.expanded4x2,
    ],
    this.accentRole = WidgetAccentRole.neutral,
    this.defaultVisible = true,
    this.defaultExpanded = true,
    this.minimumWidth = 240.0,
    this.headerless = false,
    this.fillRemainingHeight = false,
    this.compactMainAxisExtent,
    this.canHide = true,
    this.supportedHere,
    this.unsupportedHint,
  });

  final String id;
  final String title;
  final String subtitle;
  final String defaultPanelId;
  final int defaultOrder;
  final WidgetSpan defaultSpan;
  final List<WidgetSpan> supportedSpans;
  final WidgetAccentRole accentRole;
  final bool defaultVisible;
  final bool defaultExpanded;
  final double minimumWidth;
  final bool headerless;
  final bool fillRemainingHeight;
  final double? compactMainAxisExtent;
  final bool canHide;
  final bool Function()? supportedHere;
  final String? unsupportedHint;

  bool get isSupported => supportedHere?.call() ?? true;
}

/// Layer 1 容器外观风格（ADR-0027：支持实体卡片、柔和底色、无边框、透明与 MD3E 异形容器）。
enum WidgetSurfaceStyle {
  /// 标准圆角超椭圆卡片（默认兼容）
  card,

  /// 柔和色调底面，无硬描边
  tinted,

  /// 无边框、无独立背景，靠空间分组融入画布
  borderless,

  /// 完全透明底面
  transparent,

  /// 非矩形 MD3E 异形容器（配合 `shapeToken` 使用）
  expressiveShape,
}

/// Layer 1 顶栏形态（ADR-0027：将组件标题降级为元数据，默认态可选去标题栏）。
enum WidgetChromeMode {
  /// 完全无标题栏（Ambient / Glanceable），编辑态标题由 Layer 2 悬浮叠加层展示
  ambient,

  /// 轻量眉标模式（仅图标 + 单行精简标签，无副标题占位）
  minimal,

  /// 完整传统标题栏（兼容存量卡片）
  header,
}

/// 小组件展示形态（ADR-0029：设置项钉到看板后可选原样编辑界面或小组件化界面）。
enum WidgetPresentation {
  /// 小组件化界面（优先使用定制 `widgetBuilder`，缺省按控件类型自动降级）。
  widget,

  /// 原样界面（直接在小组件外壳内呈现原本的设置编辑器）。
  native,
}

/// 单个小组件在 Venire 统一看板上的持久化布局项（Rossi / Ptilo / 全项目共用）。
final class VenireWidgetPlacement {
  const VenireWidgetPlacement({
    required this.id,
    required this.span,
    this.visible = true,
    this.surfaceStyle = WidgetSurfaceStyle.card,
    this.chromeMode = WidgetChromeMode.header,
    this.presentation = WidgetPresentation.widget,
    this.shapeToken,
    this.groupId,
    this.customHeightDp,
    this.extra = const <String, Object?>{},
  });

  static const Set<String> _knownJsonKeys = <String>{
    'id',
    'cols',
    'rows',
    'visible',
    'surfaceStyle',
    'chromeMode',
    'presentation',
    'shapeToken',
    'groupId',
    'customHeightDp',
  };

  final String id;
  final WidgetSpan span;
  final bool visible;
  final WidgetSurfaceStyle surfaceStyle;
  final WidgetChromeMode chromeMode;
  final WidgetPresentation presentation;
  final String? shapeToken;
  final String? groupId;

  /// 自由高度（dp，可选；为空时按网格行跨度自动计算）。
  final double? customHeightDp;

  /// 未建模的未知扩展字段（ADR-0027 / ADR-0029：无损往返透传）。
  final Map<String, Object?> extra;

  VenireWidgetPlacement copyWith({
    WidgetSpan? span,
    bool? visible,
    WidgetSurfaceStyle? surfaceStyle,
    WidgetChromeMode? chromeMode,
    WidgetPresentation? presentation,
    String? shapeToken,
    bool clearShapeToken = false,
    String? groupId,
    bool clearGroupId = false,
    double? customHeightDp,
    bool clearCustomHeight = false,
    Map<String, Object?>? extra,
  }) {
    return VenireWidgetPlacement(
      id: id,
      span: span ?? this.span,
      visible: visible ?? this.visible,
      surfaceStyle: surfaceStyle ?? this.surfaceStyle,
      chromeMode: chromeMode ?? this.chromeMode,
      presentation: presentation ?? this.presentation,
      shapeToken: clearShapeToken ? null : (shapeToken ?? this.shapeToken),
      groupId: clearGroupId ? null : (groupId ?? this.groupId),
      customHeightDp: clearCustomHeight
          ? null
          : (customHeightDp ?? this.customHeightDp),
      extra: extra ?? this.extra,
    );
  }

  Map<String, Object?> toJson() => <String, Object?>{
    ...extra,
    'id': id,
    'cols': span.cols,
    'rows': span.rows,
    'visible': visible,
    'surfaceStyle': surfaceStyle.name,
    'chromeMode': chromeMode.name,
    if (presentation != WidgetPresentation.widget)
      'presentation': presentation.name,
    if (shapeToken != null && shapeToken!.isNotEmpty) 'shapeToken': shapeToken,
    if (groupId != null && groupId!.isNotEmpty) 'groupId': groupId,
    if (customHeightDp != null) 'customHeightDp': customHeightDp,
  };

  factory VenireWidgetPlacement.fromJson(Map<String, Object?> json) {
    final rawStyle = json['surfaceStyle'] as String?;
    final rawChrome = json['chromeMode'] as String?;
    final rawPresentation = json['presentation'] as String?;
    final rawHeight = (json['customHeightDp'] as num?)?.toDouble();
    final extra = <String, Object?>{
      for (final entry in json.entries)
        if (!_knownJsonKeys.contains(entry.key)) entry.key: entry.value,
    };
    return VenireWidgetPlacement(
      id: (json['id'] as String?) ?? '',
      span: WidgetSpan(
        cols: (json['cols'] as num?)?.toInt().clamp(1, 4) ?? 2,
        rows: (json['rows'] as num?)?.toInt().clamp(1, 6) ?? 1,
      ),
      visible: (json['visible'] as bool?) ?? true,
      surfaceStyle:
          WidgetSurfaceStyle.values.asNameMap()[rawStyle] ??
          WidgetSurfaceStyle.card,
      chromeMode:
          WidgetChromeMode.values.asNameMap()[rawChrome] ??
          WidgetChromeMode.header,
      presentation:
          WidgetPresentation.values.asNameMap()[rawPresentation] ??
          WidgetPresentation.widget,
      shapeToken: json['shapeToken'] as String?,
      groupId: json['groupId'] as String?,
      customHeightDp: rawHeight?.clamp(96.0, 720.0),
      extra: extra.isEmpty
          ? const <String, Object?>{}
          : Map<String, Object?>.unmodifiable(extra),
    );
  }

  static bool _mapEquals(Map<String, Object?> a, Map<String, Object?> b) {
    if (identical(a, b)) return true;
    if (a.length != b.length) return false;
    for (final entry in a.entries) {
      if (!b.containsKey(entry.key) || b[entry.key] != entry.value) {
        return false;
      }
    }
    return true;
  }

  @override
  bool operator ==(Object other) =>
      other is VenireWidgetPlacement &&
      other.id == id &&
      other.span == span &&
      other.visible == visible &&
      other.surfaceStyle == surfaceStyle &&
      other.chromeMode == chromeMode &&
      other.presentation == presentation &&
      other.shapeToken == shapeToken &&
      other.groupId == groupId &&
      other.customHeightDp == customHeightDp &&
      _mapEquals(other.extra, extra);

  @override
  int get hashCode => Object.hash(
    id,
    span,
    visible,
    surfaceStyle,
    chromeMode,
    presentation,
    shapeToken,
    groupId,
    customHeightDp,
    Object.hashAllUnordered(
      extra.entries.map((e) => Object.hash(e.key, e.value)),
    ),
  );
}
