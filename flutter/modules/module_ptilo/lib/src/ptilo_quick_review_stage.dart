import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';
import 'package:ptilo_jvm/ptilo_jvm.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_quick_review/venire_quick_review.dart';

import 'ptilo_async_image.dart';
import 'ptilo_workspace_models.dart';

/// 由真实 `SpringSimulation` 物理弹簧承接手势初速度的快速回顾卡堆（接入真实图片 + 底部快捷操作胶囊）。
class PtiloSpringStackReviewStage extends StatefulWidget {
  const PtiloSpringStackReviewStage({
    super.key,
    required this.artworks,
    required this.currentIndex,
    required this.onAdvanceIndex,
    this.client,
    this.bookmarkedIds = const {},
    this.keptIds = const {},
    this.onOpenDetail,
    this.onToggleBookmark,
    this.onToggleKeep,
    this.onOpenArtist,
  });

  final List<PtiloArtworkItem> artworks;
  final int currentIndex;
  final ValueChanged<int> onAdvanceIndex;
  final PtiloCoreClient? client;
  final Set<String> bookmarkedIds;
  final Set<int> keptIds;
  final ValueChanged<PtiloArtworkItem>? onOpenDetail;
  final ValueChanged<PtiloArtworkItem>? onToggleBookmark;
  final ValueChanged<PtiloArtworkItem>? onToggleKeep;
  final void Function(String artistId, String artistName)? onOpenArtist;

  @override
  State<PtiloSpringStackReviewStage> createState() =>
      _PtiloSpringStackReviewStageState();
}

