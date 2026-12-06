import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:ptilo_jvm/ptilo_jvm.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'ptilo_async_image.dart';
import 'ptilo_detail_bento_cards.dart';
import 'ptilo_detail_presentation.dart';
import 'ptilo_detail_spatial_engine.dart';
import 'ptilo_workspace_controller.dart';

/// 1:1 复刻 CMP `IllustInspectorPane` + `SpatialAdaptiveInspector` 全形态拓扑与四向手势。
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
    this.onSearchTagFromMenu,
    this.initialPage = 0,
    this.onSwitchSpherical,
    this.onOpenFullComments,
    this.moreMenuBuilder,
    this.moreMenuItemsBuilder,
    this.onSelectMoreAction,
    this.commentsOverride,
    this.relatedOverride,
    this.captionOverride,
    this.booruMetaOverride,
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
  final ValueChanged<String>? onSearchTagFromMenu;
  final void Function(int page) onOpenReader;
  final int initialPage;
  final VoidCallback? onSwitchSpherical;
  final VoidCallback? onOpenFullComments;
  final PopupMenuItemBuilder<String>? moreMenuBuilder;
  final List<VenireMoreMenuItem> Function(BuildContext context)?
  moreMenuItemsBuilder;
  final ValueChanged<String>? onSelectMoreAction;
  final List<PtiloIllustComment>? commentsOverride;
  final List<PtiloArtworkItem>? relatedOverride;
  final String? captionOverride;
  final PtiloBooruExtensionMeta? booruMetaOverride;

  @override
  State<PtiloIllustInspectorPane> createState() =>
      _PtiloIllustInspectorPaneState();
}

class _PtiloIllustInspectorPaneState extends State<PtiloIllustInspectorPane> {
  late int _activePage;
  late PageController _pageController;

  double _expandX = 0.0;
  double _expandY = 0.0;
  double _flipProgress = 0.0;
  double _viewerSwipeProgress = 0.0;
  double _dragStartExpandX = 0.0;
  double _dragStartExpandY = 0.0;
  double _dragStartFlip = 0.0;
  double _canvasAccumDx = 0.0;
  double _canvasAccumDy = 0.0;
  bool _canvasVerticalLocked = false;

  @override
  void initState() {
    super.initState();
    _activePage = widget.initialPage;
    _pageController = PageController(initialPage: widget.initialPage);
  }

