part of '../video_page_surface.dart';

extension _VideoPageControlsPart on _VideoPageSurfaceState {
  void _togglePin() {
    _updateState(() => _pinned = !_pinned);
    _revealControls();
    if (widget.onControlsPinnedChanged case final callback?) {
      callback(_pinned);
    } else if (widget.participatesInReaderBindings) {
      unawaited(_persistPinned(_pinned));
    }
  }

  Future<void> _persistPinned(bool value) async {
    final store = VideoSettingsStore.instance;
    await store.save((await store.load()).copyWith(controlsPinned: value));
  }

  Future<void> _persistSubtitleStyle(VideoSubtitleStyle style) async {
    final store = VideoSettingsStore.instance;
    await store.save((await store.load()).copyWith(subtitleStyle: style));
  }

  void _publishBottomControls(bool visible) {
    final scope = _bottomControlsScope;
    final controller = _controller;
    if (scope == null || !scope.enabled || controller == null) return;
    if (!widget.active) {
      scope.slot.release(this);
      return;
    }
    scope.slot.publish(
      ReaderVideoControls(
        owner: this,
        isCurrent: () =>
            mounted &&
            widget.active &&
            identical(_controller, controller) &&
            identical(_bottomControlsScope?.slot, scope.slot),
        pinned: _pinned,
        visible: visible,
        panelsOpen: _panelsOpen,
        builder: (embedded, visible) => ListenableBuilder(
          listenable: _controlsState,
          builder: (context, _) =>
              mounted && widget.active && identical(_controller, controller)
              ? VenireActionGlowScope(
                  // The reader hosts these controls outside the video subtree.
                  signal:
                      _isPlaybackActive &&
                          !widget.reduceMotion &&
                          !widget.settings.reduceMotion &&
                          VenireMotionScope.of(context).enableActionGlow
                      ? _glowSignal
                      : null,
                  child: _buildVideoControls(
                    embedded: embedded,
                    visible: visible,
                  ),
                )
              : const SizedBox.shrink(),
        ),
      ),
    );
  }

  bool get _canSwitchBackend =>
      widget.onBackendChanged != null ||
      widget.backend == null ||
      _localBackendOverride != null;

  MediaPlayerBackendKind get _nextBackendKind {
    final current = _activeBackendKind;
    if (current == MediaPlayerBackendKind.rossi) {
      return MediaPlayerBackendKind.fushi;
    }
    if (current == MediaPlayerBackendKind.fushi &&
        _materializedPath != null &&
        _isHttpOrHttps(_materializedPath!)) {
      return MediaPlayerBackendKind.webview;
    }
    return MediaPlayerBackendKind.rossi;
  }

  String _switchBackendLabelFor(MediaPlayerBackendKind next) {
    final labels = _effectiveLabels;
    return switch (next) {
      MediaPlayerBackendKind.rossi => labels.switchToRossi,
      MediaPlayerBackendKind.fushi => labels.switchToFushi,
      MediaPlayerBackendKind.webview => labels.switchToWebView,
    };
  }

