import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shapes/venire_shapes.dart';

import 'novel_reader_models.dart';

/// 进度条上的插图位置断点（1:1 对齐 CMP 原版 `ReaderImageMarker`）。
final class NovelImageMarker {
  const NovelImageMarker({
    required this.index,
    required this.offset,
    required this.fraction,
    required this.imageKey,
    this.imageUrl,
  });

  final int index;
  final int offset;
  final double fraction;
  final String imageKey;
  final String? imageUrl;
}

/// 底部 Material 3 Expressive 悬浮进度浮岛（正宗 `M3ESlider` 粗轨竖条滑块 +
/// Tonal 章节胶囊 + 1:1 CMP 插图断点悬停/点击预览与长按快跳）。
class NovelFloatingScrubberCapsule extends StatefulWidget {
  const NovelFloatingScrubberCapsule({
    super.key,
    required this.progress,
    required this.progressPillText,
    required this.paperColor,
    required this.imageMarkers,
    required this.request,
    required this.onScrubProgress,
    required this.onJumpToMarker,
    this.onPrevChapter,
    this.onNextChapter,
  });

  final double progress;
  final String progressPillText;
  final Color paperColor;
  final List<NovelImageMarker> imageMarkers;
  final OpenNovelRequest? request;
  final ValueChanged<double> onScrubProgress;
  final ValueChanged<NovelImageMarker> onJumpToMarker;
  final VoidCallback? onPrevChapter;
  final VoidCallback? onNextChapter;

  @override
  State<NovelFloatingScrubberCapsule> createState() =>
      _NovelFloatingScrubberCapsuleState();
}

