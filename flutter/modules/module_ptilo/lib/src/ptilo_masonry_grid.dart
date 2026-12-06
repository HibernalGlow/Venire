import 'package:flutter/widgets.dart';
import 'package:flutter_staggered_grid_view/flutter_staggered_grid_view.dart';

/// 1:1 复刻原版 Ptilo `CardAspectMode` 与瀑布流智能宽高比阻尼算法（`PtiloIllustMasonryCard.kt`）。
enum PtiloCardAspectMode {
  masonry('智能瀑布流'),
  square('1:1 方图'),
  portrait('3:4 竖图'),
  landscape('4:3 横图');

  const PtiloCardAspectMode(this.label);
  final String label;
}

/// 1:1 复刻原版 Ptilo `CardInfoStyle`（底部叠层 / 卡片下方 / 极简纯图）。
enum PtiloCardInfoStyle {
  overlay('浮层信息'),
  below('下方信息栏'),
  minimal('纯图极简');

  const PtiloCardInfoStyle(this.label);
  final String label;
}

/// 1:1 复刻原版 Ptilo `FeedLayoutMode`。
enum PtiloFeedLayoutMode {
  masonry('瀑布流'),
  grid('等高网格'),
  stream('单列信息流');

  const PtiloFeedLayoutMode(this.label);
  final String label;

  PtiloFeedLayoutMode get next =>
      PtiloFeedLayoutMode.values[(index + 1) % PtiloFeedLayoutMode.values.length];
}

const double _kMasonryMinAspectRatio = 0.60;
const double _kMasonryMaxAspectRatio = 1.25;
const double _kMasonryLandscapeDamping = 0.32;

/// 计算作品卡片图片宽高比（1:1 对齐原版 Ptilo `ptiloIllustAspectRatio` / `fd5db35b5`）：
/// - `masonry` 模式下对横图（`raw > 1.0`）不直接按原比例渲染，而是施加 0.32 阻尼并封顶 `1.25`；
/// - 原因：16:9 等横图若按原始比例 `1.75` 排入多列瀑布流会被压得极矮，导致底部文字/操作遮罩
///   与顶部 `2P`/系列角标在画面正中碰头，彻底遮挡作品主体。
double computePtiloAspectRatio({
  required int width,
  required int height,
  required PtiloCardAspectMode mode,
}) {
  return switch (mode) {
    PtiloCardAspectMode.square => 1.0,
    PtiloCardAspectMode.portrait => 0.75,
    PtiloCardAspectMode.landscape => 1.33,
    PtiloCardAspectMode.masonry => () {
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

/// 根据视口宽度与用户密度偏移（-1 宽松 / 0 舒适 / +1 紧凑）计算自适应列数。
int computeAdaptiveColumnCount({
  required double viewportWidth,
  required PtiloFeedLayoutMode layoutMode,
  int densityOffset = 0,
}) {
  if (layoutMode == PtiloFeedLayoutMode.stream) return 1;
  final base = switch (viewportWidth) {
    < 520 => 2,
    < 840 => 3,
    < 1180 => 4,
    < 1520 => 5,
    _ => 6,
  };
  return (base + densityOffset).clamp(1, 7);
}

/// Ptilo 的非滚动瀑布流适配器。
///
/// 用于外层已持有盒式滚动容器（如 `ListView` / `SingleChildScrollView`）的页面，
/// 委托 `flutter_staggered_grid_view` 的 [MasonryGridView.count] 进行最短列排布。
/// 若外层为 `CustomScrollView`，请使用 [PtiloSliverMasonryGrid]。
class PtiloMasonryGrid<T> extends StatelessWidget {
  const PtiloMasonryGrid({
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

/// Ptilo 的 Sliver 瀑布流适配器（直接用于 `CustomScrollView`）。
///
/// 委托 `flutter_staggered_grid_view` 的 [SliverMasonryGrid.count]，由外层
/// `CustomScrollView` 按视口与 `cacheExtent` 增量构建和回收卡片，避免
/// `SliverToBoxAdapter` 内嵌 `shrinkWrap` 网格一次布局整页。
class PtiloSliverMasonryGrid<T> extends StatelessWidget {
  const PtiloSliverMasonryGrid({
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
