/// Playable reader/page video surface integrating libmpv rendering, zoom canvas, tap zones, and control overlay.
library;

import 'dart:async';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:flutter/services.dart';
import 'package:fushi_video_player/fushi_video_player.dart';
import 'package:media_kit_video/media_kit_video.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'package:venire_media_player/i18n/strings.g.dart';
import 'package:venire_media_player/src/contracts/media_player_contracts.dart';
import 'package:venire_media_player/src/controller/media_kit_runtime.dart';
import 'package:venire_media_player/src/controller/mpv_video_transport.dart';
import 'package:venire_media_player/src/controller/reader_video_controller.dart';
import 'package:venire_media_player/src/controller/video_action_dispatch.dart';
import 'package:venire_media_player/src/controller/webview_video_transport.dart';
import 'package:venire_media_player/src/fushi/fushi_desktop_player.dart';
import 'package:venire_media_player/src/fushi/fushi_host_transport.dart';
import 'package:venire_media_player/src/service/video_frame_preview.dart';
import 'package:venire_media_player/src/service/video_materializer.dart';
import 'package:venire_media_player/src/service/video_poster_service.dart';
import 'package:venire_media_player/src/service/video_progress_store.dart';
import 'package:venire_media_player/src/service/video_waveform_service.dart';
import 'package:venire_media_player/src/subtitle/video_subtitle.dart';
import 'package:venire_media_player/src/view/active_video_scope.dart';
import 'package:venire_media_player/src/view/media_history_sheet.dart';
import 'package:venire_media_player/src/view/media_playlist_sheet.dart';
import 'package:venire_media_player/src/view/reader_video_controls_scope.dart';
import 'package:venire_media_player/src/view/video_control_overlay.dart';
import 'package:venire_media_player/src/view/video_info_sheet.dart';
import 'package:venire_media_player/src/view/webview_video_surface.dart';

part 'parts/video_page_configuration_part.dart';
part 'parts/video_page_controls_part.dart';
part 'parts/video_page_fushi_tools_part.dart';
part 'parts/video_page_webview_part.dart';

class VideoPageSurface extends StatefulWidget {
  const VideoPageSurface({
    super.key,
    required this.target,
    this.labels = const VideoLabels(),
    this.settings = const VideoPageSettings(),
    this.materializer,
    this.cacheDirectoryResolver,
    this.onDownload,
    this.onRevealDownload,
    this.progressStore,
    this.historyStore,
    this.screenshotDirResolver,
    this.icons,
    this.onListEnded,
    this.onFullscreen,
    this.onActiveChanged,
    this.onScreenshotTaken,
    this.onOpenPlaylist,
    this.onOpenHistory,
    this.playlist = const <MediaPlaylistItem>[],
    this.currentPlaylistIndex = -1,
    this.onPlaylistItemRequested,
    this.active = true,
    this.fit = BoxFit.contain,
    this.reduceMotion = false,
    this.animateWave = true,
    this.enableKeyboardShortcuts = false,
    this.enableZoomPan = true,
    this.enableFramePreview = true,
    this.backend,
    this.onBackendChanged,
    this.fushiDesktopPlayer,
    this.onControlsPinnedChanged,
    this.participatesInReaderBindings = true,
    this.compactControls = false,
    this.playbackHandoff,
  });

