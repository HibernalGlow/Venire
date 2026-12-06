import 'package:flutter/material.dart';
import 'package:ptilo_jvm/ptilo_jvm.dart';

import 'ptilo_async_image.dart';
import 'ptilo_detail_bento_cards.dart';
import 'ptilo_detail_presentation.dart';
import 'ptilo_workspace_controller.dart';

/// 1:1 复刻 CMP `IllustInspectorPane` 全形态拓扑：
/// - 侧栏停靠/悬浮（46a / 46b / 46c / 46d）：顶部画布 + 拖拽把手/快捷条 + 缩略图胶囊 + 单列 Bento；
/// - 桌面悬浮居中 / 圆顶展开：
///   - 竖图（47a / 47d）：左竖图大画布 + 右三栏翼式双子列 Bento（左：身份/标签/数据/画师更多；右：评论/相关推荐）；
///   - 横图（47b）：左 64% 横图大画布 + 右 36% 紧凑单列 Bento（标题与画师同行 + 单行评论预告 + 横向更多作品 + 相关推荐）；
///   - 超宽图（47c，`aspectRatio >= 1.85`）：顶部全宽超宽大画布 + 中间快捷条与居中缩略图胶囊 + 底部双列 Bento；
/// - 手机端悬浮居中 / 圆顶展开（47a / 47b / 47c / 47d）：顶部全宽画布 + 把手/快捷条 + 居中缩略图胶囊 + 单列 Bento。
class PtiloIllustInspectorPane extends StatefulWidget {
  const PtiloIllustInspectorPane({
    super.key,
    required this.artwork,
    required this.controller,
    required this.presentationStyle,
    required this.sidebarSide,
    required this.sidebarPinned,
    required this.isPhone,
    required this.onChangeStyle,
    required this.onTogglePinned,
    required this.onClose,
    required this.onOpenArtwork,
    required this.onOpenArtist,
    required this.onOpenTagSearch,
    required this.onOpenReader,
    this.initialPage = 0,
    this.onSwitchSpherical,
    this.onOpenFullComments,
    this.moreMenuBuilder,
    this.onSelectMoreAction,
    this.commentsOverride,
    this.relatedOverride,
    this.captionOverride,
    this.booruMetaOverride,
    this.onOpenPixivOrigin,
  });

  final PtiloArtworkItem artwork;
  final PtiloWorkspaceController controller;
  final PtiloDetailPresentationStyle presentationStyle;
  final PtiloDetailSidebarSide sidebarSide;
  final bool sidebarPinned;
  final bool isPhone;
  final void Function(PtiloDetailPresentationStyle, PtiloDetailSidebarSide)
  onChangeStyle;
  final VoidCallback onTogglePinned;
  final VoidCallback onClose;
  final ValueChanged<PtiloArtworkItem> onOpenArtwork;
  final VoidCallback onOpenArtist;
  final ValueChanged<String> onOpenTagSearch;
  final void Function(int page) onOpenReader;
  final int initialPage;
  final VoidCallback? onSwitchSpherical;
  final VoidCallback? onOpenFullComments;
  final PopupMenuItemBuilder<String>? moreMenuBuilder;
  final ValueChanged<String>? onSelectMoreAction;
  final List<PtiloIllustComment>? commentsOverride;
  final List<PtiloArtworkItem>? relatedOverride;
  final String? captionOverride;
  final PtiloBooruExtensionMeta? booruMetaOverride;
  final ValueChanged<int>? onOpenPixivOrigin;

  @override
  State<PtiloIllustInspectorPane> createState() =>
      _PtiloIllustInspectorPaneState();
}

class _PtiloIllustInspectorPaneState extends State<PtiloIllustInspectorPane> {
  late int _activePage;

  @override
  void initState() {
    super.initState();
    _activePage = widget.initialPage;
  }

  @override
  void didUpdateWidget(covariant PtiloIllustInspectorPane oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.artwork.id != widget.artwork.id) {
      _activePage = widget.initialPage;
    }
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
    final comments =
        widget.commentsOverride ??
        c.commentsCache[art.id] ??
        const <PtiloIllustComment>[];
    final related =
        widget.relatedOverride ??
        c.relatedCache[art.id] ??
        PtiloWorkspaceController.catalog
            .where((e) => e.id != art.id)
            .toList(growable: false);
    final caption = (widget.captionOverride ?? detail?.caption ?? art.caption)
        .replaceAll(RegExp(r'<[^>]+>'), '');

