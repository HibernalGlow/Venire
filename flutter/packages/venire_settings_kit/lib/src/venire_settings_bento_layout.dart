import 'package:flutter/material.dart' hide WidgetSpan;
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_widget_board/venire_widget_board.dart';

import 'venire_settings_live_preview_models.dart';

/// 单个 Expressive Bento 卡片的视觉与几何规格：
/// 由内容权重 + `VenireExpressiveShapes` 随机形状系统确定性生成。
@immutable
class VenireBentoTileMetrics {
  const VenireBentoTileMetrics({
    required this.weight,
    required this.emblemShape,
    required this.borderRadius,
    required this.highlightRadius,
    required this.isCompactPill,
  });

  /// 内容权重（约 1.0 ~ 3.0），决定该卡片在 Bento 行中占据的面积比例。
  final double weight;

  /// 来自 [VenireExpressiveShapes] 的官方 M3E 随机多边形徽章形态。
  final M3EShapeKind emblemShape;

  /// 常规态有机超椭圆轮廓（胶囊 / 非对称花瓣 / 拱形 / 大圆角超椭圆）。
  final BorderRadius borderRadius;

  /// 悬停或联动高亮时的形变目标轮廓。
  final BorderRadius highlightRadius;

  /// 是否为轻量单行开关胶囊（面积更紧凑、横向排布更省空间）。
  final bool isCompactPill;
}

/// Bento 单行中已按权重完成比例分配的单元格。
@immutable
class VenireBentoPackedCell {
  const VenireBentoPackedCell({
    required this.item,
    required this.metrics,
    required this.flex,
  });

  final VenireLivePreviewItem item;
  final VenireBentoTileMetrics metrics;
  final int flex;
}

/// 围绕实时舞台的 Bento 空间分区结果：
/// - 宽屏：左右翼仅承载与舞台等高的高优先级锚定项，其余自动流入底部铺满式 Bento 网格，消除舞台下方黑洞；
/// - 少宽屏（中屏）：右侧轻量单翼 + 底部铺满式 Bento 网格；
/// - 移动端（窄屏）：舞台下方全部进入 2 列加权 Bento 网格（紧凑开关两两并排，滑块/选项组独占整行）。
@immutable
class VenireStageBentoPartition {
  const VenireStageBentoPartition({
    required this.leftWing,
    required this.rightWing,
    required this.bottomItems,
  });

  final List<VenireLivePreviewItem> leftWing;
  final List<VenireLivePreviewItem> rightWing;
  final List<VenireLivePreviewItem> bottomItems;
}

/// 为设置项解析语义图标：优先使用显式 [VenireLivePreviewItem.icon]，
/// 否则按 `id` / `entryId` 关键词匹配最贴切的语义图标，交由 `VenireAutoGlyphIcon` 渲染为统一 Glyph。
IconData venireResolveSettingIcon(VenireLivePreviewItem item) {
  if (item.icon != null) return item.icon!;
  final key = '${item.entryId ?? ''} ${item.id}'.toLowerCase();
  if (key.contains('carousel')) return Icons.view_carousel_rounded;
  if (key.contains('drag') ||
      key.contains('swipe') ||
      key.contains('gesture')) {
    return Icons.touch_app_rounded;
  }
  if (key.contains('hover') || key.contains('magnif') || key.contains('zoom')) {
    return Icons.zoom_in_rounded;
  }
  if (key.contains('spotlight') ||
      key.contains('glow') ||
      key.contains('spark')) {
    return Icons.flare_rounded;
  }
  if (key.contains('title')) return Icons.title_rounded;
  if (key.contains('author') ||
      key.contains('artist') ||
      key.contains('avatar')) {
    return Icons.person_outline_rounded;
  }
  if (key.contains('library') ||
      key.contains('bookmark') ||
      key.contains('fav')) {
    return Icons.bookmarks_outlined;
  }
  if (key.contains('tab')) return Icons.tab_rounded;
  if (key.contains('placeholder')) return Icons.crop_free_rounded;
  if (key.contains('detail')) return Icons.open_in_full_rounded;
  if (key.contains('source') || key.contains('feed'))
    return Icons.rss_feed_rounded;
  if (key.contains('danmaku') || key.contains('comment')) {
    return Icons.chat_bubble_outline_rounded;
  }
  if (key.contains('tag')) return Icons.label_outline_rounded;
  if (key.contains('badge')) return Icons.auto_awesome_outlined;
  if (key.contains('surface') ||
      key.contains('radius') ||
      key.contains('ratio')) {
    return Icons.rounded_corner_rounded;
  }
  if (key.contains('download') || key.contains('save')) {
    return Icons.download_rounded;
  }
  if (key.contains('palette') ||
      key.contains('theme') ||
      key.contains('color')) {
    return Icons.palette_outlined;
  }
  if (key.contains('dock') || key.contains('nav') || key.contains('bar')) {
    return Icons.dock_rounded;
  }
  if (key.contains('bubble') ||
      key.contains('toast') ||
      key.contains('notice')) {
    return Icons.notifications_active_rounded;
  }
  if (key.contains('mute') || key.contains('block') || key.contains('hide')) {
    return Icons.visibility_off_rounded;
  }
  if (key.contains('restore') ||
      key.contains('history') ||
      key.contains('progress')) {
    return Icons.history_rounded;
  }
  if (key.contains('novel') || key.contains('font') || key.contains('text')) {
    return Icons.auto_stories_rounded;
  }
  if (key.contains('comic') || key.contains('reader') || key.contains('page')) {
    return Icons.menu_book_rounded;
  }
  if (key.contains('translate') || key.contains('lang')) {
    return Icons.translate_rounded;
  }
  if (key.contains('ai') || key.contains('pulse') || key.contains('smart')) {
    return Icons.auto_awesome_outlined;
  }
  if (key.contains('exit') || key.contains('back')) {
    return Icons.exit_to_app_rounded;
  }
  if (key.contains('shape') ||
      key.contains('morph') ||
      key.contains('motion')) {
    return Icons.animation_rounded;
  }
  if (key.contains('stack') || key.contains('layer') || key.contains('card')) {
    return Icons.layers_rounded;
  }
  if (key.contains('quick') ||
      key.contains('advance') ||
      key.contains('enter') ||
      key.contains('fast')) {
    return Icons.bolt_rounded;
  }
  return Icons.tune_rounded;
}

