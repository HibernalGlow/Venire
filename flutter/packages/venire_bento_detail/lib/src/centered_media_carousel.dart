import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// 1:1 对齐 Ptilo 多图居中轮播规范（`PagedImageStrip.kt`），底层使用 Flutter 官方
/// Material 3 Expressive `CarouselView`（itemExtent + shrinkExtent）：
/// - 不用 `CarouselView.weighted`：[1,8,1] 时 SDK 吸附步长只有 viewport/10，
///   一次正常横划会连跳多页；
/// - 吸附步长 = itemExtent（约 0.84 视口），一划一页；露边相邻页由 SDK 压窄到 shrinkExtent；
/// - 页码按 `round(pixels / itemExtent)` 求，与 SDK `_getTargetPixels` 同一公式；
///   不用 `onIndexChanged`（报的是 leadingItem），不叠加自定义助推；
/// - 每一项内容应以 `BoxFit.cover` 铺满轮播项，项宽变化时只改变裁切露出区域。
class CenteredMediaCarousel extends StatefulWidget {
  const CenteredMediaCarousel({
    super.key,
    required this.pageCount,
    required this.pageBuilder,
    this.initialPage = 0,
    this.showThumbnailStrip = true,
    this.onPageTap,
    this.onPageChanged,
    this.activePage,
    this.focusBeforeOpen = false,
  });

  final int pageCount;

  /// 受控页码：仅当父组件主动改为与当前不同的页时，轮播才动画过去。
  final int? activePage;

  /// 点击露边相邻页先聚焦，再点聚焦页才触发 [onPageTap]。
  final bool focusBeforeOpen;
  final Widget Function(BuildContext context, int index, bool active)
  pageBuilder;
  final int initialPage;
  final bool showThumbnailStrip;
  final ValueChanged<int>? onPageTap;
  final ValueChanged<int>? onPageChanged;

  @override
  State<CenteredMediaCarousel> createState() => _CenteredMediaCarouselState();
}

class _CenteredMediaCarouselState extends State<CenteredMediaCarousel> {
  static const double _kItemFraction = 0.84;
  static const double _kShrinkExtent = 48;

  late final CarouselController _carouselController;
  late int _currentIndex;
  double _itemExtent = 0;

  int get _count => widget.pageCount.clamp(1, 200);

  @override
  void initState() {
    super.initState();
    _currentIndex = widget.initialPage.clamp(0, _count - 1);
    _carouselController = CarouselController(initialItem: _currentIndex);
    _carouselController.addListener(_syncFocusedIndex);
  }

  void _syncFocusedIndex() {
    if (!_carouselController.hasClients || _itemExtent <= 0) return;
    final pos = _carouselController.position;
    if (!pos.hasPixels || _count <= 1) return;
    final focused = (pos.pixels.clamp(0.0, double.infinity) / _itemExtent)
        .round()
        .clamp(0, _count - 1);
    _handleIndexChanged(focused);
  }

  @override
  void didUpdateWidget(covariant CenteredMediaCarousel oldWidget) {
    super.didUpdateWidget(oldWidget);
    final target = widget.activePage;
    // 只响应外部主动变更；自身回传造成的同值回写直接忽略。
    if (target != null && target != _currentIndex) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && _carouselController.hasClients) _animateTo(target);
      });
    }
  }

  @override
  void dispose() {
    _carouselController
      ..removeListener(_syncFocusedIndex)
      ..dispose();
    super.dispose();
  }

  void _handleIndexChanged(int index) {
    if (index == _currentIndex || !mounted) return;
    setState(() => _currentIndex = index);
    widget.onPageChanged?.call(index);
  }

  void _animateTo(int index) {
    final clamped = index.clamp(0, _count - 1);
    _carouselController.animateToItem(
      clamped,
      duration: context.venireTokens.effectsDuration,
      curve: Curves.easeOutCubic,
    );
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tokens = context.venireTokens;
    final count = _count;
    final showStrip = widget.showThumbnailStrip && count > 1;

    return Column(
      children: [
        Expanded(
          child: ScrollConfiguration(
            behavior: ScrollConfiguration.of(context).copyWith(
              dragDevices: {
                ...ScrollConfiguration.of(context).dragDevices,
                PointerDeviceKind.mouse,
                PointerDeviceKind.trackpad,
              },
            ),
            child: LayoutBuilder(
              builder: (context, constraints) {
                final width = constraints.maxWidth;
                _itemExtent = count > 1 ? width * _kItemFraction : width;
                return CarouselView(
                  controller: _carouselController,
                  itemExtent: _itemExtent,
                  shrinkExtent: count > 1 ? _kShrinkExtent : 0,
                  itemSnapping: true,
                  padding: EdgeInsets.symmetric(horizontal: count > 1 ? 4 : 0),
                  shape: RoundedRectangleBorder(
                    borderRadius: tokens.islandRadius,
                  ),
                  onTap: (index) {
                    if (widget.focusBeforeOpen &&
                        count > 1 &&
                        index != _currentIndex) {
                      _animateTo(index);
                      return;
                    }
                    widget.onPageTap?.call(index);
                  },
                  children: [
                    // CarouselView 离屏缓存为 0；保活当前页前后 N 页，避免滑回闪烁。
                    for (var i = 0; i < count; i++)
                      VenireCarouselKeepAlive(
                        keepAlive:
                            VenireCarouselKeepAlive.isWithinKeepAliveWindow(
                              i,
                              _currentIndex,
                            ),
                        child: SizedBox.expand(
                          child: widget.pageBuilder(
                            context,
                            i,
                            i == _currentIndex,
                          ),
                        ),
                      ),
                  ],
                );
              },
            ),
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
                  onTap: () => _animateTo(idx),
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
