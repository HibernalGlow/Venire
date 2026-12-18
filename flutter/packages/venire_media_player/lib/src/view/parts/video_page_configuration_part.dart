part of '../video_page_surface.dart';

class VideoPageTarget {
  const VideoPageTarget({
    required this.sourcePath,
    required this.entryName,
    required this.pageIndex,
    required this.progressKey,
    required this.resolveDirectPath,
    required this.readBytes,
    this.sizeBytes = 0,
    this.siblingEntryNames = const <String>[],
    this.headers = const <String, String>{},
    this.resolveHeaders,
    this.cookieDomain,
    this.allowCollectionCookies = true,
    this.mimeType,
    this.untransferableReason,
  });

  final String sourcePath;
  final String entryName;
  final int pageIndex;
  final String progressKey;
  final Future<String?> Function() resolveDirectPath;
  final Future<Uint8List?> Function() readBytes;
  final int sizeBytes;
  final List<String> siblingEntryNames;

  /// 网络流（http/https）集合级请求头，如 Referer / User-Agent。
  /// 混合来源页面不应通过此字段透传单域 Cookie；请改用 [resolveHeaders]。
  final Map<String, String> headers;

  /// Optional per-resource HTTP header resolver invoked in memory for the
  /// resolved video URL (e.g. mixed-origin `Cookie`, `Referer`, `User-Agent`).
  final FutureOr<Map<String, String>?> Function(String resolvedUri)?
  resolveHeaders;

  /// Optional explicit Cookie domain bound to this media target; any `Cookie`
  /// header whose domain does not match the resolved URL host is dropped.
  final String? cookieDomain;

  /// Whether `Cookie` from collection-wide [headers] is forwarded when
  /// [resolveHeaders] is absent (`false` isolates mixed-origin collections).
  final bool allowCollectionCookies;

  /// Optional MIME content type hint from an extractor (e.g. `video/webm`,
  /// `application/vnd.apple.mpegurl`).
  final String? mimeType;

  /// Optional explicit reason when this target represents an untransferable
  /// browser-only / DRM / MSE media item.
  final String? untransferableReason;

  bool get playable => untransferableReason == null;
}

bool _isNetworkPath(String path) {
  final lower = path.trim().toLowerCase();
  return lower.startsWith('http://') ||
      lower.startsWith('https://') ||
      lower.startsWith('rtsp://') ||
      lower.startsWith('rtmp://') ||
      lower.startsWith('rtmps://') ||
      lower.startsWith('mms://') ||
      lower.startsWith('udp://') ||
      lower.startsWith('rtp://');
}

bool _isHttpOrHttps(String path) {
  final lower = path.trim().toLowerCase();
  return lower.startsWith('http://') || lower.startsWith('https://');
}

MediaPlayerBackendKind? _backendKindForId(String? backendId) {
  if (backendId == null) return null;
  if (backendId.startsWith('rossi.')) return MediaPlayerBackendKind.rossi;
  if (backendId.startsWith('fushi.')) return MediaPlayerBackendKind.fushi;
  if (backendId.startsWith('webview.')) return MediaPlayerBackendKind.webview;
  return null;
}

