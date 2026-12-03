import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_quick_review/venire_quick_review.dart';

import 'ptilo_artist_and_tag_badges.dart';
import 'ptilo_vector_icons.dart';
import 'ptilo_workspace_controller.dart';

/// 1:1 复刻原版 Ptilo 作品蒙层卡片（页数徽章 + 深色渐变蒙层 + 4 态画师 + 原位画师快跳收藏心形）。
class PtiloOverlayArtworkCard extends StatelessWidget {
  const PtiloOverlayArtworkCard({
    super.key,
    required this.artwork,
    required this.sourcePrefix,
    required this.bookmarkCue,
    required this.bookmarked,
    required this.favoriteTags,
    required this.blockedTags,
    required this.onOpenDetail,
    required this.onToggleBookmark,
    required this.onOpenArtist,
  });

  final PtiloArtworkItem artwork;
  final String sourcePrefix;
  final BookmarkArtistCueStore bookmarkCue;
  final bool bookmarked;
  final Set<String> favoriteTags;
  final Set<String> blockedTags;
  final VoidCallback onOpenDetail;
  final VoidCallback onToggleBookmark;
  final VoidCallback onOpenArtist;

  @override
  Widget build(BuildContext context) {
    final tokens = context.venireTokens;
    final classifiedTags = classifyAndSortCardTags(
      tags: artwork.tags,
      favoriteTags: favoriteTags,
      blockedTags: blockedTags,
    );

    return VenireExpressiveTap(
      onTap: onOpenDetail,
      child: Material(
        borderRadius: tokens.cardRadius,
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onOpenDetail,
          child: Stack(
            fit: StackFit.expand,
            children: [
              DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [artwork.topColor, artwork.bottomColor],
                  ),
                ),
              ),
              const DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    stops: [0.32, 0.7, 1.0],
                    colors: [
                      Colors.transparent,
                      Color(0x990C0F0B),
                      Color(0xE60A0D09),
                    ],
                  ),
                ),
              ),
              if (artwork.pageCount > 1)
                Positioned(
                  top: 8,
                  left: 8,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 7,
                      vertical: 2.5,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.black.withValues(alpha: 0.56),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      '${artwork.pageCount}P',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 10.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),
              Positioned(
                left: 10,
                right: 8,
                bottom: 8,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      artwork.title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 12.5,
                        fontWeight: FontWeight.w700,
                        height: 1.25,
                      ),
                    ),
                    const SizedBox(height: 5),
                    Wrap(
                      spacing: 4,
                      runSpacing: 3,
                      children: [
                        for (final tag in classifiedTags.take(3))
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 5,
                              vertical: 1.5,
                            ),
                            decoration: BoxDecoration(
                              color: Colors.black.withValues(alpha: 0.45),
                              borderRadius: BorderRadius.circular(5),
                            ),
                            child: Text(
                              '#${tag.name}',
                              style: const TextStyle(
                                color: Colors.white70,
                                fontSize: 9.5,
                              ),
                            ),
                          ),
                        if (classifiedTags.length > 3)
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 5,
                              vertical: 1.5,
                            ),
                            decoration: BoxDecoration(
                              color: Colors.white.withValues(alpha: 0.14),
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Text(
                              '+${classifiedTags.length - 3}',
                              style: const TextStyle(
                                color: Colors.white70,
                                fontSize: 9.5,
                              ),
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        Expanded(
                          child: Row(
                            children: [
                              Flexible(
                                child: PtiloArtistIdentityRow(
                                  authorName: artwork.artistName,
                                  status: artwork.artistStatus,
                                  avatarSize: 18,
                                  compact: true,
                                  onDarkOverlay: true,
                                  onTap: onOpenArtist,
                                ),
                              ),
                              const SizedBox(width: 4),
                              const Icon(
                                Icons.favorite,
                                size: 10,
                                color: Color(0xFFFF8A80),
                              ),
                              const SizedBox(width: 2),
                              Text(
                                '${artwork.bookmarkCount}',
                                style: const TextStyle(
                                  color: Color(0xFFFF8A80),
                                  fontSize: 10,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ],
                          ),
                        ),
                        BookmarkArtistAnchor(
                          store: bookmarkCue,
                          sourceKey: '$sourcePrefix:${artwork.id}',
                          workId: artwork.id,
                          artistName: artwork.artistName,
                          bookmarked: bookmarked,
                          onToggleBookmark: onToggleBookmark,
                          onOpenArtist: onOpenArtist,
                        ),
                      ],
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

/// 由真实 `SpringSimulation` 物理弹簧承接手势初速度的快速回顾卡堆。
class PtiloSpringStackReviewStage extends StatefulWidget {
  const PtiloSpringStackReviewStage({
    super.key,
    required this.artworks,
    required this.currentIndex,
    required this.onAdvanceIndex,
  });

  final List<PtiloArtworkItem> artworks;
  final int currentIndex;
  final ValueChanged<int> onAdvanceIndex;

  @override
  State<PtiloSpringStackReviewStage> createState() =>
      _PtiloSpringStackReviewStageState();
}

class _PtiloSpringStackReviewStageState
    extends State<PtiloSpringStackReviewStage>
    with SingleTickerProviderStateMixin {
  late final AnimationController _dragController;
  ReviewPhase _phase = ReviewPhase.collapsed;

  @override
  void initState() {
    super.initState();
    _dragController = AnimationController.unbounded(vsync: this, value: 0.0);
  }

  @override
  void dispose() {
    _dragController.dispose();
    super.dispose();
  }

  void _springTo(double target, {double velocity = 0.0}) {
    final sim = SpringSimulation(
      VenireMotion.sheetSettle,
      _dragController.value,
      target,
      velocity,
    );
    _dragController.animateWith(sim);
  }

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final metrics = StackGeometry.computeMetrics(
          viewportHeightPx: constraints.maxHeight,
          cardHeightPx: (constraints.maxHeight * 0.65).clamp(280.0, 560.0),
        );
        final visibleCount = (widget.artworks.length - widget.currentIndex)
            .clamp(0, 4);

        return GestureDetector(
          onVerticalDragUpdate: (details) {
            _dragController.stop();
            final next = StackGeometry.applyRubberBand(
              rawDragPx: _dragController.value + details.delta.dy,
              maxDragPx: metrics.maxDragPx,
            );
            _dragController.value = next;
            if (_phase != ReviewPhase.dragging) {
              setState(() => _phase = ReviewPhase.dragging);
            }
          },
          onVerticalDragEnd: (details) {
            final velocity = details.primaryVelocity ?? 0.0;
            final target = StackGeometry.resolveSettleTarget(
              distancePx: _dragController.value,
              velocityY: velocity,
              metrics: metrics,
              hasNext: widget.currentIndex < widget.artworks.length - 1,
            );
            if (target == SettleTarget.switchNext) {
              widget.onAdvanceIndex(
                (widget.currentIndex + 1) % widget.artworks.length,
              );
              setState(() => _phase = ReviewPhase.collapsed);
              _springTo(0.0, velocity: velocity * 0.15);
            } else if (target == SettleTarget.expandStack) {
              setState(() => _phase = ReviewPhase.expanded);
              _springTo(metrics.maxDragPx, velocity: velocity * 0.15);
            } else {
              setState(() => _phase = ReviewPhase.collapsed);
              _springTo(0.0, velocity: velocity * 0.15);
            }
          },
          child: AnimatedBuilder(
            animation: _dragController,
            builder: (context, _) {
              final dragPx = _dragController.value;
              final progress = StackGeometry.computeDragProgress(
                dragPx,
                metrics.maxDragPx,
              );
              return Center(
                child: SizedBox(
                  width: (constraints.maxWidth * 0.72).clamp(280.0, 460.0),
                  height: metrics.cardHeightPx + 80,
                  child: Stack(
                    alignment: Alignment.topCenter,
                    children: [
                      for (var rel = visibleCount - 1; rel >= 0; rel--)
                        Builder(
                          builder: (context) {
                            final art =
                                widget.artworks[widget.currentIndex + rel];
                            final geom = StackGeometry.computeCardGeometry(
                              relativeIndex: rel,
                              dragDistancePx: dragPx,
                              progress: progress,
                              metrics: metrics,
                              phase: _phase,
                            );
                            return Transform.translate(
                              offset: Offset(0, geom.offsetY),
                              child: Transform.scale(
                                scale: geom.scale,
                                child: Opacity(
                                  opacity: geom.alpha.clamp(0.0, 1.0),
                                  child: Container(
                                    height: metrics.cardHeightPx,
                                    decoration: BoxDecoration(
                                      borderRadius: BorderRadius.circular(
                                        geom.cornerRadiusDp,
                                      ),
                                      gradient: LinearGradient(
                                        begin: Alignment.topCenter,
                                        end: Alignment.bottomCenter,
                                        colors: [art.topColor, art.bottomColor],
                                      ),
                                      boxShadow: [
                                        BoxShadow(
                                          color: Colors.black.withValues(
                                            alpha: 0.28,
                                          ),
                                          blurRadius: geom.elevationDp * 2,
                                          offset: const Offset(0, 6),
                                        ),
                                      ],
                                    ),
                                    child: Center(
                                      child: Column(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          Text(
                                            art.title,
                                            style: Theme.of(context)
                                                .textTheme
                                                .titleLarge
                                                ?.copyWith(color: Colors.white),
                                          ),
                                          const SizedBox(height: 8),
                                          Text(
                                            '下滑切换 / 深拉展开（${_phase.name}）',
                                            style: const TextStyle(
                                              color: Colors.white70,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            );
                          },
                        ),
                    ],
                  ),
                ),
              );
            },
          ),
        );
      },
    );
  }
}

class PtiloDiscoverSectionCard extends StatelessWidget {
  const PtiloDiscoverSectionCard({
    super.key,
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.child,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: scheme.surfaceContainerLow,
        borderRadius: BorderRadius.circular(22),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 28,
                height: 28,
                decoration: BoxDecoration(
                  color: scheme.secondaryContainer,
                  borderRadius: BorderRadius.circular(10),
                ),
                alignment: Alignment.center,
                child: Icon(icon, size: 15, color: scheme.onSecondaryContainer),
              ),
              const SizedBox(width: 10),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: Theme.of(context).textTheme.titleSmall?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Text(
                    subtitle,
                    style: Theme.of(context).textTheme.labelSmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
              const Spacer(),
              Icon(
                Icons.chevron_right_rounded,
                size: 18,
                color: scheme.onSurfaceVariant,
              ),
            ],
          ),
          const SizedBox(height: 12),
          child,
        ],
      ),
    );
  }
}

class PtiloHotTagClusterCard extends StatelessWidget {
  const PtiloHotTagClusterCard({
    super.key,
    required this.zh,
    required this.jp,
    required this.color,
  });

  final String zh;
  final String jp;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return SizedBox(
      width: 164,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Row(
              children: [
                Expanded(
                  flex: 2,
                  child: Container(
                    decoration: BoxDecoration(
                      color: color,
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                ),
                const SizedBox(width: 5),
                Expanded(
                  child: Container(
                    decoration: BoxDecoration(
                      color: scheme.surfaceContainerHighest,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    alignment: Alignment.center,
                    child: Icon(
                      Icons.palette_outlined,
                      size: 16,
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ),
                const SizedBox(width: 5),
                Expanded(
                  child: Container(
                    decoration: BoxDecoration(
                      color: scheme.surfaceContainerHighest,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    alignment: Alignment.center,
                    child: Icon(
                      Icons.palette_outlined,
                      size: 16,
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 6),
          Text(
            zh,
            style: Theme.of(
              context,
            ).textTheme.labelMedium?.copyWith(fontWeight: FontWeight.w700),
          ),
          Text(
            jp,
            style: Theme.of(context).textTheme.labelSmall?.copyWith(
              color: scheme.onSurfaceVariant,
              fontSize: 10,
            ),
          ),
        ],
      ),
    );
  }
}

class PtiloStandaloneActionPill extends StatelessWidget {
  const PtiloStandaloneActionPill({
    super.key,
    this.icon,
    this.vectorIcon,
    required this.label,
    required this.onTap,
  });

  final IconData? icon;
  final PtiloVectorIconData? vectorIcon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Material(
      color: scheme.surfaceContainerHigh,
      borderRadius: BorderRadius.circular(12),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (vectorIcon != null)
                PtiloVectorIcon(vectorIcon!, size: 16, color: scheme.onSurface)
              else if (icon != null)
                Icon(icon, size: 16, color: scheme.onSurface),
              const SizedBox(width: 6),
              Text(
                label,
                style: Theme.of(
                  context,
                ).textTheme.labelMedium?.copyWith(fontWeight: FontWeight.w600),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class PtiloStandaloneIconSquare extends StatelessWidget {
  const PtiloStandaloneIconSquare({
    super.key,
    required this.vectorIcon,
    required this.onTap,
    this.size = 36,
  });

  final PtiloVectorIconData vectorIcon;
  final VoidCallback onTap;
  final double size;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Material(
      color: scheme.surfaceContainerHigh,
      borderRadius: BorderRadius.circular(11),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: SizedBox(
          width: size,
          height: size,
          child: Center(
            child: PtiloVectorIcon(
              vectorIcon,
              size: 17,
              color: scheme.onSurfaceVariant,
            ),
          ),
        ),
      ),
    );
  }
}

class PtiloConnectedSegmentTab extends StatelessWidget {
  const PtiloConnectedSegmentTab({
    super.key,
    required this.label,
    required this.vectorIcon,
    required this.selected,
    required this.isLeft,
    required this.onTap,
  });

  final String label;
  final PtiloVectorIconData vectorIcon;
  final bool selected;
  final bool isLeft;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final radius = BorderRadius.horizontal(
      left: Radius.circular(isLeft ? 20 : 6),
      right: Radius.circular(isLeft ? 6 : 20),
    );
    return Material(
      color: selected ? scheme.primaryContainer : scheme.surfaceContainerHigh,
      borderRadius: radius,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 9),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              PtiloVectorIcon(
                vectorIcon,
                size: 16,
                color: selected
                    ? scheme.onPrimaryContainer
                    : scheme.onSurfaceVariant,
              ),
              const SizedBox(width: 6),
              Text(
                label,
                style: Theme.of(context).textTheme.labelMedium?.copyWith(
                  color: selected
                      ? scheme.onPrimaryContainer
                      : scheme.onSurfaceVariant,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class PtiloMobileRankMiniCard extends StatelessWidget {
  const PtiloMobileRankMiniCard({
    super.key,
    required this.rank,
    required this.artwork,
    required this.onTap,
  });

  final int rank;
  final PtiloArtworkItem artwork;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Material(
      borderRadius: BorderRadius.circular(18),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: SizedBox(
          width: 118,
          child: Stack(
            fit: StackFit.expand,
            children: [
              DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [
                      artwork.topColor.withValues(alpha: 0.65),
                      artwork.bottomColor,
                    ],
                  ),
                ),
              ),
              Positioned(
                top: 8,
                left: 8,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 7,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: scheme.primary,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    '#$rank',
                    style: TextStyle(
                      color: scheme.onPrimary,
                      fontSize: 10,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ),
              Positioned(
                left: 8,
                right: 8,
                bottom: 8,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      artwork.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    Text(
                      artwork.artistName,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: Colors.white70,
                        fontSize: 9.5,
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
