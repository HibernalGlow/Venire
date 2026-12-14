import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// Shared expressive media-carousel layout.
///
/// The default uses the repository's [VenireExpressiveCarousel] and its
/// Material weighted carousel. Interior pages use the native `[1, 8, 1]`
/// expressive geometry; the official carousel naturally removes the missing
/// outer page at either boundary. [leading] remains as a source-compatible
/// escape hatch for the former one-sided hero treatment.
enum MediaCarouselLayout { centered, leading }

class CenteredMediaCarousel extends StatefulWidget {
  const CenteredMediaCarousel({
    super.key,
    required this.pageCount,
    required this.pageBuilder,
    this.mediaKey,
    this.initialPage = 0,
    this.showThumbnailStrip = true,
    this.onPageTap,
    this.onPageChanged,
    this.activePage,
    this.focusBeforeOpen = false,
    this.layout = MediaCarouselLayout.centered,
    this.wheelScrollsHorizontally = true,
    this.swipeConfig = const VenireCarouselSwipeConfig(),
  });

  const CenteredMediaCarousel.leading({
    super.key,
    required this.pageCount,
    required this.pageBuilder,
    this.mediaKey,
    this.initialPage = 0,
    this.showThumbnailStrip = true,
    this.onPageTap,
    this.onPageChanged,
    this.activePage,
    this.focusBeforeOpen = false,
    this.wheelScrollsHorizontally = true,
    this.swipeConfig = const VenireCarouselSwipeConfig(),
  }) : layout = MediaCarouselLayout.leading;

  final int pageCount;
  final Object? mediaKey;
  final MediaCarouselLayout layout;
  final int? activePage;
  final bool focusBeforeOpen;
  final bool wheelScrollsHorizontally;
  final VenireCarouselSwipeConfig swipeConfig;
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
  late CarouselController _carouselController;
  late int _currentIndex;
  late ValueNotifier<int> _focusedIndex;

  int get _count => widget.pageCount.clamp(1, 200);
  bool get _centered => widget.layout == MediaCarouselLayout.centered;

  /// Keep one native M3 Expressive geometry for the whole strip. Flutter's
  /// weighted carousel naturally clips the outer slot at the first/last item,
  /// so middle pages show both superellipse peeks without any custom physics.
  List<int> get _weights {
    if (_count <= 1) return const [1];
    if (!_centered) return const [8, 2];
    if (_count == 2) return _currentIndex == 0 ? const [8, 1] : const [1, 8];
    return const [1, 8, 1];
  }

  /// The official weighted carousel interprets `initialItem` as the item
  /// occupying the largest weight when the native `consumeMaxWeight` mode is
  /// enabled. No extra offset or custom snapping is needed here.
  int get _initialItem => _currentIndex;

  @override
  void initState() {
    super.initState();
    _currentIndex = (widget.activePage ?? widget.initialPage).clamp(
      0,
      _count - 1,
    );
    _carouselController = CarouselController(initialItem: _initialItem);
    _focusedIndex = ValueNotifier<int>(_currentIndex);
  }

  @override
  void didUpdateWidget(covariant CenteredMediaCarousel oldWidget) {
    super.didUpdateWidget(oldWidget);
    final mediaChanged = oldWidget.mediaKey != widget.mediaKey;
    final countChanged = oldWidget.pageCount != widget.pageCount;
    final layoutChanged = oldWidget.layout != widget.layout;
    final target = widget.activePage?.clamp(0, _count - 1);

    if (mediaChanged || countChanged || layoutChanged) {
      _currentIndex =
          (target ?? (mediaChanged ? widget.initialPage : _currentIndex)).clamp(
            0,
            _count - 1,
          );
      _focusedIndex.value = _currentIndex;
      _replaceController();
      return;
    }
    if (target != null && target != _currentIndex) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _animateTo(target);
      });
    }
  }

  @override
  void dispose() {
    _carouselController.dispose();
    _focusedIndex.dispose();
    super.dispose();
  }

  void _replaceController() {
    final oldController = _carouselController;
    final nextController = CarouselController(initialItem: _initialItem);
    _focusedIndex.value = _currentIndex;
    setState(() => _carouselController = nextController);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      oldController.dispose();
    });
  }

  void _setFocusedIndex(int index, {bool notify = true}) {
    final clamped = index.clamp(0, _count - 1);
    if (clamped == _currentIndex || !mounted) return;
    _currentIndex = clamped;
    _focusedIndex.value = clamped;
    if (notify) widget.onPageChanged?.call(clamped);
    if (_count == 2 && _centered) _replaceController();
  }

  void _handleFocusedIndex(int index) {
    _setFocusedIndex(index);
  }

  void _animateTo(int index) {
    if (!_carouselController.hasClients) return;
    final spec = context.venireMotionRole(VenireMotionRole.mediaStage);
    _carouselController.animateToItem(
      index.clamp(0, _count - 1),
      duration: spec.duration,
      curve: spec.curve,
    );
  }

  void _handleTap(int index) {
    if (widget.focusBeforeOpen && index != _currentIndex) {
      _animateTo(index);
      return;
    }
    widget.onPageTap?.call(index);
  }

  void _handlePointerSignal(PointerSignalEvent event) {
    if (!widget.wheelScrollsHorizontally ||
        _count <= 1 ||
        event is! PointerScrollEvent) {
      return;
    }
    final delta = event.scrollDelta;
    if (delta.dy == 0 || delta.dy.abs() <= delta.dx.abs()) {
      return;
    }
    GestureBinding.instance.pointerSignalResolver.register(event, (_) {
      if (!_carouselController.hasClients) return;
      final position = _carouselController.position;
      final nextOffset = (position.pixels + delta.dy).clamp(
        position.minScrollExtent,
        position.maxScrollExtent,
      );
      if (nextOffset != position.pixels) {
        position.jumpTo(nextOffset);
      }
    });
  }

  Widget _buildCarousel(BuildContext context) {
    final children = [
      for (var i = 0; i < _count; i++)
        ValueListenableBuilder<int>(
          valueListenable: _focusedIndex,
          builder: (context, focusedIndex, _) =>
              widget.pageBuilder(context, i, i == focusedIndex),
        ),
    ];
    return Listener(
      onPointerSignal: _handlePointerSignal,
      child: VenireExpressiveCarousel(
        key: const ValueKey('venire_shared_expressive_media_carousel'),
        children: children,
        layout: VenireCarouselLayout.multiBrowse,
        flexWeights: _weights,
        controller: _carouselController,
        consumeMaxWeight: true,
        itemSnapping: true,
        swipeConfig: widget.swipeConfig,
        enableSplash: widget.onPageTap != null || widget.focusBeforeOpen,
        onFocusedIndexChanged: _handleFocusedIndex,
        onTap: _handleTap,
      ),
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
        Expanded(child: _buildCarousel(context)),
        if (showStrip) ...[
          const SizedBox(height: 8),
          ValueListenableBuilder<int>(
            valueListenable: _focusedIndex,
            builder: (context, focusedIndex, _) => SizedBox(
              height: 44,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                shrinkWrap: true,
                itemCount: count,
                separatorBuilder: (_, _) => const SizedBox(width: 6),
                itemBuilder: (context, idx) {
                  final selected = idx == focusedIndex;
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
          ),
        ],
      ],
    );
  }
}