  final VideoPageTarget target;
  final VideoLabels labels;
  final VideoPageSettings settings;
  final VideoMaterializer? materializer;
  final Future<String> Function()? cacheDirectoryResolver;
  final Future<String?> Function()? onDownload;
  final ValueChanged<String>? onRevealDownload;
  final VideoProgressStore? progressStore;
  final MediaPlaybackHistoryStore? historyStore;
  final ScreenshotDirectoryResolver? screenshotDirResolver;
  final VideoControlIcons? icons;
  final VoidCallback? onListEnded;
  final VoidCallback? onFullscreen;
  final ValueChanged<bool>? onActiveChanged;
  final ValueChanged<String>? onScreenshotTaken;
  final VoidCallback? onOpenPlaylist;
  final VoidCallback? onOpenHistory;
  final List<MediaPlaylistItem> playlist;
  final int currentPlaylistIndex;
  final FutureOr<void> Function(int index, MediaPlaylistItem item)?
  onPlaylistItemRequested;
  final bool active;
  final BoxFit fit;
  final bool reduceMotion;
  final bool animateWave;
  final bool enableKeyboardShortcuts;
  final bool enableZoomPan;
  final bool enableFramePreview;
  final MediaPlayerBackend? backend;
  final ValueChanged<MediaPlayerBackendKind>? onBackendChanged;
  final FushiDesktopPlayer? fushiDesktopPlayer;
  final ValueChanged<bool>? onControlsPinnedChanged;

  /// Whether this surface owns global host bindings while it is active.
  final bool participatesInReaderBindings;

  /// Renders a slim single-row control bar (play/pause, scrub, clock, and
  /// fullscreen/reader handoff) instead of the full reader control sheet.
  final bool compactControls;
  final ReaderPlaybackHandoff? playbackHandoff;

  @override
  State<VideoPageSurface> createState() => _VideoPageSurfaceState();
}

