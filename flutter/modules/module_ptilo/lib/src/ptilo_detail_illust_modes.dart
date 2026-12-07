import 'dart:math' as math;

import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:venire_bento_detail/venire_bento_detail.dart';
import 'package:venire_design_system/venire_design_system.dart';

import '../i18n/strings.g.dart';
import 'ptilo_async_image.dart';
import 'ptilo_detail_bento_cards.dart';
import 'ptilo_detail_presentation.dart';
import 'ptilo_workspace_controller.dart';

part 'ptilo_detail_illust_layout.dart';

/// CMP spatial inspector host: geometry and direction locks use the shared engine.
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
    this.onPinToBubble,
    required this.onClose,
    required this.onOpenArtwork,
    required this.onOpenArtist,
    required this.onOpenTagSearch,
    required this.onOpenReader,
    this.onSearchTagFromMenu,
    this.initialPage = 0,
    this.onPageChanged,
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
  final VoidCallback? onPinToBubble;
  final VoidCallback onClose;
  final ValueChanged<PtiloArtworkItem> onOpenArtwork;
  final VoidCallback onOpenArtist;
  final ValueChanged<String> onOpenTagSearch;
  final ValueChanged<String>? onSearchTagFromMenu;
  final void Function(int page) onOpenReader;
  final int initialPage;
  final ValueChanged<int>? onPageChanged;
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

