part of 'novel_reader_view.dart';

extension _NovelReaderSurfaceHost on _NovelReaderViewState {
  void _bindScope(night_reader.ReaderEmbeddedShellScope scope) {
    final previous = _shellScope;
    if (!identical(previous, scope)) {
      previous?.progress.removeListener(_onNightProgressChanged);
      previous?.controlsVisible.removeListener(_onNightControlsChanged);
      _shellScope = scope;
      scope.progress.addListener(_onNightProgressChanged);
      scope.controlsVisible.addListener(_onNightControlsChanged);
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
    target.setTypography(
      fontSize: prefs.fontSize,
      titleFontSize: prefs.titleFontSize,
      titleSpacing: prefs.titleSpacing,
      lineHeight: prefs.lineHeight,
      letterSpacing: prefs.letterSpacing,
      paragraphSpacing: prefs.paragraphSpacing,
      chapterSpacing: prefs.chapterSpacing,
      textIndent: prefs.indentChars,
    );
    target.setBodyBold(prefs.bodyBold);
    target.setTitleBold(prefs.titleBold);
    target.setTitleCenter(prefs.titleCenter);
    target.setReaderFont(prefs.readerFont);
    target.setPagePadding(
      horizontal: prefs.horizontalPadding,
      top: 0,
      bottom: 0,
    );
    target.setLineChars(prefs.lineChars);
    target.setJustifyText(prefs.justifyText);
    target.setPageTurnOverlap(prefs.pageTurnOverlap);
    target.setPageTurnSpeed(prefs.pageTurnSpeed);
    if (prefs.chineseConvert != _lastSyncedChineseConvert) {
      _lastSyncedChineseConvert = prefs.chineseConvert;
      target.setChineseConvert(prefs.chineseConvert);
    }
    if (target.showIllustrations != prefs.showIllustrations) {
      target.setShowIllustrations(prefs.showIllustrations);
    }
    target.setVolumeKeyPage(prefs.volumeKeyPage);
    target.setVolumeKeyReversed(prefs.volumeKeyReversed);
    final actions = prefs.clickActions;
    for (var i = 0; i < actions.length && i < target.clickActions.length; i++) {
      if (target.clickActions[i] != actions[i]) {
        target.setClickAction(i, actions[i]);
      }
    }
    final normalizedAutoSpeed = (prefs.autoScrollSpeed / 600).clamp(
      ReaderSettingsController.minAutoPageSpeed,
      ReaderSettingsController.maxAutoPageSpeed,
    );
    target.setAutoPageSpeed(normalizedAutoSpeed);
  }

  void _onNightProgressChanged() {
    if (!mounted) return;
    final scope = _shellScope;
    final snap = scope?.progress.value;
    final runtime = scope?.host.runtime;
    if (snap == null || runtime == null) return;
    final offset = _nightDocument.offsetOf(runtime.state.visibleLocation);
    final progress = (snap.bookPercent / 100).clamp(0.0, 1.0);
    _recordBodyProgress(
      offset,
      snap.chapterIndex,
      snap.chapterCount,
      progress,
    );
  }

  void _onNightControlsChanged() {
    _mutateState(() {});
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

    return ColoredBox(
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
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    scope.content,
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
                    ttsActive: _ttsActive,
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
                        if (_ttsActive && _ttsIndex < _ttsSentences.length) ...[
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
                              const speeds = [0.75, 1.0, 1.25, 1.5, 1.75, 2.0];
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
                                      ttsActive: _ttsActive,
                                      onOpenToc: () =>
                                          _openPanel(_ReaderPanel.outline),
                                      onOpenSearch: () =>
                                          _openPanel(_ReaderPanel.search),
                                      onToggleTts: _toggleTts,
                                      onToggleDayNight: scope.onToggleDayNight,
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
        if (down != null && (event.position - down).distanceSquared > slopSquared) {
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
