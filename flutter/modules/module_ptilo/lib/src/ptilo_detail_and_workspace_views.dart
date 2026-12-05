import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:ptilo_jvm/ptilo_jvm.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

import 'ptilo_artist_and_tag_badges.dart';
import 'ptilo_async_image.dart';
import 'ptilo_detail_comments_pane.dart';
import 'ptilo_feed_cards.dart';
import 'ptilo_masonry_grid.dart';
import 'ptilo_novel_workspace_view.dart';
import 'ptilo_quick_review_page.dart';
import 'ptilo_workspace_controller.dart';

export 'ptilo_novel_workspace_view.dart' show PtiloNovelHandoffCallback;

/// 1:1 复刻原版 Ptilo `PtiloIllustInspectorPane`（便当详情页）：
/// - 真实多图居中轮播 + `InteractiveViewer` 无极缩放 + 多图底部缩略图条 + Rossi 阅读器无损移交；
/// - 实时加载 `illustration.detail`（简介/原图列表）、`illustration.comments`（评论+弹幕+发评）、
///   `illustration.related`（相关作品横向书架）；
/// - 零外滚自适应 Bento 翼板信息卡、滞回弹性借宽与底栏返回评论子视图。
class PtiloBentoDetailView extends StatefulWidget {
  const PtiloBentoDetailView({
    super.key,
    required this.artwork,
    required this.controller,
    required this.initialPage,
    required this.onClose,
    required this.onOpenArtwork,
    required this.onOpenTagSearch,
    required this.onHandoffToRossi,
  });

  final PtiloArtworkItem artwork;
  final PtiloWorkspaceController controller;
  final int initialPage;
  final VoidCallback onClose;
  final void Function(PtiloArtworkItem art, {int page}) onOpenArtwork;
  final ValueChanged<String> onOpenTagSearch;
  final void Function(PtiloArtworkItem art, {int page}) onHandoffToRossi;

  @override
  State<PtiloBentoDetailView> createState() => _PtiloBentoDetailViewState();
}

class _PtiloBentoDetailViewState extends State<PtiloBentoDetailView> {
  static const double _kBorrowEnterScrollPx = 180.0;
  static const double _kBorrowExitScrollPx = 72.0;

  final TextEditingController _commentController = TextEditingController();
  final ScrollController _sideScrollController = ScrollController();
  late int _currentPage;
  bool _showDanmaku = true;
  bool _showFullComments = false;
  bool _relatedFocusBoosted = false;

  @override
  void initState() {
    super.initState();
    _currentPage = widget.initialPage;
    _sideScrollController.addListener(_onSideScroll);
    widget.controller.loadArtworkDetailExtras(widget.artwork);
  }

