import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// 1:1 对齐 Ptilo 多图居中轮播规范（`PagedImageStrip.kt` / `d74a40710`），底层固定采用
/// Flutter SDK 官方 Material 3 Expressive `CarouselView.weighted`：
/// - 详情页内嵌多图始终固定分页轮播，不跟随全屏阅读器的竖向滚动设置，避免阅读器模式污染预览交互；
/// - 活跃页居中展示，多图时左右自然露边；下方显示缩略图条时不再重复绘制左下角冗余圆点；
/// - 外层通过不参与手势竞技场的 `Listener` 观察 22dp 轻拨助推：原生 Carousel 翻页阈值偏高，
///   轻划容易回弹回原页，因此松手时若水平位移 >= 22dp 且横向主导（`abs(dx) > abs(dy) * 1.1`）
///   而底层页码尚未变化，则自动平滑助推到上一/下一张。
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

  /// 受控页码：父组件（如外部缩略图 dock）改变时，轮播平滑动画到该页。
  final int? activePage;

  /// 1:1 CMP：点击露边相邻页先聚焦，再点聚焦页才触发 [onPageTap]。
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
  static const double _kLightSwipeNudgeThreshold = 22.0;
  static const double _kHorizontalDominanceRatio = 1.1;

  late final CarouselController _carouselController;
  late int _currentIndex;
  int? _activePointer;
  Offset? _pointerDownPosition;
  int _pointerDownPage = 0;

  @override
  void initState() {
    super.initState();
    _currentIndex = widget.initialPage.clamp(
      0,
      (widget.pageCount - 1).clamp(0, 9999),
    );
    _carouselController = CarouselController(initialItem: _currentIndex);
    _carouselController.addListener(_syncCurrentIndexFromScroll);
  }

  @override
  void didUpdateWidget(covariant CenteredMediaCarousel oldWidget) {
    super.didUpdateWidget(oldWidget);
    final target = widget.activePage;
    if (target != null &&
        target != oldWidget.activePage &&
        target != _currentIndex) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && _carouselController.hasClients) _jumpTo(target);
      });
    }
  }

  @override
  void dispose() {
    _carouselController
      ..removeListener(_syncCurrentIndexFromScroll)
      ..dispose();
    super.dispose();
  }

  void _syncCurrentIndexFromScroll() {
    if (!_carouselController.hasClients) return;
    final pos = _carouselController.position;
    if (!pos.hasViewportDimension || pos.viewportDimension <= 0) return;
    final count = widget.pageCount.clamp(1, 200);
    if (count <= 1) return;
    // CarouselView.weighted 权重为 [1, 8, 1]，单页主视口跨度约为 viewportDimension * 0.8。
    final pageExtent = pos.viewportDimension * 0.8;
    if (pageExtent <= 0) return;
    final next = (pos.pixels / pageExtent).round().clamp(0, count - 1);
    if (next != _currentIndex && mounted) {
      setState(() => _currentIndex = next);
      widget.onPageChanged?.call(next);
    }
  }

  void _jumpTo(int index) {
    final count = widget.pageCount.clamp(1, 200);
    final clamped = index.clamp(0, count - 1);
    if (clamped != _currentIndex) {
      setState(() => _currentIndex = clamped);
      widget.onPageChanged?.call(clamped);
    }
    _carouselController.animateToItem(
      clamped,
      duration: context.venireTokens.effectsDuration,
      curve: Curves.easeOutCubic,
    );
  }

  void _handlePointerDown(PointerDownEvent event) {
    if (_activePointer != null || widget.pageCount <= 1) return;
    _activePointer = event.pointer;
    _pointerDownPosition = event.position;
    _pointerDownPage = _currentIndex;
  }

  void _handlePointerUp(PointerUpEvent event) {
    if (event.pointer != _activePointer) return;
    final startPos = _pointerDownPosition;
    final startPage = _pointerDownPage;
    _activePointer = null;
    _pointerDownPosition = null;
    if (startPos == null || widget.pageCount <= 1) return;
    final delta = event.position - startPos;
    final absDx = delta.dx.abs();
    final absDy = delta.dy.abs();
    // 仅观察不拦截底层 Carousel：若松手时原生轮播仍停留在起手页且满足 22dp 轻拨，则补一次平滑切页。
    if (absDx >= _kLightSwipeNudgeThreshold &&
        absDx > absDy * _kHorizontalDominanceRatio &&
        _currentIndex == startPage) {
      final count = widget.pageCount.clamp(1, 200);
      final target = delta.dx < 0
          ? (startPage + 1).clamp(0, count - 1)
          : (startPage - 1).clamp(0, count - 1);
      if (target != startPage) {
        _jumpTo(target);
      }
    }
  }

  void _handlePointerCancel(PointerCancelEvent event) {
    if (event.pointer != _activePointer) return;
    _activePointer = null;
    _pointerDownPosition = null;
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
          child: Listener(
            behavior: HitTestBehavior.translucent,
            onPointerDown: _handlePointerDown,
            onPointerUp: _handlePointerUp,
            onPointerCancel: _handlePointerCancel,
            child: ScrollConfiguration(
              behavior: ScrollConfiguration.of(context).copyWith(
                dragDevices: {
                  ...ScrollConfiguration.of(context).dragDevices,
                  PointerDeviceKind.mouse,
                  PointerDeviceKind.trackpad,
                },
              ),
              child: CarouselView.weighted(
              controller: _carouselController,
              flexWeights: count > 1 ? const [1, 8, 1] : const [1],
              consumeMaxWeight: true,
              itemSnapping: true,
              padding: EdgeInsets.symmetric(horizontal: count > 1 ? 4 : 0),
              shape: RoundedRectangleBorder(borderRadius: tokens.islandRadius),
              onTap: (index) {
                if (widget.focusBeforeOpen &&
                    count > 1 &&
                    index != _currentIndex) {
                  _jumpTo(index);
                  return;
                }
                if (index != _currentIndex) {
                  setState(() => _currentIndex = index);
                  widget.onPageChanged?.call(index);
                }
                widget.onPageTap?.call(index);
              },
              children: [
                for (var i = 0; i < count; i++)
                  widget.pageBuilder(context, i, i == _currentIndex),
              ],
            ),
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
