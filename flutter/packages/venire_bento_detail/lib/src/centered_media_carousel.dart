import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// 1:1 对齐 Ptilo 多图居中轮播规范：
/// - 活跃页始终居中（第 1 页同样居中，不左贴边）；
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
  late final PageController _pageController;
  late int _currentIndex;

  @override
  void initState() {
    super.initState();
    _currentIndex = widget.initialPage.clamp(
      0,
      (widget.pageCount - 1).clamp(0, 9999),
    );
    _pageController = PageController(
      initialPage: _currentIndex,
      viewportFraction: widget.pageCount > 1 ? 0.88 : 1.0,
    );
  }

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  void _jumpTo(int index) {
    setState(() => _currentIndex = index);
    _pageController.animateToPage(
      index,
      duration: context.venireTokens.effectsDuration,
      curve: Curves.easeOutCubic,
    );
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tokens = context.venireTokens;
    final showStrip = widget.showThumbnailStrip && widget.pageCount > 1;

    return Column(
      children: [
        Expanded(
          child: PageView.builder(
            controller: _pageController,
            itemCount: widget.pageCount,
            onPageChanged: (idx) => setState(() => _currentIndex = idx),
            itemBuilder: (context, index) {
              final active = index == _currentIndex;
              return Padding(
                padding: EdgeInsets.symmetric(
                  horizontal: widget.pageCount > 1 ? 6 : 0,
                ),
                child: GestureDetector(
                  onTap: () => widget.onPageTap?.call(index),
                  child: ClipRRect(
                    borderRadius: tokens.islandRadius,
                    child: widget.pageBuilder(context, index, active),
                  ),
                ),
              );
            },
          ),
        ),
        if (showStrip) ...[
          const SizedBox(height: 8),
          SizedBox(
            height: 44,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              shrinkWrap: true,
              itemCount: widget.pageCount,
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
