import 'package:flutter/material.dart';
import 'package:ptilo_jvm/ptilo_jvm.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_quick_review/venire_quick_review.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

import 'ptilo_feed_cards.dart';
import 'ptilo_masonry_grid.dart';
import 'ptilo_quick_review_stage.dart';
import 'ptilo_workspace_models.dart';

/// 1:1 对齐 Ptilo `QuickReviewPage.kt`：
/// - 顶栏采用 Expressive 品牌徽章 + 进度胶囊 + 回顾设置 + 气泡/原地切换，下滚自动收起、上滚随时自动显现；
/// - 同时支持瀑布流/信息流统一视图（`quick_review_feed`）与卡片栈模式（`PtiloSpringStackReviewStage`）；
/// - 底部悬浮胶囊复刻 `QuickReviewBottomBar`（上一批、下一批、本批全部标为已读、结束批次、收起/关闭）。
class PtiloQuickReviewPage extends StatefulWidget {
  const PtiloQuickReviewPage({
    super.key,
    required this.artworks,
    required this.controller,
    required this.currentIndex,
    required this.onAdvanceIndex,
    this.client,
    this.bookmarkCue,
    this.favoriteTags = const {},
    this.blockedTags = const {},
    this.bookmarkedIds = const {},
    this.keptIds = const {},
    this.hasAccount = true,
    this.isBubble = false,
    this.sourceLabel,
    this.onOpenDetail,
    this.onToggleBookmark,
    this.onToggleKeep,
    this.onOpenArtist,
    this.onMinimize,
    this.onClose,
    this.onTogglePresentation,
    this.topBarTrailingSlot,
    this.bottomBarTrailingSlot,
  });

  final List<PtiloArtworkItem> artworks;
  final QuickReviewController controller;
  final int currentIndex;
  final ValueChanged<int> onAdvanceIndex;
  final PtiloCoreClient? client;
  final BookmarkArtistCueStore? bookmarkCue;
  final Set<String> favoriteTags;
  final Set<String> blockedTags;
  final Set<String> bookmarkedIds;
  final Set<int> keptIds;
  final bool hasAccount;
  final bool isBubble;
  final String? sourceLabel;
  final ValueChanged<PtiloArtworkItem>? onOpenDetail;
  final ValueChanged<PtiloArtworkItem>? onToggleBookmark;
  final ValueChanged<PtiloArtworkItem>? onToggleKeep;
  final void Function(String artistId, String artistName)? onOpenArtist;
  final VoidCallback? onMinimize;
  final VoidCallback? onClose;
  final VoidCallback? onTogglePresentation;
  final Widget? topBarTrailingSlot;
  final Widget? bottomBarTrailingSlot;

  @override
  State<PtiloQuickReviewPage> createState() => _PtiloQuickReviewPageState();
}

class _PtiloQuickReviewPageState extends State<PtiloQuickReviewPage> {
  bool _headerVisible = true;
  String _feedLayoutMode = 'masonry';

  @override
  void initState() {
    super.initState();
    if (widget.controller.currentBatch == null && widget.artworks.isNotEmpty) {
      widget.controller.startBatch(
        widget.artworks.map((a) => a.id).toList(growable: false),
      );
    }
  }

  List<String> get _candidateIds =>
      widget.artworks.map((a) => a.id).toList(growable: false);

