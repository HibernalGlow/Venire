/// Expressive standalone/embedded player workspace shell using VenireFloatingNavigation.
library;

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'package:venire_media_player/src/contracts/media_player_contracts.dart';
import 'package:venire_media_player/src/controller/reader_video_controller.dart';
import 'package:venire_media_player/src/service/video_frame_preview.dart';
import 'package:venire_media_player/src/service/video_progress_store.dart';
import 'package:venire_media_player/src/view/active_video_scope.dart';
import 'package:venire_media_player/src/view/media_history_sheet.dart';
import 'package:venire_media_player/src/view/media_playlist_sheet.dart';
import 'package:venire_media_player/src/view/video_control_overlay.dart';
import 'package:venire_media_player/src/view/video_info_sheet.dart';

/// Multi-view Expressive media player shell (Player / Files / History) driven by [ReaderVideoController].
class VenireMediaPlayerShell extends StatefulWidget {
  const VenireMediaPlayerShell({
    super.key,
    required this.controller,
    required this.stageBuilder,
    this.labels = const VideoLabels(),
    this.historyEntries = const <MediaPlaybackHistoryEntry>[],
    this.onResumeHistory,
    this.onRemoveHistory,
    this.onClearHistory,
    this.onScreenshot,
    this.onToggleFullscreen,
    this.onTogglePip,
    this.waveform = VideoWaveformStrip.empty,
    this.framePreview,
    this.filter,
    this.onFilterChanged,
    this.subtitleStyle,
    this.onSubtitleStyleChanged,
    this.reduceMotion = false,
    this.animateWave = true,
    this.enableZoomPan = true,
    this.initialPinned = false,
    this.initialQuickTuningOpen = false,
  });

  final ReaderVideoController controller;
  final WidgetBuilder stageBuilder;
  final VideoLabels labels;
  final List<MediaPlaybackHistoryEntry> historyEntries;
  final ValueChanged<MediaPlaybackHistoryEntry>? onResumeHistory;
  final ValueChanged<MediaPlaybackHistoryEntry>? onRemoveHistory;
  final VoidCallback? onClearHistory;
  final Future<void> Function()? onScreenshot;
  final VoidCallback? onToggleFullscreen;
  final VoidCallback? onTogglePip;
  final VideoWaveformStrip waveform;
  final VideoFramePreviewProvider? framePreview;
  final VideoFilterState? filter;
  final ValueChanged<VideoFilterState>? onFilterChanged;
  final VideoSubtitleStyle? subtitleStyle;
  final ValueChanged<VideoSubtitleStyle>? onSubtitleStyleChanged;
  final bool reduceMotion;
  final bool animateWave;
  final bool enableZoomPan;
  final bool initialPinned;
  final bool initialQuickTuningOpen;

  @override
  State<VenireMediaPlayerShell> createState() => _VenireMediaPlayerShellState();
}

class _VenireMediaPlayerShellState extends State<VenireMediaPlayerShell> {
  final VideoPanelController _panelsOpen = VideoPanelController();
  final TransformationController _transformController =
      TransformationController();
  final FocusNode _focusNode = FocusNode();
  final VenireActionGlowSignal _glowSignal = VenireActionGlowSignal();

  int _selectedDestination = 0;
  late bool _pinned = widget.initialPinned;
  late bool _quickTuningOpen = widget.initialQuickTuningOpen;

  @override
  void dispose() {
    _panelsOpen.dispose();
    _transformController.dispose();
    _focusNode.dispose();
    _glowSignal.dispose();
    super.dispose();
  }