class _PtiloIllustInspectorPaneState extends State<PtiloIllustInspectorPane>
    with SingleTickerProviderStateMixin {
  late int _activePage;
  late PageController _pageController;

  double _expandX = 0.0;
  double _expandY = 0.0;
  double _flipProgress = 0.0;
  double _viewerSwipeProgress = 0.0;
  double _dragStartExpandX = 0.0;
  double _dragStartExpandY = 0.0;
  double _dragStartFlip = 0.0;
  SpatialAxisLock _dragLock = SpatialAxisLock.none;
  double _dragDelta = 0;
  bool _dragFromCanvas = false;
  bool _compact = true;
  bool _sideFirst = false;
  bool _relatedBoost = false;
  double _viewportHeight = 820;
  double _viewportWidth = 420;
  late final AnimationController _settle;
  void Function(double)? _applySettle;

  @override
  void initState() {
    super.initState();
    _settle =
        AnimationController(
          vsync: this,
          duration: VenireMotion.defaultEffects,
        )..addListener(
          () => _applySettle?.call(
            VenireMotion.standardSpatialCurve.transform(_settle.value),
          ),
        );
    _activePage = widget.initialPage.clamp(
      0,
      math.max(0, widget.artwork.pageCount - 1),
    );
    _pageController = PageController(initialPage: _activePage);
  }

  @override
  void didUpdateWidget(covariant PtiloIllustInspectorPane oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.artwork.id != widget.artwork.id ||
        oldWidget.artwork.sourceId != widget.artwork.sourceId) {
      _settle.stop();
      _dragLock = SpatialAxisLock.none;
      _relatedBoost = false;
      _activePage = widget.initialPage.clamp(
        0,
        math.max(0, widget.artwork.pageCount - 1),
      );
      _expandX = 0.0;
      _expandY = 0.0;
      _flipProgress = 0.0;
      _viewerSwipeProgress = 0.0;
      final previous = _pageController;
      _pageController = PageController(initialPage: _activePage);
      WidgetsBinding.instance.addPostFrameCallback((_) => previous.dispose());
    }
  }

  @override
  void dispose() {
    _settle.dispose();
    _pageController.dispose();
    super.dispose();
  }

  void _selectPage(int index) {
    if (index == _activePage) return;
    setState(() => _activePage = index);
    widget.onPageChanged?.call(index);
    if (_pageController.hasClients) {
      _pageController.animateToPage(
        index,
        duration: VenireMotion.defaultEffects,
        curve: VenireMotion.standardSpatialCurve,
      );
    }
  }

  void _animateAxes({double? x, double? y, double? flip}) {
    _settle.stop();
    final fromX = _expandX, fromY = _expandY, fromFlip = _flipProgress;
    final toX = x ?? fromX, toY = y ?? fromY, toFlip = flip ?? fromFlip;
    void apply(double t) => setState(() {
      _expandX = fromX + (toX - fromX) * t;
      _expandY = fromY + (toY - fromY) * t;
      _flipProgress = fromFlip + (toFlip - fromFlip) * t;
      _viewerSwipeProgress = 0;
    });
    if (MediaQuery.disableAnimationsOf(context)) {
      apply(1);
      return;
    }
    _applySettle = apply;
    _settle.forward(from: 0);
  }

  void _collapseAllAxes() => _animateAxes(x: 0, y: 0, flip: 0);

  bool get _hasAnyExpandedAxis =>
      _expandX > 0.12 || _expandY > 0.12 || _flipProgress > 0.12;

  void _beginDrag({required bool fromCanvas}) {
    _settle.stop();
    _dragStartExpandX = _expandX;
    _dragStartExpandY = _expandY;
    _dragStartFlip = _flipProgress;
    _dragLock = SpatialAxisLock.none;
    _dragDelta = 0;
    _dragFromCanvas = fromCanvas;
  }

  double get _verticalSpan =>
      _compact ? 210 : math.max(220, _viewportHeight * 0.54);
  double get _flipSpan => math.max(150, _viewportHeight * 0.30);
  double get _horizontalSpan =>
      _compact ? 165 : math.max(180, _viewportWidth * 0.42);

  void _updateDrag(double delta, {required bool horizontal}) {
    if (delta == 0) return;
    if (_dragLock == SpatialAxisLock.none) {
      _dragLock = SpatialAdaptiveEngine.resolveDirectionLock(
        startRegion: _dragFromCanvas
            ? ResidualRegion.imageCore
            : ResidualRegion.verticalResidual,
        dx: horizontal ? delta : 0,
        dy: horizontal ? 0 : delta,
        expandX: _dragStartExpandX,
        expandY: _dragStartExpandY,
        flipProgress: _dragStartFlip,
        startedAboveBottomPanel: _dragFromCanvas,
        slop: 0,
      );
    }
    _dragDelta += delta;
    setState(() {
      switch (_dragLock) {
        case SpatialAxisLock.flipFold:
          final sign = _dragFromCanvas ? 1 : -1;
          _flipProgress = (_dragStartFlip + sign * _dragDelta / _flipSpan)
              .clamp(0.0, 1.0);
        case SpatialAxisLock.verticalY:
          _expandY = (_dragStartExpandY - _dragDelta / _verticalSpan).clamp(
            0.0,
            1.0,
          );
        case SpatialAxisLock.horizontalX:
          _expandX = (_dragStartExpandX + _dragDelta / _horizontalSpan).clamp(
            0.0,
            1.0,
          );
        case SpatialAxisLock.openViewer:
          _viewerSwipeProgress = (-_dragDelta / 135).clamp(0.0, 1.0);
        case SpatialAxisLock.none:
          break;
      }
    });
  }

  void _endDrag(double velocity) {
    final lock = _dragLock;
    _dragLock = SpatialAxisLock.none;
    final verticalVelocity = velocity / _verticalSpan;
    final horizontalVelocity = velocity / _horizontalSpan;
    switch (lock) {
      case SpatialAxisLock.flipFold:
        _animateAxes(
          flip: SpatialAdaptiveEngine.snapFlipProgress(
            progress: _flipProgress,
            velocityRatio: (_dragFromCanvas ? velocity : -velocity) / _flipSpan,
            wasFlipped: _dragStartFlip > 0.5,
          ),
        );
      case SpatialAxisLock.verticalY:
        _animateAxes(
          y: SpatialAdaptiveEngine.snapAxisProgress(
            progress: _expandY,
            velocityRatio: -verticalVelocity,
            isCompactScreen: _compact,
            wasExpanded: _dragStartExpandY > 0.5,
          ),
        );
      case SpatialAxisLock.horizontalX:
        _animateAxes(
          x: SpatialAdaptiveEngine.snapAxisProgress(
            progress: _expandX,
            velocityRatio: horizontalVelocity,
            isCompactScreen: _compact,
            wasExpanded: _dragStartExpandX > 0.5,
          ),
        );
      case SpatialAxisLock.openViewer:
        final open = SpatialAdaptiveEngine.shouldTriggerOpenViewer(
          _viewerSwipeProgress,
          velocityRatio: -horizontalVelocity,
        );
        setState(() => _viewerSwipeProgress = 0);
        if (open) widget.onOpenReader(_activePage);
      case SpatialAxisLock.none:
        break;
    }
  }

  void _cancelDrag() {
    if (_dragLock == SpatialAxisLock.none) return;
    _dragLock = SpatialAxisLock.none;
    _animateAxes(
      x: _dragStartExpandX,
      y: _dragStartExpandY,
      flip: _dragStartFlip,
    );
  }

  void _onScrollSignal(PointerSignalEvent event, {required bool fromCanvas}) {
    if (event is! PointerScrollEvent || _sideFirst) return;
    final delta = event.scrollDelta;
    if (fromCanvas && delta.dx.abs() > delta.dy.abs()) return;
    GestureBinding.instance.pointerSignalResolver.register(event, (_) {
      _settle.stop();
      setState(() {
        if (delta.dx.abs() > delta.dy.abs()) {
          _expandX = (_expandX - delta.dx / _horizontalSpan).clamp(0.0, 1.0);
        } else if (_flipProgress > 0.05 && delta.dy < 0) {
          _flipProgress = (_flipProgress + delta.dy / _verticalSpan).clamp(
            0.0,
            1.0,
          );
        } else {
          _expandY = (_expandY + delta.dy / _verticalSpan).clamp(0.0, 1.0);
        }
      });
    });
  }

  KeyEventResult _handleDetailKey(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent) return KeyEventResult.ignored;
    if (event.logicalKey == LogicalKeyboardKey.escape &&
        (_hasAnyExpandedAxis || _relatedBoost)) {
      if (_relatedBoost) setState(() => _relatedBoost = false);
      _collapseAllAxes();
      return KeyEventResult.handled;
    }
    if (!_sideFirst &&
        event.logicalKey == LogicalKeyboardKey.arrowDown &&
        _expandY < .1 &&
        _flipProgress < .5) {
      _animateAxes(flip: 1);
      return KeyEventResult.handled;
    }
    if (!_sideFirst &&
        event.logicalKey == LogicalKeyboardKey.arrowUp &&
        _flipProgress > .5) {
      _animateAxes(flip: 0);
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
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
    final totalPages = math.max(1, math.max(pageUrls.length, art.pageCount));
    final comments =
        widget.commentsOverride ??
        c.commentsCache[art.id] ??
        const <PtiloIllustComment>[];
    final related =
        widget.relatedOverride ??
        c.relatedCache[art.id] ??
        const <PtiloArtworkItem>[];
    final caption = (widget.captionOverride ?? detail?.caption ?? art.caption)
        .replaceAll(RegExp(r'<[^>]+>'), '');

    final isBookmarked = c.bookmarkedIds.contains(art.id);
    final isKept = c.keptIds.contains(art.numericId);
    final isFollowed = c.followedArtistIds.contains(art.artistId);

    final tiltDeg = SpatialAdaptiveEngine.flipTiltDegrees(_flipProgress);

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
          side: BorderSide(
            color: scheme.outlineVariant.withValues(alpha: 0.18),
          ),
        ),
        clipBehavior: Clip.antiAlias,
        child: totalPages > 1
            ? PageView.builder(
                scrollBehavior: ScrollConfiguration.of(context).copyWith(
                  dragDevices: {
                    ...ScrollConfiguration.of(context).dragDevices,
                    PointerDeviceKind.mouse,
                    PointerDeviceKind.trackpad,
                  },
                ),
                key: const ValueKey('ptilo_detail_media_pager'),
                controller: _pageController,
                itemCount: totalPages,
                onPageChanged: (idx) {
                  if (idx != _activePage && mounted) {
                    setState(() => _activePage = idx);
                    widget.onPageChanged?.call(idx);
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
        onPointerSignal: (event) => _onScrollSignal(event, fromCanvas: true),
        child: GestureDetector(
          key: const ValueKey('ptilo_detail_canvas_gesture_zone'),
          dragStartBehavior: DragStartBehavior.down,
          behavior: HitTestBehavior.opaque,
          onVerticalDragStart: _sideFirst
              ? null
              : (_) => _beginDrag(fromCanvas: true),
          onVerticalDragUpdate: _sideFirst
              ? null
              : (d) => _updateDrag(d.delta.dy, horizontal: false),
          onVerticalDragEnd: _sideFirst
              ? null
              : (d) => _endDrag(d.primaryVelocity ?? 0),
          onVerticalDragCancel: _sideFirst ? null : _cancelDrag,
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
                      color: scheme.surfaceContainerHigh.withValues(
                        alpha: 0.56,
                      ),
                      borderRadius: BorderRadius.circular(18),
                    ),
                  ),
                ),
              ],
            ],
          ),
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
      isWatchLater:
          art.numericId > 0 &&
          c.watchLaterItems.any((item) => item.workId == art.numericId),
      onToggleWatchLater: art.numericId > 0
          ? () => c.toggleWatchLater(art)
          : null,
    );

    final tagsCard = PtiloDetailTagsBentoCard(
      tags: art.tags,
      onTapTag: widget.onOpenTagSearch,
      favoriteTags: c.favoriteTags,
      mutedTags: c.mutedTags.toSet(),
      onToggleFavoriteTag: c.toggleFavoriteTag,
      onToggleMuteTag: (tag) =>
          c.mutedTags.contains(tag) ? c.removeMuteTag(tag) : c.addMuteTag(tag),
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
      client: c.client,
    );

    final commentsTeaser = PtiloDetailCommentsBentoCard(
      comments: comments,
      onOpenAll: widget.onOpenFullComments ?? () {},
      client: c.client,
      compactTeaser: true,
    );

    final artistMoreCard = PtiloDetailPreviewWorksCard(
      title: context.t.ptilo.art_artistname_artworks(ph1: art.artistName),
      horizontalStrip: true,
      items:
          (c.artistIllustsCache[art.artistId] ??
                  related
                      .where((item) => item.artistId == art.artistId)
                      .toList())
              .where((item) => item.id != art.id)
              .toList(),
      client: c.client,
      onSelectArtwork: widget.onOpenArtwork,
    );

    final relatedCard = PtiloDetailPreviewWorksCard(
      title: context.t.ptilo.detail_related,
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

    Widget buildGestureQuickStrip() => Listener(
      onPointerSignal: (event) => _onScrollSignal(event, fromCanvas: false),
      child: GestureDetector(
        key: const ValueKey('ptilo_detail_quick_strip_gesture'),
        dragStartBehavior: DragStartBehavior.down,
        behavior: HitTestBehavior.opaque,
        onVerticalDragStart: (_) => _beginDrag(fromCanvas: false),
        onVerticalDragUpdate: (d) => _updateDrag(d.delta.dy, horizontal: false),
        onVerticalDragEnd: (d) => _endDrag(d.primaryVelocity ?? 0),
        onVerticalDragCancel: () {
          if (_dragLock == SpatialAxisLock.verticalY ||
              _dragLock == SpatialAxisLock.flipFold)
            _cancelDrag();
        },
        onHorizontalDragStart: (_) => _beginDrag(fromCanvas: false),
        onHorizontalDragUpdate: (d) =>
            _updateDrag(d.delta.dx, horizontal: true),
        onHorizontalDragEnd: (d) => _endDrag(d.primaryVelocity ?? 0),
        onHorizontalDragCancel: () {
          if (_dragLock == SpatialAxisLock.horizontalX ||
              _dragLock == SpatialAxisLock.openViewer)
            _cancelDrag();
        },
        child: PtiloDetailQuickStripRow(
          onOpenArtist: () => _animateAxes(
            x: _expandX > 0.1
                ? 0
                : (_compact ? 1 : SpatialAdaptiveEngine.snapDock),
          ),
          onOpenReader: () => widget.onOpenReader(_activePage),
          onToggleExpand: () =>
              _hasAnyExpandedAxis ? _collapseAllAxes() : _animateAxes(y: 1),
          moreMenuBuilder: widget.moreMenuBuilder,
          moreMenuItemsBuilder: widget.moreMenuItemsBuilder,
          onSelectMoreAction: widget.onSelectMoreAction,
        ),
      ),
    );

    Widget wrapSpatialOverlays(Widget content) {
      return Stack(
        fit: StackFit.expand,
        children: [
          content,
          // X 轴右滑展开的「作者·推荐」侧栏抽屉
          if (_expandX > 0.04 && !_sideFirst)
            Positioned.fill(
              child: GestureDetector(
                dragStartBehavior: DragStartBehavior.down,
                onHorizontalDragStart: (_) => _beginDrag(fromCanvas: false),
                onHorizontalDragUpdate: (d) =>
                    _updateDrag(d.delta.dx, horizontal: true),
                onHorizontalDragEnd: (d) => _endDrag(d.primaryVelocity ?? 0),
                onHorizontalDragCancel: () {
                  if (_dragLock == SpatialAxisLock.horizontalX ||
                      _dragLock == SpatialAxisLock.openViewer)
                    _cancelDrag();
                },
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: FractionallySizedBox(
                    widthFactor: _compact ? .86 : .42,
                    child: FractionalTranslation(
                      translation: Offset(_expandX - 1, 0),
                      child: Material(
                        key: const ValueKey(
                          'ptilo_detail_x_axis_artist_drawer',
                        ),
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
                                      context.t.ptilo.detail_artist_related,
                                      style: Theme.of(context)
                                          .textTheme
                                          .titleSmall
                                          ?.copyWith(
                                            fontWeight: FontWeight.w800,
                                          ),
                                    ),
                                  ),
                                  TextButton(
                                    onPressed: widget.onOpenArtist,
                                    child: Text(
                                      context.t.ptilo.artist_homepage,
                                    ),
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
                            ? context.t.ptilo.detail_reader_release
                            : context.t.ptilo.detail_reader_swipe,
                        style: Theme.of(context).textTheme.labelSmall
                            ?.copyWith(fontWeight: FontWeight.w700),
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
                            _flipProgress > 0.12
                                ? context.t.ptilo.detail_restore_image
                                : context.t.ptilo.collapse,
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

    return Focus(
      autofocus: !widget.isPhone,
      onKeyEvent: _handleDetailKey,
      child: _buildDetailLayout(
        context,
        art: art,
        totalPages: totalPages,
        related: related,
        buildCanvas: buildCanvas,
        buildGestureQuickStrip: buildGestureQuickStrip,
        wrapSpatialOverlays: wrapSpatialOverlays,
        thumbDock: thumbDock,
        identityCard: identityCard,
        tagsCard: tagsCard,
        statsCard: statsCard,
        artistMoreCard: artistMoreCard,
        relatedCard: relatedCard,
        commentsCard: commentsCard,
        commentsTeaser: commentsTeaser,
      ),
    );
  }
}