  @override
  void didUpdateWidget(covariant PtiloBentoDetailView oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.artwork.id != widget.artwork.id) {
      _currentPage = widget.initialPage;
      _showFullComments = false;
      _relatedFocusBoosted = false;
      widget.controller.loadArtworkDetailExtras(widget.artwork);
    }
  }

  void _onSideScroll() {
    if (!_sideScrollController.hasClients) return;
    // 滞回判定弹性借宽：借宽后右侧列表换行减少会缩短总高度，必须用独立进出阈值避免临界抖动。
    final next = resolveScrollBorrowTarget(
      scrollPx: _sideScrollController.offset,
      currentlyBoosted: _relatedFocusBoosted,
      enterThresholdPx: _kBorrowEnterScrollPx,
      exitThresholdPx: _kBorrowExitScrollPx,
    );
    if (next != _relatedFocusBoosted && mounted) {
      setState(() => _relatedFocusBoosted = next);
    }
  }

  @override
  void dispose() {
    _sideScrollController
      ..removeListener(_onSideScroll)
      ..dispose();
    _commentController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final art = widget.artwork;
    final scheme = Theme.of(context).colorScheme;
    final detail = c.detailCache[art.id];
    final pageUrls = (detail != null && detail.pageUrls.isNotEmpty)
        ? detail.pageUrls
        : art.resolvedMediaUrls;
    final totalPages = pageUrls.isNotEmpty ? pageUrls.length : art.pageCount;
    final comments = c.commentsCache[art.id] ?? const <PtiloIllustComment>[];
    final localComments = c.customCommentsByWorkId[art.id] ?? const <String>[];
    final related = c.relatedCache[art.id] ?? const <PtiloArtworkItem>[];

    final isBookmarked = c.bookmarkedIds.contains(art.id);
    final isKept = c.keptIds.contains(art.numericId);
    final isWatchLater = c.watchLaterItems.any(
      (e) => e.workId == art.numericId,
    );
    final caption = (detail?.caption ?? art.caption).replaceAll(
      RegExp(r'<[^>]+>'),
      '',
    );

    final danmakuEntries = <DanmakuEntry>[
      for (final text in localComments)
        DanmakuEntry(text: text, source: DanmakuSource.comments),
      for (final cm in comments.take(6))
        if (cm.comment.trim().isNotEmpty)
          DanmakuEntry(text: cm.comment, source: DanmakuSource.comments),
      if (comments.isEmpty && localComments.isEmpty)
        const DanmakuEntry(text: '光影层次太绝了！', source: DanmakuSource.comments),
      for (final tag in art.tags.take(3))
        DanmakuEntry(text: '#$tag', source: DanmakuSource.tags),
      DanmakuEntry(
        text: '${art.artistName} 作品',
        source: DanmakuSource.artistWorks,
      ),
    ];

    return LayoutBuilder(
      builder: (context, constraints) {
        final plan = computeDetailResponsivePlan(
          availableWidthDp: constraints.maxWidth,
          availableHeightDp: constraints.maxHeight,
          imageAspectRatio: art.aspectRatio,
          isPhone: constraints.maxWidth < 640,
          isMultiPage: totalPages > 1,
        );

        final mediaStage = Column(
          children: [
            Expanded(
              child: ClipRRect(
                borderRadius: BorderRadius.circular(22),
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    CenteredMediaCarousel(
                      pageCount: totalPages.clamp(1, 200),
                      initialPage: _currentPage,
                      onPageChanged: (idx) {
                        if (idx != _currentPage && mounted) {
                          setState(() => _currentPage = idx);
                        }
                      },
                      onPageTap: (idx) =>
                          widget.onHandoffToRossi(art, page: idx),
                      pageBuilder: (context, index, active) {
                        final url = index < pageUrls.length
                            ? pageUrls[index]
                            : art.previewUrl;
                        return InteractiveViewer(
                          minScale: 1.0,
                          maxScale: 4.0,
                          child: Container(
                            color: Colors.black.withValues(alpha: 0.28),
                            child: Stack(
                              fit: StackFit.expand,
                              children: [
                                PtiloAsyncImage(
                                  url: url,
                                  client: c.client,
                                  fit: BoxFit.contain,
                                  fallbackTopColor: art.topColor.withValues(
                                    alpha: active ? 0.85 : 0.45,
                                  ),
                                  fallbackBottomColor: art.bottomColor
                                      .withValues(alpha: active ? 0.92 : 0.55),
                                  allowRetry: true,
                                ),
                                if (url.isEmpty && active)
                                  Center(
                                    child: Padding(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 20,
                                      ),
                                      child: Column(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          const Icon(
                                            Icons.image_outlined,
                                            size: 46,
                                            color: Colors.white70,
                                          ),
                                          const SizedBox(height: 8),
                                          Text(
                                            '${art.displayTitle(c.translationStyle, c.translationEnabled)} (${index + 1}/$totalPages)',
                                            maxLines: 2,
                                            overflow: TextOverflow.ellipsis,
                                            textAlign: TextAlign.center,
                                            style: Theme.of(context)
                                                .textTheme
                                                .titleMedium
                                                ?.copyWith(color: Colors.white),
                                          ),
                                          const SizedBox(height: 4),
                                          Text(
                                            '${plan.mode.name} · ${context.venireTokens.styleId}',
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                            style: Theme.of(context)
                                                .textTheme
                                                .labelMedium
                                                ?.copyWith(
                                                  color: Colors.white70,
                                                ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
                    if (_showDanmaku)
                      IgnorePointer(
                        child: DanmakuOverlay(
                          enabledSources: c.danmakuSources,
                          entries: danmakuEntries,
                        ),
                      ),

                  ],
                ),
              ),
            ),
            // 多图底部缩略图条（对齐原版 Ptilo 多图详情不叠左下圆点）
            if (totalPages > 1 && pageUrls.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 10),
                child: SizedBox(
                  height: 62,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: pageUrls.length,
                    separatorBuilder: (_, _) => const SizedBox(width: 8),
                    itemBuilder: (context, idx) {
                      final active = idx == _currentPage;
                      return GestureDetector(
                        onTap: () => setState(() => _currentPage = idx),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 160),
                          width: 56,
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: active
                                  ? scheme.primary
                                  : scheme.outlineVariant,
                              width: active ? 2.2 : 1,
                            ),
                          ),
                          clipBehavior: Clip.antiAlias,
                          child: PtiloAsyncImage(
                            url: pageUrls[idx],
                            client: c.client,
                            fit: BoxFit.cover,
                            fallbackTopColor: art.topColor,
                            fallbackBottomColor: art.bottomColor,
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ),
          ],
        );

        final bentoInfo = Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // 1. 作品标题与基础统计卡片
            Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      art.displayTitle(
                        c.translationStyle,
                        c.translationEnabled,
                      ),
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'ID ${art.id} · ${art.width}×${art.height} · ${totalPages}P · 收藏 ${art.bookmarkCount}${art.totalViews > 0 ? ' · 浏览 ${art.totalViews}' : ''}',
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                    if (caption.trim().isNotEmpty) ...[
                      const SizedBox(height: 8),
                      Text(
                        caption.trim(),
                        maxLines: 5,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                  ],
                ),
              ),
            ),
            const SizedBox(height: 8),
            // 2. 画师卡片
            Card(
              child: ListTile(
                leading: PtiloAvatarImage(
                  url: art.authorAvatarUrl,
                  name: art.artistName,
                  client: c.client,
                  size: 36,
                ),
                title: PtiloArtistIdentityRow(
                  authorName: art.displayArtist(
                    c.translationStyle,
                    c.translationEnabled,
                  ),
                  status: art.artistStatus,
                  onTap: () => c.openArtistBubble(art.artistId, art.artistName),
                ),
                subtitle: const Text(
                  '画师主页与作品集',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                trailing: FilledButton.tonal(
                  onPressed: () =>
                      c.openArtistBubble(art.artistId, art.artistName),
                  child: const Text('打开气泡'),
                ),
              ),
            ),
            const SizedBox(height: 8),
            // 3. 快捷操作胶囊组
            Card(
              child: Padding(
                padding: const EdgeInsets.all(10),
                child: Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    FilledButton.icon(
                      onPressed: () => c.toggleBookmark(art),
                      icon: Icon(
                        isBookmarked
                            ? Icons.favorite_rounded
                            : Icons.favorite_border_rounded,
                        size: 16,
                      ),
                      label: Text(isBookmarked ? '已收藏' : '收藏'),
                    ),
                    FilledButton.tonalIcon(
                      onPressed: () => c.toggleKeep(art),
                      icon: Icon(
                        isKept
                            ? Icons.bookmark_added_rounded
                            : Icons.bookmark_add_outlined,
                        size: 16,
                      ),
                      label: Text(isKept ? '已留存 Keep' : '留存 Keep'),
                    ),
                    OutlinedButton.icon(
                      onPressed: () => c.toggleWatchLater(art),
                      icon: Icon(
                        isWatchLater
                            ? Icons.watch_later_rounded
                            : Icons.watch_later_outlined,
                        size: 16,
                      ),
                      label: Text(isWatchLater ? '已加稍后再看' : '稍后再看'),
                    ),
                    OutlinedButton.icon(
                      onPressed: () => c.enqueueDownload(art),
                      icon: const Icon(Icons.download_rounded, size: 16),
                      label: const Text('下载原图'),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 8),
            // 4. 三态高亮标签（点击直达搜索）
            Card(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    for (final tag in classifyAndSortCardTags(
                      tags: art.tags,
                      favoriteTags: c.favoriteTags,
                      blockedTags: c.mutedTags.toSet(),
                    ))
                      GestureDetector(
                        onTap: () => widget.onOpenTagSearch(tag.name),
                        child: PtiloTagPill(tag: tag),
                      ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 8),
            // 5. 弹幕源控制
            Card(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    FilterChip(
                      label: const Text('弹幕开关'),
                      selected: _showDanmaku,
                      onSelected: (v) => setState(() => _showDanmaku = v),
                    ),
                    for (final src in DanmakuSource.values)
                      FilterChip(
                        label: Text('弹幕·${src.label}'),
                        selected: c.danmakuSources.contains(src),
                        selectedColor: scheme.secondaryContainer,
                        onSelected: (selected) =>
                            c.toggleDanmakuSource(src, selected),
                      ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 8),
            // 6. 评论区（实时读取 + 发表评论 + 展开全部评论子视图）
            Card(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            '评论（${comments.length + localComments.length}）',
                            style: Theme.of(context).textTheme.titleSmall
                                ?.copyWith(fontWeight: FontWeight.w700),
                          ),
                        ),
                        TextButton(
                          key: const ValueKey('ptilo_open_full_comments'),
                          onPressed: () =>
                              setState(() => _showFullComments = true),
                          child: const Text('全部评论'),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _commentController,
                            decoration: const InputDecoration(
                              isDense: true,
                              hintText: '发表评论并同步弹幕...',
                              border: OutlineInputBorder(),
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        FilledButton.tonal(
                          onPressed: () {
                            final text = _commentController.text.trim();
                            if (text.isEmpty) return;
                            c.addComment(art.id, text);
                            _commentController.clear();
                          },
                          child: const Text('发送'),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    for (final txt in localComments)
                      ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text(txt),
                        subtitle: const Text('刚刚'),
                      ),
                    for (final cm in comments.take(6))
                      ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        leading: PtiloAvatarImage(
                          url: cm.userAvatarUrl,
                          name: cm.userName,
                          client: c.client,
                          size: 26,
                        ),
                        title: Text(cm.userName),
                        subtitle: Text(cm.comment),
                      ),
                  ],
                ),
              ),
            ),
            // 7. 相关作品横向书架
            if (related.isNotEmpty) ...[
              const SizedBox(height: 8),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '相关推荐（${related.length}）',
                        style: Theme.of(context).textTheme.titleSmall?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 8),
                      SizedBox(
                        height: 150,
                        child: ListView.separated(
                          scrollDirection: Axis.horizontal,
                          itemCount: related.length,
                          separatorBuilder: (_, _) => const SizedBox(width: 8),
                          itemBuilder: (context, idx) {
                            final item = related[idx];
                            return SizedBox(
                              width: 112,
                              child: PtiloOverlayArtworkCard(
                                artwork: item,
                                client: c.client,
                                sourcePrefix: 'related',
                                bookmarkCue: c.bookmarkCue,
                                bookmarked: c.bookmarkedIds.contains(item.id),
                                favoriteTags: c.favoriteTags,
                                blockedTags: c.mutedTags.toSet(),
                                onOpenDetail: () => widget.onOpenArtwork(item),
                                onToggleBookmark: () => c.toggleBookmark(item),
                                onOpenArtist: () => c.openArtistBubble(
                                  item.artistId,
                                  item.artistName,
                                ),
                              ),
                            );
                          },
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ],
        );

        final fullCommentsPane = PtiloDetailFullCommentsPane(
          comments: comments,
          localComments: localComments,
          commentController: _commentController,
          client: c.client,
          onBack: () => setState(() => _showFullComments = false),
          onSendComment: () {
            final text = _commentController.text.trim();
            if (text.isEmpty) return;
            c.addComment(art.id, text);
            _commentController.clear();
          },
        );

        // 宽屏滚动聚焦相关作品时触发滞回弹性借宽（对齐 Ptilo `364b74f8c`），
        // 上限约束在 min(540, maxWidth * 0.48) 以保护左侧画布最小可视面积。
        final boostedSideW = math.min(
          plan.sideMetaWidthDp * 1.24,
          math.min(540.0, constraints.maxWidth * 0.48),
        );
        final effectiveSideW = _relatedFocusBoosted
            ? math.max(plan.sideMetaWidthDp, boostedSideW)
            : plan.sideMetaWidthDp;

        return Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            children: [
              Row(
                children: [
                  IconButton.filledTonal(
                    onPressed: _showFullComments
                        ? () => setState(() => _showFullComments = false)
                        : widget.onClose,
                    icon: const Icon(Icons.arrow_back_rounded),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      '便当详情（居中轮播 + 弹幕 + 零外滚求解）',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  FilledButton.icon(
                    onPressed: () =>
                        widget.onHandoffToRossi(art, page: _currentPage),
                    icon: const Icon(Icons.menu_book_rounded, size: 18),
                    label: const Text('移交 Rossi 阅读器全屏无损看图'),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Expanded(
                child: plan.mode == DetailResponsiveMode.splitHorizontal
                    ? Row(
                        children: [
                          Expanded(child: mediaStage),
                          const SizedBox(width: 14),
                          AnimatedContainer(
                            duration: VenireMotion.sidebarTransition,
                            curve: VenireMotion.standardSpatialCurve,
                            width: effectiveSideW,
                            child: _showFullComments
                                ? fullCommentsPane
                                : SingleChildScrollView(
                                    controller: _sideScrollController,
                                    child: bentoInfo,
                                  ),
                          ),
                        ],
                      )
                    : _showFullComments
                    ? fullCommentsPane
                    : SingleChildScrollView(
                        child: Column(
                          children: [
                            SizedBox(height: 360, child: mediaStage),
                            const SizedBox(height: 12),
                            bentoInfo,
                          ],
                        ),
                      ),
              ),
            ],
          ),
        );
      },
    );
  }
}

/// 1:1 复刻原版 `PtiloArtistWorkspaceHost` 与 `PtiloNovelReader` 气泡工作区。
class PtiloBubbleWorkspaceHost extends StatefulWidget {
  const PtiloBubbleWorkspaceHost({
    super.key,
    required this.controller,
    required this.onOpenDetail,
    this.onHandoffNovelToFushi,
  });

  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;
  final PtiloNovelHandoffCallback? onHandoffNovelToFushi;

  @override
  State<PtiloBubbleWorkspaceHost> createState() =>
      _PtiloBubbleWorkspaceHostState();
}

class _PtiloBubbleWorkspaceHostState extends State<PtiloBubbleWorkspaceHost> {
  int _artistTab = 0; // 0: 插画, 1: 漫画, 2: 收藏

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final scheme = Theme.of(context).colorScheme;
    final activeId = c.bubbles.selectedWorkspaceId;
    final current = c.bubbles.workspaces.firstWhere(
      (w) => w.workspaceId == activeId,
      orElse: () => c.bubbles.workspaces.first,
    );

    final localDetailId = current.activeLocalDetailId;
    if (localDetailId != null) {
      final detailArt = c.knownArtworksPool.firstWhere(
        (a) => a.id == localDetailId,
        orElse: () => PtiloWorkspaceController.catalog.first,
      );
      return PtiloBentoDetailView(
        artwork: detailArt,
        controller: c,
        initialPage: 0,
        onClose: c.bubbles.popOneLevel,
        onOpenArtwork: (nextArt, {int page = 0}) =>
            c.bubbles.openLocalDetail(current.workspaceId, nextArt.id),
        onOpenTagSearch: (_) => c.bubbles.unfocusToMain(),
        onHandoffToRossi: (art, {int page = 0}) => widget.onOpenDetail(art),
      );
    }

    if (current.kind == WorkspaceBubbleKind.novel) {
      return PtiloNovelWorkspaceView(
        controller: c,
        workspace: current,
        onHandoffNovelToFushi: widget.onHandoffNovelToFushi,
      );
    }
    if (current.kind == WorkspaceBubbleKind.specialPanel &&
        current.specialPanelKind == SpecialPanelKind.quickReview) {
      final reviewPool = c.knownArtworksPool.isNotEmpty
          ? c.knownArtworksPool
          : PtiloWorkspaceController.catalog;
      return PtiloQuickReviewPage(
        artworks: reviewPool,
        controller: c.quickReview,
        currentIndex: 0,
        onAdvanceIndex: (_) {},
        client: c.client,
        bookmarkedIds: c.bookmarkedIds,
        keptIds: c.keptIds,
        hasAccount: c.authStatus?.authenticated ?? true,
        isBubble: true,
        onOpenDetail: (art) =>
            c.bubbles.openLocalDetail(current.workspaceId, art.id),
        onToggleBookmark: c.toggleBookmark,
        onToggleKeep: c.toggleKeep,
        onOpenArtist: c.openArtistBubble,
        onMinimize: c.bubbles.collapseToFeed,
        onClose: () => c.bubbles.dismissWorkspace(current.workspaceId),
        onTogglePresentation: c.bubbles.toggleFloatingMode,
      );
    }

    final profile = c.artistProfileCache[current.workspaceId];
    final isFollowed = c.followedArtistIds.contains(current.workspaceId);
    final List<PtiloArtworkItem> works = switch (_artistTab) {
      0 =>
        c.artistIllustsCache[current.workspaceId] ??
            c.knownArtworksPool
                .where((a) => a.artistId == current.workspaceId)
                .toList(growable: false),
      1 => c.artistMangaCache[current.workspaceId] ?? const [],
      _ => c.artistBookmarksCache[current.workspaceId] ?? const [],
    };

    return Stack(
      children: [
        CustomScrollView(
          slivers: [
            // 画师顶栏（仅头像、昵称、简介/统计与关注按钮，操作下沉至底部悬浮胶囊）
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 12),
              sliver: SliverToBoxAdapter(
                child: Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            IconButton.filledTonal(
                              onPressed: c.bubbles.popOneLevel,
                              tooltip: '逐级回退上一层气泡',
                              icon: const Icon(Icons.arrow_back_rounded),
                            ),
                            const SizedBox(width: 12),
                            PtiloAvatarImage(
                              url: profile?.avatarUrl ?? '',
                              name: profile?.name ?? current.displayTitle,
                              client: c.client,
                              size: 46,
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    profile?.name ?? current.displayTitle,
                                    style: Theme.of(context)
                                        .textTheme
                                        .titleLarge
                                        ?.copyWith(fontWeight: FontWeight.w800),
                                  ),
                                  Text(
                                    profile != null
                                        ? '插画 ${profile.totalIllusts} · 漫画 ${profile.totalManga} · 小说 ${profile.totalNovels} · 关注 ${profile.totalFollowUsers}'
                                        : '气泡工作区「${current.displayTitle}」保活运行中 · 回退栈深度：${c.bubbles.focusStack.length}',
                                    style: Theme.of(context)
                                        .textTheme
                                        .labelSmall
                                        ?.copyWith(
                                          color: scheme.onSurfaceVariant,
                                        ),
                                  ),
                                ],
                              ),
                            ),
                            FilledButton.tonal(
                              onPressed: () =>
                                  c.toggleFollowArtist(current.workspaceId),
                              child: Text(isFollowed ? '已关注' : '关注画师'),
                            ),
                          ],
                        ),
                        if (profile != null &&
                            profile.comment.trim().isNotEmpty) ...[
                          const SizedBox(height: 10),
                          Text(
                            profile.comment.trim(),
                            maxLines: 3,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context).textTheme.bodySmall,
                          ),
                        ],
                        const SizedBox(height: 12),
                        Wrap(
                          spacing: 8,
                          children: [
                            ChoiceChip(
                              label: const Text('插画作品'),
                              selected: _artistTab == 0,
                              onSelected: (_) => setState(() => _artistTab = 0),
                            ),
                            ChoiceChip(
                              label: const Text('漫画'),
                              selected: _artistTab == 1,
                              onSelected: (_) => setState(() => _artistTab = 1),
                            ),
                            ChoiceChip(
                              label: const Text('公开收藏'),
                              selected: _artistTab == 2,
                              onSelected: (_) => setState(() => _artistTab = 2),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(20, 4, 20, 96),
              sliver: SliverToBoxAdapter(
                child: works.isEmpty
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(32),
                          child: Text(
                            '当前分类暂无作品（气泡工作区保活运行中）',
                            style: TextStyle(color: scheme.onSurfaceVariant),
                          ),
                        ),
                      )
                    : LayoutBuilder(
                        builder: (context, constraints) {
                          final cols = computeAdaptiveColumnCount(
                            viewportWidth: constraints.maxWidth,
                            layoutMode: c.layoutMode,
                            densityOffset: c.densityOffset,
                          );
                          return PtiloMasonryGrid<PtiloArtworkItem>(
                            items: works,
                            columnCount: cols,
                            aspectRatioOf: (art) => computePtiloAspectRatio(
                              width: art.width,
                              height: art.height,
                              mode: c.cardAspectMode,
                            ),
                            itemBuilder: (context, art, _) =>
                                PtiloOverlayArtworkCard(
                                  artwork: art,
                                  client: c.client,
                                  sourcePrefix: 'artist_ws',
                                  bookmarkCue: c.bookmarkCue,
                                  bookmarked: c.bookmarkedIds.contains(art.id),
                                  isKept: c.keptIds.contains(art.numericId),
                                  infoStyle: c.cardInfoStyle,
                                  enableMultiCarousel:
                                      c.masonryMultiImageCarousel,
                                  aspectRatio: computePtiloAspectRatio(
                                    width: art.width,
                                    height: art.height,
                                    mode: c.cardAspectMode,
                                  ),
                                  favoriteTags: c.favoriteTags,
                                  blockedTags: c.mutedTags.toSet(),
                                  onOpenDetail: () => c.bubbles.openLocalDetail(
                                    current.workspaceId,
                                    art.id,
                                  ),
                                  onToggleBookmark: () => c.toggleBookmark(art),
                                  onOpenArtist: () => c.openArtistBubble(
                                    art.artistId,
                                    art.artistName,
                                  ),
                                ),
                          );
                        },
                      ),
              ),
            ),
          ],
        ),
        // 底部悬浮 MD3E 操作胶囊栏（直接复用 m3e_collection ToolbarM3E）
        Positioned(
          left: 0,
          right: 0,
          bottom: 18,
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 188),
              child: Material(
                elevation: 3,
                borderRadius: BorderRadius.circular(999),
                clipBehavior: Clip.antiAlias,
                child: ToolbarM3E(
                  variant: ToolbarM3EVariant.surface,
                  size: ToolbarM3ESize.medium,
                  density: ToolbarM3EDensity.compact,
                  shapeFamily: ToolbarM3EShapeFamily.round,
                  maxInlineActions: 2,
                  leading: IconButton(
                    tooltip: '返回上一层',
                    icon: const Icon(Icons.arrow_back_rounded),
                    onPressed: c.bubbles.popOneLevel,
                  ),
                  actions: [
                    ToolbarActionM3E(
                      icon: Icons.refresh_rounded,
                      tooltip: '刷新画师作品',
                      onPressed: () =>
                          c.loadArtistWorkspace(current.workspaceId),
                    ),
                    ToolbarActionM3E(
                      icon: Icons.close_rounded,
                      tooltip: '关闭此气泡',
                      onPressed: () =>
                          c.bubbles.dismissWorkspace(current.workspaceId),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }

}