/// 基于内容复杂度与文本长度自动估算 Bento 面积权重。
double venireEstimateBentoWeight(VenireLivePreviewItem item) {
  if (item.bentoWeight != null) {
    return item.bentoWeight!.clamp(0.75, 3.6);
  }
  final labelLen = item.label.runes.length;
  final hasDesc =
      item.description != null && item.description!.trim().isNotEmpty;

  // 无总开关的项通常是参数滑块、多选胶囊组或色板选择等富控件，需更大面积。
  if (item.onVisibleChanged == null) {
    return (2.25 + (hasDesc ? 0.35 : 0.0) + (labelLen > 12 ? 0.2 : 0.0)).clamp(
      2.0,
      3.0,
    );
  }

  // 带说明文案的复合项：中大面积。
  if (hasDesc) {
    return 1.95;
  }

  // 显式 placement == callout 的开关升级为紧凑 Glyph 按钮：去掉 52dp Switch 后横向更省空间。
  if (item.placement == VenireLivePreviewPlacement.callout && !item.hasEditor) {
    final lenBonus = ((labelLen - 6).clamp(0, 12) * 0.02);
    return (0.85 + lenBonus).clamp(0.85, 1.12);
  }

  // 其余带总开关且含子控件的项（如标题+收藏数、角标+子开关）：中等面积。
  return (1.58 + (labelLen > 10 ? 0.15 : 0.0)).clamp(1.5, 1.95);
}

int _stableHash(String key, int seed) {
  var h = 0x811C9DC5 ^ (seed * 0x01000193);
  for (var i = 0; i < key.length; i++) {
    h ^= key.codeUnitAt(i);
    h = (h * 0x01000193) & 0x7FFFFFFF;
  }
  return h.abs();
}

