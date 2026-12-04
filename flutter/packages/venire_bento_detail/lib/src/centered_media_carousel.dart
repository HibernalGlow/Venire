import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// 1:1 对齐 Ptilo 多图居中轮播规范，底层直接采用 Flutter SDK 官方 Material 3 Expressive
/// `CarouselView.weighted`（Hero / Multi-browse 权重布局 + 原生 M3 `maskClip` 缩放裁切）：
/// - 活跃页居中展示，多图时左右自然露边；
/// - 下方显示缩略图条时不再重复绘制左下角冗余圆点；
/// - 点击任意页或缩略图直达对应页索引。
class CenteredMediaCarousel extends StatefulWidget {
  const CenteredMediaCarousel({
    super.key,
    required this.pageCount,
    required this.pageBuilder,
    this.initialPage = 0,
    this.showThumbnailStrip = true,
    this.onPageTap,
  });

  final int pageCount;
  final Widget Function(BuildContext context, int index, bool active)
  pageBuilder;
  final int initialPage;
  final bool showThumbnailStrip;
  final ValueChanged<int>? onPageTap;

  @override
  State<CenteredMediaCarousel> createState() => _CenteredMediaCarouselState();
}

class _CenteredMediaCarouselState extends State<CenteredMediaCarousel> {
  late final CarouselController _carouselController;
  late int _currentIndex;

  @override
  void initState() {
    super.initState();
    _currentIndex = widget.initialPage.clamp(
      0,
      (widget.pageCount - 1).clamp(0, 9999),
    );
    _carouselController = CarouselController(initialItem: _currentIndex);
  }

  @override
  void dispose() {
    _carouselController.dispose();
    super.dispose();
  }

  void _jumpTo(int index) {
    setState(() => _currentIndex = index);
    _carouselController.animateToItem(
      index,
      duration: context.venireTokens.effectsDuration,
      curve: Curves.easeOutCubic,
    );
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tokens = context.venireTokens;
    final count = widget.pageCount.clamp(1, 200);
    final showStrip = widget.showThumbnailStrip && count > 1;

    return Column(
      children: [
        Expanded(
          child: CarouselView.weighted(
            controller: _carouselController,
            flexWeights: count > 1 ? const [1, 8, 1] : const [1],
            consumeMaxWeight: true,
            itemSnapping: true,
            padding: EdgeInsets.symmetric(horizontal: count > 1 ? 4 : 0),
            shape: RoundedRectangleBorder(borderRadius: tokens.islandRadius),
            onTap: (index) {
              setState(() => _currentIndex = index);
              widget.onPageTap?.call(index);
            },
            children: [
              for (var i = 0; i < count; i++)
                widget.pageBuilder(context, i, i == _currentIndex),
            ],
          ),
        ),
        if (showStrip) ...[
          const SizedBox(height: 8),
          SizedBox(
            height: 44,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              shrinkWrap: true,
              itemCount: count,
              separatorBuilder: (_, _) => const SizedBox(width: 6),
              itemBuilder: (context, idx) {
                final selected = idx == _currentIndex;
                return InkWell(
                  borderRadius: BorderRadius.circular(10),
                  onTap: () => _jumpTo(idx),
                  child: AnimatedContainer(
                    duration: tokens.effectsDuration,
                    width: selected ? 44 : 36,
                    decoration: BoxDecoration(
                      color: selected
                          ? scheme.primaryContainer
                          : scheme.surfaceContainerHigh,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: selected
                            ? scheme.primary
                            : scheme.outlineVariant,
                        width: selected ? 2 : 1,
                      ),
                    ),
                    alignment: Alignment.center,
                    child: Text(
                      '${idx + 1}',
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        fontWeight: selected
                            ? FontWeight.bold
                            : FontWeight.normal,
                        color: selected
                            ? scheme.onPrimaryContainer
                            : scheme.onSurfaceVariant,
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      ],
    );
  }
}