  KeyEventResult _onKeyEvent(FocusNode node, KeyEvent event) {
    if (_selectedDestination != 0 || event is! KeyDownEvent) {
      return KeyEventResult.ignored;
    }
    final key = event.logicalKey;
    final controller = widget.controller;
    if (key == LogicalKeyboardKey.space || key == LogicalKeyboardKey.keyK) {
      unawaited(controller.togglePlay());
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowLeft || key == LogicalKeyboardKey.keyJ) {
      unawaited(controller.seekBackward());
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowRight ||
        key == LogicalKeyboardKey.keyL) {
      unawaited(controller.seekForward());
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowUp) {
      unawaited(controller.setVolume(controller.snapshot.volume + 0.05));
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.arrowDown) {
      unawaited(controller.setVolume(controller.snapshot.volume - 0.05));
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.keyM) {
      unawaited(controller.toggleMute());
      return KeyEventResult.handled;
    }
    if (key == LogicalKeyboardKey.keyF) {
      controller.toggleFullscreen();
      widget.onToggleFullscreen?.call();
      return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final labels = widget.labels;
    final effectiveReduceMotion =
        widget.reduceMotion || MediaQuery.disableAnimationsOf(context);

    return VenireExpressiveThemeBridge(
      child: Focus(
        focusNode: _focusNode,
        autofocus: true,
        onKeyEvent: _onKeyEvent,
        child: ListenableBuilder(
          listenable: widget.controller,
          builder: (context, _) {
            final snapshot = widget.controller.snapshot;
            final currentTitle = snapshot.currentItem?.title ?? '';
            return Scaffold(
              backgroundColor: colors.surface,
              body: Column(
                children: <Widget>[
                  Expanded(
                    child: switch (_selectedDestination) {
                      1 => MediaPlaylistView(
                        items: snapshot.playlist,
                        currentIndex: snapshot.currentPlaylistIndex,
                        labels: labels,
                        onSelected: (index) {
                          unawaited(
                            widget.controller.selectPlaylistIndex(index),
                          );
                          setState(() => _selectedDestination = 0);
                          _focusNode.requestFocus();
                        },
                      ),
                      2 => MediaHistoryView(
                        entries: widget.historyEntries,
                        labels: labels,
                        onResume: (entry) {
                          widget.onResumeHistory?.call(entry);
                          setState(() => _selectedDestination = 0);
                          _focusNode.requestFocus();
                        },
                        onRemove: widget.onRemoveHistory,
                        onClear: widget.onClearHistory,
                      ),
                      _ => VenireActionGlowLayer(
                        signal: _glowSignal,
                        enabled: !effectiveReduceMotion,
                        placement: VenireActionGlowPlacement.foreground,
                        isPlaying: snapshot.playing,
                        pulseKey: VenireTransportPulseKey(
                          songId: snapshot.currentItem?.id ?? currentTitle,
                          isPlaying: snapshot.playing,
                          queueIndex: snapshot.currentPlaylistIndex,
                        ),
                        child: Column(
                          children: <Widget>[
                            Padding(
                              padding: const EdgeInsets.fromLTRB(16, 8, 12, 4),
                              child: Row(
                                children: <Widget>[
                                  if (snapshot.playlist.length > 1)
                                    VenireActionGlowTrigger(
                                      enabled: snapshot.hasPreviousItem,
                                      transportTapKind:
                                          VenireTransportTapKind.skipPrevious,
                                      tapDotsLean: -1,
                                      child: M3EIconButton(
                                        tooltip: labels.previousItem,
                                        semanticLabel: labels.previousItem,
                                        variant: M3EIconButtonVariant.standard,
                                        size: M3EIconButtonSize.sm,
                                        icon: const GlyphIcon(
                                          AppGlyphs.skipPrevious,
                                        ),
                                        onPressed: snapshot.hasPreviousItem
                                            ? () => widget.controller
                                                  .previousPlaylistItem()
                                            : null,
                                      ),
                                    ),
                                  Expanded(
                                    child: currentTitle.isEmpty
                                        ? const SizedBox.shrink()
                                        : Text(
                                            currentTitle,
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                            style: theme.textTheme.titleMedium,
                                          ),
                                  ),
                                  if (snapshot.playlist.length > 1)
                                    VenireActionGlowTrigger(
                                      enabled: snapshot.hasNextItem,
                                      transportTapKind:
                                          VenireTransportTapKind.skipNext,
                                      tapDotsLean: 1,
                                      child: M3EIconButton(
                                        tooltip: labels.nextItem,
                                        semanticLabel: labels.nextItem,
                                        variant: M3EIconButtonVariant.standard,
                                        size: M3EIconButtonSize.sm,
                                        icon: const GlyphIcon(AppGlyphs.skipNext),
                                        onPressed: snapshot.hasNextItem
                                            ? () => widget.controller
                                                  .nextPlaylistItem()
                                            : null,
                                      ),
                                    ),
                                  VenireActionGlowTrigger(
                                    glowKind: VenireActionGlowKind.coverHold,
                                    child: M3EIconButton(
                                      key: const ValueKey(
                                        'venire_media_quick_tuning_toggle',
                                      ),
                                      tooltip: labels.playbackRate,
                                      semanticLabel: labels.playbackRate,
                                      variant: _quickTuningOpen
                                          ? M3EIconButtonVariant.filled
                                          : M3EIconButtonVariant.tonal,
                                      size: M3EIconButtonSize.sm,
                                      icon: const GlyphIcon(AppGlyphs.settings),
                                      onPressed: () => setState(
                                        () => _quickTuningOpen =
                                            !_quickTuningOpen,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Expanded(
                              child: VenireNonModalSideDrawer(
                                isOpen: _quickTuningOpen,
                                drawerWidth: 360,
                                variant: VenireNonModalSideDrawerVariant
                                    .landscapeSplit,
                                onDismiss: () =>
                                    setState(() => _quickTuningOpen = false),
                                drawer: _PlayerQuickTuningDrawer(
                                  snapshot: snapshot,
                                  labels: labels,
                                  onRateChanged: (rate) => unawaited(
                                    widget.controller.setPlaybackRate(rate),
                                  ),
                                  onVolumeChanged: (vol) => unawaited(
                                    widget.controller.setVolume(vol / 100.0),
                                  ),
                                  onClose: () =>
                                      setState(() => _quickTuningOpen = false),
                                ),
                                child: Center(
                                  child: widget.enableZoomPan
                                      ? InteractiveViewer(
                                          transformationController:
                                              _transformController,
                                          minScale: 1.0,
                                          maxScale: 4.0,
                                          child: Builder(
                                            builder: widget.stageBuilder,
                                          ),
                                        )
                                      : Builder(builder: widget.stageBuilder),
                                ),
                              ),
                            ),
                            Padding(
                              padding: const EdgeInsets.fromLTRB(12, 6, 12, 6),
                              child: VideoControlOverlay(
                                snapshot: snapshot,
                                controller: widget.controller,
                                labels: labels,
                                pinned: _pinned,
                                panelsOpen: _panelsOpen,
                                waveform: widget.waveform,
                                framePreview: widget.framePreview,
                                filter: widget.filter,
                                onFilterChanged: widget.onFilterChanged,
                                subtitleStyle: widget.subtitleStyle,
                                onSubtitleStyleChanged:
                                    widget.onSubtitleStyleChanged,
                                onScreenshot: widget.onScreenshot,
                                onFullscreen: () {
                                  widget.controller.toggleFullscreen();
                                  widget.onToggleFullscreen?.call();
                                },
                                onTogglePip: widget.onTogglePip,
                                onOpenInfo: () => showVideoInfoSheet(
                                  context,
                                  controller: widget.controller,
                                  labels: labels,
                                ),
                                onOpenPlaylist: () =>
                                    setState(() => _selectedDestination = 1),
                                onOpenHistory: () =>
                                    setState(() => _selectedDestination = 2),
                                onTogglePin: () =>
                                    setState(() => _pinned = !_pinned),
                                reduceMotion: effectiveReduceMotion,
                                animateWave: widget.animateWave,
                              ),
                            ),
                          ],
                        ),
                      ),
                    },
                  ),
                  if (!snapshot.isFullscreen)
                    VenireFloatingNavigation(
                      key: const ValueKey('venire-media-floating-nav'),
                      selectedIndex: _selectedDestination,
                      reduceMotion: effectiveReduceMotion,
                      onDestinationSelected: (index) =>
                          setState(() => _selectedDestination = index),
                      destinations: <VenireFloatingDestination>[
                        VenireFloatingDestination(
                          label: labels.playerTab,
                          icon: const GlyphIcon(AppGlyphs.playCircle),
                          selectedIcon: const GlyphIcon(AppGlyphs.playCircle, fill: 1.0),
                        ),
                        VenireFloatingDestination(
                          label: labels.playlist,
                          icon: const GlyphIcon(AppGlyphs.music),
                          selectedIcon: const GlyphIcon(AppGlyphs.music),
                        ),
                        VenireFloatingDestination(
                          label: labels.history,
                          icon: const GlyphIcon(AppGlyphs.history),
                        ),
                      ],
                    ),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}

class _PlayerQuickTuningDrawer extends StatelessWidget {
  const _PlayerQuickTuningDrawer({
    required this.snapshot,
    required this.labels,
    required this.onRateChanged,
    required this.onVolumeChanged,
    required this.onClose,
  });

  final ReaderVideoSnapshot snapshot;
  final VideoLabels labels;
  final ValueChanged<double> onRateChanged;
  final ValueChanged<int> onVolumeChanged;
  final VoidCallback onClose;

  static const _rateStops = <double>[0.5, 1.0, 1.25, 1.5, 2.0, 3.0];
  static const _volumeStops = <int>[0, 25, 50, 75, 100];

  static double _closestRate(double value) => _rateStops.reduce(
    (a, b) => (a - value).abs() <= (b - value).abs() ? a : b,
  );

  static int _closestVolume(int value) => _volumeStops.reduce(
    (a, b) => (a - value).abs() <= (b - value).abs() ? a : b,
  );

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final selectedRate = _closestRate(snapshot.playbackRate);
    final selectedVolume = _closestVolume((snapshot.volume * 100).round());

    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  labels.playbackRate,
                  style: theme.textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              M3EIconButton(
                key: const ValueKey('venire_media_quick_tuning_close'),
                variant: M3EIconButtonVariant.standard,
                size: M3EIconButtonSize.sm,
                icon: const GlyphIcon(AppGlyphs.close),
                onPressed: onClose,
              ),
            ],
          ),
          const SizedBox(height: 12),
          VenireMetaphorSegmentedSlider<double, int>(
            title: labels.speed,
            variant: VenireMetaphorVariant.morphTrail,
            selectedValue: selectedRate,
            stops: const [
              VenireMetaphorStop(value: 0.5, label: '0.5x', headline: '0.5', subtitle: 'x'),
              VenireMetaphorStop(value: 1.0, label: '1.0x', headline: '1.0', subtitle: 'x'),
              VenireMetaphorStop(value: 1.25, label: '1.25x', headline: '1.25', subtitle: 'x'),
              VenireMetaphorStop(value: 1.5, label: '1.5x', headline: '1.5', subtitle: 'x'),
              VenireMetaphorStop(value: 2.0, label: '2.0x', headline: '2.0', subtitle: 'x'),
              VenireMetaphorStop(value: 3.0, label: '3.0x', headline: '3.0', subtitle: 'x'),
            ],
            onChanged: onRateChanged,
          ),
          const SizedBox(height: 14),
          VenireMetaphorSegmentedSlider<int, int>(
            title: labels.volume,
            variant: VenireMetaphorVariant.dotMatrixDensity,
            selectedValue: selectedVolume,
            stops: const [
              VenireMetaphorStop(value: 0, label: '0%', headline: '0', subtitle: '%'),
              VenireMetaphorStop(value: 25, label: '25%', headline: '25', subtitle: '%'),
              VenireMetaphorStop(value: 50, label: '50%', headline: '50', subtitle: '%'),
              VenireMetaphorStop(value: 75, label: '75%', headline: '75', subtitle: '%'),
              VenireMetaphorStop(value: 100, label: '100%', headline: '100', subtitle: '%'),
            ],
            onChanged: onVolumeChanged,
          ),
        ],
      ),
    );
  }
}
