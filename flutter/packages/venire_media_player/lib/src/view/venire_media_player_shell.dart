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

  @override
  State<VenireMediaPlayerShell> createState() => _VenireMediaPlayerShellState();
}

class _VenireMediaPlayerShellState extends State<VenireMediaPlayerShell> {
  final VideoPanelController _panelsOpen = VideoPanelController();
  final TransformationController _transformController =
      TransformationController();
  final FocusNode _focusNode = FocusNode();

  int _selectedDestination = 0;
  late bool _pinned = widget.initialPinned;

  @override
  void dispose() {
    _panelsOpen.dispose();
    _transformController.dispose();
    _focusNode.dispose();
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
                      _ => Column(
                        children: <Widget>[
                          if (currentTitle.isNotEmpty)
                            Padding(
                              padding: const EdgeInsets.fromLTRB(
                                16,
                                8,
                                16,
                                4,
                              ),
                              child: Row(
                                children: <Widget>[
                                  if (snapshot.playlist.length > 1)
                                    M3EIconButton(
                                      tooltip: labels.previousItem,
                                      semanticLabel: labels.previousItem,
                                      variant: M3EIconButtonVariant.standard,
                                      size: M3EIconButtonSize.sm,
                                      icon: const GlyphIcon(AppGlyphs.skipPrevious),
                                      onPressed: snapshot.hasPreviousItem
                                          ? () => widget.controller
                                                .previousPlaylistItem()
                                          : null,
                                    ),
                                  Expanded(
                                    child: Text(
                                      currentTitle,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: theme.textTheme.titleMedium,
                                    ),
                                  ),
                                  if (snapshot.playlist.length > 1)
                                    M3EIconButton(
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
                                ],
                              ),
                            ),
                          Expanded(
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