class _NovelFloatingScrubberCapsuleState
    extends State<NovelFloatingScrubberCapsule> {
  final Map<String, Future<String?>> _cacheFutures = {};
  double? _dragProgress;
  int? _hoveredIndex;
  int? _pinnedIndex;

  NovelImageMarker? get _activeMarker {
    final targetIdx = _pinnedIndex ?? _hoveredIndex;
    if (targetIdx == null) return null;
    for (final m in widget.imageMarkers) {
      if (m.index == targetIdx) return m;
    }
    return null;
  }

  void _jumpToMarker(NovelImageMarker marker) {
    setState(() {
      _pinnedIndex = null;
      _hoveredIndex = null;
    });
    widget.onJumpToMarker(marker);
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final effectiveProgress = (_dragProgress ?? widget.progress).clamp(
      0.0,
      1.0,
    );
    final pillText = _dragProgress != null
        ? '${(effectiveProgress * 100).round()}%'
        : widget.progressPillText;
    final activeMarker = _activeMarker;
    final isPinned = activeMarker != null && _pinnedIndex == activeMarker.index;

    return ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 620),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: LayoutBuilder(
          builder: (context, constraints) {
            final maxWidth = constraints.maxWidth;
            return Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (activeMarker != null) ...[
                  Padding(
                    padding: EdgeInsets.only(
                      left: _computePreviewLeft(
                        maxWidth: maxWidth,
                        fraction: activeMarker.fraction,
                      ),
                    ),
                    child: _ImageMarkerPreviewCard(
                      marker: activeMarker,
                      isPinned: isPinned,
                      request: widget.request,
                      cacheFutures: _cacheFutures,
                      onJump: () => _jumpToMarker(activeMarker),
                    ),
                  ),
                  const SizedBox(height: 8),
                ],
                Material(
                  color: scheme.surfaceContainerHigh.withValues(alpha: 0.96),
                  elevation: 10,
                  shadowColor: scheme.shadow.withValues(alpha: 0.24),
                  shape: VenireShapeTokens.all(
                    VenireShapeTokens.extraLargeIncreased,
                    side: BorderSide(
                      color: scheme.outlineVariant.withValues(alpha: 0.34),
                    ),
                  ),
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
                    child: Row(
                      children: [
                        if (widget.onPrevChapter != null) ...[
                          FilledButton.tonalIcon(
                            style: FilledButton.styleFrom(
                              shape: const StadiumBorder(),
                              padding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 8,
                              ),
                              minimumSize: const Size(0, 36),
                              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                            ),
                            onPressed: widget.onPrevChapter,
                            icon: const Icon(
                              Icons.chevron_left_rounded,
                              size: 16,
                            ),
                            label: Text(
                              '上一章',
                              style: Theme.of(context).textTheme.labelMedium
                                  ?.copyWith(fontWeight: FontWeight.w600),
                            ),
                          ),
                          const SizedBox(width: 8),
                        ],
                        Expanded(
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              if (widget.imageMarkers.isNotEmpty)
                                _ImageMarkerLane(
                                  markers: widget.imageMarkers,
                                  activeIndex: activeMarker?.index,
                                  paperColor: widget.paperColor,
                                  onHoverChanged: (marker, hovered) {
                                    if (hovered) {
                                      if (_hoveredIndex != marker.index) {
                                        setState(
                                          () => _hoveredIndex = marker.index,
                                        );
                                      }
                                    } else if (_hoveredIndex == marker.index) {
                                      setState(() => _hoveredIndex = null);
                                    }
                                  },
                                  onTogglePin: (marker) {
                                    if (_pinnedIndex == marker.index) {
                                      HapticFeedback.selectionClick();
                                      _jumpToMarker(marker);
                                      return;
                                    }
                                    setState(() {
                                      _pinnedIndex = marker.index;
                                    });
                                  },
                                  onLongPressJump: (marker) {
                                    HapticFeedback.mediumImpact();
                                    _jumpToMarker(marker);
                                  },
                                ),
                              Stack(
                                alignment: Alignment.center,
                                clipBehavior: Clip.none,
                                children: [
                                  M3ESlider(
                                    value: effectiveProgress,
                                    min: 0.0,
                                    max: 1.0,
                                    onChanged: (v) {
                                      setState(() {
                                        _dragProgress = v;
                                        _pinnedIndex = null;
                                      });
                                      widget.onScrubProgress(v);
                                    },
                                    onChangeEnd: (v) {
                                      setState(() => _dragProgress = null);
                                      widget.onScrubProgress(v);
                                    },
                                  ),
                                  if (widget.imageMarkers.isNotEmpty)
                                    Positioned.fill(
                                      child: _ImageTrackTicks(
                                        markers: widget.imageMarkers,
                                        progress: effectiveProgress,
                                        activeIndex: activeMarker?.index,
                                        paperColor: widget.paperColor,
                                        onHoverChanged: (marker, hovered) {
                                          if (hovered) {
                                            if (_hoveredIndex != marker.index) {
                                              setState(
                                                () => _hoveredIndex =
                                                    marker.index,
                                              );
                                            }
                                          } else if (_hoveredIndex ==
                                              marker.index) {
                                            setState(
                                              () => _hoveredIndex = null,
                                            );
                                          }
                                        },
                                        onTapJump: (marker) {
                                          HapticFeedback.selectionClick();
                                          _jumpToMarker(marker);
                                        },
                                      ),
                                    ),
                                ],
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 10),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 6,
                          ),
                          decoration: ShapeDecoration(
                            color: scheme.primaryContainer,
                            shape: VenireShapeTokens.pillShape,
                          ),
                          child: Text(
                            pillText,
                            style: Theme.of(context).textTheme.labelMedium
                                ?.copyWith(
                                  fontWeight: FontWeight.w700,
                                  color: scheme.onPrimaryContainer,
                                ),
                          ),
                        ),
                        if (widget.onNextChapter != null) ...[
                          const SizedBox(width: 8),
                          FilledButton.tonalIcon(
                            style: FilledButton.styleFrom(
                              shape: const StadiumBorder(),
                              padding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 8,
                              ),
                              minimumSize: const Size(0, 36),
                              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                            ),
                            onPressed: widget.onNextChapter,
                            iconAlignment: IconAlignment.end,
                            icon: const Icon(
                              Icons.chevron_right_rounded,
                              size: 16,
                            ),
                            label: Text(
                              '下一章',
                              style: Theme.of(context).textTheme.labelMedium
                                  ?.copyWith(fontWeight: FontWeight.w600),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }

  double _computePreviewLeft({
    required double maxWidth,
    required double fraction,
  }) {
    const cardWidth = 186.0;
    final desired = maxWidth * fraction.clamp(0.0, 1.0) - cardWidth / 2;
    return desired.clamp(0.0, (maxWidth - cardWidth).clamp(0.0, 9999.0));
  }
}

class _ImageMarkerLane extends StatelessWidget {
  const _ImageMarkerLane({
    required this.markers,
    required this.activeIndex,
    required this.paperColor,
    required this.onHoverChanged,
    required this.onTogglePin,
    required this.onLongPressJump,
  });

  final List<NovelImageMarker> markers;
  final int? activeIndex;
  final Color paperColor;
  final void Function(NovelImageMarker marker, bool hovered) onHoverChanged;
  final ValueChanged<NovelImageMarker> onTogglePin;
  final ValueChanged<NovelImageMarker> onLongPressJump;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return SizedBox(
      height: 22,
      child: LayoutBuilder(
        builder: (context, constraints) {
          const inset = 12.0;
          const hitWidth = 24.0;
          final usable = (constraints.maxWidth - inset * 2).clamp(1.0, 9999.0);
          return Stack(
            clipBehavior: Clip.none,
            children: [
              for (final marker in markers)
                Positioned(
                  left:
                      inset +
                      usable * marker.fraction.clamp(0.0, 1.0) -
                      hitWidth / 2,
                  top: 0,
                  child: _ImageMarkerDot(
                    marker: marker,
                    active: activeIndex == marker.index,
                    accentColor: scheme.primary,
                    paperColor: paperColor,
                    onHoverChanged: (h) => onHoverChanged(marker, h),
                    onTap: () => onTogglePin(marker),
                    onLongPress: () => onLongPressJump(marker),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}

/// 进度条轨道上的插图刻度线：与上方圆点对齐，支持单点直接跳转、悬停预览，
/// 且不拦截横向拖动滑块。
class _ImageTrackTicks extends StatelessWidget {
  const _ImageTrackTicks({
    required this.markers,
    required this.progress,
    required this.activeIndex,
    required this.paperColor,
    required this.onHoverChanged,
    required this.onTapJump,
  });

  final List<NovelImageMarker> markers;
  final double progress;
  final int? activeIndex;
  final Color paperColor;
  final void Function(NovelImageMarker marker, bool hovered) onHoverChanged;
  final ValueChanged<NovelImageMarker> onTapJump;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return LayoutBuilder(
      builder: (context, constraints) {
        const inset = 12.0;
        const hitWidth = 22.0;
        final usable = (constraints.maxWidth - inset * 2).clamp(1.0, 9999.0);
        return Stack(
          clipBehavior: Clip.none,
          children: [
            for (final marker in markers)
              Positioned(
                left:
                    inset +
                    usable * marker.fraction.clamp(0.0, 1.0) -
                    hitWidth / 2,
                top: 0,
                bottom: 0,
                child: MouseRegion(
                  cursor: SystemMouseCursors.click,
                  onEnter: (_) => onHoverChanged(marker, true),
                  onExit: (_) => onHoverChanged(marker, false),
                  child: GestureDetector(
                    key: ValueKey('novel_reader_image_tick_${marker.index}'),
                    behavior: HitTestBehavior.translucent,
                    onTap: () => onTapJump(marker),
                    child: SizedBox(
                      width: hitWidth,
                      child: Center(
                        child: AnimatedContainer(
                          duration: VenireMotion.fastEffects,
                          curve: VenireMotion.fastSpatialCurve,
                          width: activeIndex == marker.index ? 4.0 : 2.5,
                          height: activeIndex == marker.index ? 18.0 : 14.0,
                          decoration: BoxDecoration(
                            color: marker.fraction <= progress
                                ? scheme.onPrimary
                                : scheme.primary,
                            borderRadius: BorderRadius.circular(999),
                            border: Border.all(
                              color: paperColor.withValues(alpha: 0.85),
                              width: 0.75,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
          ],
        );
      },
    );
  }
}

class _ImageMarkerDot extends StatelessWidget {
  const _ImageMarkerDot({
    required this.marker,
    required this.active,
    required this.accentColor,
    required this.paperColor,
    required this.onHoverChanged,
    required this.onTap,
    required this.onLongPress,
  });

  final NovelImageMarker marker;
  final bool active;
  final Color accentColor;
  final Color paperColor;
  final ValueChanged<bool> onHoverChanged;
  final VoidCallback onTap;
  final VoidCallback onLongPress;

  @override
  Widget build(BuildContext context) {
    final dotSize = active ? 12.0 : 9.0;
    return MouseRegion(
      cursor: SystemMouseCursors.click,
      onEnter: (_) => onHoverChanged(true),
      onExit: (_) => onHoverChanged(false),
      child: GestureDetector(
        key: ValueKey('novel_reader_image_marker_${marker.index}'),
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        onLongPress: onLongPress,
        child: SizedBox(
          width: 24,
          height: 22,
          child: Column(
            mainAxisAlignment: MainAxisAlignment.end,
            children: [
              AnimatedContainer(
                duration: VenireMotion.fastEffects,
                curve: VenireMotion.fastSpatialCurve,
                width: dotSize,
                height: dotSize,
                decoration: BoxDecoration(
                  color: active
                      ? accentColor
                      : accentColor.withValues(alpha: 0.85),
                  shape: BoxShape.circle,
                  border: Border.all(
                    color: paperColor,
                    width: active ? 2.0 : 1.5,
                  ),
                ),
              ),
              const SizedBox(height: 1),
              Container(
                width: 1.5,
                height: 4,
                color: active
                    ? accentColor
                    : accentColor.withValues(alpha: 0.65),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// CMP 原版 186dp 宽、22dp 圆角插图断点预览浮卡（支持点击「跳转」或悬停提示「长按跳转」）。
class _ImageMarkerPreviewCard extends StatelessWidget {
  const _ImageMarkerPreviewCard({
    required this.marker,
    required this.isPinned,
    required this.request,
    required this.cacheFutures,
    required this.onJump,
  });

  final NovelImageMarker marker;
  final bool isPinned;
  final OpenNovelRequest? request;
  final Map<String, Future<String?>> cacheFutures;
  final VoidCallback onJump;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final url = marker.imageUrl;

    return Material(
      key: ValueKey('novel_reader_image_preview_${marker.index}'),
      color: scheme.surfaceContainerHigh,
      elevation: 12,
      shadowColor: scheme.shadow.withValues(alpha: 0.28),
      shape: VenireShapeTokens.all(
        22,
        side: BorderSide(color: scheme.outlineVariant.withValues(alpha: 0.4)),
      ),
      child: SizedBox(
        width: 186,
        child: Padding(
          padding: const EdgeInsets.all(8),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(12),
                child: Container(
                  width: double.infinity,
                  height: 132,
                  color: scheme.onSurface.withValues(alpha: 0.06),
                  alignment: Alignment.center,
                  child: (url != null && url.isNotEmpty)
                      ? FittedBox(
                          fit: BoxFit.cover,
                          clipBehavior: Clip.hardEdge,
                          child: SizedBox(
                            width: 170,
                            height: 132,
                            child: buildNovelEmbeddedImage(
                              context,
                              request: request,
                              keyId: marker.imageKey,
                              url: url,
                              cacheFutures: cacheFutures,
                            ),
                          ),
                        )
                      : Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              Icons.image_outlined,
                              size: 28,
                              color: scheme.onSurfaceVariant,
                            ),
                            const SizedBox(height: 4),
                            Text(
                              '插图 ${marker.index + 1}',
                              style: Theme.of(context).textTheme.labelSmall
                                  ?.copyWith(color: scheme.onSurfaceVariant),
                            ),
                          ],
                        ),
                ),
              ),
              const SizedBox(height: 6),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 2),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '插图 ${marker.index + 1} · ${(marker.fraction * 100).round()}%',
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        fontWeight: FontWeight.w600,
                        color: scheme.onSurface,
                      ),
                    ),
                    if (isPinned)
                      Material(
                        color: scheme.primary.withValues(alpha: 0.16),
                        shape: const StadiumBorder(),
                        clipBehavior: Clip.antiAlias,
                        child: InkWell(
                          key: ValueKey(
                            'novel_reader_image_jump_${marker.index}',
                          ),
                          onTap: onJump,
                          child: Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 2,
                            ),
                            child: Text(
                              '跳转',
                              style: Theme.of(context).textTheme.labelSmall
                                  ?.copyWith(
                                    color: scheme.primary,
                                    fontWeight: FontWeight.w700,
                                  ),
                            ),
                          ),
                        ),
                      )
                    else
                      Text(
                        '长按跳转',
                        style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          color: scheme.onSurface.withValues(alpha: 0.62),
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