/// 为同一舞台内所有设置项统一求解 Expressive 权重、随机 M3E 多边形与有机轮廓。
Map<String, VenireBentoTileMetrics> venireBuildBentoMetrics(
  List<VenireLivePreviewItem> items, {
  int shuffleSeed = 0,
}) {
  final ids = [for (final i in items) i.id];
  final uniqueTokens = VenireExpressiveShapes.assignUniqueRandomTokens(
    ids,
    shuffleSeed: shuffleSeed,
  );

  final result = <String, VenireBentoTileMetrics>{};
  for (final item in items) {
    final weight = venireEstimateBentoWeight(item);
    final isCompactPill = weight <= 1.32 && item.onVisibleChanged != null;
    final token = uniqueTokens[item.id];
    final emblemShape =
        VenireExpressiveShapes.resolve(
          token,
          seedKey: item.id,
          shuffleSeed: shuffleSeed,
        ) ??
        VenireExpressiveShapes.pickRandom(
          seedKey: item.id,
          shuffleSeed: shuffleSeed,
        );

    final variant = _stableHash(item.id, shuffleSeed) % 4;
    final BorderRadius baseRadius;
    final BorderRadius hiRadius;

    if (isCompactPill) {
      // 紧凑开关：胶囊 / 非对称鹅卵石 / 软拱形，视觉轻盈且绝不裁切文字
      switch (variant) {
        case 0:
          baseRadius = BorderRadius.circular(999);
          hiRadius = BorderRadius.circular(24);
        case 1:
          baseRadius = const BorderRadius.only(
            topLeft: Radius.circular(28),
            topRight: Radius.circular(12),
            bottomLeft: Radius.circular(12),
            bottomRight: Radius.circular(28),
          );
          hiRadius = BorderRadius.circular(24);
        case 2:
          baseRadius = const BorderRadius.only(
            topLeft: Radius.circular(14),
            topRight: Radius.circular(28),
            bottomLeft: Radius.circular(28),
            bottomRight: Radius.circular(14),
          );
          hiRadius = BorderRadius.circular(24);
        default:
          baseRadius = const BorderRadius.only(
            topLeft: Radius.circular(26),
            topRight: Radius.circular(26),
            bottomLeft: Radius.circular(12),
            bottomRight: Radius.circular(26),
          );
          hiRadius = BorderRadius.circular(28);
      }
    } else if (weight < 2.1) {
      // 中等复合项：有节奏感的 Expressive 非对称超椭圆
      switch (variant) {
        case 0:
          baseRadius = const BorderRadius.only(
            topLeft: Radius.circular(26),
            topRight: Radius.circular(14),
            bottomLeft: Radius.circular(14),
            bottomRight: Radius.circular(26),
          );
        case 1:
          baseRadius = const BorderRadius.only(
            topLeft: Radius.circular(14),
            topRight: Radius.circular(26),
            bottomLeft: Radius.circular(26),
            bottomRight: Radius.circular(14),
          );
        case 2:
          baseRadius = const BorderRadius.only(
            topLeft: Radius.circular(26),
            topRight: Radius.circular(26),
            bottomLeft: Radius.circular(14),
            bottomRight: Radius.circular(14),
          );
        default:
          baseRadius = BorderRadius.circular(22);
      }
      hiRadius = BorderRadius.circular(28);
    } else {
      // 富控件大卡（滑块/选项组/色板）：宽裕舒展的大超椭圆
      baseRadius = variant.isEven
          ? BorderRadius.circular(26)
          : const BorderRadius.only(
              topLeft: Radius.circular(28),
              topRight: Radius.circular(18),
              bottomLeft: Radius.circular(18),
              bottomRight: Radius.circular(28),
            );
      hiRadius = BorderRadius.circular(30);
    }

    result[item.id] = VenireBentoTileMetrics(
      weight: weight,
      emblemShape: emblemShape,
      borderRadius: baseRadius,
      highlightRadius: hiRadius,
      isCompactPill: isCompactPill,
    );
  }
  return result;
}