extension _VideoPageLifecycle on _VideoPageSurfaceState {
  Future<void> _start(int generation) async {
    if (!_isCurrent(generation)) return;
    final target = widget.target;
    final settings = widget.settings;
    final switchSnapshot = _switchSnapshot;
    try {
      resetVideoSubtitleActionState();
      final earlyBlocked = _resolveUntransferableTargetReason(target);
      if (earlyBlocked != null) {
        await widget.playbackHandoff?.release();
        if (!_isCurrent(generation)) return;
        _updateState(() {
          _sourceUntransferable = true;
          _error = earlyBlocked;
        });
        return;
      }

      final preDirect = await target.resolveDirectPath();
      if (!_isCurrent(generation)) return;
      final directBlocked = _resolveUntransferableTargetReason(
        target,
        directPath: preDirect,
      );
      if (directBlocked != null) {
        await widget.playbackHandoff?.release();
        if (!_isCurrent(generation)) return;
        _updateState(() {
          _sourceUntransferable = true;
          _error = directBlocked;
        });
        return;
      }

      final candidateNetworkUri = _isNetworkPath(preDirect ?? '')
          ? preDirect!
          : (_isNetworkPath(target.sourcePath) ? target.sourcePath : null);
      final preResolvedHeaders = candidateNetworkUri != null
          ? await _resolveTargetHeaders(target, candidateNetworkUri)
          : const <String, String>{};
      if (!_isCurrent(generation)) return;

      final handedController = await _claimValidHandoff(
        target: target,
        directPath: preDirect,
        expectedHeaders: preResolvedHeaders,
      );
      if (!_isCurrent(generation)) {
        if (handedController != null) {
          final staleTransport = handedController.transport;
          handedController.dispose();
          await staleTransport?.close();
        }
        return;
      }

      if (handedController != null) {
        final handedKind = _backendKindForId(
          handedController.snapshot.backendId,
        );
        if (handedKind != null && handedKind != settings.playerBackend) {
          _localBackendOverride = handedKind;
        }
      }

      final activeBackendKind = _activeBackendKind;
      final backend = handedController != null
          ? null
          : activeBackendKind == MediaPlayerBackendKind.webview &&
                widget.backend is! WebViewMediaPlayerBackend
          ? const WebViewMediaPlayerBackend()
          : widget.backend ??
                resolveMediaPlayerBackend(
                  kind: activeBackendKind,
                  hardwareDecode: settings.hardwareDecode,
                  deinterlace: settings.deinterlace,
                  fushiProfile: settings.effectiveFushiProfile,
                  resumeMode: settings.resumeMode,
                );
      if (backend is MpvMediaPlayerBackend ||
          backend is FushiExtractedMediaBackend ||
          backend is FushiCompatMediaBackend) {
        initializeVenireMediaKit();
      }
      final transport = _transport =
          handedController?.transport ?? backend!.createTransport();
      if (transport is MpvVideoTransport) {
        transport.tracksRevision.addListener(_onTracksChanged);
        transport.videoController;
      } else if (transport is FushiHostVideoTransport) {
        transport.tracksRevision.addListener(_onTracksChanged);
        transport.videoController;
      }
      final controller =
          handedController ??
          ReaderVideoController(
            host: this,
            progressKey: widget.target.progressKey,
            transport: transport,
            backendId: backend!.backendId,
            playlist: widget.playlist,
            currentPlaylistIndex: widget.currentPlaylistIndex,
            onPlaylistItemRequested: widget.onPlaylistItemRequested,
            rateRuntime: (
              min: widget.settings.minRate,
              max: widget.settings.maxRate,
              step: widget.settings.rateStep,
            ),
          );
      if (handedController != null) {
        handedController.rebindHost(this);
        if (widget.playlist.isNotEmpty ||
            handedController.snapshot.playlist.isNotEmpty) {
          handedController.setPlaylist(
            widget.playlist,
            currentIndex: widget.currentPlaylistIndex,
          );
        }
      }
      _controller = controller;
      _observedPlaying = controller.snapshot.playing;
      controller.addListener(_onPlaybackChanged);
      _syncControlsState(controller);
      if (_isPlaybackActive) _claimActive();
      widget.onControllerChanged?.call(controller);
      _updateState(() {});

      final resolved = await _resolvePlayablePath(
        target,
        preResolvedDirect: preDirect,
      );
      if (!_isCurrent(generation)) return;
      if (resolved == null) {
        if (handedController != null) {
          _controller = null;
          _transport = null;
          widget.onControllerChanged?.call(null);
          _releaseInactive();
          controller.removeListener(_onPlaybackChanged);
          _detachTracksListener(transport);
          controller.dispose();
          await transport.close();
        }
        _updateState(() => _error = _effectiveLabels.noBytes);
        return;
      }
      _materializedPath = resolved;
      final isNetwork = _isNetworkPath(resolved);
      if (_claimed &&
          widget.participatesInReaderBindings &&
          isNetwork &&
          !_isNetworkPath(target.sourcePath)) {
        ActiveVideoScope.instance.updateMediaIdentity(controller, resolved);
      }
      final uri = isNetwork ? resolved : Uri.file(resolved).toString();
      if (widget.enableFramePreview &&
          !isNetwork &&
          transport is! WebViewVideoTransport) {
        _preview = VideoFramePreviewProvider(
          cacheDirectoryResolver: widget.cacheDirectoryResolver,
          createPreviewTransport: () =>
              MpvVideoTransport(hardwareDecode: settings.hardwareDecode),
        )..setSource(uri);
      }
      if (handedController == null) await controller.attach(transport);
      if (!_isCurrent(generation)) return;

      final saved =
          await (widget.progressStore ??
                  _VideoPageSurfaceState._sharedProgressStore)
              .load(target.progressKey);
      if (!_isCurrent(generation)) return;
      final Duration? resumeAt;
      if (switchSnapshot != null) {
        resumeAt = switchSnapshot.currentTime;
      } else if (saved != null && !settings.resumeMode.appliesTo(saved.duration)) {
        resumeAt = null;
      } else if (activeBackendKind == MediaPlayerBackendKind.fushi &&
          saved != null) {
        final resumeMs = resolveEpisodeStart(
          EpisodeStartIntent.initialOpen,
          saved.position.inMilliseconds,
          saved.duration.inMilliseconds,
        );
        resumeAt = resumeMs > 0 ? Duration(milliseconds: resumeMs) : null;
      } else {
        resumeAt = saved?.resumeAt;
      }
      if (handedController == null) {
        final effectiveHeaders = isNetwork
            ? (resolved == candidateNetworkUri
                  ? preResolvedHeaders
                  : await _resolveTargetHeaders(target, resolved))
            : const <String, String>{};
        if (!_isCurrent(generation)) return;
        controller.recordHandoffHeaders(effectiveHeaders);
        await transport.open(
          uri,
          options: VideoOpenOptions(
            autoplay:
                widget.active &&
                (switchSnapshot?.playing ??
                    (widget.settings.autoplay && saved?.isFinished != true)),
            resumeAt: resumeAt,
            hardwareDecode: widget.settings.hardwareDecode,
            deinterlace: widget.settings.deinterlace,
            volume: widget.settings.volumePercent,
            headers: effectiveHeaders,
            mimeType: target.mimeType,
          ),
        );
      }
      if (!_isCurrent(generation)) return;
      if (!widget.active) await transport.pause();
      if (!_isCurrent(generation)) return;
      if (handedController == null) {
        await controller.setVolume(
          switchSnapshot?.volume ?? widget.settings.volumePercent / 100,
        );
        if (switchSnapshot != null) {
          await controller.setPlaybackRate(switchSnapshot.playbackRate);
          await controller.setLoopMode(switchSnapshot.loopMode);
          if (switchSnapshot.seekMode) controller.toggleSeekMode();
          if (switchSnapshot.muted && !controller.snapshot.muted) {
            await controller.toggleMute();
          }
        }
        await transport.setFilter(_filter);
        await transport.setSubtitleStyle(_subtitleStyle);
      } else {
        _syncControlsState(controller);
      }
      if (!_isCurrent(generation)) return;
      if (!isNetwork) {
        await _attachSidecarSubtitles(resolved, generation);
        if (!_isCurrent(generation)) return;
        unawaited(_loadWaveform(resolved));
      }
      if (controller.snapshot.phase != VideoEnginePhase.failed) {
        _switchSnapshot = null;
      }
      _armHideTimer();
    } catch (_) {
      if (_isCurrent(generation)) {
        _updateState(() => _error = _effectiveLabels.cannotPlay);
      }
    }
  }