  Widget _buildVideoControls({required bool embedded, required bool visible}) {
    final controller = _controller!;
    final transport = _transport!;
    final snapshot = controller.snapshot;
    final labels = _effectiveLabels;
    final canSwitch = _canSwitchBackend;
    final nextBackend = _nextBackendKind;
    final switchBackendLabel = _switchBackendLabelFor(nextBackend);
    return VideoControlOverlay(
      snapshot: snapshot,
      progressUpdates: visible,
      embedded: embedded,
      compact: widget.compactControls,
      onScrubChanged: (scrubbing) =>
          _panelsOpen.setOpen(_scrubPanel, scrubbing),
      controlUpdates: _controlsState,
      controller: controller,
      labels: labels,
      pinned: _pinned,
      panelsOpen: _panelsOpen,
      framePreview: _preview,
      filter: _filter,
      subtitleStyle: _subtitleStyle,
      reduceMotion: widget.reduceMotion || widget.settings.reduceMotion,
      animateWave: widget.animateWave,
      icons: widget.icons,
      activeBackendId: snapshot.backendId,
      onSwitchBackend: canSwitch ? () => _switchBackend(nextBackend) : null,
      switchBackendTooltip: canSwitch ? switchBackendLabel : null,
      actionItems: widget.active
          ? _videoOverlayActions(includeBackendSwitch: false)
          : const <Widget>[],
      onFilterChanged: (next) {
        _updateState(() => _filter = next);
        transport.setFilter(next);
      },
      onSubtitleStyleChanged: (next) {
        _updateState(() => _subtitleStyle = next);
        transport.setSubtitleStyle(next);
        if (widget.participatesInReaderBindings) {
          unawaited(_persistSubtitleStyle(next));
        }
      },
      onTogglePin: _togglePin,
      onScreenshot: _screenshot,
      onFullscreen: widget.onFullscreen,
      onTogglePip: () => _updateState(() => _pip = !_pip),
      onOpenInfo: _showInfo,
      onOpenPlaylist:
          widget.onOpenPlaylist ??
          () => showMediaPlaylistSheet(
            context,
            items: snapshot.playlist,
            currentIndex: snapshot.currentPlaylistIndex,
            onSelected: (index) => controller.selectPlaylistIndex(index),
            labels: labels,
          ),
      onOpenHistory: widget.onOpenHistory ?? _showHistorySheet,
      extraSubtitleTracks: _subtitleOptions,
      onSubtitleSelected: _chooseSubtitle,
      waveform: _waveform,
    );
  }

  Translations get _desktopStrings {
    final locale = Localizations.localeOf(context);
    return (locale.languageCode == 'zh' ? AppLocale.zhCn : AppLocale.enUs)
        .translations;
  }

  void _showFeedback(String message) {
    ScaffoldMessenger.maybeOf(context)
        ?.showSnackBar(SnackBar(content: Text(message)));
  }

  Future<void> _downloadVideo(Future<String?> Function() download) async {
    if (_downloadingVideo) return;
    final strings = _desktopStrings;
    final reveal = widget.onRevealDownload;
    _updateState(() => _downloadingVideo = true);
    try {
      final path = await download();
      if (!mounted) return;
      ScaffoldMessenger.maybeOf(context)?.showSnackBar(
        SnackBar(
          content: Text(path ?? strings.videoDownloadFailed),
          action: path != null && reveal != null
              ? SnackBarAction(
                  label: strings.revealVideoDownload,
                  onPressed: () => reveal(path),
                )
              : null,
        ),
      );
    } on Exception {
      if (mounted) _showFeedback(strings.videoDownloadFailed);
    } finally {
      _updateState(() => _downloadingVideo = false);
    }
  }

  List<Widget> _videoOverlayActions({bool includeBackendSwitch = true}) {
    if (widget.compactControls) return const <Widget>[];
    final showBackendSwitch =
        includeBackendSwitch &&
        _canSwitchBackend &&
        !_sourceUntransferable &&
        !isUntransferableFailureMessage(_controller?.snapshot.failureReason);
    final showTools = _controller?.hasFushiTools == true && _error == null;
    final onDownload = widget.onDownload;
    if (!showBackendSwitch && onDownload == null && !showTools) {
      return const <Widget>[];
    }
    final next = _nextBackendKind;
    final label = _switchBackendLabelFor(next);
    return <Widget>[
      if (onDownload != null)
        M3EIconButton(
          key: const ValueKey('download-current-video'),
          tooltip: _desktopStrings.downloadVideo,
          semanticLabel: _desktopStrings.downloadVideo,
          variant: M3EIconButtonVariant.tonal,
          size: M3EIconButtonSize.xs,
          icon: VenireAutoGlyphIcon.fromIconData(Icons.download),
          onPressed: _downloadingVideo
              ? null
              : () => _downloadVideo(onDownload),
        ),
      if (showTools) _fushiToolsButton(_controller!),
      if (showBackendSwitch)
        M3EIconButton(
          key: const ValueKey('switch-video-backend'),
          tooltip: label,
          semanticLabel: label,
          variant: M3EIconButtonVariant.tonal,
          size: M3EIconButtonSize.xs,
          icon: VenireAutoGlyphIcon.fromIconData(Icons.swap_horiz),
          onPressed: () => _switchBackend(next),
        ),
    ];
  }