/// 围绕实时舞台切分「左翼 / 右翼 / 底部铺满 Bento」三区：
/// - 严格按 [VenireLivePreviewItem.importance] 由高到低从内向外排布（越重要越靠近中心舞台）；
/// - 保证侧翼总高度与舞台接近，避免出现舞台下方大片空洞；
/// - 剩余设置全部在底部铺满式 Bento 网格中按重要度递减逐排展开，不折叠隐藏。
VenireStageBentoPartition venirePartitionStageAroundBento({
  required List<VenireLivePreviewItem> items,
  required Map<String, VenireBentoTileMetrics> metricsById,
  required Map<String, bool> leftSideHint,
  required Set<String> knownTargets,
  required VenireLivePreviewLayoutTier tier,
}) {
  if (items.isEmpty) {
    return const VenireStageBentoPartition(
      leftWing: [],
      rightWing: [],
      bottomItems: [],
    );
  }

  // 稳定按重要度降序排布：同重要度时，舞台内有直接视觉锚点的项优先贴近中心舞台。
  final indexed = items.indexed.toList()
    ..sort((a, b) {
      final impCmp = b.$2.importance.compareTo(a.$2.importance);
      if (impCmp != 0) return impCmp;
      final aAnchored = knownTargets.contains(a.$2.id) ? 1 : 0;
      final bAnchored = knownTargets.contains(b.$2.id) ? 1 : 0;
      if (aAnchored != bAnchored) return bAnchored.compareTo(aAnchored);
      return a.$1.compareTo(b.$1);
    });
  final prioritized = [for (final e in indexed) e.$2];

  if (tier == VenireLivePreviewLayoutTier.narrow) {
    return VenireStageBentoPartition(
      leftWing: const [],
      rightWing: const [],
      bottomItems: prioritized,
    );
  }

  final leftWing = <VenireLivePreviewItem>[];
  final rightWing = <VenireLivePreviewItem>[];
  final bottomItems = <VenireLivePreviewItem>[];

  // 每侧翼的垂直权重预算（约 2~3 张核心卡片，恰好贴合中心舞台高度）。
  final maxWingWeight = tier == VenireLivePreviewLayoutTier.dualCallout
      ? 3.7
      : 3.4;
  var leftWeight = 0.0;
  var rightWeight = 0.0;

  void placeInWingOrBottom(
    VenireLivePreviewItem item, {
    required bool preferLeft,
  }) {
    final w = metricsById[item.id]?.weight ?? 1.5;
    if (tier == VenireLivePreviewLayoutTier.singleCallout) {
      if (rightWeight + w <= maxWingWeight || rightWing.isEmpty) {
        rightWing.add(item);
        rightWeight += w;
      } else {
        bottomItems.add(item);
      }
      return;
    }

    // 双侧翼：优先按锚点自然方位放置，超预算时优先补齐较短一侧，双侧皆满则按重要度依次流入底部 Bento。
    final canLeft = leftWeight + w <= maxWingWeight || leftWing.isEmpty;
    final canRight = rightWeight + w <= maxWingWeight || rightWing.isEmpty;
    if (preferLeft && canLeft) {
      leftWing.add(item);
      leftWeight += w;
    } else if (!preferLeft && canRight) {
      rightWing.add(item);
      rightWeight += w;
    } else if (canLeft && leftWeight <= rightWeight) {
      leftWing.add(item);
      leftWeight += w;
    } else if (canRight) {
      rightWing.add(item);
      rightWeight += w;
    } else {
      bottomItems.add(item);
    }
  }

  for (var idx = 0; idx < prioritized.length; idx++) {
    final item = prioritized[idx];
    final isAnchored = knownTargets.contains(item.id);
    if (isAnchored) {
      final preferLeft = leftSideHint[item.id] ?? (idx.isEven);
      placeInWingOrBottom(item, preferLeft: preferLeft);
    } else {
      final w = metricsById[item.id]?.weight ?? 1.0;
      final leftNeedsBalance =
          tier == VenireLivePreviewLayoutTier.dualCallout &&
          leftWing.isEmpty &&
          rightWing.isNotEmpty;
      final rightNeedsBalance = rightWing.isEmpty && leftWing.isNotEmpty;
      if (leftNeedsBalance && leftWeight + w <= maxWingWeight) {
        leftWing.add(item);
        leftWeight += w;
      } else if (rightNeedsBalance && rightWeight + w <= maxWingWeight) {
        rightWing.add(item);
        rightWeight += w;
      } else {
        bottomItems.add(item);
      }
    }
  }

  return VenireStageBentoPartition(
    leftWing: leftWing,
    rightWing: rightWing,
    bottomItems: bottomItems,
  );
}

/// 加权自适应行填充算法（Justified Weighted Bento Packing）：
/// 根据每项内容权重切分整行，自动消除末行孤儿，每行内按权重分配弹性面积，100% 铺满宽度。
List<List<VenireBentoPackedCell>> venirePackBentoRows(
  List<VenireLivePreviewItem> items, {
  required Map<String, VenireBentoTileMetrics> metricsById,
  required double targetRowWeight,
}) {
  if (items.isEmpty) return const [];

  final rawRows = <List<VenireLivePreviewItem>>[];
  var currentRow = <VenireLivePreviewItem>[];
  var currentWeight = 0.0;

  for (final item in items) {
    final w = metricsById[item.id]?.weight ?? 1.5;
    if (currentRow.isNotEmpty && currentWeight + w > targetRowWeight * 1.18) {
      rawRows.add(currentRow);
      currentRow = [item];
      currentWeight = w;
    } else {
      currentRow.add(item);
      currentWeight += w;
    }
  }
  if (currentRow.isNotEmpty) {
    rawRows.add(currentRow);
  }

  // 末行防孤儿均衡：若最后一行只有 1 张小卡且上一行有 >= 3 张卡，向末行借 1 张以保持节奏均衡。
  if (rawRows.length >= 2) {
    final last = rawRows.last;
    final prev = rawRows[rawRows.length - 2];
    if (last.length == 1 && prev.length >= 3) {
      final lastW = metricsById[last.first.id]?.weight ?? 1.5;
      if (lastW < targetRowWeight * 0.65) {
        last.insert(0, prev.removeLast());
      }
    }
  }

  return [
    for (final row in rawRows)
      [
        for (final item in row)
          VenireBentoPackedCell(
            item: item,
            metrics:
                metricsById[item.id] ??
                const VenireBentoTileMetrics(
                  weight: 1.5,
                  emblemShape: M3EShapeKind.square,
                  borderRadius: BorderRadius.all(Radius.circular(20)),
                  highlightRadius: BorderRadius.all(Radius.circular(26)),
                  isCompactPill: false,
                ),
            flex: ((metricsById[item.id]?.weight ?? 1.5) * 100).round().clamp(
              80,
              400,
            ),
          ),
      ],
  ];
}