class _PtiloSpringStackReviewStageState
    extends State<PtiloSpringStackReviewStage>
    with SingleTickerProviderStateMixin {
  late final AnimationController _dragController;
  ReviewPhase _phase = ReviewPhase.collapsed;
  final List<int> _historyIndices = [];

  bool get _canUndo => _historyIndices.isNotEmpty;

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

  void _advanceWithHistory(int fromIdx, int toIdx) {
    if (fromIdx != toIdx) {
      _historyIndices.add(fromIdx);
    }
    widget.onAdvanceIndex(toIdx);
  }

  void _undoLast() {
    if (!_canUndo) return;
    final prevIdx = _historyIndices.removeLast();
    setState(() => _phase = ReviewPhase.collapsed);
    widget.onAdvanceIndex(prevIdx);
    _springTo(0.0);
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
    final scheme = Theme.of(context).colorScheme;
    if (widget.artworks.isEmpty) {
      return const Center(child: Text('暂无可回顾作品，请先刷新推荐流'));
    }
    final safeIdx = widget.currentIndex % widget.artworks.length;
    final currentArt = widget.artworks[safeIdx];
    final isBookmarked = widget.bookmarkedIds.contains(currentArt.id);
    final isKept = widget.keptIds.contains(currentArt.numericId);

    return LayoutBuilder(
      builder: (context, constraints) {
        final metrics = StackGeometry.computeMetrics(
          viewportHeightPx: constraints.maxHeight,
          cardHeightPx: (constraints.maxHeight * 0.62).clamp(260.0, 540.0),
        );
        final visibleCount = (widget.artworks.length - safeIdx).clamp(1, 4);
        final progressValue =
            ((_historyIndices.length + 1) / widget.artworks.length).clamp(
              0.0,
              1.0,
            );

        return Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 14, 20, 4),
              child: Column(
                children: [
                  Row(
                    children: [
                      Icon(Icons.auto_stories_rounded, color: scheme.primary),
                      const SizedBox(width: 8),
                      // 标题必须能收缩：这行在 350px 窄视口里还有「已回顾」胶囊与
                      // 状态 Chip，固定宽度会溢出（RenderFlex overflowed by 16px）。
                      Expanded(
                        child: Text(
                          '快速回顾 · ${safeIdx + 1}/${widget.artworks.length}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.titleMedium
                              ?.copyWith(fontWeight: FontWeight.w700),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color: scheme.secondaryContainer,
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          '已回顾 ${_historyIndices.length}',
                          style: Theme.of(context).textTheme.labelSmall
                              ?.copyWith(color: scheme.onSecondaryContainer),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Chip(label: Text('状态：${_phase.name}')),
                    ],
                  ),
                  const SizedBox(height: 6),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(999),
                    child: LinearProgressIndicator(
                      value: progressValue,
                      minHeight: 4,
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              key: const ValueKey('ptilo_stack_review_engine'),
              child: _phase == ReviewPhase.expanded
                  ? _buildExpandedCardsSpace(
                      context,
                      scheme: scheme,
                      safeIdx: safeIdx,
                      viewportHeight: constraints.maxHeight,
                    )
                  : GestureDetector(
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
                          hasNext: safeIdx < widget.artworks.length - 1,
                        );
                        if (target == SettleTarget.switchNext) {
                          _advanceWithHistory(
                            safeIdx,
                            (safeIdx + 1) % widget.artworks.length,
                          );
                          setState(() => _phase = ReviewPhase.collapsed);
                          _springTo(0.0, velocity: velocity * 0.15);
                        } else if (target == SettleTarget.expandStack) {
                          setState(() => _phase = ReviewPhase.expanded);
                          _springTo(
                            metrics.maxDragPx,
                            velocity: velocity * 0.15,
                          );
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
                          final hasNext = safeIdx < widget.artworks.length - 1;
                          final previewTarget =
                              StackGeometry.resolveSettleTarget(
                                distancePx: dragPx,
                                velocityY: 0.0,
                                metrics: metrics,
                                hasNext: hasNext,
                              );
                          return Stack(
                            alignment: Alignment.topCenter,
                            children: [
                              Center(
                                child: SizedBox(
                                  width: (constraints.maxWidth * 0.72).clamp(
                                    280.0,
                                    480.0,
                                  ),
                                  height: metrics.cardHeightPx + 64,
                                  child: Stack(
                                    alignment: Alignment.topCenter,
                                    children: [
                                      for (
                                        var rel = visibleCount - 1;
                                        rel >= 0;
                                        rel--
                                      )
                              Builder(
                                builder: (context) {
                                  final art = widget.artworks[safeIdx + rel];
                                  final geom =
                                      StackGeometry.computeCardGeometry(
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
                                        child: GestureDetector(
                                          onTap: rel == 0
                                              ? () => widget.onOpenDetail?.call(
                                                  art,
                                                )
                                              : null,
                                          child: Container(
                                            height: metrics.cardHeightPx,
                                            clipBehavior: Clip.antiAlias,
                                            decoration: BoxDecoration(
                                              borderRadius:
                                                  BorderRadius.circular(
                                                    geom.cornerRadiusDp,
                                                  ),
                                              boxShadow: [
                                                BoxShadow(
                                                  color: Colors.black
                                                      .withValues(alpha: 0.28),
                                                  blurRadius:
                                                      geom.elevationDp * 2,
                                                  offset: const Offset(0, 6),
                                                ),
                                              ],
                                            ),
                                            child: Stack(
                                              fit: StackFit.expand,
                                              children: [
                                                PtiloAsyncImage(
                                                  url: art.previewUrl,
                                                  client: widget.client,
                                                  fit: BoxFit.cover,
                                                  fallbackTopColor:
                                                      art.topColor,
                                                  fallbackBottomColor:
                                                      art.bottomColor,
                                                ),
                                                const DecoratedBox(
                                                  decoration: BoxDecoration(
                                                    gradient: LinearGradient(
                                                      begin:
                                                          Alignment.topCenter,
                                                      end: Alignment
                                                          .bottomCenter,
                                                      stops: [0.5, 1.0],
                                                      colors: [
                                                        Colors.transparent,
                                                        Color(0xD90A0D09),
                                                      ],
                                                    ),
                                                  ),
                                                ),
                                                Positioned(
                                                  left: 16,
                                                  right: 16,
                                                  bottom: 16,
                                                  child: Column(
                                                    crossAxisAlignment:
                                                        CrossAxisAlignment
                                                            .start,
                                                    children: [
                                                      Text(
                                                        art.title,
                                                        maxLines: 2,
                                                        overflow: TextOverflow
                                                            .ellipsis,
                                                        style: Theme.of(context)
                                                            .textTheme
                                                            .titleLarge
                                                            ?.copyWith(
                                                              color:
                                                                  Colors.white,
                                                              fontWeight:
                                                                  FontWeight
                                                                      .w700,
                                                            ),
                                                      ),
                                                      const SizedBox(height: 4),
                                                      Text(
                                                        '${art.artistName} · 下滑切换 / 深拉展开（${_phase.name}）',
                                                        style: const TextStyle(
                                                          color: Colors.white70,
                                                          fontSize: 12,
                                                        ),
                                                      ),
                                                    ],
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
                              ),
                              if (_phase == ReviewPhase.dragging)
                                Positioned(
                                  top: 12,
                                  child: _DragThresholdIndicatorPill(
                                    progress: progress,
                                    target: previewTarget,
                                    hasNext: hasNext,
                                  ),
                                ),
                            ],
                          );
                        },
                      ),
                    ),
            ),
            Padding(
              padding: const EdgeInsets.only(bottom: 18),
              child: Material(
                color: scheme.surfaceContainerHigh,
                borderRadius: BorderRadius.circular(999),
                elevation: 2,
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 6,
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      IconButton(
                        key: const ValueKey('ptilo_quick_review_undo_btn'),
                        tooltip: '撤销上一次切卡',
                        onPressed: _canUndo ? _undoLast : null,
                        icon: const Icon(Icons.undo_rounded),
                      ),
                      IconButton(
                        tooltip: isBookmarked ? '取消收藏' : '收藏',
                        onPressed: () =>
                            widget.onToggleBookmark?.call(currentArt),
                        icon: Icon(
                          isBookmarked
                              ? Icons.favorite_rounded
                              : Icons.favorite_border_rounded,
                          color: isBookmarked ? scheme.error : null,
                        ),
                      ),
                      IconButton(
                        tooltip: isKept ? '取消留存 Keep' : '本地留存 Keep',
                        onPressed: () => widget.onToggleKeep?.call(currentArt),
                        icon: Icon(
                          isKept
                              ? Icons.bookmark_added_rounded
                              : Icons.bookmark_add_outlined,
                          color: isKept ? scheme.primary : null,
                        ),
                      ),
                      IconButton(
                        tooltip: '画师工作区',
                        onPressed: () => widget.onOpenArtist?.call(
                          currentArt.artistId,
                          currentArt.artistName,
                        ),
                        icon: const Icon(Icons.person_outline_rounded),
                      ),
                      FilledButton.tonal(
                        onPressed: () => widget.onOpenDetail?.call(currentArt),
                        child: const Text('查看详情'),
                      ),
                      IconButton(
                        key: const ValueKey('ptilo_quick_review_next_btn'),
                        tooltip: '下一张',
                        onPressed: () => _advanceWithHistory(
                          safeIdx,
                          (safeIdx + 1) % widget.artworks.length,
                        ),
                        icon: const Icon(Icons.skip_next_rounded),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        );
      },
    );
  }

  Widget _buildExpandedCardsSpace(
    BuildContext context, {
    required ColorScheme scheme,
    required int safeIdx,
    required double viewportHeight,
  }) {
    final remaining = widget.artworks.sublist(safeIdx);
    final expandedCardHeight = (viewportHeight * 0.34).clamp(156.0, 280.0);
    return Column(
      key: const ValueKey('ptilo_stack_expanded_space'),
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 4, 20, 10),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '多卡展开视图 · 剩余 ${remaining.length} 张',
                      style: Theme.of(context).textTheme.labelLarge?.copyWith(
                        fontWeight: FontWeight.w700,
                        color: scheme.primary,
                      ),
                    ),
                    Text(
                      '点击任意卡片即可聚焦并回到堆叠',
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
              FilledButton.tonal(
                key: const ValueKey('ptilo_stack_collapse_button'),
                onPressed: () {
                  setState(() => _phase = ReviewPhase.collapsed);
                  _springTo(0.0);
                },
                child: const Text('收起堆叠'),
              ),
            ],
          ),
        ),
        Expanded(
          child: ListView.separated(
            padding: const EdgeInsets.fromLTRB(20, 4, 20, 16),
            itemCount: remaining.length,
            separatorBuilder: (_, _) => const SizedBox(height: 12),
            itemBuilder: (context, idx) {
              final art = remaining[idx];
              final isFocused = idx == 0;
              return InkWell(
                key: ValueKey('ptilo_stack_expanded_card_${art.id}'),
                borderRadius: BorderRadius.circular(24),
                onTap: () {
                  _advanceWithHistory(safeIdx, safeIdx + idx);
                  setState(() => _phase = ReviewPhase.collapsed);
                  _springTo(0.0);
                },
                child: Container(
                  height: expandedCardHeight,
                  clipBehavior: Clip.antiAlias,
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(
                      color: isFocused
                          ? scheme.primary.withValues(alpha: 0.7)
                          : scheme.outlineVariant.withValues(alpha: 0.4),
                      width: isFocused ? 1.5 : 0.8,
                    ),
                  ),
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      PtiloAsyncImage(
                        url: art.previewUrl,
                        client: widget.client,
                        fit: BoxFit.cover,
                        fallbackTopColor: art.topColor,
                        fallbackBottomColor: art.bottomColor,
                      ),
                      const DecoratedBox(
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment.topCenter,
                            end: Alignment.bottomCenter,
                            stops: [0.45, 1.0],
                            colors: [Colors.transparent, Color(0xD90A0D09)],
                          ),
                        ),
                      ),
                      Positioned(
                        left: 16,
                        right: 16,
                        bottom: 14,
                        child: Text(
                          '${art.title} · ${art.artistName}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        ),
      ],
    );
  }
}

class _DragThresholdIndicatorPill extends StatelessWidget {
  const _DragThresholdIndicatorPill({
    required this.progress,
    required this.target,
    required this.hasNext,
  });

  final double progress;
  final SettleTarget target;
  final bool hasNext;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final pct = (progress * 100).round();
    final label = !hasNext
        ? '已是最后一张 · 松手回弹'
        : target == SettleTarget.expandStack
        ? '松手展开多卡 ($pct%)'
        : target == SettleTarget.switchNext
        ? '松手切换下一张 · 继续下拉展开'
        : '下拉切卡 ($pct%)';
    final bg = !hasNext
        ? scheme.surfaceContainerHighest
        : target == SettleTarget.expandStack
        ? scheme.tertiaryContainer
        : target == SettleTarget.switchNext
        ? scheme.primaryContainer
        : scheme.surfaceContainerHighest;
    final fg = !hasNext
        ? scheme.onSurfaceVariant
        : target == SettleTarget.expandStack
        ? scheme.onTertiaryContainer
        : target == SettleTarget.switchNext
        ? scheme.onPrimaryContainer
        : scheme.onSurface;

    return Material(
      color: bg.withValues(alpha: 0.95),
      borderRadius: BorderRadius.circular(999),
      elevation: 4,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            SizedBox(
              width: 42,
              height: 5,
              child: ClipRRect(
                borderRadius: BorderRadius.circular(999),
                child: LinearProgressIndicator(
                  value: progress.clamp(0.06, 1.0),
                  backgroundColor: fg.withValues(alpha: 0.18),
                  valueColor: AlwaysStoppedAnimation<Color>(fg),
                ),
              ),
            ),
            const SizedBox(width: 8),
            Text(
              label,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                color: fg,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
