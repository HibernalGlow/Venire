import 'package:flutter/widgets.dart';
import 'package:flutter_staggered_grid_view/flutter_staggered_grid_view.dart';

/// 瀑布流卡片宽高比模式（领域无关版本）。
enum VenireCardAspectMode {
  masonry,
  square,
  portrait,
  landscape,
}

/// 瀑布流 / 信息流排布模式（领域无关版本）。
enum VenireFeedLayoutMode {
  masonry,
  grid,
  stream,
}

const double _kMasonryMinAspectRatio = 0.60;
const double _kMasonryMaxAspectRatio = 1.25;
const double _kMasonryLandscapeDamping = 0.32;

/// 计算带横向阻尼的瀑布流卡片宽高比（`masonry` 模式下横图施加 0.32 阻尼并封顶 1.25）。
double computeVenireMasonryAspectRatio({
  required int width,
  required int height,
  required VenireCardAspectMode mode,
}) {
  return switch (mode) {
    VenireCardAspectMode.square => 1.0,
    VenireCardAspectMode.portrait => 0.75,
    VenireCardAspectMode.landscape => 1.33,
    VenireCardAspectMode.masonry => () {
      if (width <= 0 || height <= 0) return 0.85;
      final raw = width / height;
      if (raw <= 1.0) {
        return raw.clamp(_kMasonryMinAspectRatio, 1.0);
      }
      return (1.0 + (raw - 1.0) * _kMasonryLandscapeDamping).clamp(
        1.0,
        _kMasonryMaxAspectRatio,
      );
    }(),
  };
}

/// 根据视口宽度与密度偏移（-1 宽松 / 0 舒适 / +1 紧凑）计算自适应列数。
int computeVenireAdaptiveColumnCount({
  required double viewportWidth,
  required VenireFeedLayoutMode layoutMode,
  int densityOffset = 0,
}) {
  if (layoutMode == VenireFeedLayoutMode.stream) return 1;
  final base = switch (viewportWidth) {
    < 520 => 2,
    < 840 => 3,
    < 1180 => 4,
    < 1520 => 5,
    _ => 6,
  };
  return (base + densityOffset).clamp(1, 7);
}

/// 非滚动瀑布流适配器：用于外层已持有盒式滚动容器的页面。
class VenireMasonryGrid<T> extends StatelessWidget {
  const VenireMasonryGrid({
    super.key,
    required this.items,
    required this.columnCount,
    required this.itemBuilder,
    this.mainAxisSpacing = 12,
    this.crossAxisSpacing = 12,
  }) : assert(mainAxisSpacing >= 0),
       assert(crossAxisSpacing >= 0);

  final List<T> items;
  final int columnCount;
  final Widget Function(BuildContext context, T item, int index) itemBuilder;
  final double mainAxisSpacing;
  final double crossAxisSpacing;

  @override
  Widget build(BuildContext context) {
    if (items.isEmpty) return const SizedBox.shrink();
    final cols = columnCount.clamp(1, 7);
    return MasonryGridView.count(
      primary: false,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      padding: EdgeInsets.zero,
      crossAxisCount: cols,
      mainAxisSpacing: mainAxisSpacing,
      crossAxisSpacing: crossAxisSpacing,
      itemCount: items.length,
      itemBuilder: (context, index) => itemBuilder(context, items[index], index),
    );
  }
}

/// Sliver 瀑布流适配器（直接用于 `CustomScrollView` 增量回收构建）。
class VenireSliverMasonryGrid<T> extends StatelessWidget {
  const VenireSliverMasonryGrid({
    super.key,
    required this.items,
    required this.columnCount,
    required this.itemBuilder,
    this.mainAxisSpacing = 12,
    this.crossAxisSpacing = 12,
  }) : assert(mainAxisSpacing >= 0),
       assert(crossAxisSpacing >= 0);

  final List<T> items;
  final int columnCount;
  final Widget Function(BuildContext context, T item, int index) itemBuilder;
  final double mainAxisSpacing;
  final double crossAxisSpacing;

  @override
  Widget build(BuildContext context) {
    if (items.isEmpty) {
      return const SliverToBoxAdapter(child: SizedBox.shrink());
    }
    final cols = columnCount.clamp(1, 7);
    return SliverMasonryGrid.count(
      crossAxisCount: cols,
      mainAxisSpacing: mainAxisSpacing,
      crossAxisSpacing: crossAxisSpacing,
      childCount: items.length,
      itemBuilder: (context, index) => itemBuilder(context, items[index], index),
    );
  }
}
