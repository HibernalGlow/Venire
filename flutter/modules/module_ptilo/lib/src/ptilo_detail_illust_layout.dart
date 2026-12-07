part of 'ptilo_detail_illust_modes.dart';

extension _PtiloIllustLayout on _PtiloIllustInspectorPaneState {
  Widget _buildDetailLayout(
    BuildContext context, {
    required PtiloArtworkItem art,
    required List<String> pageUrls,
    required int totalPages,
    required List<PtiloArtworkItem> related,
    required Widget Function({double flipTiltDeg}) buildCanvas,
    required Widget Function() buildGestureQuickStrip,
    required Widget Function() buildTopThumbnailDockBar,
    required Widget? thumbDock,
    required Widget Function({bool showCompactHeader}) buildIdentityCard,
    required Widget tagsCard,
    required Widget statsCard,
    required Widget Function({bool gridMode}) buildArtistMoreCard,
    required Widget Function({bool initialExpanded, bool preferLargerTiles})
    buildRelatedCard,
    required Widget Function({
      required bool compactTeaser,
      double maxListHeight,
    })
    buildCommentsCard,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final isSidePanel =
        widget.presentationStyle == PtiloDetailPresentationStyle.sidePanel;
    final isDome =
        widget.presentationStyle == PtiloDetailPresentationStyle.domeSheet;

    Widget controls() => PtiloDetailFloatingTopMiniHeader(
      presentationStyle: widget.presentationStyle,
      sidebarSide: widget.sidebarSide,
      onChangeStyle: widget.onChangeStyle,
      onPinToBubble: widget.onPinToBubble,
      onClose: widget.onClose,
    );

    Widget cards(
      List<Widget> children, {
      bool boost = false,
      bool bottom = false,
    }) => NotificationListener<ScrollNotification>(
      onNotification: (notification) {
        if (notification.depth != 0 ||
            notification.metrics.axis != Axis.vertical) {
          return false;
        }
        final pixels = notification.metrics.pixels;
        if (boost && related.isNotEmpty) {
          final next = SpatialAdaptiveEngine.resolveScrollBorrowTarget(
            scrollPx: pixels,
            currentlyBoosted: _relatedBoost,
          );
          _setRelatedBoost(next);
        }
        if (bottom &&
            pixels >= 56 &&
            _expandY < SpatialAdaptiveEngine.snapDock &&
            _flipProgress < 0.5 &&
            !_settle.isAnimating) {
          _animateAxes(y: _compact ? 1 : SpatialAdaptiveEngine.snapDock);
        }
        return false;
      },
      child: SingleChildScrollView(
        padding: EdgeInsets.fromLTRB(10, 8, 10, bottom ? 64 : 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            for (var i = 0; i < children.length; i++) ...[
              if (i != 0) const SizedBox(height: 10),
              children[i],
            ],
          ],
        ),
      ),
    );

    final extension = widget.booruMetaOverride == null
        ? null
        : PtiloDetailExtensionSlotsCard(
            artwork: art,
            booruMeta: widget.booruMetaOverride!,
            onOpenPixivOrigin: (_) => widget.onOpenReader(_activePage),
            onSearchPoolTag: widget.onOpenTagSearch,
          );

    return Column(
      children: [
        if (isSidePanel || isDome)
          PtiloDetailPaneHeaderBar(
            title: context.t.ptilo.detail_title,
            presentationStyle: widget.presentationStyle,
            sidebarSide: widget.sidebarSide,
            sidebarPinned: widget.sidebarPinned,
            onChangeStyle: widget.onChangeStyle,
            onTogglePinned: isSidePanel ? widget.onTogglePinned : null,
            onPinToBubble: widget.onPinToBubble,
            onClose: widget.onClose,
          ),
        Expanded(
          child: LayoutBuilder(
            builder: (context, box) {
              _viewportWidth = box.maxWidth;
              _viewportHeight = box.maxHeight;
              _compact = widget.isPhone || box.maxWidth < 640;
              final geometry = SpatialAdaptiveEngine.computeLayout(
                canvasWidth: box.maxWidth,
                canvasHeight: box.maxHeight,
                imageAspectRatio: art.aspectRatio,
                expandX: _expandX,
                expandY: _expandY,
                flipProgress: _flipProgress,
                isCompactScreen: _compact,
                isMultiPage: totalPages > 1,
                thumbnailBarHeight: totalPages > 1 ? 66.0 : 60.0,
                relatedFocusBoost: _relatedFocusBoostValue,
              );
              _sideFirst = geometry.isSideFirstLayout;

              final Widget stageContent;
              if (_sideFirst) {
                stageContent = _buildSideFirstLayout(
                  context,
                  box: box,
                  geometry: geometry,
                  controls: controls,
                  cards: cards,
                  thumbDock: thumbDock,
                  extension: extension,
                  buildCanvas: buildCanvas,
                  buildIdentityCard: buildIdentityCard,
                  tagsCard: tagsCard,
                  statsCard: statsCard,
                  buildArtistMoreCard: buildArtistMoreCard,
                  buildRelatedCard: buildRelatedCard,
                  buildCommentsCard: buildCommentsCard,
                );
              } else {
                stageContent = _buildStackedSpatialLayout(
                  context,
                  box: box,
                  geometry: geometry,
                  isSidePanel: isSidePanel,
                  isDome: isDome,
                  totalPages: totalPages,
                  cards: cards,
                  thumbDock: thumbDock,
                  extension: extension,
                  buildCanvas: buildCanvas,
                  buildGestureQuickStrip: buildGestureQuickStrip,
                  buildTopThumbnailDockBar: buildTopThumbnailDockBar,
                  buildIdentityCard: buildIdentityCard,
                  tagsCard: tagsCard,
                  statsCard: statsCard,
                  buildArtistMoreCard: buildArtistMoreCard,
                  buildRelatedCard: buildRelatedCard,
                  buildCommentsCard: buildCommentsCard,
                );
              }

              return Stack(
                fit: StackFit.expand,
                children: [
                  stageContent,
                  // 左滑进入全屏阅读器右侧半圆角跟随胶囊（1:1 CMP SpatialLeftSwipeViewerCue）
                  if (_viewerSwipeProgress > 0.04)
                    Positioned(
                      right: 0,
                      top: 0,
                      bottom: 0,
                      child: Center(
                        child: Transform.translate(
                          offset: Offset(
                            24.0 * (1.0 - _viewerSwipeProgress.clamp(0.0, 1.0)),
                            0,
                          ),
                          child: Material(
                            key: const ValueKey('ptilo_detail_open_viewer_pill'),
                            color: _viewerSwipeProgress >= 0.42
                                ? scheme.primaryContainer
                                : scheme.surfaceContainerHighest.withValues(
                                    alpha: 0.94,
                                  ),
                            shape: RoundedRectangleBorder(
                              borderRadius: const BorderRadius.horizontal(
                                left: Radius.circular(24),
                              ),
                              side: BorderSide(
                                color: _viewerSwipeProgress >= 0.42
                                    ? scheme.primary.withValues(alpha: 0.35)
                                    : scheme.outlineVariant.withValues(
                                        alpha: 0.28,
                                      ),
                              ),
                            ),
                            elevation: 6,
                            child: Padding(
                              padding: const EdgeInsets.fromLTRB(12, 10, 16, 10),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(
                                    Icons.chevron_left_rounded,
                                    size: 16,
                                    color: _viewerSwipeProgress >= 0.42
                                        ? scheme.onPrimaryContainer
                                        : scheme.onSurface,
                                  ),
                                  const SizedBox(width: 4),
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
                                    style: Theme.of(context)
                                        .textTheme
                                        .labelLarge
                                        ?.copyWith(
                                          color: _viewerSwipeProgress >= 0.42
                                              ? scheme.onPrimaryContainer
                                              : scheme.onSurface,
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
                  // 任意轴展开时统一底部居中唯一一颗 Expressive 浮动收起胶囊
                  if (geometry.showUnifiedCollapsePill)
                    Positioned(
                      left: 0,
                      right: 0,
                      bottom: 16,
                      child: Center(
                        child: Material(
                          key: const ValueKey(
                            'ptilo_detail_unified_collapse_pill',
                          ),
                          color: scheme.primaryContainer,
                          shape: StadiumBorder(
                            side: BorderSide(
                              color: scheme.primary.withValues(alpha: 0.24),
                            ),
                          ),
                          elevation: 6,
                          clipBehavior: Clip.antiAlias,
                          child: InkWell(
                            onTap: _collapseAllAxes,
                            child: Padding(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 18,
                                vertical: 10,
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(
                                    Icons.keyboard_arrow_down_rounded,
                                    size: 16,
                                    color: scheme.onPrimaryContainer,
                                  ),
                                  const SizedBox(width: 6),
                                  Text(
                                    _flipProgress > 0.12
                                        ? context.t.ptilo.detail_restore_image
                                        : context.t.ptilo.collapse,
                                    style: Theme.of(context)
                                        .textTheme
                                        .labelLarge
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
                  // 专注瀑布流舞台浮层（1:1 CMP SpatialRelatedFocusStageOverlay）
                  if (_showRelatedFocusStage && related.isNotEmpty)
                    _buildRelatedFocusStageOverlay(
                      context,
                      art: art,
                      primaryThumbUrl: pageUrls.isNotEmpty
                          ? pageUrls[_activePage.clamp(0, pageUrls.length - 1)]
                          : art.previewUrl,
                      related: related,
                    ),
                ],
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _buildSideFirstLayout(
    BuildContext context, {
    required BoxConstraints box,
    required SpatialCanvasGeometry geometry,
    required Widget Function() controls,
    required Widget Function(List<Widget>, {bool boost, bool bottom}) cards,
    required Widget? thumbDock,
    required Widget? extension,
    required Widget Function({double flipTiltDeg}) buildCanvas,
    required Widget Function({bool showCompactHeader}) buildIdentityCard,
    required Widget tagsCard,
    required Widget statsCard,
    required Widget Function({bool gridMode}) buildArtistMoreCard,
    required Widget Function({bool initialExpanded, bool preferLargerTiles})
    buildRelatedCard,
    required Widget Function({
      required bool compactTeaser,
      double maxListHeight,
    })
    buildCommentsCard,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final topology = geometry.bentoTopology;
    final flank = topology == SpatialBentoTopology.flankingThreeColumn;
    final dual = topology == SpatialBentoTopology.leftHeroDualBento;
    final spacious = flank || dual;
    final rightWidth = geometry.sidePanelRect.width.clamp(0.0, box.maxWidth);
    final leftWidth = flank ? geometry.leftWingPanelRect.width : 0.0;
    final collapsed = _expandX > 0.5 || rightWidth < 208;
    final boost = _relatedFocusBoostValue;
    final leftFlex = ((0.48 - 0.14 * boost) * 100).round();
    final rightFlex = ((0.52 + 0.14 * boost) * 100).round();

    final leftCards = [
      buildIdentityCard(),
      tagsCard,
      if (extension != null) extension,
      statsCard,
      buildArtistMoreCard(gridMode: spacious),
    ];
    final rightCards = [
      buildCommentsCard(compactTeaser: false, maxListHeight: flank ? 260 : 220),
      buildRelatedCard(initialExpanded: true, preferLargerTiles: spacious),
    ];

    return Stack(
      children: [
        Positioned.fill(
          child: Row(
            children: [
              if (flank && leftWidth >= 208)
                SizedBox(width: leftWidth, child: cards(leftCards)),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.all(8),
                  child: buildCanvas(),
                ),
              ),
              if (rightWidth >= 208)
                SizedBox(
                  width: rightWidth,
                  child: Column(
                    children: [
                      Padding(
                        padding: const EdgeInsets.fromLTRB(6, 6, 8, 2),
                        child: Row(
                          children: [
                            Expanded(child: controls()),
                            if (widget.moreMenuItemsBuilder
                                case final items?) ...[
                              const SizedBox(width: 4),
                              VenireMoreMenuButton(
                                key: const ValueKey('ptilo_detail_more_menu'),
                                tooltip: context.t.ptilo.more_actions,
                                itemsBuilder: items,
                              ),
                            ],
                            const SizedBox(width: 4),
                            IconButton.filledTonal(
                              onPressed: () => _animateAxes(x: 1),
                              icon: const Icon(Icons.chevron_right_rounded),
                              tooltip: context.t.ptilo.collapse,
                            ),
                          ],
                        ),
                      ),
                      if (thumbDock != null)
                        Padding(
                          padding: const EdgeInsets.symmetric(vertical: 4),
                          child: Center(child: thumbDock),
                        ),
                      Expanded(
                        child: flank
                            ? cards(rightCards, boost: true)
                            : dual && rightWidth >= 460
                            ? Row(
                                children: [
                                  Expanded(
                                    flex: leftFlex,
                                    child: cards(leftCards),
                                  ),
                                  Expanded(
                                    flex: rightFlex,
                                    child: cards(rightCards, boost: true),
                                  ),
                                ],
                              )
                            : cards([
                                buildIdentityCard(),
                                tagsCard,
                                buildCommentsCard(compactTeaser: false),
                                buildArtistMoreCard(gridMode: false),
                                buildRelatedCard(initialExpanded: true),
                                statsCard,
                                if (extension != null) extension,
                              ], boost: true),
                      ),
                    ],
                  ),
                ),
            ],
          ),
        ),
        // 宽屏侧栏折叠后：右侧居中显示「‹ 展开详情」胶囊（1:1 CMP）
        if (collapsed)
          Positioned(
            right: 12,
            top: 0,
            bottom: 0,
            child: Center(
              child: Material(
                key: const ValueKey('ptilo_detail_expand_side_pill'),
                color: scheme.primaryContainer.withValues(alpha: 0.94),
                shape: const StadiumBorder(),
                elevation: 6,
                clipBehavior: Clip.antiAlias,
                child: InkWell(
                  onTap: _collapseAllAxes,
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(10, 8, 14, 8),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          Icons.chevron_left_rounded,
                          size: 16,
                          color: scheme.onPrimaryContainer,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          '展开详情',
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

  Widget _buildStackedSpatialLayout(
    BuildContext context, {
    required BoxConstraints box,
    required SpatialCanvasGeometry geometry,
    required bool isSidePanel,
    required bool isDome,
    required int totalPages,
    required Widget Function(List<Widget>, {bool boost, bool bottom}) cards,
    required Widget? thumbDock,
    required Widget? extension,
    required Widget Function({double flipTiltDeg}) buildCanvas,
    required Widget Function() buildGestureQuickStrip,
    required Widget Function() buildTopThumbnailDockBar,
    required Widget Function({bool showCompactHeader}) buildIdentityCard,
    required Widget tagsCard,
    required Widget statsCard,
    required Widget Function({bool gridMode}) buildArtistMoreCard,
    required Widget Function({bool initialExpanded, bool preferLargerTiles})
    buildRelatedCard,
    required Widget Function({
      required bool compactTeaser,
      double maxListHeight,
    })
    buildCommentsCard,
  }) {
    final scheme = Theme.of(context).colorScheme;
    final panelRect = geometry.bottomPanelRect;
    final panelH = panelRect.height.clamp(
      math.min(116.0, box.maxHeight),
      box.maxHeight,
    );
    final panelW = panelRect.width.clamp(0.0, box.maxWidth);
    final ample =
        panelH >= 340 || geometry.stage == ImagePresentationStage.thumbnail;
    final twoColumns = !_compact && panelW >= 680;
    final framelessBottom = twoColumns && !_compact;
    final showCompactHeader =
        geometry.stage != ImagePresentationStage.thumbnail || totalPages > 1;
    final foldCommentsFirst = _flipProgress > 0.35;

    final commentsWidget = buildCommentsCard(
      compactTeaser: !ample && !foldCommentsFirst,
      maxListHeight: 200,
    );

    return Stack(
      fit: StackFit.expand,
      children: [
        // 层 1：连续变换图片层（支持 3D 翻折与缩放渐隐）
        if (geometry.mediaContentAlpha > 0.01)
          Positioned(
            left: geometry.mediaRect.left,
            top: geometry.mediaRect.top,
            width: geometry.mediaRect.width.clamp(1.0, box.maxWidth),
            height: geometry.mediaRect.height.clamp(1.0, box.maxHeight),
            child: Opacity(
              opacity: geometry.mediaContentAlpha.clamp(0.0, 1.0),
              child: buildCanvas(flipTiltDeg: geometry.flipTiltDegrees),
            ),
          ),

        // 层 2：顶部停靠缩略图条（上滑展开 / 下拉 3D 翻折收起态）
        if (geometry.thumbnailDockAlpha > 0.02 &&
            !geometry.thumbnailMergedIntoSidePanel)
          Positioned(
            top: 6,
            right: 12,
            width: (_compact
                    ? box.maxWidth - 24
                    : box.maxWidth - geometry.sidePanelRect.width - 24)
                .clamp(160.0, box.maxWidth),
            child: Opacity(
              opacity: geometry.thumbnailDockAlpha.clamp(0.0, 1.0),
              child: buildTopThumbnailDockBar(),
            ),
          ),

        // 层 3：Y 轴底部便当区（宽屏双列无外框 / 窄屏圆角面板，全区域支持横向右滑侧栏与左滑进阅读器）
        if (panelW > 2 && panelH > 2)
          Positioned(
            left: panelRect.left,
            top: box.maxHeight - panelH,
            width: panelW.toDouble(),
            height: panelH.toDouble(),
            child: Listener(
              onPointerSignal: (event) =>
                  _onScrollSignal(event, fromCanvas: false),
              child: GestureDetector(
                behavior: HitTestBehavior.translucent,
                onHorizontalDragStart: (_) => _beginDrag(fromCanvas: false),
                onHorizontalDragUpdate: (d) =>
                    _updateDrag(d.delta.dx, horizontal: true),
                onHorizontalDragEnd: (d) => _endDrag(d.primaryVelocity ?? 0),
                onHorizontalDragCancel: () {
                  if (_dragLock == SpatialAxisLock.horizontalX ||
                      _dragLock == SpatialAxisLock.openViewer) {
                    _cancelDrag();
                  }
                },
                child: Material(
                  color: framelessBottom
                      ? Colors.transparent
                      : scheme.surfaceContainerLow.withValues(alpha: 0.96),
                  elevation: framelessBottom ? 0 : 3,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.vertical(
                      top: Radius.circular(
                        geometry.stage == ImagePresentationStage.thumbnail
                            ? 24
                            : 26,
                      ),
                      bottom: Radius.circular(twoColumns ? 22 : 0),
                    ),
                    side: framelessBottom
                        ? BorderSide.none
                        : BorderSide(
                            color: scheme.outlineVariant.withValues(
                              alpha: 0.22,
                            ),
                          ),
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: Column(
                    children: [
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 10),
                        child: buildGestureQuickStrip(),
                      ),
                      if (thumbDock != null &&
                          geometry.thumbnailDockAlpha < 0.45 &&
                          panelH >= 105)
                        Padding(
                          padding: const EdgeInsets.only(bottom: 4),
                          child: Center(child: thumbDock),
                        ),
                      Expanded(
                        child: twoColumns
                            ? Row(
                                children: [
                                  Expanded(
                                    child: cards([
                                      buildIdentityCard(
                                        showCompactHeader: showCompactHeader,
                                      ),
                                      if (extension != null) extension,
                                      if (_expandX < 0.25) ...[
                                        statsCard,
                                        buildArtistMoreCard(gridMode: false),
                                      ],
                                    ], bottom: true),
                                  ),
                                  Expanded(
                                    child: cards([
                                      tagsCard,
                                      commentsWidget,
                                      if (_expandX < 0.25)
                                        buildRelatedCard(
                                          initialExpanded: ample,
                                        ),
                                    ], bottom: true),
                                  ),
                                ],
                              )
                            : cards([
                                buildIdentityCard(
                                  showCompactHeader: showCompactHeader,
                                ),
                                if (extension != null) extension,
                                // 3D 下拉翻折直达评论（1:1 CMP）
                                if (foldCommentsFirst) ...[
                                  commentsWidget,
                                  tagsCard,
                                ] else ...[
                                  tagsCard,
                                  commentsWidget,
                                ],
                                if (_expandX < 0.25) ...[
                                  if (ample)
                                    buildArtistMoreCard(gridMode: false),
                                  buildRelatedCard(initialExpanded: ample),
                                  statsCard,
                                ],
                              ], bottom: true),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),

        // 层 4：悬浮居中顶部右上角轻控制按钮
        if (!isSidePanel && !isDome && geometry.thumbnailDockAlpha < 0.35)
          Positioned(
            top: 8,
            right: 8,
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (widget.onPinToBubble != null) ...[
                  IconButton.filledTonal(
                    key: const ValueKey('ptilo_detail_pop_out_bubble_btn'),
                    onPressed: widget.onPinToBubble,
                    tooltip: '转为悬浮气泡',
                    icon: const Icon(
                      Icons.picture_in_picture_alt_rounded,
                      size: 18,
                    ),
                  ),
                  const SizedBox(width: 4),
                ],
                PtiloDetailStyleSwitcher(
                  presentationStyle: widget.presentationStyle,
                  sidebarSide: widget.sidebarSide,
                  onChangeStyle: widget.onChangeStyle,
                ),
                const SizedBox(width: 4),
                IconButton.filledTonal(
                  onPressed: widget.onClose,
                  tooltip: context.t.ptilo.close,
                  icon: const Icon(Icons.close, size: 18),
                ),
              ],
            ),
          ),

        // 层 5：X 轴右滑展开的「作者与属性」侧栏抽屉（1:1 CMP SpatialCompactSideDrawer）
        if (geometry.sidePanelRect.width > 2)
          Positioned(
            left: geometry.sidePanelRect.left,
            top: geometry.sidePanelRect.top,
            width: geometry.sidePanelRect.width.clamp(0.0, box.maxWidth),
            height: geometry.sidePanelRect.height,
            child: GestureDetector(
              dragStartBehavior: DragStartBehavior.down,
              onHorizontalDragStart: (_) => _beginDrag(fromCanvas: false),
              onHorizontalDragUpdate: (d) =>
                  _updateDrag(d.delta.dx, horizontal: true),
              onHorizontalDragEnd: (d) => _endDrag(d.primaryVelocity ?? 0),
              onHorizontalDragCancel: () {
                if (_dragLock == SpatialAxisLock.horizontalX ||
                    _dragLock == SpatialAxisLock.openViewer) {
                  _cancelDrag();
                }
              },
              child: Material(
                key: const ValueKey('ptilo_detail_x_axis_artist_drawer'),
                color: scheme.surfaceContainerLow.withValues(alpha: 0.96),
                elevation: 6,
                shape: RoundedRectangleBorder(
                  borderRadius: (_compact && _expandX > 0.85)
                      ? BorderRadius.zero
                      : const BorderRadius.horizontal(
                          right: Radius.circular(26),
                        ),
                  side: (_compact && _expandX > 0.85)
                      ? BorderSide.none
                      : BorderSide(
                          color: scheme.outlineVariant.withValues(alpha: 0.24),
                        ),
                ),
                clipBehavior: Clip.antiAlias,
                child: SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(12, 14, 12, 68),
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
                              '作者与属性',
                              style: Theme.of(context).textTheme.titleSmall
                                  ?.copyWith(fontWeight: FontWeight.w800),
                            ),
                          ),
                          TextButton(
                            onPressed: widget.onOpenArtist,
                            child: Text(context.t.ptilo.artist_homepage),
                          ),
                          IconButton.filledTonal(
                            onPressed: () => _animateAxes(x: 0),
                            icon: const Icon(Icons.arrow_back_rounded, size: 16),
                            tooltip: '收起侧栏',
                          ),
                        ],
                      ),
                      if (geometry.thumbnailMergedIntoSidePanel &&
                          geometry.thumbnailDockAlpha > 0.05) ...[
                        const SizedBox(height: 8),
                        Opacity(
                          opacity: geometry.thumbnailDockAlpha.clamp(0.0, 1.0),
                          child: buildTopThumbnailDockBar(),
                        ),
                      ],
                      const SizedBox(height: 8),
                      buildIdentityCard(showCompactHeader: true),
                      const SizedBox(height: 10),
                      buildArtistMoreCard(gridMode: false),
                      const SizedBox(height: 10),
                      buildRelatedCard(initialExpanded: true),
                      const SizedBox(height: 10),
                      statsCard,
                    ],
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }

  Widget _buildRelatedFocusStageOverlay(
    BuildContext context, {
    required PtiloArtworkItem art,
    required String primaryThumbUrl,
    required List<PtiloArtworkItem> related,
  }) {
    final scheme = Theme.of(context).colorScheme;
    return Positioned.fill(
      child: GestureDetector(
        key: const ValueKey('ptilo_detail_related_focus_stage'),
        onTap: () => setState(() => _showRelatedFocusStage = false),
        child: ColoredBox(
          color: Colors.black.withValues(alpha: 0.44),
          child: Center(
            child: FractionallySizedBox(
              widthFactor: _compact ? 0.95 : 0.88,
              heightFactor: _compact ? 0.90 : 0.88,
              child: GestureDetector(
                onTap: () {},
                child: Material(
                  color: scheme.surfaceContainerLow,
                  elevation: 12,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(_compact ? 24 : 28),
                    side: BorderSide(
                      color: scheme.outlineVariant.withValues(alpha: 0.28),
                    ),
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Material(
                                color: scheme.surfaceContainerHigh,
                                shape: const StadiumBorder(),
                                clipBehavior: Clip.antiAlias,
                                child: InkWell(
                                  onTap: () => setState(
                                    () => _showRelatedFocusStage = false,
                                  ),
                                  child: Padding(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 8,
                                      vertical: 6,
                                    ),
                                    child: Row(
                                      children: [
                                        ClipRRect(
                                          borderRadius: BorderRadius.circular(
                                            10,
                                          ),
                                          child: SizedBox(
                                            width: 34,
                                            height: 34,
                                            child: primaryThumbUrl.isNotEmpty
                                                ? PtiloAsyncImage(
                                                    url: primaryThumbUrl,
                                                    client:
                                                        widget.controller.client,
                                                    fit: BoxFit.cover,
                                                    fallbackTopColor:
                                                        scheme.primaryContainer,
                                                    fallbackBottomColor: scheme
                                                        .surfaceContainer,
                                                  )
                                                : ColoredBox(
                                                    color:
                                                        scheme.primaryContainer,
                                                  ),
                                          ),
                                        ),
                                        const SizedBox(width: 10),
                                        Expanded(
                                          child: Column(
                                            crossAxisAlignment:
                                                CrossAxisAlignment.start,
                                            mainAxisSize: MainAxisSize.min,
                                            children: [
                                              Text(
                                                '${context.t.ptilo.detail_related} · ${related.length}',
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                                style: Theme.of(context)
                                                    .textTheme
                                                    .titleSmall
                                                    ?.copyWith(
                                                      fontWeight:
                                                          FontWeight.w700,
                                                    ),
                                              ),
                                              Text(
                                                '源自《${art.title.trim().isEmpty ? context.t.ptilo.detail_untitled : art.title.trim()}》 · 点此返回原图',
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                                style: Theme.of(context)
                                                    .textTheme
                                                    .labelSmall
                                                    ?.copyWith(
                                                      color: scheme
                                                          .onSurfaceVariant,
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
                            const SizedBox(width: 8),
                            IconButton.filledTonal(
                              onPressed: () => setState(
                                () => _showRelatedFocusStage = false,
                              ),
                              tooltip: '返回原图',
                              icon: const Icon(Icons.close_rounded, size: 18),
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        Expanded(
                          child: LayoutBuilder(
                            builder: (context, gridBox) {
                              final cols = ((gridBox.maxWidth + 10) / 160)
                                  .floor()
                                  .clamp(2, 6);
                              return GridView.builder(
                                gridDelegate:
                                    SliverGridDelegateWithFixedCrossAxisCount(
                                      crossAxisCount: cols,
                                      mainAxisSpacing: 10,
                                      crossAxisSpacing: 10,
                                      childAspectRatio: 0.85,
                                    ),
                                itemCount: related.length,
                                itemBuilder: (context, idx) {
                                  final item = related[idx];
                                  return Material(
                                    color: scheme.surfaceContainerHigh,
                                    borderRadius: BorderRadius.circular(16),
                                    clipBehavior: Clip.antiAlias,
                                    child: InkWell(
                                      onTap: () {
                                        setState(
                                          () => _showRelatedFocusStage = false,
                                        );
                                        widget.onOpenArtwork(item);
                                      },
                                      child: item.previewUrl.isNotEmpty
                                          ? PtiloAsyncImage(
                                              url: item.previewUrl,
                                              client: widget.controller.client,
                                              fit: BoxFit.cover,
                                              fallbackTopColor:
                                                  scheme.surfaceContainerHigh,
                                              fallbackBottomColor:
                                                  scheme.surfaceContainer,
                                            )
                                          : Center(
                                              child: Text(
                                                item.title,
                                                maxLines: 2,
                                                textAlign: TextAlign.center,
                                                overflow: TextOverflow.ellipsis,
                                                style: Theme.of(
                                                  context,
                                                ).textTheme.labelSmall,
                                              ),
                                            ),
                                    ),
                                  );
                                },
                              );
                            },
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