  @override
  void didUpdateWidget(covariant PtiloIllustInspectorPane oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.artwork.id != widget.artwork.id) {
      _activePage = widget.initialPage;
      _expandX = 0.0;
      _expandY = 0.0;
      _flipProgress = 0.0;
      _viewerSwipeProgress = 0.0;
      _pageController.dispose();
      _pageController = PageController(initialPage: widget.initialPage);
    }
  }

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  void _selectPage(int index) {
    if (index == _activePage) return;
    setState(() => _activePage = index);
    if (_pageController.hasClients) {
      _pageController.animateToPage(
        index,
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeOutCubic,
      );
    }
  }

  void _collapseAllAxes() {
    setState(() {
      _expandX = 0.0;
      _expandY = 0.0;
      _flipProgress = 0.0;
      _viewerSwipeProgress = 0.0;
    });
  }

  bool get _hasAnyExpandedAxis =>
      _expandX > 0.12 || _expandY > 0.12 || _flipProgress > 0.12;

  void _handleCanvasVerticalDragUpdate(double dy, double span) {
    final lock = PtiloSpatialAdaptiveEngine.resolveDirectionLock(
      startRegion: PtiloResidualRegion.imageCore,
      dx: 0,
      dy: dy,
      expandX: _expandX,
      expandY: _expandY,
      flipProgress: _flipProgress,
      startedAboveBottomPanel: true,
      slop: 1.0,
    );
    setState(() {
      if (lock == PtiloSpatialAxisLock.flipFold) {
        _flipProgress = (_flipProgress + dy / span).clamp(0.0, 1.0);
      } else if (lock == PtiloSpatialAxisLock.verticalY) {
        _expandY = (_expandY - dy / span).clamp(0.0, 1.0);
      }
    });
  }

  void _captureDragStarts() {
    _dragStartExpandX = _expandX;
    _dragStartExpandY = _expandY;
    _dragStartFlip = _flipProgress;
  }

  void _handleCanvasVerticalDragEnd(double primaryVelocity) {
    final velRatio = primaryVelocity / 900.0;
    setState(() {
      if (_flipProgress > 0.01) {
        _flipProgress = PtiloSpatialAdaptiveEngine.snapFlipProgress(
          progress: _flipProgress,
          velocityRatio: velRatio,
          wasFlipped: _dragStartFlip > 0.5,
        );
      } else if (_expandY > 0.01) {
        _expandY = PtiloSpatialAdaptiveEngine.snapAxisProgress(
          progress: _expandY,
          velocityRatio: -velRatio,
          isCompactScreen: widget.isPhone ||
              widget.presentationStyle == PtiloDetailPresentationStyle.sidePanel,
          wasExpanded: _dragStartExpandY > 0.5,
        );
      }
    });
  }

  void _handleQuickStripVerticalDragUpdate(double dy, double span) {
    setState(() {
      if (_flipProgress > 0.12 && dy > 0) {
        _flipProgress = (_flipProgress - dy / span).clamp(0.0, 1.0);
      } else {
        _expandY = (_expandY - dy / span).clamp(0.0, 1.0);
      }
    });
  }

  void _handleQuickStripVerticalDragEnd(double primaryVelocity) {
    final velRatio = -primaryVelocity / 900.0;
    setState(() {
      if (_flipProgress > 0.01) {
        _flipProgress = PtiloSpatialAdaptiveEngine.snapFlipProgress(
          progress: _flipProgress,
          velocityRatio: -velRatio,
          wasFlipped: _dragStartFlip > 0.5,
        );
      } else {
        _expandY = PtiloSpatialAdaptiveEngine.snapAxisProgress(
          progress: _expandY,
          velocityRatio: velRatio,
          isCompactScreen: widget.isPhone ||
              widget.presentationStyle == PtiloDetailPresentationStyle.sidePanel,
          wasExpanded: _dragStartExpandY > 0.5,
        );
      }
    });
  }

  void _handleQuickStripHorizontalDragUpdate(double dx, double span) {
    setState(() {
      if (_expandX < 0.04 && (dx < 0 || _viewerSwipeProgress > 0)) {
        _viewerSwipeProgress = (_viewerSwipeProgress - dx / 135.0).clamp(
          0.0,
          1.0,
        );
      } else {
        _expandX = (_expandX + dx / span).clamp(0.0, 1.0);
      }
    });
  }

  void _handleQuickStripHorizontalDragEnd(double primaryVelocity) {
    final velRatio = primaryVelocity / 900.0;
    if (_viewerSwipeProgress > 0.01) {
      final shouldOpen = PtiloSpatialAdaptiveEngine.shouldTriggerOpenViewer(
        _viewerSwipeProgress,
        velocityRatio: -velRatio,
      );
      setState(() => _viewerSwipeProgress = 0.0);
      if (shouldOpen) {
        widget.onOpenReader(_activePage);
      }
      return;
    }
    setState(() {
      _expandX = PtiloSpatialAdaptiveEngine.snapAxisProgress(
        progress: _expandX,
        velocityRatio: velRatio,
        isCompactScreen: widget.isPhone ||
            widget.presentationStyle == PtiloDetailPresentationStyle.sidePanel,
        wasExpanded: _dragStartExpandX > 0.5,
      );
    });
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

    final tiltDeg = PtiloSpatialAdaptiveEngine.flipTiltDegrees(_flipProgress);

    Widget buildCanvas({bool showNextPeek = true}) {
      Widget pageTile(int idx) {
        final url = idx < pageUrls.length ? pageUrls[idx] : art.previewUrl;
        return GestureDetector(
          onTap: () => widget.onOpenReader(idx),
          child: url.isNotEmpty
              ? PtiloAsyncImage(
                  url: url,
                  client: c.client,
                  fit: BoxFit.contain,
                  fallbackTopColor: scheme.surfaceContainerHigh,
                  fallbackBottomColor: scheme.surfaceContainer,
                )
              : Container(
                  color: scheme.surfaceContainerHigh.withValues(alpha: 0.65),
                ),
        );
      }

      final mainStage = Material(
        color: scheme.surfaceContainerHigh.withValues(alpha: 0.72),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(24),
          side: BorderSide(color: scheme.outlineVariant.withValues(alpha: 0.18)),
        ),
        clipBehavior: Clip.antiAlias,
        child: totalPages > 1
            ? PageView.builder(
                key: const ValueKey('ptilo_detail_media_pager'),
                controller: _pageController,
                itemCount: totalPages,
                onPageChanged: (idx) {
                  if (idx != _activePage && mounted) {
                    setState(() => _activePage = idx);
                  }
                },
                itemBuilder: (context, idx) => pageTile(idx),
              )
            : pageTile(0),
      );

      final transformedStage = tiltDeg > 0.05
          ? Transform(
              alignment: Alignment.topCenter,
              transform: Matrix4.identity()
                ..setEntry(3, 2, 0.0015)
                ..rotateX(tiltDeg * math.pi / 180.0),
              child: mainStage,
            )
          : mainStage;

      return Listener(
        key: const ValueKey('ptilo_detail_canvas_gesture_zone'),
        behavior: HitTestBehavior.translucent,
        onPointerDown: (_) {
          _captureDragStarts();
          _canvasAccumDx = 0.0;
          _canvasAccumDy = 0.0;
          _canvasVerticalLocked = false;
        },
        onPointerMove: (e) {
          _canvasAccumDx += e.delta.dx;
          _canvasAccumDy += e.delta.dy;
          if (!_canvasVerticalLocked &&
              (_canvasAccumDx.abs() >= 9.0 || _canvasAccumDy.abs() >= 9.0)) {
            if (_canvasAccumDy.abs() > _canvasAccumDx.abs() * 1.15) {
              _canvasVerticalLocked = true;
            }
          }
          if (_canvasVerticalLocked) {
            _handleCanvasVerticalDragUpdate(e.delta.dy, 180.0);
          }
        },
        onPointerUp: (_) {
          if (_canvasVerticalLocked) {
            _handleCanvasVerticalDragEnd(0.0);
            _canvasVerticalLocked = false;
          }
        },
        child: Row(
          children: [
            Expanded(child: transformedStage),
            if (showNextPeek && totalPages > 1) ...[
              const SizedBox(width: 8),
              GestureDetector(
                onTap: () => _selectPage((_activePage + 1) % totalPages),
                child: Container(
                  width: 22,
                  decoration: BoxDecoration(
                    color: scheme.surfaceContainerHigh.withValues(alpha: 0.56),
                    borderRadius: BorderRadius.circular(18),
                  ),
                ),
              ),
            ],
          ],
        ),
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
      favoriteTags: c.favoriteTags,
      mutedTags: c.mutedTags.toSet(),
      onToggleFavoriteTag: c.toggleFavoriteTag,
      onToggleMuteTag: (tag) => c.mutedTags.contains(tag)
          ? c.removeMuteTag(tag)
          : c.addMuteTag(tag),
      onSearchTagFromMenu: widget.onSearchTagFromMenu ?? widget.onOpenTagSearch,
      client: c.client,
    );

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
            onSelectPage: _selectPage,
          )
        : null;

    Widget buildGestureQuickStrip() => GestureDetector(
      key: const ValueKey('ptilo_detail_quick_strip_gesture'),
      behavior: HitTestBehavior.opaque,
      onVerticalDragStart: (_) => _captureDragStarts(),
      onVerticalDragUpdate: (d) =>
          _handleQuickStripVerticalDragUpdate(d.delta.dy, 210.0),
      onVerticalDragEnd: (d) =>
          _handleQuickStripVerticalDragEnd(d.primaryVelocity ?? 0.0),
      onHorizontalDragStart: (_) => _captureDragStarts(),
      onHorizontalDragUpdate: (d) =>
          _handleQuickStripHorizontalDragUpdate(d.delta.dx, 170.0),
      onHorizontalDragEnd: (d) =>
          _handleQuickStripHorizontalDragEnd(d.primaryVelocity ?? 0.0),
      child: PtiloDetailQuickStripRow(
        onOpenArtist: () => setState(() => _expandX = _expandX > 0.5 ? 0.0 : 1.0),
        onOpenReader: () => widget.onOpenReader(_activePage),
        onMore: widget.onSwitchSpherical,
        moreMenuBuilder: widget.moreMenuBuilder,
        moreMenuItemsBuilder: widget.moreMenuItemsBuilder,
        onSelectMoreAction: widget.onSelectMoreAction,
      ),
    );

    Widget wrapSpatialOverlays(Widget content) {
      if (!_hasAnyExpandedAxis && _viewerSwipeProgress <= 0.02) return content;
      return Stack(
        fit: StackFit.expand,
        children: [
          content,
          // X 轴右滑展开的「作者·推荐」侧栏抽屉
          if (_expandX > 0.04)
            Positioned.fill(
              child: GestureDetector(
                onHorizontalDragUpdate: (d) =>
                    _handleQuickStripHorizontalDragUpdate(d.delta.dx, 170.0),
                onHorizontalDragEnd: (d) =>
                    _handleQuickStripHorizontalDragEnd(d.primaryVelocity ?? 0.0),
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: FractionallySizedBox(
                    widthFactor: (0.86 * _expandX).clamp(0.18, 0.92),
                    child: Material(
                      key: const ValueKey('ptilo_detail_x_axis_artist_drawer'),
                      color: scheme.surfaceContainerLow,
                      elevation: 6,
                      shape: const RoundedRectangleBorder(
                        borderRadius: BorderRadius.horizontal(
                          right: Radius.circular(24),
                        ),
                      ),
                      clipBehavior: Clip.antiAlias,
                      child: SingleChildScrollView(
                        padding: const EdgeInsets.fromLTRB(12, 14, 12, 64),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Row(
                              children: [
                                Icon(
                                  Icons.person_rounded,
                                  size: 16,
                                  color: scheme.primary,
                                ),
                                const SizedBox(width: 6),
                                Expanded(
                                  child: Text(
                                    '作者·推荐',
                                    style: Theme.of(context)
                                        .textTheme
                                        .titleSmall
                                        ?.copyWith(fontWeight: FontWeight.w800),
                                  ),
                                ),
                                TextButton(
                                  onPressed: widget.onOpenArtist,
                                  child: const Text('画师主页'),
                                ),
                              ],
                            ),
                            const SizedBox(height: 8),
                            artistMoreCard,
                            const SizedBox(height: 8),
                            relatedCard,
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          // 左滑进入全屏阅读器进度提示胶囊
          if (_viewerSwipeProgress > 0.04)
            Positioned(
              right: 14,
              bottom: 68,
              child: Material(
                key: const ValueKey('ptilo_detail_open_viewer_pill'),
                color: _viewerSwipeProgress >= 0.42
                    ? scheme.primaryContainer
                    : scheme.surfaceContainerHighest,
                shape: const StadiumBorder(),
                elevation: 4,
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 7,
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        Icons.menu_book_rounded,
                        size: 15,
                        color: _viewerSwipeProgress >= 0.42
                            ? scheme.onPrimaryContainer
                            : scheme.onSurface,
                      ),
                      const SizedBox(width: 6),
                      Text(
                        _viewerSwipeProgress >= 0.42
                            ? '松手进入全屏阅读器'
                            : '继续左滑进入阅读器',
                        style: Theme.of(context).textTheme.labelSmall?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          // 任意轴展开时统一底部居中唯一一颗 Expressive 浮动收起胶囊
          if (_hasAnyExpandedAxis)
            Positioned(
              left: 0,
              right: 0,
              bottom: 14,
              child: Center(
                child: Material(
                  key: const ValueKey('ptilo_detail_unified_collapse_pill'),
                  color: scheme.primaryContainer,
                  shape: const StadiumBorder(),
                  elevation: 4,
                  clipBehavior: Clip.antiAlias,
                  child: InkWell(
                    onTap: _collapseAllAxes,
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 16,
                        vertical: 8,
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            Icons.keyboard_arrow_down_rounded,
                            size: 16,
                            color: scheme.onPrimaryContainer,
                          ),
                          const SizedBox(width: 4),
                          Text(
                            _flipProgress > 0.12 ? '展开主图' : '收起',
                            style: Theme.of(context).textTheme.labelMedium
                                ?.copyWith(
                                  color: scheme.onPrimaryContainer,
                                  fontWeight: FontWeight.w700,
                                ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
        ],
      );
    }

    final isSidePanel =
        widget.presentationStyle == PtiloDetailPresentationStyle.sidePanel;
    final isDome =
        widget.presentationStyle == PtiloDetailPresentationStyle.domeSheet;
    final ratio = art.aspectRatio;
    final isUltrawide = ratio >= 1.85;
    final isLandscape = ratio >= 1.15 && !isUltrawide;
    final verticalCollapse = math.max(_expandY, _flipProgress);

    // 1. 侧栏形态（46a-46d）或 手机端（47a-47d）
    if (isSidePanel || widget.isPhone) {
      return wrapSpatialOverlays(
        Column(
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
                  final baseCanvasH = isUltrawide
                      ? (box.maxHeight * 0.34).clamp(160.0, 260.0)
                      : isLandscape
                      ? (box.maxHeight * 0.44).clamp(210.0, 340.0)
                      : (box.maxHeight * 0.62).clamp(320.0, 540.0);
                  final canvasH =
                      baseCanvasH + (66.0 - baseCanvasH) * verticalCollapse;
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
                        AnimatedContainer(
                          duration: const Duration(milliseconds: 180),
                          curve: Curves.easeOutCubic,
                          height: canvasH,
                          child: buildCanvas(),
                        ),
                        const SizedBox(height: 10),
                        buildGestureQuickStrip(),
                        if (thumbDock != null) ...[
                          const SizedBox(height: 10),
                          Center(child: thumbDock),
                        ],
                        const SizedBox(height: 10),
                        identityCard,
                        const SizedBox(height: 8),
                        tagsCard,
                        const SizedBox(height: 8),
                        statsCard,
                        if (widget.booruMetaOverride != null) ...[
                          const SizedBox(height: 8),
                          PtiloDetailExtensionSlotsCard(
                            artwork: art,
                            booruMeta: widget.booruMetaOverride!,
                            onOpenPixivOrigin: (_) =>
                                widget.onOpenReader(_activePage),
                            onSearchPoolTag: widget.onOpenTagSearch,
                          ),
                        ],
                        const SizedBox(height: 8),
                        commentsCard,
                        const SizedBox(height: 8),
                        relatedCard,
                      ],
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      );
    }

    // 2. 桌面超宽图（47c）：上全宽画布 + 中快捷条与缩略图胶囊 + 下双列 Bento
    if (isUltrawide) {
      final topFlex = (55 - (38 * verticalCollapse).round()).clamp(15, 55);
      final bottomFlex = (40 + (38 * verticalCollapse).round()).clamp(40, 80);
      return wrapSpatialOverlays(
        Column(
          children: [
            if (isDome)
              PtiloDetailPaneHeaderBar(
                title: '作品详情',
                presentationStyle: widget.presentationStyle,
                sidebarSide: widget.sidebarSide,
                sidebarPinned: widget.sidebarPinned,
                onChangeStyle: widget.onChangeStyle,
                onSwitchSpherical: widget.onSwitchSpherical,
              ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(
                      flex: topFlex,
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
                    buildGestureQuickStrip(),
                    if (thumbDock != null) ...[
                      const SizedBox(height: 8),
                      Center(child: thumbDock),
                    ],
                    const SizedBox(height: 10),
                    Expanded(
                      flex: bottomFlex,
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
                                    onToggleBookmark: () =>
                                        c.toggleBookmark(art),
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
        ),
      );
    }

    // 3. 桌面横图（47b）：左 64% 画布 + 右 36% 单列 Bento
    if (isLandscape) {
      return wrapSpatialOverlays(
        Column(
          children: [
            if (isDome)
              PtiloDetailPaneHeaderBar(
                title: '作品详情',
                presentationStyle: widget.presentationStyle,
                sidebarSide: widget.sidebarSide,
                sidebarPinned: widget.sidebarPinned,
                onChangeStyle: widget.onChangeStyle,
                onSwitchSpherical: widget.onSwitchSpherical,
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
                              PtiloDetailFloatingTopMiniHeader(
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
        ),
      );
    }

    // 4. 桌面竖图（47a 悬浮居中 / 47d 圆顶展开）：左 48% 竖图画布 + 右 52% 双子列翼式 Bento
    return wrapSpatialOverlays(
      Column(
        children: [
          if (isDome)
            PtiloDetailPaneHeaderBar(
              title: '作品详情',
              presentationStyle: widget.presentationStyle,
              sidebarSide: widget.sidebarSide,
              sidebarPinned: widget.sidebarPinned,
              onChangeStyle: widget.onChangeStyle,
              onSwitchSpherical: widget.onSwitchSpherical,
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
                            PtiloDetailFloatingTopMiniHeader(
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
                                  crossAxisAlignment:
                                      CrossAxisAlignment.stretch,
                                  children: [
                                    identityCard,
                                    const SizedBox(height: 8),
                                    tagsCard,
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
                                  crossAxisAlignment:
                                      CrossAxisAlignment.stretch,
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
      ),
    );
  }
}


