part of 'app_bar.dart';

typedef _TopBarIslandBuilder = Widget Function(Widget child, {bool circular});

/// 主行与常驻二级工具栏共用原入口、状态与回调。
///
/// 按 Material 3 Expressive（MD3E）悬浮岛规范重构顶栏：
/// - 返回导航独立成圆形/胶囊导航岛，与标题胶囊之间保留 8dp 呼吸间隙（返回和标题彻底分离）；
/// - 标题独立成柔和胶囊岛，长标题优雅省略、副标题自然展示书名或 Ptilo 画师名；
/// - 外部源（如 Ptilo）专属操作独立成语义操作岛，不与 Rossi 缩放/版式/窗口按钮混杂；
/// - 工具栏本身保持等高 56dp 视觉基线与 48dp 触摸目标。
extension _ReaderToolbarRows on _ComicReadAppBarState {
  Widget _buildBackNavIsland(_TopBarIslandBuilder buildIsland) {
    final hasBookSwitch = widget.onSwitchBook != null;
    return buildIsland(
      Padding(
        padding: const EdgeInsets.all(4),
        child: SizedBox(
          height: ReaderToolbarMetrics.buttonSize,
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              ReaderToolbarIconButton(
                icon: AppGlyphs.arrowBack,
                tooltip: t.common.back,
                onPressed: () => Navigator.maybePop(context),
              ),
              if (hasBookSwitch) ...[
                const SizedBox(width: ReaderToolbarMetrics.gapWithinGroup),
                ReaderToolbarIconButton(
                  icon: AppGlyphs.skipPrevious,
                  tooltip: t.workspace.back,
                  onPressed: widget.canSwitchToPreviousBook
                      ? () => widget.onSwitchBook!(false)
                      : null,
                ),
                const SizedBox(width: ReaderToolbarMetrics.gapWithinGroup),
                ReaderToolbarIconButton(
                  icon: AppGlyphs.skipNext,
                  tooltip: t.workspace.forward,
                  onPressed: widget.canSwitchToNextBook
                      ? () => widget.onSwitchBook!(true)
                      : null,
                ),
              ],
            ],
          ),
        ),
      ),
      circular: !hasBookSwitch,
    );
  }

  Widget _buildTitleCapsuleIsland(
    BuildContext context, {
    required String? bookTitle,
    required _TopBarIslandBuilder buildIsland,
  }) {
    return buildIsland(
      SizedBox(
        height: ReaderToolbarMetrics.rowHeight,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
          child: _buildTitle(context, bookTitle: bookTitle),
        ),
      ),
    );
  }

  Widget _buildPrimaryToolbar({
    required BuildContext context,
    required ReadSettingState readSetting,
    required GlobalSettingCubit cubit,
    required ReaderToolbarTier tier,
    required bool secondaryRow,
    required ReaderFitMode fitMode,
    required String? bookTitle,
    required bool showDownloadEntry,
    required double availableWidth,
    required _TopBarIslandBuilder buildIsland,
  }) {
    // 让位分两级：中档以下「视图三项 + 下载」让出主行，宽档以下再搭上
    // 「钉住 + 全屏」。让出去的那一组住第二行（窗高够）或「更多」菜单，
    // 两个落点互斥。neo 占位的那五颗**永远**在菜单里，主行不为它们让宽度。
    final inlineView = tier.keepsViewControlsInline;
    final inlineWindow = tier.keepsWindowControlsInline;
    // 超分芯片的让位判断按「没有下载那颗时的可用宽度」算：两者互斥，
    // 一起记账会把芯片压成永远不写文字的哑巴。
    final chipWidth = availableWidth - (showDownloadEntry ? 44 : 0);
    final hasExternalActions = ReaderExternalSourceActions.hasActionsFor(
      widget.from,
      widget.comicId,
    );
    // 移动端窄屏（< 600dp）把外部源（Ptilo）高频动作下沉到底栏拇指区，
    // 顶栏仅保留返回/标题/设置更多 + 单行增强胶囊，彻底消除 4 行浮岛堆叠。
    final showExternalInTopBar = hasExternalActions && availableWidth >= 600;

    // 窄屏与中屏（< 1100）：第一行严格分离成「独立返回岛 + 标题胶囊 + 紧凑设置/更多岛」，
    // 让标题呼吸感最大化；增强控制以单行居中悬浮岛落在第二行。
    if (availableWidth < 520 ||
        (showExternalInTopBar && availableWidth < 820) ||
        (tier != ReaderToolbarTier.narrow && availableWidth < 1100)) {
      final isCompactMobile = availableWidth < 520;
      final enhancementControls = <Widget>[
        if (inlineView)
          ReaderToolbarGroup(
            children: [
              for (final panel in kReaderPrimaryToolbarPanels)
                ReaderToolbarIconButton(
                  icon: _readerPanelIcon(panel, fitMode),
                  tooltip: t.reader.tapToExpandPanel(
                    label: _readerPanelLabel(panel, fitMode),
                  ),
                  selected: _expandedPanel == panel,
                  onPressed: () => _togglePanel(panel),
                ),
              if (showDownloadEntry)
                ReaderDownloadButton(onDownload: _downloadComic),
            ],
          ),
        _buildLayoutGroup(
          context,
          readSetting: readSetting,
          cubit: cubit,
          tier: tier,
        ),
        ReaderUpscaleStatusChip(availableWidth: chipWidth),
        ReaderTranslatedPageChip(availableWidth: chipWidth),
        ReaderOnlineTranslatedPageChip(availableWidth: chipWidth),
        if (inlineWindow && widget.onToggleFullscreen != null)
          ReaderToolbarIconButton(
            icon: widget.isDesktopFullscreen
                ? AppGlyphs.fullscreenExit
                : AppGlyphs.fullscreen,
            tooltip: widget.isDesktopFullscreen
                ? t.reader.exitFullscreen
                : t.reader.enterFullscreen,
            onPressed: widget.onToggleFullscreen,
          ),
        if (inlineWindow)
          ReaderToolbarIconButton(
            icon: AppGlyphs.pin,
            tooltip: readSetting.topBarPinned
                ? t.reader.unpinTopBar
                : t.reader.pinTopBar,
            selected: readSetting.topBarPinned,
            onPressed: () => cubit.updateReadSetting(
              (s) => s.copyWith(topBarPinned: !s.topBarPinned),
            ),
          ),
      ];

      final enhancementIsland = buildIsland(
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
          child: isCompactMobile
              ? SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: ReaderToolbarGroup(
                    children: [
                      if (inlineView)
                        ReaderToolbarGroup(
                          children: [
                            for (final panel in kReaderPrimaryToolbarPanels)
                              ReaderToolbarIconButton(
                                icon: _readerPanelIcon(panel, fitMode),
                                tooltip: t.reader.tapToExpandPanel(
                                  label: _readerPanelLabel(panel, fitMode),
                                ),
                                selected: _expandedPanel == panel,
                                onPressed: () => _togglePanel(panel),
                              ),
                            if (showDownloadEntry)
                              ReaderDownloadButton(onDownload: _downloadComic),
                          ],
                        ),
                      _buildLayoutGroup(
                        context,
                        readSetting: readSetting,
                        cubit: cubit,
                        tier: tier,
                      ),
                      ReaderToolbarOptionalSlot(
                        gap: ReaderToolbarMetrics.gapWithinGroup,
                        child: ReaderUpscaleStatusChip(
                          availableWidth: chipWidth,
                        ),
                      ),
                      ReaderToolbarOptionalSlot(
                        gap: ReaderToolbarMetrics.gapWithinGroup,
                        child: ReaderTranslatedPageChip(
                          availableWidth: chipWidth,
                        ),
                      ),
                      ReaderToolbarOptionalSlot(
                        gap: ReaderToolbarMetrics.gapWithinGroup,
                        child: ReaderOnlineTranslatedPageChip(
                          availableWidth: chipWidth,
                        ),
                      ),
                      if (inlineWindow && widget.onToggleFullscreen != null)
                        ReaderToolbarIconButton(
                          icon: widget.isDesktopFullscreen
                              ? AppGlyphs.fullscreenExit
                              : AppGlyphs.fullscreen,
                          tooltip: widget.isDesktopFullscreen
                              ? t.reader.exitFullscreen
                              : t.reader.enterFullscreen,
                          onPressed: widget.onToggleFullscreen,
                        ),
                      if (inlineWindow)
                        ReaderToolbarIconButton(
                          icon: AppGlyphs.pin,
                          tooltip: readSetting.topBarPinned
                              ? t.reader.unpinTopBar
                              : t.reader.pinTopBar,
                          selected: readSetting.topBarPinned,
                          onPressed: () => cubit.updateReadSetting(
                            (s) => s.copyWith(topBarPinned: !s.topBarPinned),
                          ),
                        ),
                    ],
                  ),
                )
              : Wrap(
                  // 与组内同一个数：整行统一成一条等宽带。
                  spacing: ReaderToolbarMetrics.gapWithinGroup,
                  runSpacing: 4,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  alignment: WrapAlignment.center,
                  children: enhancementControls,
                ),
        ),
      );

      return Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            children: [
              _buildBackNavIsland(buildIsland),
              const SizedBox(width: 8),
              Expanded(
                child: _buildTitleCapsuleIsland(
                  context,
                  bookTitle: bookTitle,
                  buildIsland: buildIsland,
                ),
              ),
              const SizedBox(width: 8),
              buildIsland(
                Padding(
                  padding: const EdgeInsets.all(4),
                  child: SizedBox(
                    height: ReaderToolbarMetrics.buttonSize,
                    child: ReaderToolbarGroup(
                      children: [
                        ReaderToolbarIconButton(
                          icon: AppGlyphs.sliders,
                          expressiveShape: ExpressiveButtonShape.cookie4Sided,
                          tooltip: t.reader.settings,
                          onPressed: () => showReaderSettingsSheet(
                            context,
                            changePageIndex: widget.changePageIndex,
                            onLandscapeChanged: widget.onLandscapeChanged,
                            source: widget.from,
                            comicId: widget.comicId,
                          ),
                        ),
                        _ReaderToolbarOverflowButton(
                          items: _buildOverflowItems(
                            context,
                            readSetting: readSetting,
                            cubit: cubit,
                            fitMode: fitMode,
                            inlineView: inlineView,
                            inlineWindow: inlineWindow,
                            secondaryRow: secondaryRow,
                            isAutoScrollPaused:
                                widget.isAutoReadPaused?.call() ?? false,
                            showDownloadEntry: showDownloadEntry,
                            bookTitle: bookTitle,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
          SizedBox(height: isCompactMobile ? 6 : 8),
          if (!showExternalInTopBar)
            Center(child: enhancementIsland)
          else
            Wrap(
              spacing: 8,
              runSpacing: 8,
              crossAxisAlignment: WrapCrossAlignment.center,
              alignment: WrapAlignment.center,
              children: [
                ReaderExternalSourceActions(
                  source: widget.from,
                  comicId: widget.comicId,
                  floatingPill: true,
                ),
                enhancementIsland,
              ],
            ),
        ],
      );
    }

    // 宽屏（>= 1100）：一行横向展开为 4 座独立悬浮岛：
    // [返回岛]  [标题胶囊]  [外部源专属岛(如有)]  [阅读器工具岛]
    return Row(
      children: [
        _buildBackNavIsland(buildIsland),
        const SizedBox(width: 8),
        Expanded(
          child: _buildTitleCapsuleIsland(
            context,
            bookTitle: bookTitle,
            buildIsland: buildIsland,
          ),
        ),
        if (showExternalInTopBar) ...[
          const SizedBox(width: 8),
          buildIsland(
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 6),
              child: ReaderExternalSourceActions(
                source: widget.from,
                comicId: widget.comicId,
              ),
            ),
          ),
        ],
        const SizedBox(width: 8),
        buildIsland(
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            child: SizedBox(
              height: ReaderToolbarMetrics.buttonSize,
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  // 视图组：三块二级面板的入口。
                  if (inlineView) ...[
                    ReaderToolbarGroup(
                      children: [
                        for (final panel in kReaderPrimaryToolbarPanels)
                          ReaderToolbarIconButton(
                            icon: _readerPanelIcon(panel, fitMode),
                            tooltip: t.reader.tapToExpandPanel(
                              label: _readerPanelLabel(panel, fitMode),
                            ),
                            selected: _expandedPanel == panel,
                            onPressed: () => _togglePanel(panel),
                          ),
                      ],
                    ),
                    const SizedBox(width: ReaderToolbarMetrics.gapBetweenGroups),
                  ],

                  // 版式组。
                  _buildLayoutGroup(
                    context,
                    readSetting: readSetting,
                    cubit: cubit,
                    tier: tier,
                  ),
                  const SizedBox(width: ReaderToolbarMetrics.gapBetweenGroups),

                  // 末尾增强 + 窗口 + 更多 + 设置。
                  ReaderToolbarGroup(
                    children: [
                      if (showDownloadEntry && inlineView)
                        ReaderDownloadButton(onDownload: _downloadComic),
                      ReaderToolbarOptionalSlot(
                        gap: ReaderToolbarMetrics.gapWithinGroup,
                        child: ReaderUpscaleStatusChip(
                          availableWidth: chipWidth,
                        ),
                      ),
                      ReaderToolbarOptionalSlot(
                        gap: ReaderToolbarMetrics.gapWithinGroup,
                        child: ReaderTranslatedPageChip(
                          availableWidth: chipWidth,
                        ),
                      ),
                      ReaderToolbarOptionalSlot(
                        gap: ReaderToolbarMetrics.gapWithinGroup,
                        child: ReaderOnlineTranslatedPageChip(
                          availableWidth: chipWidth,
                        ),
                      ),
                      if (inlineWindow && widget.onToggleFullscreen != null)
                        ReaderToolbarIconButton(
                          icon: widget.isDesktopFullscreen
                              ? AppGlyphs.fullscreenExit
                              : AppGlyphs.fullscreen,
                          tooltip: widget.isDesktopFullscreen
                              ? t.reader.exitFullscreen
                              : t.reader.enterFullscreen,
                          onPressed: widget.onToggleFullscreen,
                        ),
                      if (inlineWindow)
                        ReaderToolbarIconButton(
                          icon: AppGlyphs.pin,
                          tooltip: readSetting.topBarPinned
                              ? t.reader.unpinTopBar
                              : t.reader.pinTopBar,
                          selected: readSetting.topBarPinned,
                          onPressed: () => cubit.updateReadSetting(
                            (s) => s.copyWith(topBarPinned: !s.topBarPinned),
                          ),
                        ),
                      _ReaderToolbarOverflowButton(
                        items: _buildOverflowItems(
                          context,
                          readSetting: readSetting,
                          cubit: cubit,
                          fitMode: fitMode,
                          inlineView: inlineView,
                          inlineWindow: inlineWindow,
                          secondaryRow: secondaryRow,
                          isAutoScrollPaused:
                              widget.isAutoReadPaused?.call() ?? false,
                          showDownloadEntry: showDownloadEntry,
                          bookTitle: bookTitle,
                        ),
                      ),
                      ReaderToolbarIconButton(
                        icon: AppGlyphs.sliders,
                        expressiveShape: ExpressiveButtonShape.cookie4Sided,
                        tooltip: t.reader.settings,
                        onPressed: () => showReaderSettingsSheet(
                          context,
                          changePageIndex: widget.changePageIndex,
                          onLandscapeChanged: widget.onLandscapeChanged,
                          source: widget.from,
                          comicId: widget.comicId,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }

  /// 第二行：这一档从主行让出去的那几组，原样搬来常驻。
  Widget _buildSecondaryToolbar({
    required BuildContext context,
    required ReadSettingState readSetting,
    required GlobalSettingCubit cubit,
    required ReaderToolbarTier tier,
    required ReaderFitMode fitMode,
    required String? bookTitle,
    required bool showDownloadEntry,
  }) {
    final children = <Widget>[
      if (!tier.keepsViewControlsInline)
        for (final panel in kReaderPrimaryToolbarPanels)
          ReaderToolbarIconButton(
            icon: _readerPanelIcon(panel, fitMode),
            tooltip: t.reader.tapToExpandPanel(
              label: _readerPanelLabel(panel, fitMode),
            ),
            selected: _expandedPanel == panel,
            onPressed: () => _togglePanel(panel),
          ),
      if (!tier.keepsViewControlsInline && showDownloadEntry)
        ReaderDownloadButton(onDownload: _downloadComic),
      if (!tier.keepsWindowControlsInline && widget.onToggleFullscreen != null)
        ReaderToolbarIconButton(
          icon: widget.isDesktopFullscreen
              ? AppGlyphs.fullscreenExit
              : AppGlyphs.fullscreen,
          tooltip: widget.isDesktopFullscreen
              ? t.reader.exitFullscreen
              : t.reader.enterFullscreen,
          onPressed: widget.onToggleFullscreen,
        ),
      if (!tier.keepsWindowControlsInline)
        ReaderToolbarIconButton(
          icon: AppGlyphs.pin,
          tooltip: readSetting.topBarPinned
              ? t.reader.unpinTopBar
              : t.reader.pinTopBar,
          selected: readSetting.topBarPinned,
          onPressed: () => cubit.updateReadSetting(
            (s) => s.copyWith(topBarPinned: !s.topBarPinned),
          ),
        ),
    ];

    if (children.isEmpty) return const SizedBox.shrink();

    return ReaderToolbarPanelRow(floating: true, children: children);
  }
}