  Future<void> _confirmEndBatch() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('结束当前批次？'),
        content: const Text('会退出当前批次视图，已读记录与历史批次仍会保留。'),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('取消'),
          ),
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: const Text('结束批次'),
          ),
        ],
      ),
    );
    if (confirmed == true) {
      widget.controller.endBatch();
    }
  }

  void _openOptions() {
    showQuickReviewOptionsPanel(
      context: context,
      preferences: widget.controller.preferences,
      hasAccount: widget.hasAccount,
      hasBatch: widget.controller.currentBatch != null,
      busy: widget.controller.busy,
      feedLayoutMode: _feedLayoutMode,
      onFeedLayoutChange: (mode) => setState(() => _feedLayoutMode = mode),
      useStackMode: widget.controller.useStackMode,
      onUseStackModeChange: widget.controller.setUseStackMode,
      autoAdvance: widget.controller.autoAdvance,
      onAutoAdvanceChange: widget.controller.setAutoAdvance,
      fixedSourceLabel: widget.sourceLabel,
      onSave: (prefs) {
        widget.controller.savePreferences(prefs);
        if (widget.artworks.isNotEmpty) {
          widget.controller.startBatch(_candidateIds);
        }
      },
      onReset: widget.controller.resetRead,
    );
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.controller,
      builder: (context, _) {
        final ctrl = widget.controller;
        final scheme = Theme.of(context).colorScheme;
        final width = VenireViewportScope.widthOf(context);
        final isPhone = width < 600;
        final horizontalPad = isPhone ? 12.0 : (width < 1024 ? 18.0 : 24.0);
        final batch = ctrl.currentBatch;
        final activeBatch =
            (batch != null && batch.totalItemCount > 0) ? batch : null;
        final byId = {for (final a in widget.artworks) a.id: a};
        final batchWorks = activeBatch == null
            ? const <PtiloArtworkItem>[]
            : [
                for (final id in activeBatch.workIds)
                  if (byId[id] != null) byId[id]!,
              ];
        final useStackMode = ctrl.useStackMode && batchWorks.isNotEmpty;
        final enabled = !ctrl.busy;
        final showBottomBar =
            activeBatch != null ||
            widget.onMinimize != null ||
            widget.onClose != null ||
            widget.bottomBarTrailingSlot != null;

        return Stack(
          children: [
            Padding(
              padding: EdgeInsets.symmetric(horizontal: horizontalPad),
              child: Column(
                children: [
                  AnimatedSize(
                    duration: VenireMotion.fastEffects,
                    curve: Curves.easeOutCubic,
                    child: (_headerVisible || useStackMode)
                        ? _QuickReviewExpressiveHeader(
                            controller: ctrl,
                            activeBatch: activeBatch,
                            hasAccount: widget.hasAccount,
                            isPhone: isPhone,
                            enabled: enabled,
                            isBubble: widget.isBubble,
                            sourceLabel: widget.sourceLabel,
                            onOpenSettings: _openOptions,
                            onTogglePresentation: widget.onTogglePresentation,
                            topBarTrailingSlot: widget.topBarTrailingSlot,
                          )
                        : const SizedBox.shrink(),
                  ),
                  Expanded(
                    child: activeBatch == null
                        ? _QuickReviewStartCard(
                            controller: ctrl,
                            hasAccount: widget.hasAccount,
                            sourceLabel: widget.sourceLabel,
                            compact: isPhone,
                            enabled: enabled,
                            onStart: () => ctrl.startBatch(_candidateIds),
                            onPreviousBatch: ctrl.previousBatch,
                            onSettings: _openOptions,
                          )
                        : useStackMode
                            ? KeyedSubtree(
                                key: const ValueKey('quick_review_feed'),
                                child: PtiloSpringStackReviewStage(
                                  artworks: batchWorks,
                                  currentIndex: widget.currentIndex,
                                  onAdvanceIndex: widget.onAdvanceIndex,
                                  client: widget.client,
                                  bookmarkedIds: widget.bookmarkedIds,
                                  keptIds: widget.keptIds,
                                  onOpenDetail: (art) {
                                    ctrl.markWorkStatus(
                                      art.id,
                                      QuickReviewReadState.read,
                                    );
                                    if (ctrl.preferences.openDetailOnImageTap) {
                                      widget.onOpenDetail?.call(art);
                                    }
                                  },
                                  onToggleBookmark: widget.onToggleBookmark,
                                  onToggleKeep: widget.onToggleKeep,
                                  onOpenArtist: widget.onOpenArtist,
                                ),
                              )
                            : NotificationListener<ScrollUpdateNotification>(
                                onNotification: (notification) {
                                  final delta = notification.scrollDelta ?? 0.0;
                                  if (delta > 6 && _headerVisible) {
                                    setState(() => _headerVisible = false);
                                  } else if (delta < -6 && !_headerVisible) {
                                    setState(() => _headerVisible = true);
                                  }
                                  // 滚动时无锁保存当前批次视口偏移，旁路 busy 与撤销栈且按 batchId 防串台。
                                  ctrl.saveViewportForBatch(
                                    targetBatchId: activeBatch.id,
                                    scrollIndex: 0,
                                    scrollOffset: notification.metrics.pixels
                                        .round(),
                                  );
                                  return false;
                                },
                                child: SingleChildScrollView(
                                  key: const ValueKey('quick_review_feed'),
                                  padding: EdgeInsets.only(
                                    bottom: showBottomBar ? 96 : 24,
                                  ),
                                  child: PtiloMasonryGrid<PtiloArtworkItem>(
                                    items: batchWorks,
                                    columnCount: isPhone
                                        ? 2
                                        : (width < 1024 ? 3 : 4),
                                    mainAxisSpacing: isPhone ? 8 : 12,
                                    crossAxisSpacing: isPhone ? 8 : 12,
                                    aspectRatioOf: (art) =>
                                        computePtiloAspectRatio(
                                          width: art.width,
                                          height: art.height,
                                          mode: PtiloCardAspectMode.masonry,
                                        ),
                                    itemBuilder: (context, art, index) {
                                      final readState =
                                          ctrl.statuses[art.id] ??
                                          QuickReviewReadState.unread;
                                      return Stack(
                                        children: [
                                          PtiloOverlayArtworkCard(
                                            artwork: art,
                                            client: widget.client,
                                            sourcePrefix: 'quick_review',
                                            bookmarkCue:
                                                widget.bookmarkCue ??
                                                    BookmarkArtistCueStore(),
                                            favoriteTags: widget.favoriteTags,
                                            blockedTags: widget.blockedTags,
                                            bookmarked: widget.bookmarkedIds
                                                .contains(art.id),
                                            isKept: widget.keptIds.contains(
                                              art.numericId,
                                            ),
                                            aspectRatio:
                                                computePtiloAspectRatio(
                                                  width: art.width,
                                                  height: art.height,
                                                  mode: PtiloCardAspectMode
                                                      .masonry,
                                                ),
                                            onOpenDetail: () {
                                              ctrl.markWorkStatus(
                                                art.id,
                                                QuickReviewReadState.read,
                                              );
                                              if (ctrl
                                                  .preferences
                                                  .openDetailOnImageTap) {
                                                widget.onOpenDetail?.call(art);
                                              }
                                            },
                                            onToggleBookmark: () => widget
                                                .onToggleBookmark
                                                ?.call(art),
                                            onOpenArtist: () =>
                                                widget.onOpenArtist?.call(
                                                  art.artistId,
                                                  art.artistName,
                                                ),
                                          ),
                                          if (readState !=
                                              QuickReviewReadState.unread)
                                            Positioned(
                                              top: 8,
                                              left: 8,
                                              child: Container(
                                                padding:
                                                    const EdgeInsets.symmetric(
                                                      horizontal: 6,
                                                      vertical: 2,
                                                    ),
                                                decoration: BoxDecoration(
                                                  color: scheme.secondaryContainer
                                                      .withValues(alpha: 0.92),
                                                  borderRadius:
                                                      BorderRadius.circular(999),
                                                ),
                                                child: Text(
                                                  readState.label,
                                                  style: Theme.of(context)
                                                      .textTheme
                                                      .labelSmall
                                                      ?.copyWith(
                                                        color: scheme
                                                            .onSecondaryContainer,
                                                        fontWeight:
                                                            FontWeight.w700,
                                                      ),
                                                ),
                                              ),
                                            ),
                                        ],
                                      );
                                    },
                                  ),
                                ),
                              ),
                  ),
                ],
              ),
            ),
            if (showBottomBar)
              Align(
                alignment: Alignment.bottomCenter,
                child: SafeArea(
                  child: Padding(
                    padding: const EdgeInsets.only(bottom: 16),
                    child: QuickReviewBottomBar(
                      hasActiveBatch: activeBatch != null,
                      enabled: enabled,
                      canGoPreviousBatch: ctrl.canGoPreviousBatch,
                      canGoNextSavedBatch: ctrl.canGoNextSavedBatch,
                      onPreviousBatch: ctrl.previousBatch,
                      onNextBatch: () => ctrl.nextBatch(_candidateIds),
                      onCompleteBatch: () => ctrl.completeBatch(_candidateIds),
                      onEndBatch: _confirmEndBatch,
                      onMinimize: widget.onMinimize,
                      onClose: widget.onClose,
                      // 手机端气泡入口已放在顶栏时，底栏抑制重复气泡，避免同屏上下出现两颗相同芯片。
                      trailingBubbleSlot: shouldShowQuickReviewBottomBarBubble(
                            hasWorkspaces: widget.bottomBarTrailingSlot != null,
                            isPhone: isPhone,
                            mobileBubbleInTopBar:
                                widget.topBarTrailingSlot != null,
                          )
                          ? widget.bottomBarTrailingSlot
                          : null,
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

class _QuickReviewExpressiveHeader extends StatelessWidget {
  const _QuickReviewExpressiveHeader({
    required this.controller,
    required this.activeBatch,
    required this.hasAccount,
    required this.isPhone,
    required this.enabled,
    required this.isBubble,
    required this.sourceLabel,
    required this.onOpenSettings,
    required this.onTogglePresentation,
    required this.topBarTrailingSlot,
  });

  final QuickReviewController controller;
  final QuickReviewBatchSnapshot? activeBatch;
  final bool hasAccount;
  final bool isPhone;
  final bool enabled;
  final bool isBubble;
  final String? sourceLabel;
  final VoidCallback onOpenSettings;
  final VoidCallback? onTogglePresentation;
  final Widget? topBarTrailingSlot;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final totalCount = activeBatch?.totalItemCount ?? 0;
    final progress = totalCount > 0
        ? (controller.reviewedCount / totalCount).clamp(0.0, 1.0)
        : 0.0;
    final batchTag =
        (activeBatch != null &&
                controller.batchHistoryCount > 1 &&
                controller.batchIndex > 0)
            ? '批次 ${controller.batchIndex}/${controller.batchHistoryCount}'
            : null;
    final subtitle =
        sourceLabel ??
        (activeBatch != null
            ? [
                if (batchTag != null) batchTag,
                if (activeBatch!.source != null) activeBatch!.source!.label,
              ].join(' · ')
            : '${controller.preferences.media.label} · ${(hasAccount ? controller.preferences.source : QuickReviewSource.history).label}');

    return Padding(
      key: const ValueKey('quick_review_header'),
      padding: const EdgeInsets.only(top: 6, bottom: 8),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            children: [
              Container(
                width: isPhone ? 36 : 38,
                height: isPhone ? 36 : 38,
                decoration: BoxDecoration(
                  color: scheme.primaryContainer,
                  borderRadius: BorderRadius.circular(12),
                ),
                alignment: Alignment.center,
                child: Icon(
                  Icons.play_arrow_rounded,
                  size: 18,
                  color: scheme.onPrimaryContainer,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Row(
                      children: [
                        Flexible(
                          child: Semantics(
                            header: true,
                            child: Text(
                              '快速回顾',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style:
                                  (isPhone
                                          ? textTheme.titleMedium
                                          : textTheme.titleLarge)
                                      ?.copyWith(fontWeight: FontWeight.w700),
                            ),
                          ),
                        ),
                        if (activeBatch != null) ...[
                          const SizedBox(width: 6),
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
                              '${controller.reviewedCount}/$totalCount',
                              style: textTheme.labelSmall?.copyWith(
                                fontWeight: FontWeight.w600,
                                color: scheme.onSecondaryContainer,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                    Text(
                      subtitle.isEmpty
                          ? (activeBatch?.media.label ?? '')
                          : subtitle,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.labelSmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
              if (controller.busy)
                const Padding(
                  padding: EdgeInsets.only(right: 8),
                  child: SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  ),
                ),
              IconButton.filledTonal(
                key: const ValueKey('quick_review_settings'),
                tooltip: '回顾设置',
                onPressed: enabled ? onOpenSettings : null,
                icon: const Icon(Icons.settings_rounded, size: 18),
              ),
              if (onTogglePresentation != null) ...[
                const SizedBox(width: 6),
                IconButton.filledTonal(
                  key: const ValueKey('quick_review_presentation_toggle'),
                  tooltip: isBubble ? '原地打开回顾' : '在气泡打开回顾',
                  onPressed: onTogglePresentation,
                  icon: Icon(
                    isBubble
                        ? Icons.open_in_full_rounded
                        : Icons.picture_in_picture_alt_rounded,
                    size: 20,
                  ),
                ),
              ],
              if (topBarTrailingSlot != null) ...[
                const SizedBox(width: 6),
                topBarTrailingSlot!,
              ],
            ],
          ),
          if (activeBatch != null) ...[
            const SizedBox(height: 6),
            ClipRRect(
              borderRadius: BorderRadius.circular(999),
              child: LinearProgressIndicator(value: progress, minHeight: 4),
            ),
          ],
        ],
      ),
    );
  }
}

class _QuickReviewStartCard extends StatelessWidget {
  const _QuickReviewStartCard({
    required this.controller,
    required this.hasAccount,
    required this.sourceLabel,
    required this.compact,
    required this.enabled,
    required this.onStart,
    required this.onPreviousBatch,
    required this.onSettings,
  });

  final QuickReviewController controller;
  final bool hasAccount;
  final String? sourceLabel;
  final bool compact;
  final bool enabled;
  final VoidCallback onStart;
  final VoidCallback onPreviousBatch;
  final VoidCallback onSettings;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final source =
        hasAccount ? controller.preferences.source : QuickReviewSource.history;
    final limitLabel = controller.preferences.batchSize > 0
        ? '最多 ${controller.preferences.batchSize} 件'
        : '不限数量';

    return SingleChildScrollView(
      padding: const EdgeInsets.only(bottom: 96),
      child: Material(
        color: scheme.surfaceContainerLow,
        borderRadius: BorderRadius.circular(VenireShapes.extraLarge),
        child: Padding(
          padding: EdgeInsets.all(compact ? 20 : 28),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('开始一批快速回顾', style: textTheme.headlineSmall),
              const SizedBox(height: 12),
              Text(
                '${controller.preferences.media.label} · ${sourceLabel ?? source.label} · $limitLabel',
                style: textTheme.bodyLarge,
              ),
              const SizedBox(height: 8),
              Text(
                sourceLabel == null
                    ? '点「回顾设置」可调整内容类型、来源与每批作品数。'
                    : '此回顾沿用当前浏览来源；可在「回顾设置」调整每批数量和已读过滤。',
                style: textTheme.bodyMedium?.copyWith(
                  color: scheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 16),
              if (enabled)
                Wrap(
                  spacing: 10,
                  runSpacing: 8,
                  children: [
                    FilledButton(
                      onPressed: onStart,
                      child: Text(controller.error == null ? '开始回顾' : '重试'),
                    ),
                    FilledButton.tonalIcon(
                      onPressed: onSettings,
                      icon: const Icon(Icons.settings_rounded, size: 16),
                      label: const Text('回顾设置'),
                    ),
                    if (controller.canGoPreviousBatch)
                      OutlinedButton(
                        onPressed: onPreviousBatch,
                        child: const Text('回到上一批'),
                      ),
                  ],
                ),
            ],
          ),
        ),
      ),
    );
  }
}
