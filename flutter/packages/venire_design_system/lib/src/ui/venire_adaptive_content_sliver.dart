import 'package:flutter/widgets.dart';

import 'venire_masonry_grid.dart';

/// Displays a host-ordered item sequence as a grid, masonry grid, or stream.
///
/// The component owns layout only. It never sorts, filters, or changes item
/// identity, so the host can pass the same already-ordered sequence to each
/// layout mode.
class VenireAdaptiveContentSliver<T> extends StatelessWidget {
  const VenireAdaptiveContentSliver({
    super.key,
    required this.items,
    required this.layoutMode,
    required this.itemBuilder,
    this.densityOffset = 0,
    this.mainAxisSpacing = 12,
    this.crossAxisSpacing = 12,
    this.gridChildAspectRatio = 1,
    this.emptyBuilder,
  }) : assert(mainAxisSpacing >= 0),
       assert(crossAxisSpacing >= 0),
       assert(gridChildAspectRatio > 0);

  final List<T> items;
  final VenireFeedLayoutMode layoutMode;
  final Widget Function(BuildContext context, T item, int index) itemBuilder;
  final int densityOffset;
  final double mainAxisSpacing;
  final double crossAxisSpacing;

  /// The grid uses equal main-axis extents for every item.
  final double gridChildAspectRatio;

  /// Optional host-owned empty state. The default is an empty sliver.
  final WidgetBuilder? emptyBuilder;

  @override
  Widget build(BuildContext context) {
    if (items.isEmpty) {
      return SliverToBoxAdapter(
        child: emptyBuilder?.call(context) ?? const SizedBox.shrink(),
      );
    }

    switch (layoutMode) {
      case VenireFeedLayoutMode.grid:
        return SliverGrid(
          gridDelegate: VenireAdaptiveSliverGridDelegate(
            densityOffset: densityOffset,
            mainAxisSpacing: mainAxisSpacing,
            crossAxisSpacing: crossAxisSpacing,
            childAspectRatio: gridChildAspectRatio,
          ),
          delegate: SliverChildBuilderDelegate(
            (context, index) => itemBuilder(context, items[index], index),
            childCount: items.length,
          ),
        );
      case VenireFeedLayoutMode.masonry:
        return VenireSliverMasonryGrid<T>.adaptive(
          items: items,
          itemBuilder: itemBuilder,
          densityOffset: densityOffset,
          mainAxisSpacing: mainAxisSpacing,
          crossAxisSpacing: crossAxisSpacing,
        );
      case VenireFeedLayoutMode.stream:
        return SliverList(
          delegate: SliverChildBuilderDelegate(
            (context, index) => itemBuilder(context, items[index], index),
            childCount: items.length,
          ),
        );
    }
  }
}
