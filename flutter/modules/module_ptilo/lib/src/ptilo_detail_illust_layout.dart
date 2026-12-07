part of 'ptilo_detail_illust_modes.dart';

extension _PtiloIllustLayout on _PtiloIllustInspectorPaneState {
  Widget _buildDetailLayout(
    BuildContext context, {
    required PtiloArtworkItem art,
    required int totalPages,
    required List<PtiloArtworkItem> related,
    required Widget Function() buildCanvas,
    required Widget Function() buildGestureQuickStrip,
    required Widget Function(Widget) wrapSpatialOverlays,
    required Widget? thumbDock,
    required Widget identityCard,
    required Widget tagsCard,
    required Widget statsCard,
    required Widget artistMoreCard,
    required Widget relatedCard,
    required Widget commentsCard,
    required Widget commentsTeaser,
  }) {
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
            notification.metrics.axis != Axis.vertical)
          return false;
        final pixels = notification.metrics.pixels;
        if (boost && related.isNotEmpty) {
          final next = _relatedBoost ? pixels > 12 : pixels >= 48;
          if (next != _relatedBoost) setState(() => _relatedBoost = next);
        }
        if (bottom &&
            pixels >= 56 &&
            _expandY < SpatialAdaptiveEngine.snapDock &&
            _flipProgress < .5 &&
            !_settle.isAnimating) {
          _animateAxes(y: _compact ? 1 : SpatialAdaptiveEngine.snapDock);
        }
        return false;
      },
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(10),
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
    final leftCards = [
      identityCard,
      tagsCard,
      if (extension != null) extension,
      statsCard,
      artistMoreCard,
    ];
    final rightCards = [commentsCard, relatedCard];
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
              _compact = widget.isPhone || box.maxWidth < 600;
              final geometry = SpatialAdaptiveEngine.computeLayout(
                canvasWidth: box.maxWidth,
                canvasHeight: box.maxHeight,
                imageAspectRatio: art.aspectRatio,
                expandX: _expandX,
                expandY: _expandY,
                flipProgress: _flipProgress,
                isCompactScreen: _compact,
                isMultiPage: totalPages > 1,
                relatedFocusBoost: _relatedBoost ? 1 : 0,
              );
              _sideFirst = geometry.isSideFirstLayout;
              if (_sideFirst) {
                final topology = geometry.bentoTopology;
                final flank =
                    topology == SpatialBentoTopology.flankingThreeColumn;
                final dual = topology == SpatialBentoTopology.leftHeroDualBento;
                final rightWidth = geometry.sidePanelRect.width.clamp(
                  0.0,
                  box.maxWidth,
                );
                final leftWidth = flank
                    ? geometry.leftWingPanelRect.width
                    : 0.0;
                final collapsed = rightWidth < 208;
                return wrapSpatialOverlays(
                  Stack(
                    children: [
                      Positioned.fill(
                        child: Row(
                          children: [
                            if (flank && leftWidth >= 208)
                              SizedBox(
                                width: leftWidth,
                                child: cards(leftCards),
                              ),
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
                                    Row(
                                      children: [
                                        Expanded(child: controls()),
                                        if (widget.moreMenuItemsBuilder
                                            case final items?)
                                          VenireMoreMenuButton(
                                            key: const ValueKey(
                                              'ptilo_detail_more_menu',
                                            ),
                                            tooltip:
                                                context.t.ptilo.more_actions,
                                            itemsBuilder: items,
                                          ),
                                        IconButton.filledTonal(
                                          onPressed: () => _animateAxes(x: 1),
                                          icon: const Icon(Icons.chevron_right),
                                          tooltip: context.t.ptilo.collapse,
                                        ),
                                      ],
                                    ),
                                    if (thumbDock != null)
                                      Center(child: thumbDock),
                                    Expanded(
                                      child: flank
                                          ? cards(rightCards, boost: true)
                                          : dual && rightWidth >= 460
                                          ? Row(
                                              children: [
                                                Expanded(
                                                  flex: _relatedBoost ? 34 : 48,
                                                  child: cards(leftCards),
                                                ),
                                                Expanded(
                                                  flex: _relatedBoost ? 66 : 52,
                                                  child: cards(
                                                    rightCards,
                                                    boost: true,
                                                  ),
                                                ),
                                              ],
                                            )
                                          : cards([
                                              identityCard,
                                              tagsCard,
                                              commentsCard,
                                              artistMoreCard,
                                              relatedCard,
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
                      if (collapsed)
                        Positioned(
                          top: 8,
                          right: 8,
                          child: IconButton.filledTonal(
                            onPressed: _collapseAllAxes,
                            tooltip: context.t.ptilo.detail_restore_panels,
                            icon: const Icon(Icons.view_sidebar_outlined),
                          ),
                        ),
                    ],
                  ),
                );
              }
              final panelHeight = geometry.bottomPanelRect.height.clamp(
                math.min(116.0, box.maxHeight),
                box.maxHeight,
              );
              final canvasHeight = math.max(0.0, box.maxHeight - panelHeight);
              final ample = panelHeight >= 340;
              final twoColumns = !_compact && box.maxWidth >= 680;
              return wrapSpatialOverlays(
                Column(
                  children: [
                    SizedBox(
                      height: canvasHeight,
                      child: Stack(
                        children: [
                          Positioned.fill(
                            child: Padding(
                              padding: const EdgeInsets.fromLTRB(8, 4, 8, 4),
                              child: buildCanvas(),
                            ),
                          ),
                          if (!isSidePanel && !isDome)
                            Positioned(
                              top: 6,
                              right: 6,
                              child: Row(
                                children: [
                                  if (widget.onPinToBubble != null) ...[
                                    IconButton.filledTonal(
                                      key: const ValueKey(
                                        'ptilo_detail_pop_out_bubble_btn',
                                      ),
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
                                  IconButton.filledTonal(
                                    onPressed: widget.onClose,
                                    tooltip: context.t.ptilo.close,
                                    icon: const Icon(Icons.close, size: 18),
                                  ),
                                ],
                              ),
                            ),
                        ],
                      ),
                    ),
                    Expanded(
                      child: Column(
                        children: [
                          Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 8),
                            child: buildGestureQuickStrip(),
                          ),
                          if (thumbDock != null && panelHeight >= 105)
                            Center(child: thumbDock),
                          Expanded(
                            child: twoColumns
                                ? Row(
                                    children: [
                                      Expanded(
                                        child: cards([
                                          identityCard,
                                          if (extension != null) extension,
                                          artistMoreCard,
                                          statsCard,
                                        ], bottom: true),
                                      ),
                                      Expanded(
                                        child: cards([
                                          tagsCard,
                                          ample ? commentsCard : commentsTeaser,
                                          relatedCard,
                                        ], bottom: true),
                                      ),
                                    ],
                                  )
                                : cards([
                                    identityCard,
                                    if (extension != null) extension,
                                    tagsCard,
                                    ample ? commentsCard : commentsTeaser,
                                    artistMoreCard,
                                    relatedCard,
                                    statsCard,
                                  ], bottom: true),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              );
            },
          ),
        ),
      ],
    );
  }
}