/// 按重要度降序排布设置小组件：越重要的项越靠近舞台，同重要度时舞台内有真实锚点的项优先贴邻。
List<VenireLivePreviewItem> venireSortLivePreviewItems(
  List<VenireLivePreviewItem> items, {
  required Set<String> knownTargets,
}) {
  final indexed = items.indexed.toList()
    ..sort((a, b) {
      final impCmp = b.$2.importance.compareTo(a.$2.importance);
      if (impCmp != 0) return impCmp;
      final aAnchored = knownTargets.contains(a.$2.id) ? 1 : 0;
      final bAnchored = knownTargets.contains(b.$2.id) ? 1 : 0;
      if (aAnchored != bAnchored) return bAnchored.compareTo(aAnchored);
      return a.$1.compareTo(b.$1);
    });
  return [for (final entry in indexed) entry.$2];
}

/// 复用 `venire_widget_board` 的 [WorkspaceGridBand] 与 [resolveCrossAxisCellCount]
/// 为每个设置项解析跨轴列数，使设置舞台与小组件看板共享同一套二维贪心填满（`packGridSlots`）算法。
int venireResolvePreviewWidgetCells({
  required VenireLivePreviewItem item,
  required VenireBentoTileMetrics metrics,
  required WorkspaceGridBand band,
  required double availableWidth,
  double spacing = 10,
}) {
  final int widthSpan;
  final double minimumWidth;
  if (metrics.isCompactPill) {
    // 轻量 Glyph 触控按钮：手机 2 列并排、平板/桌面 4 列自动插空填满。
    widthSpan = 1;
    minimumWidth = 152;
  } else if (metrics.weight < 2.05) {
    // 中等复合设置卡（如标题、画师、角标、聚光灯/翻页场景卡）：按最小可读宽度自适应升列。
    widthSpan = 1;
    minimumWidth = 236;
  } else {
    // 富控件大卡（多滑块/选项组/推荐画师卡片）：占半宽或窄屏满宽。
    widthSpan = 2;
    minimumWidth = 310;
  }
  return resolveCrossAxisCellCount(
    widthSpan: widthSpan,
    band: band,
    availableWidth: availableWidth,
    minimumWidth: minimumWidth,
    spacing: spacing,
  );
}

/// 复用 `venire_widget_board` 断点规则，为实时预览舞台本身解析其作为小组件的跨轴列数。
int venireResolveStageGridCells({
  required WorkspaceGridBand band,
  required double availableWidth,
  required double minStageWidth,
  double spacing = 10,
  bool forceFullWidth = false,
}) {
  if (forceFullWidth || band == WorkspaceGridBand.compact) {
    return band.columns;
  }
  // 舞台作为普通小组件参与二维打包：在保证预览可读的前提下尽量紧凑，右侧与下方立刻由设置小组件自动填满。
  final targetMin = (minStageWidth * 0.78).clamp(240.0, 380.0);
  return resolveCrossAxisCellCount(
    widthSpan: 1,
    band: band,
    availableWidth: availableWidth,
    minimumWidth: targetMin,
    spacing: spacing,
  );
}

/// 实时预览舞台与留空占位在 `VenireWidgetBoard` 中的内置小组件 ID。
const String venirePreviewStageWidgetId = '__venire_preview_stage__';
const String venirePreviewSpacerWidgetId = '__venire_preview_spacer__';