    final isBookmarked = c.bookmarkedIds.contains(art.id);
    final isKept = c.keptIds.contains(art.numericId);
    final isFollowed = c.followedArtistIds.contains(art.artistId);

    Widget buildCanvas({bool showNextPeek = true}) {
      final activeUrl = _activePage < pageUrls.length
          ? pageUrls[_activePage]
          : art.previewUrl;
      return Row(
        children: [
          Expanded(
            child: Material(
              color: scheme.surfaceContainerHigh.withValues(alpha: 0.72),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(24),
                side: BorderSide(
                  color: scheme.outlineVariant.withValues(alpha: 0.18),
                ),
              ),
              clipBehavior: Clip.antiAlias,
              child: GestureDetector(
                onTap: () => widget.onOpenReader(_activePage),
                child: activeUrl.isNotEmpty
                    ? PtiloAsyncImage(
                        url: activeUrl,
                        client: c.client,
                        fit: BoxFit.contain,
                        fallbackTopColor: scheme.surfaceContainerHigh,
                        fallbackBottomColor: scheme.surfaceContainer,
                      )
                    : Container(
                        color: scheme.surfaceContainerHigh.withValues(
                          alpha: 0.65,
                        ),
                      ),
              ),
            ),
          ),
          if (showNextPeek && totalPages > 1) ...[
            const SizedBox(width: 8),
            Container(
              width: 22,
              decoration: BoxDecoration(
                color: scheme.surfaceContainerHigh.withValues(alpha: 0.56),
                borderRadius: BorderRadius.circular(18),
              ),
            ),
          ],
        ],
      );
    }

    final identityCard = PtiloDetailIdentityActionCard(
      artwork: art,
      controller: c,
      isBookmarked: isBookmarked,
      isKept: isKept,
      isFollowed: isFollowed,
      onOpenArtist: widget.onOpenArtist,
      onToggleFollow: () => c.toggleFollowArtist(art.artistId),
      onDownload: () => c.enqueueDownload(art),
      onToggleBookmark: () => c.toggleBookmark(art),
      onToggleKeep: () => c.toggleKeep(art),
      onOpenReader: () => widget.onOpenReader(_activePage),
    );

    final tagsCard = PtiloDetailTagsBentoCard(
      tags: art.tags,
      onTapTag: widget.onOpenTagSearch,
    );

    final hasExtensionSlots =
        widget.booruMetaOverride != null || art.sourceId != 'pixiv';
    final extensionSlotsCard = hasExtensionSlots
        ? PtiloDetailExtensionSlotsCard(
            artwork: art,
            booruMeta: widget.booruMetaOverride,
            onOpenPixivOrigin: widget.onOpenPixivOrigin,
            onSearchPoolTag: widget.onOpenTagSearch,
          )
        : null;

    final statsCard = PtiloDetailStatsCaptionCard(
      artwork: art,
      totalPages: totalPages,
      caption: caption,
    );

    final commentsCard = PtiloDetailCommentsBentoCard(
      comments: comments,
      onOpenAll: widget.onOpenFullComments ?? () {},
    );

    final commentsTeaser = PtiloDetailCommentsBentoCard(
      comments: comments,
      onOpenAll: widget.onOpenFullComments ?? () {},
      compactTeaser: true,
    );

    final artistMoreCard = PtiloDetailPreviewWorksCard(
      title: '${art.artistName} 的更多作品',
      items: related,
      client: c.client,
      onSelectArtwork: widget.onOpenArtwork,
    );

    final relatedCard = PtiloDetailPreviewWorksCard(
      title: '相关作品推荐',
      items: related,
      client: c.client,
      onSelectArtwork: widget.onOpenArtwork,
      showExpandControls: true,
    );

    final thumbDock = totalPages > 1
        ? PtiloDetailThumbnailDockPill(
            pageCount: totalPages,
            activePage: _activePage,
            pageUrls: pageUrls,
            artwork: art,
            client: c.client,
            onSelectPage: (i) => setState(() => _activePage = i),
          )
        : null;

    final isSidePanel =
        widget.presentationStyle == PtiloDetailPresentationStyle.sidePanel;
    final isDome =
        widget.presentationStyle == PtiloDetailPresentationStyle.domeSheet;
    final ratio = art.aspectRatio;
    final isUltrawide = ratio >= 1.85;
    final isLandscape = ratio >= 1.15 && !isUltrawide;

    // 1. 侧栏形态（46a-46d / 74）或 手机端（47a-47d / 74）
    if (isSidePanel || widget.isPhone) {
      final useCompactPhoneLandscape =
          widget.isPhone && !isSidePanel && (isLandscape || isUltrawide);
      return Column(
        children: [
          if (isSidePanel)
            PtiloDetailPaneHeaderBar(
              title: '作品详情',
              presentationStyle: widget.presentationStyle,
              sidebarSide: widget.sidebarSide,
              sidebarPinned: widget.sidebarPinned,
              onChangeStyle: widget.onChangeStyle,
              onTogglePinned: widget.onTogglePinned,
              onSwitchSpherical: widget.onSwitchSpherical,
            ),
          Expanded(
            child: LayoutBuilder(
              builder: (context, box) {
                final canvasH = isUltrawide
                    ? (widget.isPhone
                          ? (box.maxHeight * 0.24).clamp(150.0, 210.0)
                          : (box.maxHeight * 0.34).clamp(160.0, 260.0))
                    : isLandscape
                    ? (widget.isPhone
                          ? (box.maxHeight * 0.30).clamp(200.0, 260.0)
                          : (box.maxHeight * 0.44).clamp(210.0, 340.0))
                    : (box.maxHeight * 0.56).clamp(320.0, 500.0);
                final canvasBox = SizedBox(
                  height: canvasH,
                  child: widget.isPhone && !isSidePanel
                      ? Stack(
                          children: [
                            Positioned.fill(child: buildCanvas()),
                            Positioned(
                              top: 10,
                              right: 10,
                              child: Material(
                                color: Colors.black.withValues(alpha: 0.44),
                                shape: const CircleBorder(),
                                clipBehavior: Clip.antiAlias,
                                child: InkWell(
                                  onTap: widget.onClose,
                                  child: const SizedBox(
                                    width: 32,
                                    height: 32,
                                    child: Icon(
                                      Icons.close_rounded,
                                      size: 17,
                                      color: Colors.white,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ],
                        )
                      : buildCanvas(),
                );
                return SingleChildScrollView(
                  padding: EdgeInsets.fromLTRB(
                    isSidePanel ? 12 : 14,
                    isSidePanel ? 4 : 12,
                    isSidePanel ? 12 : 14,
                    20,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      canvasBox,
                      const SizedBox(height: 10),
                      PtiloDetailQuickStripRow(
                        onOpenArtist: widget.onOpenArtist,
                        onOpenReader: () => widget.onOpenReader(_activePage),
                        onMore: widget.onSwitchSpherical,
                        moreMenuBuilder: widget.moreMenuBuilder,
                        onSelectMoreAction: widget.onSelectMoreAction,
                      ),
                      if (thumbDock != null) ...[
                        const SizedBox(height: 10),
                        Center(child: thumbDock),
                      ],
                      const SizedBox(height: 10),
                      if (useCompactPhoneLandscape)
                        PtiloDetailIdentityActionCard(
                          artwork: art,
                          controller: c,
                          isBookmarked: isBookmarked,
                          isKept: isKept,
                          isFollowed: isFollowed,
                          onOpenArtist: widget.onOpenArtist,
                          onToggleFollow: () =>
                              c.toggleFollowArtist(art.artistId),
                          onDownload: () => c.enqueueDownload(art),
                          onToggleBookmark: () => c.toggleBookmark(art),
                          onToggleKeep: () => c.toggleKeep(art),
                          onOpenReader: () => widget.onOpenReader(_activePage),
                          inlineAuthor: true,
                        )
                      else
                        identityCard,
                      const SizedBox(height: 8),
                      tagsCard,
                      if (extensionSlotsCard != null) ...[
                        const SizedBox(height: 8),
                        extensionSlotsCard,
                      ],
                      const SizedBox(height: 8),
                      if (useCompactPhoneLandscape) ...[
                        commentsTeaser,
                        const SizedBox(height: 8),
                        PtiloDetailPreviewWorksCard(
                          title: '${art.artistName} 的更多作品',
                          items: related,
                          client: c.client,
                          onSelectArtwork: widget.onOpenArtwork,
                          horizontalStrip: true,
                        ),
                      ] else ...[
                        statsCard,
                        const SizedBox(height: 8),
                        commentsCard,
                      ],
                      const SizedBox(height: 8),
                      relatedCard,
                    ],
                  ),
                );
              },
            ),
          ),
        ],
      );
    }

    // 2. 桌面超宽图（47c）：上全宽画布 + 中快捷条与缩略图胶囊 + 下双列 Bento
    if (isUltrawide) {
      return Column(
        children: [
          if (isDome)
            PtiloDetailPaneHeaderBar(
              title: '作品详情',
              presentationStyle: widget.presentationStyle,
              sidebarSide: widget.sidebarSide,
              sidebarPinned: widget.sidebarPinned,
              onChangeStyle: widget.onChangeStyle,
              onSwitchSpherical: widget.onSwitchSpherical,
              onClose: widget.onClose,
            ),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Expanded(
                    flex: 55,
                    child: Stack(
                      children: [
                        Positioned.fill(child: buildCanvas()),
                        if (!isDome)
                          Positioned(
                            top: 8,
                            right: 8,
                            child: PtiloDetailStyleSwitcher(
                              presentationStyle: widget.presentationStyle,
                              sidebarSide: widget.sidebarSide,
                              onChangeStyle: widget.onChangeStyle,
                            ),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 10),
                  PtiloDetailQuickStripRow(
                    onOpenArtist: widget.onOpenArtist,
                    onOpenReader: () => widget.onOpenReader(_activePage),
                    onMore: widget.onSwitchSpherical,
                    moreMenuBuilder: widget.moreMenuBuilder,
                    onSelectMoreAction: widget.onSelectMoreAction,
                  ),
                  if (thumbDock != null) ...[
                    const SizedBox(height: 8),
                    Center(child: thumbDock),
                  ],
                  const SizedBox(height: 10),
                  Expanded(
                    flex: 40,
                    child: SingleChildScrollView(
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                PtiloDetailIdentityActionCard(
                                  artwork: art,
                                  controller: c,
                                  isBookmarked: isBookmarked,
                                  isKept: isKept,
                                  isFollowed: isFollowed,
                                  onOpenArtist: widget.onOpenArtist,
                                  onToggleFollow: () =>
                                      c.toggleFollowArtist(art.artistId),
                                  onDownload: () => c.enqueueDownload(art),
                                  onToggleBookmark: () => c.toggleBookmark(art),
                                  onToggleKeep: () => c.toggleKeep(art),
                                  onOpenReader: () =>
                                      widget.onOpenReader(_activePage),
                                  inlineAuthor: true,
                                ),
                                const SizedBox(height: 8),
                                statsCard,
                              ],
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                tagsCard,
                                if (extensionSlotsCard != null) ...[
                                  const SizedBox(height: 8),
                                  extensionSlotsCard,
                                ],
                                const SizedBox(height: 8),
                                commentsTeaser,
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      );
    }

    // 3. 桌面横图（47b）：左 64% 画布 + 右 36% 单列 Bento
    if (isLandscape) {
      return Column(
        children: [
          if (isDome)
            PtiloDetailPaneHeaderBar(
              title: '作品详情',
              presentationStyle: widget.presentationStyle,
              sidebarSide: widget.sidebarSide,
              sidebarPinned: widget.sidebarPinned,
              onChangeStyle: widget.onChangeStyle,
              onSwitchSpherical: widget.onSwitchSpherical,
              onClose: widget.onClose,
            ),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Row(
                children: [
                  Expanded(
                    flex: 64,
                    child: buildCanvas(showNextPeek: totalPages > 1),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    flex: 36,
                    child: SingleChildScrollView(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          if (!isDome) ...[
                            _FloatingTopMiniHeader(
                              presentationStyle: widget.presentationStyle,
                              sidebarSide: widget.sidebarSide,
                              onChangeStyle: widget.onChangeStyle,
                              onClose: widget.onClose,
                            ),
                            const SizedBox(height: 10),
                          ],
                          PtiloDetailIdentityActionCard(
                            artwork: art,
                            controller: c,
                            isBookmarked: isBookmarked,
                            isKept: isKept,
                            isFollowed: isFollowed,
                            onOpenArtist: widget.onOpenArtist,
                            onToggleFollow: () =>
                                c.toggleFollowArtist(art.artistId),
                            onDownload: () => c.enqueueDownload(art),
                            onToggleBookmark: () => c.toggleBookmark(art),
                            onToggleKeep: () => c.toggleKeep(art),
                            onOpenReader: () =>
                                widget.onOpenReader(_activePage),
                            inlineAuthor: true,
                          ),
                          const SizedBox(height: 8),
                          tagsCard,
                          if (extensionSlotsCard != null) ...[
                            const SizedBox(height: 8),
                            extensionSlotsCard,
                          ],
                          const SizedBox(height: 8),
                          commentsTeaser,
                          const SizedBox(height: 8),
                          PtiloDetailPreviewWorksCard(
                            title: '${art.artistName} 的更多作品',
                            items: related,
                            client: c.client,
                            onSelectArtwork: widget.onOpenArtwork,
                            horizontalStrip: true,
                          ),
                          const SizedBox(height: 8),
                          relatedCard,
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      );
    }

    // 4. 桌面竖图（47a 悬浮居中 / 47d 圆顶展开）：左 48% 竖图画布 + 右 52% 双子列翼式 Bento
    return Column(
      children: [
        if (isDome)
          PtiloDetailPaneHeaderBar(
            title: '作品详情',
            presentationStyle: widget.presentationStyle,
            sidebarSide: widget.sidebarSide,
            sidebarPinned: widget.sidebarPinned,
            onChangeStyle: widget.onChangeStyle,
            onSwitchSpherical: widget.onSwitchSpherical,
            onClose: widget.onClose,
          ),
        Expanded(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(
              children: [
                Expanded(flex: 48, child: buildCanvas()),
                const SizedBox(width: 14),
                Expanded(
                  flex: 52,
                  child: SingleChildScrollView(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        if (!isDome) ...[
                          _FloatingTopMiniHeader(
                            presentationStyle: widget.presentationStyle,
                            sidebarSide: widget.sidebarSide,
                            onChangeStyle: widget.onChangeStyle,
                            onClose: widget.onClose,
                          ),
                          const SizedBox(height: 10),
                        ],
                        if (thumbDock != null) ...[
                          PtiloDetailBentoSurface(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 8,
                            ),
                            child: Align(
                              alignment: Alignment.centerLeft,
                              child: thumbDock,
                            ),
                          ),
                          const SizedBox(height: 10),
                        ],
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  identityCard,
                                  const SizedBox(height: 8),
                                  tagsCard,
                                  if (extensionSlotsCard != null) ...[
                                    const SizedBox(height: 8),
                                    extensionSlotsCard,
                                  ],
                                  const SizedBox(height: 8),
                                  statsCard,
                                  const SizedBox(height: 8),
                                  artistMoreCard,
                                ],
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  commentsCard,
                                  const SizedBox(height: 8),
                                  relatedCard,
                                ],
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _FloatingTopMiniHeader extends StatelessWidget {
  const _FloatingTopMiniHeader({
    required this.presentationStyle,
    required this.sidebarSide,
    required this.onChangeStyle,
    required this.onClose,
  });

  final PtiloDetailPresentationStyle presentationStyle;
  final PtiloDetailSidebarSide sidebarSide;
  final void Function(PtiloDetailPresentationStyle, PtiloDetailSidebarSide)
  onChangeStyle;
  final VoidCallback onClose;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Row(
      children: [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          decoration: BoxDecoration(
            color: scheme.surfaceContainerHigh,
            borderRadius: BorderRadius.circular(999),
          ),
          child: Text(
            '作品详情',
            style: Theme.of(
              context,
            ).textTheme.labelMedium?.copyWith(fontWeight: FontWeight.w700),
          ),
        ),
        const Spacer(),
        PtiloDetailStyleSwitcher(
          presentationStyle: presentationStyle,
          sidebarSide: sidebarSide,
          onChangeStyle: onChangeStyle,
        ),
        const SizedBox(width: 6),
        IconButton.filledTonal(
          visualDensity: VisualDensity.compact,
          constraints: const BoxConstraints.tightFor(width: 34, height: 34),
          onPressed: onClose,
          icon: const Icon(Icons.arrow_forward_rounded, size: 17),
        ),
      ],
    );
  }
}
