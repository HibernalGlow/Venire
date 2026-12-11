part of 'novel_reader_view.dart';

extension _NovelReaderSurfaceHost on _NovelReaderViewState {
  void _bindScope(night_reader.ReaderEmbeddedShellScope scope) {
    final previous = _shellScope;
    // ReaderPage 每次 build 都会新建 scope，但 host / progress / controlsVisible
    // 在整个会话内不变。只有 host 换了才重绑；否则每次翻页触发的重建都会重建
    // 书签同步桥（重新拉后端 + upsertAll → 内核 marks 全量重算）并重推全部设置。
    if (previous != null && identical(previous.host, scope.host)) {
      _shellScope = scope;
      _attachKernelTts(scope.host.tts);
      return;
    }
    {
      previous?.progress.removeListener(_onNightProgressChanged);
      previous?.controlsVisible.removeListener(_onNightControlsChanged);
      previous?.menuStatus.removeListener(_onNightMenuStatusChanged);
      previous?.host.settings.removeListener(_onNightSettingsChanged);
      _shellScope = scope;
      // 内核 loadSettings()（启动或从完整设置页返回）会用它自己存的值覆盖，
      // 这里每次变动后把 Venire 偏好重推一遍；值相同时同步函数不会写入。
      scope.host.settings.addListener(_onNightSettingsChanged);
      scope.progress.addListener(_onNightProgressChanged);
      scope.controlsVisible.addListener(_onNightControlsChanged);
      scope.menuStatus.addListener(_onNightMenuStatusChanged);
      _attachKernelTts(scope.host.tts);
      _marksBridge?.dispose();
      _marksBridge = null;
      final marksSync = widget.request?.sessionDelegate?.marksSync;
      if (marksSync != null) {
        final deps = scope.host.dependencies;
        final bridge = NightReaderMarksBridge(
          sync: marksSync,
          book: _nightDocument.book,
          bookmarkDao: deps.bookmarkDao,
          highlightDao: deps.highlightDao,
        );
        _marksBridge = bridge;
        unawaited(bridge.start());
      }
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        _syncPreferencesToNightReader(scope.host.settings);
      });
    }
  }

  void _syncPreferencesToNightReader(ReaderSettingsController target) {
    final prefs = widget.preferences;
    // 仅在排版字段实际变化时才推送，避免修改音量键/九宫格等交互设置时触发排版写入或重排。
    final fontSizeChanged = (target.fontSize - prefs.fontSize).abs() >= 0.001;
    final titleFontSizeChanged =
        (target.titleFontSize - prefs.titleFontSize).abs() >= 0.001;
    final titleSpacingChanged =
        (target.titleSpacing - prefs.titleSpacing).abs() >= 0.001;
    final lineHeightChanged =
        (target.lineHeight - prefs.lineHeight).abs() >= 0.001;
    final letterSpacingChanged =
        (target.letterSpacing - prefs.letterSpacing).abs() >= 0.001;
    final paragraphSpacingChanged =
        (target.paragraphSpacing - prefs.paragraphSpacing).abs() >= 0.001;
    final chapterSpacingChanged =
        (target.chapterSpacing - prefs.chapterSpacing).abs() >= 0.001;
    final textIndentChanged = target.textIndent != prefs.indentChars;
    if (fontSizeChanged ||
        titleFontSizeChanged ||
        titleSpacingChanged ||
        lineHeightChanged ||
        letterSpacingChanged ||
        paragraphSpacingChanged ||
        chapterSpacingChanged ||
        textIndentChanged) {
      target.setTypography(
        fontSize: fontSizeChanged ? prefs.fontSize : null,
        titleFontSize: titleFontSizeChanged ? prefs.titleFontSize : null,
        titleSpacing: titleSpacingChanged ? prefs.titleSpacing : null,
        lineHeight: lineHeightChanged ? prefs.lineHeight : null,
        letterSpacing: letterSpacingChanged ? prefs.letterSpacing : null,
        paragraphSpacing: paragraphSpacingChanged
            ? prefs.paragraphSpacing
            : null,
        chapterSpacing: chapterSpacingChanged ? prefs.chapterSpacing : null,
        textIndent: textIndentChanged ? prefs.indentChars : null,
      );
    }
    if (target.bodyBold != prefs.bodyBold) {
      target.setBodyBold(prefs.bodyBold);
    }
    if (target.titleBold != prefs.titleBold) {
      target.setTitleBold(prefs.titleBold);
    }
    if (target.titleCenter != prefs.titleCenter) {
      target.setTitleCenter(prefs.titleCenter);
    }
    if (target.readerFont != prefs.readerFont) {
      target.setReaderFont(prefs.readerFont);
    }
    final clampedPadding = prefs.horizontalPadding
        .clamp(
          ReaderSettingsController.minPagePadding,
          ReaderSettingsController.maxPagePadding,
        )
        .toDouble();
    if ((target.paddingHorizontal - clampedPadding).abs() >= 0.001 ||
        target.paddingTop != 0 ||
        target.paddingBottom != 0) {
      target.setPagePadding(horizontal: clampedPadding, top: 0, bottom: 0);
    }
    if (target.lineChars != prefs.lineChars) {
      target.setLineChars(prefs.lineChars);
    }
    if (target.justifyText != prefs.justifyText) {
      target.setJustifyText(prefs.justifyText);
    }
    if (target.pageTurnOverlap != prefs.pageTurnOverlap) {
      target.setPageTurnOverlap(prefs.pageTurnOverlap);
    }
    if (target.pageTurnSpeed != prefs.pageTurnSpeed) {
      target.setPageTurnSpeed(prefs.pageTurnSpeed);
    }
    if (target.chineseConvert != prefs.chineseConvert) {
      target.setChineseConvert(prefs.chineseConvert);
    }
    if (target.showIllustrations != prefs.showIllustrations) {
      target.setShowIllustrations(prefs.showIllustrations);
    }
    if (target.volumeKeyPage != prefs.volumeKeyPage) {
      target.setVolumeKeyPage(prefs.volumeKeyPage);
    }
    if (target.volumeKeyReversed != prefs.volumeKeyReversed) {
      target.setVolumeKeyReversed(prefs.volumeKeyReversed);
    }
    target.setClickActions(prefs.clickActions);
    final normalizedAutoSpeed = (prefs.autoScrollSpeed / 600).clamp(
      ReaderSettingsController.minAutoPageSpeed,
      ReaderSettingsController.maxAutoPageSpeed,
    );
    if ((target.autoPageSpeed - normalizedAutoSpeed).abs() >= 0.001) {
      target.setAutoPageSpeed(normalizedAutoSpeed);
    }
  }

  void _onNightSettingsChanged() {
    final scope = _shellScope;
    if (!mounted || scope == null) return;
    _syncPreferencesToNightReader(scope.host.settings);
  }

  void _onNightProgressChanged() {
    if (!mounted) return;
    _ensureRust();
    final scope = _shellScope;
    final snap = scope?.progress.value;
    final runtime = scope?.host.runtime;
    if (snap == null || runtime == null) return;
    final offset = _nightDocument.offsetOf(runtime.state.visibleLocation);
    final progress = (snap.bookPercent / 100).clamp(0.0, 1.0);
    _recordBodyProgress(offset, snap.chapterIndex, snap.chapterCount, progress);
  }

  void _onNightControlsChanged() {
    _mutateState(() {});
  }

  void _attachKernelTts(ReaderTtsController? tts) {
    if (identical(_boundKernelTts, tts)) return;
    _boundKernelTts?.removeListener(_onNightTtsChanged);
    _boundKernelTts = tts;
    tts?.addListener(_onNightTtsChanged);
  }

  void _onNightMenuStatusChanged() {
    _attachKernelTts(_shellScope?.host.tts);
    _mutateState(() {});
  }

  void _onNightTtsChanged() {
    _mutateState(() {});
  }

  String _kernelTtsPreviewText(ReaderTtsController tts) {
    final highlight = tts.currentHighlight;
    if (highlight != null &&
        highlight.chapterIndex >= 0 &&
        highlight.chapterIndex < _nightDocument.pages.length) {
      final text = _nightDocument
          .pages[highlight.chapterIndex]
          .withoutImages
          .displayText;
      final start = highlight.sentenceStart.clamp(0, text.length);
      final end = highlight.sentenceEnd.clamp(start, text.length);
      final snippet = text.substring(start, end).replaceAll('\n', ' ').trim();
      if (snippet.isNotEmpty) return snippet;
    }
    return tts.isPlaying ? '正在准备朗读…' : '朗读已暂停';
  }

  Widget _buildExpressiveShell(
    BuildContext context,
    night_reader.ReaderEmbeddedShellScope scope,
  ) {
    _bindScope(scope);
    final prefs = widget.preferences;
    final req = widget.request;
    final delegate = req?.sessionDelegate;
    final paper = scope.backgroundColor;
    final ink = scope.textColor;
    final isDarkPaper =
        ThemeData.estimateBrightnessForColor(paper) == Brightness.dark;
    final canPop = ModalRoute.of(context)?.canPop ?? false;
    final controlsVisible = scope.controlsVisible.value;
    final chromeVisible = controlsVisible && _activePanel == null;
    final isAutoPaging = scope.host.autoPage?.isRunning ?? false;
    final progressPct = '${(_progress * 100).clamp(0, 100).round()}%';
    final progressPillText = progressPct;
    final onToggleBookmark = _wrapAsyncToggle(
      delegate?.onToggleBookmark,
      (v) => _bookmarked = v,
    );
    final onToggleKeep = _wrapAsyncToggle(
      delegate?.onToggleKeep,
      (v) => _kept = v,
    );
    final onToggleWatchLater = _wrapAsyncToggle(
      delegate?.onToggleWatchLater,
      (v) => _watchLater = v,
    );
    final insets = MediaQuery.paddingOf(context);

    return VenireExpressiveThemeBridge(
      child: ColoredBox(
        color: paper,
        child: LayoutBuilder(
          builder: (context, constraints) {
            final isWide = constraints.maxWidth >= 720;
            return Stack(
              fit: StackFit.expand,
              children: [
                Padding(
                  padding: EdgeInsets.fromLTRB(
                    insets.left,
                    insets.top + 26,
                    insets.right,
                    insets.bottom + 24,
                  ),
                  child: ClipRect(
                    child: LayoutBuilder(
                      builder: (context, viewportConstraints) {
                        final viewportW = viewportConstraints.maxWidth;
                        _viewportWidthPx = viewportW;
                        final pageContent = RepaintBoundary(
                          child: scope.content,
                        );
                        return Stack(
                          fit: StackFit.expand,
                          children: [
                            AnimatedBuilder(
                              animation: _pageSlideController,
                              child: pageContent,
                              builder: (context, child) {
                                // 始终包一层 Transform：层级一变正文子树会被重挂，
                                // 引擎随之重新 restore，期间的翻页命令会被丢弃。
                                return Transform.translate(
                                  offset: Offset(_pageOffsetPx, 0),
                                  child: child,
                                );
                              },
                            ),
                            if (controlsVisible || _activePanel != null)
                              _ControlsDismissOverlay(
                                onDismiss: () {
                                  if (_activePanel != null) {
                                    _closePanel();
                                  } else {
                                    scope.host.menu.dismissControls();
                                  }
                                },
                              ),
                          ],
                        );
                      },
                    ),
                  ),
                ),
                if (!controlsVisible)
                  Positioned(
                    top: 0,
                    left: 0,
                    right: (req?.reserveTopTrailingSpace ?? false) ? 156 : 0,
                    child: NovelReaderAmbientBar(
                      leftText: _currentChapterTitle(),
                      rightText: prefs.readingMode.label,
                      inkColor: ink,
                      isTop: true,
                      onTap: () => scope.host.menu.showControls(),
                    ),
                  ),
                if (!controlsVisible)
                  Positioned(
                    bottom: 0,
                    left: 0,
                    right: 0,
                    child: NovelReaderAmbientBar(
                      leftText: isAutoPaging
                          ? '自动滚屏中 · 点击暂停'
                          : (req?.authorName ?? ''),
                      rightText: progressPct,
                      inkColor: ink,
                      isTop: false,
                      onTap: () {
                        if (isAutoPaging) {
                          scope.coordinator.toggleAutoPage();
                        } else {
                          scope.host.menu.showControls();
                        }
                      },
                    ),
                  ),
                Align(
                  alignment: Alignment.topLeft,
                  child: NovelFloatingHeaderPill(
                    visible: controlsVisible,
                    title: req?.title ?? '小说阅读器',
                    authorName: req?.authorName,
                    seriesTitle: req?.seriesTitle,
                    reserveTopTrailingSpace:
                        req?.reserveTopTrailingSpace ?? false,
                    canPop: canPop,
                    onBack: scope.onExit,
                    onOpenAuthor: delegate?.onOpenAuthor,
                    onOpenSeriesToc: req?.onOpenSeriesToc,
                    onOpenInBubble: delegate?.onOpenInBubble,
                  ),
                ),
                if (isWide)
                  Align(
                    alignment: Alignment.centerRight,
                    child: NovelFloatingSideRail(
                      visible: chromeVisible,
                      isDarkPaper: isDarkPaper,
                      bookmarked: _bookmarked,
                      kept: _kept,
                      watchLater: _watchLater,
                      marksCount: _marks.length,
                      ttsActive: _isTtsActive,
                      hasSeries: (req?.seriesTitle ?? '').isNotEmpty,
                      onOpenToc: () => _openPanel(_ReaderPanel.outline),
                      onOpenSearch: () => _openPanel(_ReaderPanel.search),
                      onOpenMarks: () => _openPanel(_ReaderPanel.marks),
                      onToggleTts: _toggleTts,
                      onToggleDayNight: scope.onToggleDayNight,
                      onOpenTypography: () => _openPanel(_ReaderPanel.settings),
                      onOpenMore: () => _openPanel(_ReaderPanel.more),
                      onToggleBookmark: onToggleBookmark,
                      onToggleKeep: onToggleKeep,
                      onToggleWatchLater: onToggleWatchLater,
                      onOpenSeriesToc: req?.onOpenSeriesToc,
                    ),
                  ),
                Align(
                  alignment: Alignment.bottomCenter,
                  child: SafeArea(
                    top: false,
                    child: Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          if (scope.host.tts case final kernelTts?
                              when kernelTts.phase != ReaderTtsPhase.idle) ...[
                            NovelTtsFloatingPill(
                              playing: kernelTts.isPlaying,
                              previewText: _kernelTtsPreviewText(kernelTts),
                              speed: prefs.ttsSpeed,
                              onPrev: kernelTts.canSkipSentence
                                  ? () => unawaited(
                                      kernelTts.skipToPreviousSentence(),
                                    )
                                  : null,
                              onPlayPause: () => unawaited(kernelTts.toggle()),
                              onNext: kernelTts.canSkipSentence
                                  ? () => unawaited(
                                      kernelTts.skipToNextSentence(),
                                    )
                                  : null,
                              onCycleSpeed: () {
                                const speeds = [
                                  0.75,
                                  1.0,
                                  1.25,
                                  1.5,
                                  1.75,
                                  2.0,
                                ];
                                final i = speeds.indexWhere(
                                  (s) => (s - prefs.ttsSpeed).abs() < 0.05,
                                );
                                prefs.setTtsSpeed(
                                  speeds[(i + 1) % speeds.length],
                                );
                              },
                              onOpenVoiceSettings: () => _openPanel(
                                _ReaderPanel.settings,
                                settingsSection: 2,
                              ),
                              onClose: () => unawaited(kernelTts.stop()),
                            ),
                            const SizedBox(height: 8),
                          ] else if (_ttsActive &&
                              _ttsIndex < _ttsSentences.length) ...[
                            NovelTtsFloatingPill(
                              playing: _ttsPlaying,
                              sentenceIndex: _ttsIndex,
                              sentenceCount: _ttsSentences.length,
                              previewText: _ttsSentences[_ttsIndex].text,
                              speed: prefs.ttsSpeed,
                              onPrev: _ttsIndex > 0
                                  ? () {
                                      _mutateState(() => _ttsIndex--);
                                      _jumpToOffset(
                                        _ttsSentences[_ttsIndex].start,
                                      );
                                      if (_ttsPlaying) _scheduleTtsTick();
                                    }
                                  : null,
                              onPlayPause: () {
                                if (_ttsPlaying) {
                                  _stopTts();
                                } else {
                                  _mutateState(() => _ttsPlaying = true);
                                  _scheduleTtsTick();
                                }
                              },
                              onNext: _ttsIndex + 1 < _ttsSentences.length
                                  ? () {
                                      _mutateState(() => _ttsIndex++);
                                      _jumpToOffset(
                                        _ttsSentences[_ttsIndex].start,
                                      );
                                      if (_ttsPlaying) _scheduleTtsTick();
                                    }
                                  : null,
                              onCycleSpeed: () {
                                const speeds = [
                                  0.75,
                                  1.0,
                                  1.25,
                                  1.5,
                                  1.75,
                                  2.0,
                                ];
                                final i = speeds.indexWhere(
                                  (s) => (s - prefs.ttsSpeed).abs() < 0.05,
                                );
                                prefs.setTtsSpeed(
                                  speeds[(i + 1) % speeds.length],
                                );
                              },
                              onOpenVoiceSettings: () => _openPanel(
                                _ReaderPanel.settings,
                                settingsSection: 2,
                              ),
                              onClose: () => _stopTts(hideBar: true),
                            ),
                            const SizedBox(height: 8),
                          ],
                          AnimatedSlide(
                            offset: chromeVisible
                                ? Offset.zero
                                : const Offset(0, 0.8),
                            duration: const Duration(milliseconds: 260),
                            curve: const Cubic(0.22, 1.0, 0.36, 1.0),
                            child: AnimatedOpacity(
                              opacity: chromeVisible ? 1 : 0,
                              duration: const Duration(milliseconds: 180),
                              child: IgnorePointer(
                                ignoring: !chromeVisible,
                                child: Column(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    NovelFloatingScrubberCapsule(
                                      progress: _progress,
                                      progressPillText: progressPillText,
                                      paperColor: paper,
                                      imageMarkers: _imageMarkers,
                                      request: req,
                                      onScrubProgress: _scrubProgress,
                                      onJumpToMarker: _jumpToImageMarker,
                                      onPrevChapter: req?.onOpenPrevChapter,
                                      onNextChapter: req?.onOpenNextChapter,
                                    ),
                                    if (!isWide) ...[
                                      const SizedBox(height: 8),
                                      NovelCompactFloatingToolbar(
                                        isDarkPaper: isDarkPaper,
                                        bookmarked: _bookmarked,
                                        ttsActive: _isTtsActive,
                                        onOpenToc: () =>
                                            _openPanel(_ReaderPanel.outline),
                                        onOpenSearch: () =>
                                            _openPanel(_ReaderPanel.search),
                                        onToggleTts: _toggleTts,
                                        onToggleDayNight:
                                            scope.onToggleDayNight,
                                        onOpenMore: () =>
                                            _openPanel(_ReaderPanel.more),
                                        onOpenTypography: () =>
                                            _openPanel(_ReaderPanel.settings),
                                        onToggleBookmark: onToggleBookmark,
                                      ),
                                    ],
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
                if (_activePanel != null) _buildActiveSheet(isWide),
              ],
            );
          },
        ),
      ),
    );
  }

  void _sendHostProgress(
    void Function(int, int) callback,
    int page,
    int total,
  ) {
    if (_lastHostProgress == (page, total)) return;
    _lastHostProgress = (page, total);
    callback(page, total);
  }
}

class _ControlsDismissOverlay extends StatefulWidget {
  const _ControlsDismissOverlay({required this.onDismiss});

  final VoidCallback onDismiss;

  @override
  State<_ControlsDismissOverlay> createState() =>
      _ControlsDismissOverlayState();
}

class _ControlsDismissOverlayState extends State<_ControlsDismissOverlay> {
  int? _pointer;
  Offset? _downPosition;
  bool _dismissed = false;

  @override
  Widget build(BuildContext context) {
    final slop =
        MediaQuery.maybeGestureSettingsOf(context)?.touchSlop ?? kTouchSlop;
    final slopSquared = slop * slop;
    return Listener(
      behavior: HitTestBehavior.translucent,
      onPointerDown: (event) {
        if (event.buttons != kPrimaryButton || _pointer != null) {
          _pointer = null;
          _downPosition = null;
          _dismissed = false;
          return;
        }
        _pointer = event.pointer;
        _downPosition = event.position;
        _dismissed = false;
      },
      onPointerMove: (event) {
        if (event.pointer != _pointer || _dismissed) return;
        final down = _downPosition;
        if (down != null &&
            (event.position - down).distanceSquared > slopSquared) {
          _dismissed = true;
          widget.onDismiss();
        }
      },
      onPointerUp: (event) {
        if (event.pointer != _pointer) return;
        final down = _downPosition;
        final shouldDismiss =
            !_dismissed &&
            down != null &&
            (event.position - down).distanceSquared <= slopSquared;
        _pointer = null;
        _downPosition = null;
        _dismissed = false;
        if (shouldDismiss) widget.onDismiss();
      },
      onPointerCancel: (event) {
        if (event.pointer == _pointer) {
          _pointer = null;
          _downPosition = null;
          _dismissed = false;
        }
      },
      child: const SizedBox.expand(),
    );
  }
}