/// 为单个设置项生成在 `VenireWidgetBoard` 中的默认跨度（基于 48dp 细粒度垂直量子，
/// 消除 2x2 卡片底部的空白黑洞，同时保持多行卡片零截断）：
/// - `<= 1.25` / 紧凑胶囊：`1x2`（~104dp）
/// - `< 2.05`：单行复合卡 `2x2`（~104dp）
/// - `< 2.25`：双行 Wrap / 图示卡 `2x3`（~160dp）
/// - `>= 2.25`：三行富控件大卡 `2x4`（~216dp）
VenireWidgetPlacement venireDefaultPreviewPlacement(
  VenireLivePreviewItem item, {
  required VenireBentoTileMetrics metrics,
}) {
  final WidgetSpan span;
  if (metrics.isCompactPill || metrics.weight <= 1.25) {
    span = const WidgetSpan(cols: 1, rows: 2);
  } else if (metrics.weight < 2.05) {
    span = const WidgetSpan(cols: 2, rows: 2);
  } else if (metrics.weight < 2.25) {
    span = const WidgetSpan(cols: 2, rows: 3);
  } else {
    span = const WidgetSpan(cols: 2, rows: 4);
  }
  return VenireWidgetPlacement(
    id: item.id,
    span: span,
    chromeMode: WidgetChromeMode.ambient,
  );
}

/// 生成或同步实时预览看板的 `VenireWidgetPlacement` 列表：
/// 保留用户已拖拽排序、自由缩放、堆叠或隐藏的定制结果，同时自动补齐新增条目。
List<VenireWidgetPlacement> venireSyncPreviewBoardPlacements({
  required List<VenireLivePreviewItem> orderedItems,
  required Map<String, VenireBentoTileMetrics> metricsById,
  required bool includeStage,
  int stageCols = 2,
  int stageRows = 6,
  int stageSpacerCells = 0,
  List<VenireWidgetPlacement>? existing,
}) {
  final validIds = <String>{
    if (includeStage) venirePreviewStageWidgetId,
    if (includeStage && stageSpacerCells > 0) venirePreviewSpacerWidgetId,
    for (final item in orderedItems) item.id,
  };
  final defaults = <String, VenireWidgetPlacement>{
    if (includeStage)
      venirePreviewStageWidgetId: VenireWidgetPlacement(
        id: venirePreviewStageWidgetId,
        span: WidgetSpan(cols: stageCols, rows: stageRows),
        surfaceStyle: WidgetSurfaceStyle.transparent,
        chromeMode: WidgetChromeMode.ambient,
      ),
    if (includeStage && stageSpacerCells > 0)
      venirePreviewSpacerWidgetId: VenireWidgetPlacement(
        id: venirePreviewSpacerWidgetId,
        span: WidgetSpan(cols: stageSpacerCells.clamp(1, 4), rows: 1),
        surfaceStyle: WidgetSurfaceStyle.transparent,
        chromeMode: WidgetChromeMode.ambient,
      ),
    for (final item in orderedItems)
      item.id: venireDefaultPreviewPlacement(
        item,
        metrics:
            metricsById[item.id] ??
            const VenireBentoTileMetrics(
              weight: 1.5,
              emblemShape: M3EShapeKind.square,
              borderRadius: BorderRadius.all(Radius.circular(20)),
              highlightRadius: BorderRadius.all(Radius.circular(26)),
              isCompactPill: false,
            ),
      ),
  };

  if (existing == null || existing.isEmpty) {
    return [
      if (includeStage) defaults[venirePreviewStageWidgetId]!,
      if (includeStage && stageSpacerCells > 0)
        defaults[venirePreviewSpacerWidgetId]!,
      for (final item in orderedItems) defaults[item.id]!,
    ];
  }

  final next = <VenireWidgetPlacement>[];
  final seen = <String>{};
  for (final p in existing) {
    if (validIds.contains(p.id) && seen.add(p.id)) {
      next.add(p);
    }
  }
  if (includeStage && seen.add(venirePreviewStageWidgetId)) {
    next.insert(0, defaults[venirePreviewStageWidgetId]!);
  }
  if (includeStage &&
      stageSpacerCells > 0 &&
      seen.add(venirePreviewSpacerWidgetId)) {
    final stageIdx = next.indexWhere((p) => p.id == venirePreviewStageWidgetId);
    next.insert(stageIdx + 1, defaults[venirePreviewSpacerWidgetId]!);
  }
  for (final item in orderedItems) {
    if (seen.add(item.id)) {
      next.add(defaults[item.id]!);
    }
  }
  return next;
}