class _VideoPageSurfaceState extends State<VideoPageSurface>
    implements ReaderVideoHost {
  VideoTransport? _transport;
  ReaderVideoController? _controller;
  VideoFramePreviewProvider? _preview;
  final VideoPanelController _panelsOpen = VideoPanelController();
  final ValueNotifier<(ReaderVideoSnapshot, Duration?)> _controlsState =
      ValueNotifier((ReaderVideoSnapshot.empty, null));
  final TransformationController _canvasTransform = TransformationController();

  int _generation = 0;
  Future<void>? _startup;
  String? _error;
  bool _controlsVisible = true;
  bool _pinned = false;
  bool _pip = false;
  Timer? _hideTimer;
  DateTime? _lastHoverReveal;
  bool _observedPlaying = false;
  final Object _infoPanel = Object();
  final Object _historyPanel = Object();
  VideoFilterState _filter = VideoFilterState.neutral;
  VideoSubtitleStyle _subtitleStyle = const VideoSubtitleStyle();

  final FocusNode _activation = FocusNode();
  List<SubtitleCandidate> _sidecarSubtitles = const <SubtitleCandidate>[];
  String? _materializedPath;
  ReaderVideoSnapshot? _switchSnapshot;
  MediaPlayerBackendKind? _localBackendOverride;
  bool _claimed = false;
  bool _downloadingVideo = false;
  bool _handedOff = false;
  ReaderVideoControlsScope? _bottomControlsScope;
  final Object _scrubPanel = Object();

  MediaPlayerBackendKind get _activeBackendKind =>
      _localBackendOverride ?? widget.settings.playerBackend;

  VideoLabels get _effectiveLabels =>
      widget.labels.localizedFor(Localizations.maybeLocaleOf(context));

  void _switchBackend(MediaPlayerBackendKind next) {
    if (widget.onBackendChanged case final callback?) {
      callback(next);
      return;
    }
    if (widget.backend != null || next == _activeBackendKind) return;
    final snapshot = _controller?.backendHandoffSnapshot;
    if (snapshot != null &&
        snapshot.duration > Duration.zero &&
        snapshot.phase != VideoEnginePhase.failed) {
      _switchSnapshot = snapshot;
    }
    _localBackendOverride = next;
    _resetForNewTarget();
  }

  static final SharedPreferencesVideoProgressStore _sharedProgressStore =
      SharedPreferencesVideoProgressStore();
  static final SharedPreferencesMediaPlaybackHistoryStore _sharedHistoryStore =
      SharedPreferencesMediaPlaybackHistoryStore();

  void _claimActive() {
    final controller = _controller;
    if (controller == null || _claimed) return;
    _claimed = true;
    if (widget.participatesInReaderBindings) {
      ActiveVideoScope.instance.claim(
        controller,
        onUiAction: _onUiAction,
        onExport: () => _handedOff = true,
        mediaIdentity: widget.target.sourcePath,
      );
    }
    widget.onActiveChanged?.call(true);
  }

  void _releaseInactive() {
    if (!_claimed) return;
    _claimed = false;
    _bottomControlsScope?.slot.release(this);
    final controller = _controller;
    if (controller != null && widget.participatesInReaderBindings) {
      ActiveVideoScope.instance.release(controller);
    }
    widget.onActiveChanged?.call(false);
  }

  void _onUiAction(String actionId) {
    if (!mounted) return;
    switch (actionId) {
      case BindingVideoAction.toggleControls:
        if (widget.active && _bottomControlsScope?.enabled == true) {
          _bottomControlsScope!.onToggleControls();
          return;
        }
        setState(() => _controlsVisible = !_controlsVisible);
        if (_controlsVisible) _armHideTimer();
      case BindingVideoAction.toggleFullscreen:
        widget.onFullscreen?.call();
    }
  }

  @override
  void initState() {
    super.initState();
    _pinned = widget.settings.controlsPinned;
    _subtitleStyle = widget.settings.subtitleStyle;
    _panelsOpen.addListener(_onPanelsChanged);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _resetForNewTarget();
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final scope = ReaderVideoControlsScope.of(context);
    if (_bottomControlsScope?.slot != scope?.slot || scope?.enabled != true) {
      _bottomControlsScope?.slot.release(this);
    }
    _bottomControlsScope = scope;
  }

  @override
  void didUpdateWidget(VideoPageSurface oldWidget) {
    super.didUpdateWidget(oldWidget);
    final targetChanged =
        oldWidget.target.entryName != widget.target.entryName ||
        oldWidget.target.sourcePath != widget.target.sourcePath ||
        oldWidget.target.progressKey != widget.target.progressKey ||
        !mapEquals(oldWidget.target.headers, widget.target.headers);
    final backendChanged =
        oldWidget.settings.playerBackend != widget.settings.playerBackend ||
        oldWidget.backend?.backendId != widget.backend?.backendId;
    if (oldWidget.settings.playerBackend != widget.settings.playerBackend) {
      _localBackendOverride = null;
    }
    if (targetChanged) {
      _switchSnapshot = null;
    } else if (backendChanged) {
      final snapshot = _controller?.backendHandoffSnapshot;
      if (snapshot != null &&
          snapshot.duration > Duration.zero &&
          snapshot.phase != VideoEnginePhase.failed) {
        _switchSnapshot = snapshot;
      }
    }
    if (targetChanged ||
        backendChanged ||
        oldWidget.settings.hardwareDecode != widget.settings.hardwareDecode ||
        oldWidget.settings.deinterlace != widget.settings.deinterlace) {
      _resetForNewTarget();
    }
    if (oldWidget.settings.controlsPinned != widget.settings.controlsPinned) {
      _pinned = widget.settings.controlsPinned;
      _revealControls();
    }
    if (oldWidget.settings.autoHideMilliseconds !=
        widget.settings.autoHideMilliseconds) {
      _armHideTimer();
    }
    if (oldWidget.playlist != widget.playlist ||
        oldWidget.currentPlaylistIndex != widget.currentPlaylistIndex) {
      _controller?.setPlaylist(
        widget.playlist,
        currentIndex: widget.currentPlaylistIndex,
      );
    }
    if (oldWidget.active && !widget.active) {
      unawaited(_controller?.setPlaying(false));
      _controller?.flushProgress();
      _releaseInactive();
    }
    if (!oldWidget.active && widget.active) _claimActive();
  }

  bool _isCurrent(int generation) => mounted && generation == _generation;

  void _updateState(VoidCallback fn) {
    if (mounted) setState(fn);
  }

  Future<void> _start(int generation) async {
    if (!_isCurrent(generation)) return;
    final target = widget.target;
    final settings = widget.settings;
    final switchSnapshot = _switchSnapshot;
    try {
      resetVideoSubtitleActionState();
      final handoffPayload = widget.playbackHandoff?.claim(target.sourcePath);
      final handedController = handoffPayload is ReaderVideoController
          ? handoffPayload
          : null;
      if (widget.playbackHandoff != null && handedController == null) {
        await widget.playbackHandoff!.release();
      }
      final activeBackendKind = _activeBackendKind;
      final backend =
          activeBackendKind == MediaPlayerBackendKind.webview &&
              widget.backend is! WebViewMediaPlayerBackend
          ? const WebViewMediaPlayerBackend()
          : widget.backend ??
                resolveMediaPlayerBackend(
                  kind: activeBackendKind,
                  hardwareDecode: settings.hardwareDecode,
                  deinterlace: settings.deinterlace,
                );
      if (backend is MpvMediaPlayerBackend ||
          backend is FushiExtractedMediaBackend ||
          backend is FushiCompatMediaBackend) {
        initializeVenireMediaKit();
      }
      final transport = _transport =
          handedController?.transport ?? backend.createTransport();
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
            backendId: backend.backendId,
            playlist: widget.playlist,
            currentPlaylistIndex: widget.currentPlaylistIndex,
            onPlaylistItemRequested: widget.onPlaylistItemRequested,
            rateRuntime: (
              min: widget.settings.minRate,
              max: widget.settings.maxRate,
              step: widget.settings.rateStep,
            ),
          );
      if (handedController != null) controller.rebindHost(this);
      _controller = controller;
      _observedPlaying = controller.snapshot.playing;
      controller.addListener(_onPlaybackChanged);
      if (widget.active) _claimActive();
      setState(() {});

      final resolved = await _resolvePlayablePath(target);
      if (!_isCurrent(generation)) return;
      if (resolved == null) {
        if (mounted) setState(() => _error = _effectiveLabels.noBytes);
        return;
      }
      _materializedPath = resolved;
      final isNetwork = _isNetworkPath(resolved);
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

      final saved = await (widget.progressStore ?? _sharedProgressStore).load(
        target.progressKey,
      );
      if (!_isCurrent(generation)) return;
      final Duration? resumeAt;
      if (switchSnapshot != null) {
        resumeAt = switchSnapshot.currentTime;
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
            headers: isNetwork ? target.headers : const {},
          ),
        );
      }
      if (!_isCurrent(generation)) return;
      if (handedController == null && !widget.active) await transport.pause();
      if (!_isCurrent(generation)) return;
      if (handedController == null) {
        await controller.setVolume(
          switchSnapshot?.volume ?? widget.settings.volumePercent / 100,
        );
      }
      if (switchSnapshot != null && handedController == null) {
        await controller.setPlaybackRate(switchSnapshot.playbackRate);
        await controller.setLoopMode(switchSnapshot.loopMode);
        if (switchSnapshot.seekMode) controller.toggleSeekMode();
        if (switchSnapshot.muted && !controller.snapshot.muted) {
          await controller.toggleMute();
        }
      }
      await transport.setFilter(_filter);
      await transport.setSubtitleStyle(_subtitleStyle);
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
        setState(() => _error = _effectiveLabels.cannotPlay);
      }
    }
  }

  Future<String?> _resolvePlayablePath(VideoPageTarget target) async {
    final direct = await target.resolveDirectPath();
    if (direct != null) {
      _isArchive = false;
      if (_isNetworkPath(direct)) return direct;
      return File(direct).existsSync() ? direct : null;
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

  bool _isArchive = false;

  Future<void> _attachSidecarSubtitles(
    String playablePath,
    int generation,
  ) async {
    final candidates = <SubtitleCandidate>[];
    if (_isArchive) {
      candidates.addAll(
        matchSubtitleNames(
          videoName: widget.target.entryName,
          entryNames: widget.target.siblingEntryNames,
        ).map(
          (c) => SubtitleCandidate(
            path: 'archive:${widget.target.sourcePath}#${c.path}',
            label: c.label,
            language: c.language,
            format: c.format,
          ),
        ),
      );
    } else {
      candidates.addAll(await discoverSidecarSubtitles(playablePath));
    }
    if (!_isCurrent(generation)) return;
    setState(() => _sidecarSubtitles = candidates);
    if (candidates.isEmpty) return;
    final first = candidates.first;
    final transport = _transport;
    if (transport == null) return;
    _activeSidecarId = 'file:${first.path}';
    final landed = first.path.startsWith('archive:')
        ? await _materializeSidecar(first.path)
        : first.path;
    if (landed == null || !_isCurrent(generation)) return;
    final ready = await _prepareSubtitle(landed, first.format);
    if (ready == null || !_isCurrent(generation)) return;
    await transport.addSubtitleFile(ready);
    if (_isCurrent(generation)) setState(() {});
  }

  String? _activeSidecarId;
  VideoWaveformStrip _waveform = VideoWaveformStrip.empty;

  Future<void> _loadWaveform(String path) async {
    final generation = _generation;
    final controller = _controller;
    if (controller == null) return;
    var duration = controller.snapshot.duration;
    if (duration <= Duration.zero) {
      for (var i = 0; i < 20 && duration <= Duration.zero; i++) {
        await Future<void>.delayed(const Duration(milliseconds: 100));
        duration = controller.snapshot.duration;
      }
    }
    if (duration <= Duration.zero) return;
    final strip = await VideoWaveformService.instance.stripFor(path, duration);
    if (!_isCurrent(generation) || _materializedPath != path || strip.isEmpty) {
      return;
    }
    setState(() => _waveform = strip);
  }

  List<VideoMediaTrack> get _subtitleOptions => <VideoMediaTrack>[
    for (final c in _sidecarSubtitles)
      VideoMediaTrack(
        id: 'file:${c.path}',
        title: c.label,
        language: c.language,
        external: true,
        selected: _activeSidecarId == 'file:${c.path}',
      ),
  ];

  Future<void> _chooseSubtitle(String? id) async {
    final transport = _transport;
    if (transport == null) return;
    if (id == null) {
      _activeSidecarId = null;
      await transport.selectSubtitleTrack(null);
      if (mounted) setState(() {});
      return;
    }
    if (!id.startsWith('file:')) {
      _activeSidecarId = null;
      await transport.selectSubtitleTrack(id);
      if (mounted) setState(() {});
      return;
    }
    final marker = id.substring('file:'.length);
    final real = marker.startsWith('archive:')
        ? await _materializeSidecar(marker)
        : marker;
    if (real == null) return;
    final ready = await _prepareSubtitle(real, _sidecarAt(id)?.format ?? 'srt');
    if (ready == null) return;
    _activeSidecarId = id;
    await transport.addSubtitleFile(ready);
    if (mounted) setState(() {});
  }

  Future<String?> _prepareSubtitle(String path, String format) =>
      convertSubtitleFileForEngine(path, format: format);

  SubtitleCandidate? _sidecarAt(String id) {
    for (final candidate in _sidecarSubtitles) {
      if ('file:${candidate.path}' == id) return candidate;
    }
    return null;
  }

  Future<String?> _materializeSidecar(String archiveMarker) async {
    final separator = archiveMarker.indexOf('#');
    if (separator < 0) return null;
    final entry = archiveMarker.substring(separator + 1);
    final bytes = await widget.target.readBytes();
    if (bytes == null) return null;
    final materializer = widget.materializer ?? VideoMaterializer.shared;
    final file = await materializer.materialize(
      sourcePath: widget.target.sourcePath,
      pageIndex: -1,
      entryName: entry,
      entrySize: bytes.lengthInBytes,
      readBytes: () async => bytes,
    );
    return file.filePath;
  }

  void _detachTracksListener(VideoTransport? transport) {
    if (transport is MpvVideoTransport) {
      transport.tracksRevision.removeListener(_onTracksChanged);
    } else if (transport is FushiHostVideoTransport) {
      transport.tracksRevision.removeListener(_onTracksChanged);
    }
  }

  void _resetForNewTarget() {
    final generation = ++_generation;
    final previousStartup = _startup;
    final previousTransport = _transport;
    final previousWasHandedOff = _handedOff;
    _handedOff = false;
    _detachTracksListener(previousTransport);
    final previewClosed = _preview?.dispose();
    _hideTimer?.cancel();
    _releaseInactive();
    _controller?.removeListener(_onPlaybackChanged);
    if (!previousWasHandedOff) _controller?.dispose();
    _controller = null;
    _controlsVisible = true;
    _transport = null;
    _preview = null;
    _error = null;
    _materializedPath = null;
    _sidecarSubtitles = const <SubtitleCandidate>[];
    _activeSidecarId = null;
    _waveform = VideoWaveformStrip.empty;
    _canvasTransform.value = Matrix4.identity();
    _startup =
        () async {
          await previousStartup;
          try {
            await previewClosed;
          } finally {
            if (!previousWasHandedOff) await previousTransport?.close();
          }
        }().onError((_, _) {}).then((_) async {
          if (_isCurrent(generation)) await _start(generation);
        });
  }

  @override
  void onVideoListEnded() => widget.onListEnded?.call();

  Future<void>? _lastProgressSave;
  Future<void>? _lastHistoryRecord;

  @override
  void onVideoProgress(VideoPlaybackProgress progress) {
    final now = DateTime.now();
    final progressFuture = (widget.progressStore ?? _sharedProgressStore).save(
      VideoProgressEntry(
        position: progress.position,
        duration: progress.duration,
        completed: progress.completed,
        updatedAt: now,
      ),
      key: progress.key,
    );
    _lastProgressSave = progressFuture;
    unawaited(progressFuture);
    final historyFuture = (widget.historyStore ?? _sharedHistoryStore).record(
      MediaPlaybackHistoryEntry(
        key: progress.key,
        title: widget.target.entryName,
        source: widget.target.sourcePath,
        position: progress.position,
        duration: progress.duration,
        completed: progress.completed,
        updatedAt: now,
      ),
    );
    _lastHistoryRecord = historyFuture;
    unawaited(historyFuture);
  }

  void _onPlaybackChanged() {
    final controller = _controller;
    if (controller != null) {
      _controlsState.value = (
        controller.snapshot.copyWith(currentTime: Duration.zero),
        controller.markedPointA,
      );
    }
    final playing = _controller?.snapshot.playing ?? false;
    if (_observedPlaying == playing) return;
    _observedPlaying = playing;
    _revealControls();
  }

  void _onPanelsChanged() => _revealControls();

  void _onTracksChanged() {
    if (mounted) setState(() {});
  }

  void _armHideTimer() {
    _hideTimer?.cancel();
    if (!mounted ||
        !_controlsVisible ||
        _pinned ||
        _panelsOpen.value ||
        _controller?.snapshot.playing != true) {
      return;
    }
    _hideTimer = Timer(
      Duration(milliseconds: widget.settings.autoHideMilliseconds),
      () {
        if (!mounted) return;
        if (_controller?.snapshot.playing == true &&
            !_pinned &&
            !_panelsOpen.value) {
          setState(() => _controlsVisible = false);
        }
      },
    );
  }

  void _revealControls() {
    if (!mounted) return;
    _lastHoverReveal = DateTime.now();
    if (_controlsVisible) {
      _armHideTimer();
      return;
    }
    setState(() => _controlsVisible = true);
    _armHideTimer();
  }

  void _onPointerHover() {
    final now = DateTime.now();
    if (_controlsVisible &&
        _lastHoverReveal != null &&
        now.difference(_lastHoverReveal!) < const Duration(milliseconds: 500)) {
      return;
    }
    _revealControls();
  }

  @override
  void dispose() {
    ++_generation;
    _bottomControlsScope?.slot.release(this);
    _hideTimer?.cancel();
    _panelsOpen.removeListener(_onPanelsChanged);
    _panelsOpen.dispose();
    _controlsState.dispose();
    _canvasTransform.dispose();
    _activation.dispose();
    final controller = _controller;
    _releaseInactive();
    controller?.removeListener(_onPlaybackChanged);
    if (!_handedOff) controller?.dispose();
    final progressStore = widget.progressStore ?? _sharedProgressStore;
    final historyStore = widget.historyStore ?? _sharedHistoryStore;
    if (progressStore is SharedPreferencesVideoProgressStore) {
      unawaited(
        (_lastProgressSave ?? Future<void>.value()).whenComplete(
          progressStore.flush,
        ),
      );
    }
    if (historyStore is SharedPreferencesMediaPlaybackHistoryStore) {
      unawaited(
        (_lastHistoryRecord ?? Future<void>.value()).whenComplete(
          historyStore.flush,
        ),
      );
    }
    final startup = _startup;
    final transport = _transport;
    _detachTracksListener(transport);
    final previewClosed = _preview?.dispose();
    unawaited(
      () async {
        await startup;
        try {
          await previewClosed;
        } finally {
          if (!_handedOff) await transport?.close();
        }
      }().onError((_, _) {}),
    );
    super.dispose();
  }

  Future<void> _showInfo() async {
    final controller = _controller;
    if (controller == null) return;
    _panelsOpen.setOpen(_infoPanel, true);
    try {
      await showVideoInfoSheet(
        context,
        controller: controller,
        labels: _effectiveLabels,
        sidecars: _sidecarSubtitles,
      );
    } finally {
      _panelsOpen.setOpen(_infoPanel, false);
    }
  }

  Future<void> _showHistorySheet() async {
    final store = widget.historyStore ?? _sharedHistoryStore;
    final entries = await store.listRecent();
    if (!mounted) return;
    _panelsOpen.setOpen(_historyPanel, true);
    try {
      await showMediaHistorySheet(
        context,
        entries: entries,
        labels: _effectiveLabels,
        onResume: (entry) {
          if (entry.key == widget.target.progressKey) {
            _controller?.seek(entry.resumeAt ?? Duration.zero);
          }
        },
        onRemove: (entry) => unawaited(store.remove(entry.key)),
        onClear: () => unawaited(store.clear()),
      );
    } finally {
      _panelsOpen.setOpen(_historyPanel, false);
    }
  }

  Future<void> _screenshot() async {
    final controller = _controller;
    if (controller == null || _materializedPath == null) return;
    final path = await nextVideoScreenshotPath(
      directoryResolver: widget.screenshotDirResolver,
    );
    final taken = await controller.screenshot(path);
    if (taken != null) widget.onScreenshotTaken?.call(taken);
  }

  KeyEventResult _handleKeyEvent(FocusNode node, KeyEvent event) {
    if (!widget.enableKeyboardShortcuts || event is! KeyDownEvent) {
      return KeyEventResult.ignored;
    }
    final controller = _controller;
    if (controller == null) return KeyEventResult.ignored;
    final key = event.logicalKey;
    if (key == LogicalKeyboardKey.space || key == LogicalKeyboardKey.keyK) {
      unawaited(controller.togglePlay());
      _revealControls();
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowLeft || key == LogicalKeyboardKey.keyJ) {
      unawaited(controller.seekBackward());
      _revealControls();
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowRight ||
        key == LogicalKeyboardKey.keyL) {
      unawaited(controller.seekForward());
      _revealControls();
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowUp) {
      unawaited(controller.setVolume(controller.snapshot.volume + 0.05));
      _revealControls();
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowDown) {
      unawaited(controller.setVolume(controller.snapshot.volume - 0.05));
      _revealControls();
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.keyM) {
      unawaited(controller.toggleMute());
      _revealControls();
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.keyF) {
      widget.onFullscreen?.call();
      _revealControls();
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  Widget _tapZones(Widget child) => Focus(
    focusNode: _activation,
    onKeyEvent: _handleKeyEvent,
    child: LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth;
        return Stack(
          fit: StackFit.expand,
          children: <Widget>[
            child,
            Positioned(
              left: 0,
              width: width * 0.25,
              top: 0,
              bottom: 0,
              child: GestureDetector(
                behavior: HitTestBehavior.translucent,
                onTap: () {
                  if (_activateOnly()) return;
                  _controller?.seekBackward();
                  _revealControls();
                },
              ),
            ),
            Positioned(
              right: 0,
              width: width * 0.25,
              top: 0,
              bottom: 0,
              child: GestureDetector(
                behavior: HitTestBehavior.translucent,
                onTap: () {
                  if (_activateOnly()) return;
                  _controller?.seekForward();
                  _revealControls();
                },
              ),
            ),
            Positioned(
              left: width * 0.25,
              right: width * 0.25,
              top: 0,
              bottom: 0,
              child: GestureDetector(
                behavior: HitTestBehavior.translucent,
                onTap: () {
                  if (_activateOnly()) return;
                  _controller?.togglePlay();
                  _revealControls();
                },
              ),
            ),
          ],
        );
      },
    ),
  );

  bool _activateOnly() {
    if (_activation.hasFocus) return false;
    _activation.requestFocus();
    widget.onActiveChanged?.call(true);
    _revealControls();
    return true;
  }

  Widget _videoBody(VideoTransport transport) {
    if (transport is WebViewVideoTransport) {
      final baseVideo = WebViewVideoSurface.transport(
        key: ObjectKey(transport),
        transport: transport,
        autoplay: widget.settings.autoplay,
        playbackError: _effectiveLabels.cannotPlay,
        fit: widget.fit,
      );
      return _buildVideoCanvas(baseVideo);
    }
    final VideoController? controller = switch (transport) {
      MpvVideoTransport() => transport.videoController,
      FushiHostVideoTransport() => transport.videoController,
      _ => null,
    };
    final baseVideo = controller != null
        ? RepaintBoundary(
            child: Video(
              controller: controller,
              fit: widget.fit,
              controls: NoVideoControls,
            ),
          )
        : const SizedBox.expand();
    return _buildVideoCanvas(baseVideo);
  }

  Widget _buildVideoCanvas(Widget baseVideo) {
    final canvas = widget.enableZoomPan
        ? InteractiveViewer(
            transformationController: _canvasTransform,
            minScale: 1.0,
            maxScale: 4.0,
            child: baseVideo,
          )
        : baseVideo;
    if (!_pip) return _withFushiHoldSpeed(_tapZones(canvas));
    final colors = Theme.of(context).colorScheme;
    return Align(
      alignment: Alignment.bottomRight,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: SizedBox(
          width: 320,
          height: 180,
          child: Material(
            elevation: 12,
            color: colors.surfaceContainerHighest,
            clipBehavior: Clip.antiAlias,
            borderRadius: BorderRadius.circular(16),
            child: Stack(
              children: <Widget>[
                Positioned.fill(child: canvas),
                Positioned(
                  right: 4,
                  top: 4,
                  child: VenireExpressiveThemeBridge(
                    child: M3EIconButton(
                      tooltip: MaterialLocalizations.of(context)
                          .closeButtonTooltip,
                      semanticLabel: MaterialLocalizations.of(context)
                          .closeButtonTooltip,
                      variant: M3EIconButtonVariant.tonal,
                      size: M3EIconButtonSize.xs,
                      icon: const GlyphIcon(AppGlyphs.close),
                      onPressed: () => setState(() => _pip = false),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => _buildVideoPage(context);
}
