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
enum WidgetAccentRole {
  primary,
  secondary,
  tertiary,
  neutral,
}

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

  WidgetSizeClass get sizeClass => resolveWidgetSizeClass(effectiveSpan);
  bool get isCompact => sizeClass == WidgetSizeClass.compact;
  bool get isWide => sizeClass == WidgetSizeClass.wide;
  bool get isMedium => sizeClass == WidgetSizeClass.medium;
  bool get isExpanded => sizeClass == WidgetSizeClass.expanded;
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

/// 单个小组件在 Venire 统一看板上的持久化布局项（Rossi / Ptilo / 全项目共用）。
final class VenireWidgetPlacement {
  const VenireWidgetPlacement({
    required this.id,
    required this.span,
    this.visible = true,
  });

  final String id;
  final WidgetSpan span;
  final bool visible;

  VenireWidgetPlacement copyWith({WidgetSpan? span, bool? visible}) {
    return VenireWidgetPlacement(
      id: id,
      span: span ?? this.span,
      visible: visible ?? this.visible,
    );
  }

  Map<String, Object?> toJson() => <String, Object?>{
    'id': id,
    'cols': span.cols,
    'rows': span.rows,
    'visible': visible,
  };

  factory VenireWidgetPlacement.fromJson(Map<String, Object?> json) {
    return VenireWidgetPlacement(
      id: (json['id'] as String?) ?? '',
      span: WidgetSpan(
        cols: (json['cols'] as num?)?.toInt().clamp(1, 4) ?? 2,
        rows: (json['rows'] as num?)?.toInt().clamp(1, 3) ?? 1,
      ),
      visible: (json['visible'] as bool?) ?? true,
    );
  }

  @override
  bool operator ==(Object other) =>
      other is VenireWidgetPlacement &&
      other.id == id &&
      other.span == span &&
      other.visible == visible;

  @override
  int get hashCode => Object.hash(id, span, visible);
}