  Widget _withBottomActions(Widget child) {
    final actions = _videoOverlayActions();
    if (!widget.active || actions.isEmpty) return child;
    return Stack(
      fit: StackFit.expand,
      children: <Widget>[
        child,
        PositionedDirectional(
          end: 12,
          bottom: 12,
          child: VenireExpressiveThemeBridge(
            child: Row(mainAxisSize: MainAxisSize.min, children: actions),
          ),
        ),
      ],
    );
  }

  Widget _buildVideoPage(BuildContext context) {
    final controller = _controller;
    final transport = _transport;
    final reduceMotion =
        widget.reduceMotion ||
        widget.settings.reduceMotion ||
        MediaQuery.disableAnimationsOf(context);
    final theme = Theme.of(context);
    final colors = theme.colorScheme;

    if (_error != null) {
      return _withBottomActions(
        _buildPlaybackErrorView(context, message: _error!),
      );
    }
    if (controller == null || transport == null) {
      return _withBottomActions(
        ColoredBox(
          color: colors.surface,
          child: Center(
            child: VenireExpressiveThemeBridge(
              child: M3ELoadingIndicator(
                color: colors.primary,
                semanticLabel: _effectiveLabels.play,
              ),
            ),
          ),
        ),
      );
    }

    return Listener(
      onPointerDown: (_) => _revealControls(),
      child: ColoredBox(
        color: Colors.black,
        child: MouseRegion(
          onHover: (_) => _onPointerHover(),
          child: ListenableBuilder(
            listenable: _controlsState,
            child: _videoBody(transport),
            builder: (context, videoBody) {
              final snapshot = controller.snapshot;
              final showControls =
                  _controlsVisible ||
                  !snapshot.playing ||
                  _pinned ||
                  _panelsOpen.value;
              _publishBottomControls(showControls);
              return VenireActionGlowLayer(
                signal: _glowSignal,
                enabled: _isPlaybackActive && !reduceMotion,
                placement: VenireActionGlowPlacement.foreground,
                isPlaying: snapshot.playing,
                pulseKey: VenireTransportPulseKey(
                  songId: snapshot.currentItem?.id ?? widget.target.progressKey,
                  isPlaying: snapshot.playing,
                  queueIndex: snapshot.currentPlaylistIndex,
                ),
                child: Stack(
                  fit: StackFit.expand,
                  children: <Widget>[
                    if (!_pip) videoBody!,
                    if (snapshot.phase != VideoEnginePhase.failed &&
                        (snapshot.buffering ||
                            (snapshot.phase == VideoEnginePhase.prerolling &&
                                snapshot.duration <= Duration.zero)))
                      IgnorePointer(
                        child: Center(
                          child: VenireExpressiveThemeBridge(
                            child: M3ELoadingIndicator(
                              key: const ValueKey('video-buffering-indicator'),
                              color: colors.primary,
                              semanticLabel: _effectiveLabels.buffering,
                            ),
                          ),
                        ),
                      ),
                    if (snapshot.phase == VideoEnginePhase.failed)
                      _buildPlaybackErrorView(
                        context,
                        message: _effectiveLabels.cannotPlay,
                        detail: snapshot.failureReason,
                      ),
                    if (_bottomControlsScope?.enabled != true)
                      Positioned(
                        left: widget.compactControls ? 8 : 12,
                        right: widget.compactControls ? 8 : 12,
                        bottom: widget.compactControls ? 8 : 12,
                        child: IgnorePointer(
                          ignoring: !showControls,
                          child: ExcludeFocus(
                            excluding: !showControls,
                            child: AnimatedOpacity(
                              key: const ValueKey('video-controls-visibility'),
                              opacity: showControls ? 1 : 0,
                              duration: reduceMotion
                                  ? Duration.zero
                                  : const Duration(milliseconds: 200),
                              curve: Curves.easeOutCubic,
                              child: Align(
                                alignment: Alignment.bottomCenter,
                                child: ConstrainedBox(
                                  constraints: const BoxConstraints(
                                    maxWidth: 1080,
                                  ),
                                  child: _buildVideoControls(
                                    embedded: false,
                                    visible: showControls,
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    if (_pip) videoBody!,
                  ],
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}