  Future<Map<String, String>> _resolveTargetHeaders(
    VideoPageTarget target,
    String mediaUrl,
  ) async {
    final perResource = await target.resolveHeaders?.call(mediaUrl);
    return resolveResourceMediaHeaders(
      mediaUrl: mediaUrl,
      collectionHeaders: target.headers,
      resourceHeaders: perResource,
      cookieDomain: target.cookieDomain,
      allowCollectionCookies: target.allowCollectionCookies,
    );
  }

  Future<String?> _resolvePlayablePath(
    VideoPageTarget target, {
    String? preResolvedDirect,
  }) async {
    final direct = preResolvedDirect ?? await target.resolveDirectPath();
    final directPath =
        direct ??
        (_isNetworkPath(target.sourcePath) ? target.sourcePath : null);
    if (directPath != null) {
      _isArchive = false;
      if (_isNetworkPath(directPath)) return directPath;
      if (File(directPath).existsSync()) return directPath;
      return _isNetworkPath(target.sourcePath) ? target.sourcePath : null;
    }
    _isArchive = true;
    final materializer = widget.materializer ?? VideoMaterializer.shared;
    final file = await materializer.materialize(
      sourcePath: target.sourcePath,
      pageIndex: target.pageIndex,
      entryName: target.entryName,
      entrySize: target.sizeBytes,
      readBytes: () async => (await target.readBytes()) ?? Uint8List(0),
    );
    return file.filePath;
  }
}

class VideoPageSettings {
  const VideoPageSettings({
    this.autoplay = true,
    this.controlsPinned = false,
    this.hardwareDecode = true,
    this.minRate = 0.25,
    this.maxRate = 16,
    this.rateStep = 0.25,
    this.subtitleStyle = const VideoSubtitleStyle(),
    this.autoHideMilliseconds = 3000,
    this.volumePercent = 100,
    this.deinterlace = false,
    this.reduceMotion = false,
    this.playerBackend = MediaPlayerBackendKind.rossi,
    this.fushiProfile,
    this.resumeMode = MediaResumeMode.all,
  });

  final bool autoplay;
  final bool controlsPinned;
  final bool hardwareDecode;
  final double minRate;
  final double maxRate;
  final double rateStep;
  final VideoSubtitleStyle subtitleStyle;
  final int autoHideMilliseconds;
  final int volumePercent;
  final bool deinterlace;
  final bool reduceMotion;
  final MediaPlayerBackendKind playerBackend;
  final FushiMpvProfile? fushiProfile;
  final MediaResumeMode resumeMode;

  FushiMpvProfile get effectiveFushiProfile =>
      fushiProfile ??
      FushiMpvProfile(
        hardwareDecode: hardwareDecode,
        deinterlace: deinterlace,
      );
}
