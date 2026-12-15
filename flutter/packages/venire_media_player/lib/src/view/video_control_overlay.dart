/// Expressive media control overlay using M3E controls, Venire theme bridge, and MenuAnchor popovers.
library;

import 'dart:async';
import 'dart:io';
import 'dart:math' as math;
import 'dart:ui' show PointerDeviceKind;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'package:venire_media_player/src/contracts/media_player_contracts.dart';
import 'package:venire_media_player/src/controller/reader_video_controller.dart';
import 'package:venire_media_player/src/service/video_frame_preview.dart';
import 'package:venire_media_player/src/view/active_video_scope.dart';

part 'parts/video_overlay_scrub_part.dart';
part 'parts/video_overlay_panels_part.dart';
part 'parts/video_overlay_toolbar_part.dart';

/// Optional custom icon builders so hosts (such as Rossi glyphs) can theme transport icons.
@immutable
class VideoControlIcons {
  const VideoControlIcons({
    this.playPauseBuilder,
    this.skipPrevious,
    this.skipNext,
    this.fullscreen,
    this.pinBuilder,
    this.more,
  });

  final Widget Function(bool playing)? playPauseBuilder;
  final Widget? skipPrevious;
  final Widget? skipNext;
  final Widget? fullscreen;
  final Widget Function(bool pinned)? pinBuilder;
  final Widget? more;
}

class _TrackPanel extends StatelessWidget {
  const _TrackPanel({
    required this.tracks,
    required this.offLabel,
    required this.onSelected,
  });

  final List<VideoMediaTrack> tracks;
  final String offLabel;
  final ValueChanged<String?> onSelected;

  @override
  Widget build(BuildContext context) {
    final selectedId = tracks.where((t) => t.selected).firstOrNull?.id;
    final items = <VideoMediaTrack?>[null, ...tracks];
    return Padding(
      padding: const EdgeInsets.all(8),
      child: SizedBox(
        width: 240,
        child: M3EList(
          itemCount: items.length,
          onTap: (index) => onSelected(items[index]?.id),
          itemBuilder: (context, index) {
            final track = items[index];
            final isSelected = track?.id == selectedId;
            return M3EListItem(
              headline: track?.title ?? offLabel,
              supportingText: track?.language,
              selected: isSelected,
              leading: VenireAutoGlyphIcon.fromIconData(
                isSelected
                    ? Icons.radio_button_checked
                    : Icons.radio_button_unchecked,
              ),
            );
          },
        ),
      ),
    );
  }
}

const List<double> kPlaybackRatePresets = <double>[0.5, 1.0, 1.5, 2.0];

class VideoPanelController extends ValueNotifier<bool> {
  VideoPanelController() : super(false);

  final Set<Object> _owners = <Object>{};
  bool _disposed = false;

  void setOpen(Object owner, bool open) {
    if (_disposed) return;
    if (open) {
      _owners.add(owner);
    } else {
      _owners.remove(owner);
    }
    value = _owners.isNotEmpty;
  }

  @override
  void dispose() {
    _disposed = true;
    _owners.clear();
    super.dispose();
  }
}

class VideoControlOverlay extends StatelessWidget {
  const VideoControlOverlay({
    super.key,
    required this.snapshot,
    required this.controller,
    required this.labels,
    required this.onTogglePin,
    required this.pinned,
    required this.panelsOpen,
    this.waveform = VideoWaveformStrip.empty,
    this.framePreview,
    this.filter,
    this.onFilterChanged,
    this.subtitleStyle,
    this.onSubtitleStyleChanged,
    this.onScreenshot,
    this.onFullscreen,
    this.onTogglePip,
    this.onOpenInfo,
    this.onOpenPlaylist,
    this.onOpenHistory,
    this.onSubtitleSelected,
    this.extraSubtitleTracks = const <VideoMediaTrack>[],
    this.audioOnlyAvailable = true,
    this.progressUpdates = true,
    this.controlUpdates,
    this.embedded = false,
    this.compact = false,
    this.onScrubChanged,
    this.reduceMotion = false,
    this.animateWave = true,
    this.icons,
    this.activeBackendId,
    this.actionItems = const <Widget>[],
  });

  final ReaderVideoSnapshot snapshot;
  final ReaderVideoController controller;
  final VideoLabels labels;
  final VoidCallback onTogglePin;
  final bool pinned;
  final VideoPanelController panelsOpen;
  final VideoWaveformStrip waveform;
  final VideoFramePreviewProvider? framePreview;
  final VideoFilterState? filter;
  final ValueChanged<VideoFilterState>? onFilterChanged;
  final VideoSubtitleStyle? subtitleStyle;
  final ValueChanged<VideoSubtitleStyle>? onSubtitleStyleChanged;
  final Future<void> Function()? onScreenshot;
  final VoidCallback? onFullscreen;
  final VoidCallback? onTogglePip;
  final VoidCallback? onOpenInfo;
  final VoidCallback? onOpenPlaylist;
  final VoidCallback? onOpenHistory;
  final ValueChanged<String?>? onSubtitleSelected;
  final List<VideoMediaTrack> extraSubtitleTracks;
  final bool audioOnlyAvailable;
  final bool progressUpdates;
  final Listenable? controlUpdates;
  final bool embedded;
  final bool compact;
  final ValueChanged<bool>? onScrubChanged;
  final bool reduceMotion;
  final bool animateWave;
  final VideoControlIcons? icons;
  final String? activeBackendId;
  final List<Widget> actionItems;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final transport = controller.transport;
    final tracks = <VideoMediaTrack>[
      ...?transport?.subtitleTracks,
      ...extraSubtitleTracks,
    ];
    final audioTracks = transport?.audioTracks ?? const <VideoMediaTrack>[];
    final loop = switch (snapshot.loopMode) {
      ReaderVideoLoopMode.list => (Icons.repeat, labels.loop),
      ReaderVideoLoopMode.single => (Icons.repeat_one, labels.loopSingle),
      ReaderVideoLoopMode.none => (Icons.block, labels.loopOff),
    };
    final filterState = filter;
    final effectiveReduceMotion =
        reduceMotion || MediaQuery.disableAnimationsOf(context);

    Widget buildScrubBar() => _PositionBuilder(
      controller: controller,
      initialSnapshot: snapshot,
      enabled: progressUpdates,
      builder: (context, current) => RepaintBoundary(
        child: _ScrubBar(
          snapshot: current,
          controller: controller,
          progressLabel: labels.position,
          framePreview: framePreview,
          waveform: waveform,
          onScrubChanged: onScrubChanged,
          reduceMotion: effectiveReduceMotion,
          animateWave: animateWave,
        ),
      ),
    );

    if (compact) {
      final compactPlayButton = Tooltip(
        message: snapshot.playing ? labels.pause : labels.play,
        child: M3EIconButton(
          semanticLabel: snapshot.playing ? labels.pause : labels.play,
          variant: M3EIconButtonVariant.filled,
          size: M3EIconButtonSize.xs,
          shape: M3EIconButtonShapeVariant.round,
          isSelected: snapshot.playing,
          icon:
              icons?.playPauseBuilder?.call(false) ??
              const GlyphIcon(AppGlyphs.play, fill: 1.0),
          selectedIcon:
              icons?.playPauseBuilder?.call(true) ??
              const GlyphIcon(AppGlyphs.pause),
          onPressed: () => controller.togglePlay(),
        ),
      );
      final compactClock = _PositionBuilder(
        controller: controller,
        initialSnapshot: snapshot,
        enabled: progressUpdates,
        interval: const Duration(seconds: 1),
        builder: (context, current) => RepaintBoundary(
          child: Text(
            '${formatVideoTime(current.currentTime)} / ${formatVideoTime(current.duration)}',
            key: const ValueKey('video-progress-time'),
            maxLines: 1,
            softWrap: false,
            style: theme.textTheme.labelMedium?.copyWith(
              color: colors.onSurfaceVariant,
              fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
            ),
          ),
        ),
      );
      final compactFullscreenButton = onFullscreen == null
          ? null
          : Tooltip(
              message: labels.fullscreen,
              child: M3EIconButton(
                key: const ValueKey('video-compact-fullscreen'),
                semanticLabel: labels.fullscreen,
                variant: M3EIconButtonVariant.tonal,
                size: M3EIconButtonSize.xs,
                icon:
                    icons?.fullscreen ??
                    VenireAutoGlyphIcon.fromIconData(Icons.fullscreen),
                onPressed: onFullscreen,
              ),
            );
      return VenireExpressiveThemeBridge(
        child: Material(
          key: const ValueKey('video-compact-controls'),
          color: colors.surfaceContainerHigh.withValues(alpha: 0.92),
          surfaceTintColor: Colors.transparent,
          elevation: 2,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
            side: BorderSide(
              color: colors.outlineVariant.withValues(alpha: 0.65),
            ),
          ),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
            child: Row(
              spacing: 6,
              children: <Widget>[
                compactPlayButton,
                Expanded(child: buildScrubBar()),
                compactClock,
                ?compactFullscreenButton,
              ],
            ),
          ),
        ),
      );
    }

    final playButton = Tooltip(
      message: snapshot.playing ? labels.pause : labels.play,
      child: M3EIconButton(
        semanticLabel: snapshot.playing ? labels.pause : labels.play,
        variant: M3EIconButtonVariant.filled,
        size: M3EIconButtonSize.sm,
        shape: M3EIconButtonShapeVariant.round,
        isSelected: snapshot.playing,
        icon:
            icons?.playPauseBuilder?.call(false) ??
            const GlyphIcon(AppGlyphs.play, fill: 1.0),
        selectedIcon:
            icons?.playPauseBuilder?.call(true) ??
            const GlyphIcon(AppGlyphs.pause),
        onPressed: () => controller.togglePlay(),
      ),
    );

    final backButton = Tooltip(
      message: labels.backward,
      child: M3EIconButton(
        semanticLabel: labels.backward,
        variant: M3EIconButtonVariant.standard,
        size: M3EIconButtonSize.sm,
        icon: icons?.skipPrevious ?? const GlyphIcon(AppGlyphs.seekBackward),
        onPressed: () => controller.seekBackward(),
      ),
    );

    final forwardButton = Tooltip(
      message: labels.forward,
      child: M3EIconButton(
        semanticLabel: labels.forward,
        variant: M3EIconButtonVariant.standard,
        size: M3EIconButtonSize.sm,
        icon: icons?.skipNext ?? const GlyphIcon(AppGlyphs.seekForward),
        onPressed: () => controller.seekForward(),
      ),
    );

    final clockWidget = _PositionBuilder(
      controller: controller,
      initialSnapshot: snapshot,
      enabled: progressUpdates,
      interval: const Duration(seconds: 1),
      builder: (context, current) => RepaintBoundary(
        child: _VideoClock(
          current: current.currentTime,
          duration: current.duration,
        ),
      ),
    );

    final speedLabel = '${_rateText(snapshot.playbackRate)}×';
    final volumeLabel = snapshot.muted
        ? labels.muted
        : '${(snapshot.volume * 100).round()}%';

    final settingItems = <_ToolbarItem>[
      if (activeBackendId != null)
        _ToolbarItem(
          textLabel: _backendLabel(activeBackendId!),
          child: Semantics(
            key: const ValueKey('video-active-backend'),
            readOnly: true,
            label: _backendLabel(activeBackendId!),
            child: M3EChip(
              label: _backendLabel(activeBackendId!),
              elevated: true,
              leading: VenireAutoGlyphIcon.fromIconData(
                Icons.play_circle_outline,
              ),
            ),
          ),
        ),
      for (final action in actionItems) _ToolbarItem(child: action),
      _ToolbarItem(
        textLabel: speedLabel,
        child: _PopoverMenuButton(
          label: speedLabel,
          tooltip: labels.speed,
          active: snapshot.playbackRate != 1.0,
          panelsOpen: panelsOpen,
          builder: (context, close) => ListenableBuilder(
            listenable: controlUpdates ?? controller,
            builder: (context, _) => _RatePanel(
              snapshot: controller.snapshot,
              controller: controller,
              labels: labels,
            ),
          ),
        ),
      ),
      _ToolbarItem(
        textLabel: volumeLabel,
        child: _PopoverMenuButton(
          label: volumeLabel,
          tooltip: labels.volume,
          active: snapshot.muted,
          panelsOpen: panelsOpen,
          builder: (context, close) => ListenableBuilder(
            listenable: controlUpdates ?? controller,
            builder: (context, _) =>
                _VolumePanel(controller: controller, labels: labels),
          ),
        ),
      ),
      _ToolbarItem(
        textLabel: labels.subtitles,
        child: _PopoverMenuButton(
          label: labels.subtitles,
          tooltip: labels.subtitles,
          active: tracks.any((track) => track.selected),
          panelsOpen: panelsOpen,
          builder: (context, close) => _SubtitlePanel(
            tracks: tracks,
            labels: labels,
            style: subtitleStyle ?? const VideoSubtitleStyle(),
            onStyleChanged: onSubtitleStyleChanged,
            onSelected: (id) {
              close();
              final chosen = onSubtitleSelected;
              if (chosen != null) {
                chosen(id);
              } else {
                controller.transport?.selectSubtitleTrack(id);
              }
            },
          ),
        ),
      ),
      if (audioTracks.length > 1)
        _ToolbarItem(
          textLabel: labels.audio,
          child: _PopoverMenuButton(
            label: labels.audio,
            tooltip: labels.audio,
            panelsOpen: panelsOpen,
            builder: (context, close) => _TrackPanel(
              tracks: audioTracks,
              offLabel: labels.audioOff,
              onSelected: (id) {
                close();
                transport?.selectAudioTrack(id);
              },
            ),
          ),
        ),
      if (filterState != null && onFilterChanged != null)
        _ToolbarItem(
          textLabel: labels.filters,
          child: _PopoverMenuButton(
            label: labels.filters,
            tooltip: labels.filters,
            active: !filterState.isDefault,
            panelsOpen: panelsOpen,
            builder: (context, close) => _FilterPanel(
              filter: filterState,
              labels: labels,
              onChanged: onFilterChanged!,
            ),
          ),
        ),
      _ToolbarItem(
        child: Tooltip(
          message: labels.fullscreen,
          child: M3EIconButton(
            semanticLabel: labels.fullscreen,
            variant: M3EIconButtonVariant.standard,
            size: M3EIconButtonSize.sm,
            isSelected: snapshot.isFullscreen ? true : null,
            icon:
                icons?.fullscreen ??
                VenireAutoGlyphIcon.fromIconData(
                  snapshot.isFullscreen
                      ? Icons.fullscreen_exit
                      : Icons.fullscreen,
                ),
            onPressed: onFullscreen,
          ),
        ),
      ),
      _ToolbarItem(
        child: Tooltip(
          message: pinned ? labels.unpin : labels.pin,
          child: M3EIconButton(
            key: const ValueKey('video-pin-controls'),
            semanticLabel: pinned ? labels.unpin : labels.pin,
            variant: M3EIconButtonVariant.tonal,
            size: M3EIconButtonSize.sm,
            isSelected: pinned,
            icon:
                icons?.pinBuilder?.call(false) ??
                const GlyphIcon(AppGlyphs.pin),
            selectedIcon:
                icons?.pinBuilder?.call(true) ??
                const GlyphIcon(AppGlyphs.pin, fill: 1.0),
            onPressed: onTogglePin,
          ),
        ),
      ),
    ];

    final moreItem = _ToolbarItem(
      child: _PopoverMenuButton(
        label: labels.more,
        tooltip: labels.more,
        icon: icons?.more ?? const GlyphIcon(AppGlyphs.moreCircle),
        panelsOpen: panelsOpen,
        builder: (context, close) {
          final entries =
              <
                ({
                  IconData icon,
                  String title,
                  VoidCallback? onTap,
                  bool selected,
                })?
              >[
                if (snapshot.playlist.length > 1 && onOpenPlaylist != null)
                  (
                    icon: Icons.queue_music,
                    title: labels.playlist,
                    onTap: () {
                      close();
                      onOpenPlaylist!();
                    },
                    selected: false,
                  ),
                if (onOpenHistory != null)
                  (
                    icon: Icons.history,
                    title: labels.history,
                    onTap: () {
                      close();
                      onOpenHistory!();
                    },
                    selected: false,
                  ),
                (
                  icon: Icons.skip_previous,
                  title: labels.frameStepBackward,
                  onTap: () {
                    close();
                    controller.stepFrame(-1);
                  },
                  selected: false,
                ),
                (
                  icon: Icons.skip_next,
                  title: labels.frameStepForward,
                  onTap: () {
                    close();
                    controller.stepFrame(1);
                  },
                  selected: false,
                ),
                (
                  icon: loop.$1,
                  title: loop.$2,
                  onTap: () {
                    close();
                    controller.cycleLoopMode();
                  },
                  selected: snapshot.loopMode != ReaderVideoLoopMode.none,
                ),
                (
                  icon: Icons.repeat_on,
                  title: labels.abLoop,
                  onTap: () {
                    close();
                    controller.tapAbLoop();
                  },
                  selected:
                      snapshot.abLoop != null ||
                      controller.markedPointA != null,
                ),
                if (snapshot.abLoop != null || controller.markedPointA != null)
                  (
                    icon: Icons.clear,
                    title: labels.abClear,
                    onTap: () {
                      close();
                      controller.clearAbLoop();
                    },
                    selected: false,
                  ),
                null,
                (
                  icon: Icons.photo_camera_outlined,
                  title: labels.screenshot,
                  onTap: onScreenshot == null
                      ? null
                      : () {
                          close();
                          onScreenshot!();
                        },
                  selected: false,
                ),
                (
                  icon: Icons.fast_forward,
                  title: labels.seekMode,
                  onTap: () {
                    close();
                    controller.toggleSeekMode();
                  },
                  selected: snapshot.seekMode,
                ),
                if (audioOnlyAvailable)
                  (
                    icon: Icons.headphones_outlined,
                    title: labels.audioOnly,
                    onTap: () {
                      close();
                      controller.setAudioOnly(!snapshot.audioOnly);
                    },
                    selected: snapshot.audioOnly,
                  ),
                (
                  icon: Icons.picture_in_picture_alt,
                  title: labels.pip,
                  onTap: onTogglePip == null
                      ? null
                      : () {
                          close();
                          onTogglePip!();
                        },
                  selected: false,
                ),
                (
                  icon: Icons.info_outline,
                  title: labels.info,
                  onTap: onOpenInfo == null
                      ? null
                      : () {
                          close();
                          onOpenInfo!();
                        },
                  selected: false,
                ),
              ];
          final actionRows = entries
              .whereType<
                ({
                  IconData icon,
                  String title,
                  VoidCallback? onTap,
                  bool selected,
                })
              >()
              .toList(growable: false);
          return SizedBox(
            width: 240,
            child: M3EList(
              itemCount: actionRows.length,
              onTap: (index) => actionRows[index].onTap?.call(),
              itemBuilder: (context, index) {
                final row = actionRows[index];
                return M3EListItem(
                  headline: row.title,
                  selected: row.selected,
                  enabled: row.onTap != null,
                  leading: VenireAutoGlyphIcon.fromIconData(row.icon),
                );
              },
            ),
          );
        },
      ),
    );

    return VenireExpressiveThemeBridge(
      child: Material(
        key: const ValueKey('video-controls-surface'),
        color: embedded ? Colors.transparent : colors.surfaceContainerHigh,
        surfaceTintColor: Colors.transparent,
        elevation: embedded ? 0 : 2,
        shape: embedded
            ? null
            : RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(24),
                side: BorderSide(color: colors.outlineVariant),
              ),
        child: Padding(
          padding: embedded
              ? EdgeInsets.zero
              : const EdgeInsets.fromLTRB(12, 6, 12, 10),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: <Widget>[
              if (!embedded) buildScrubBar(),
              _AdaptiveVideoToolbar(
                clockText:
                    '${formatVideoTime(snapshot.duration)} / ${formatVideoTime(snapshot.duration)}',
                transportItems: <_ToolbarItem>[
                  _ToolbarItem(child: backButton),
                  _ToolbarItem(child: playButton),
                  _ToolbarItem(child: forwardButton),
                ],
                clockItem: _ToolbarItem(child: clockWidget),
                settingItems: settingItems,
                moreItem: moreItem,
              ),
              if (embedded) buildScrubBar(),
            ],
          ),
        ),
      ),
    );
  }
}

String _rateText(double rate) => rate == rate.roundToDouble()
    ? rate.toStringAsFixed(0)
    : rate.toStringAsFixed(2);

String _backendLabel(String backendId) {
  if (backendId.startsWith('rossi.')) return 'Rossi';
  if (backendId.startsWith('fushi.')) return 'Fushi';
  if (backendId.startsWith('webview.')) return 'WebView';
  return backendId;
}

class _PopoverMenuButton extends StatefulWidget {
  const _PopoverMenuButton({
    required this.label,
    required this.tooltip,
    required this.builder,
    required this.panelsOpen,
    this.active = false,
    this.icon,
  });

  final String label;
  final String tooltip;
  final Widget Function(BuildContext context, VoidCallback close) builder;
  final VideoPanelController panelsOpen;
  final bool active;
  final Widget? icon;

  @override
  State<_PopoverMenuButton> createState() => _PopoverMenuButtonState();
}

class _PopoverMenuButtonState extends State<_PopoverMenuButton> {
  final MenuController _menu = MenuController();
  final FocusNode _focus = FocusNode();

  @override
  void dispose() {
    final panels = widget.panelsOpen;
    scheduleMicrotask(() => panels.setOpen(this, false));
    _focus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    return MenuAnchor(
      controller: _menu,
      childFocusNode: _focus,
      consumeOutsideTap: true,
      onOpen: () => widget.panelsOpen.setOpen(this, true),
      onClose: () => widget.panelsOpen.setOpen(this, false),
      style: MenuStyle(
        backgroundColor: WidgetStatePropertyAll(colors.surfaceContainer),
        surfaceTintColor: const WidgetStatePropertyAll(Colors.transparent),
        elevation: const WidgetStatePropertyAll(3),
        padding: const WidgetStatePropertyAll(EdgeInsets.all(8)),
        shape: WidgetStatePropertyAll(
          RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        ),
      ),
      menuChildren: <Widget>[
        CallbackShortcuts(
          bindings: <ShortcutActivator, VoidCallback>{
            const SingleActivator(LogicalKeyboardKey.escape): _menu.close,
          },
          child: Focus(
            autofocus: true,
            child: VenireExpressiveThemeBridge(
              child: ConstrainedBox(
                constraints: BoxConstraints(
                  maxWidth: math.min(
                    328,
                    math.max(0, MediaQuery.sizeOf(context).width - 32),
                  ),
                  maxHeight: MediaQuery.sizeOf(context).height * 0.7,
                ),
                child: SingleChildScrollView(
                  primary: false,
                  child: DefaultTextStyle(
                    style: theme.textTheme.bodyMedium!.copyWith(
                      color: colors.onSurface,
                    ),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: <Widget>[
                        Padding(
                          padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
                          child: Text(
                            widget.tooltip,
                            style: theme.textTheme.titleSmall?.copyWith(
                              color: colors.onSurface,
                            ),
                          ),
                        ),
                        Builder(
                          builder: (ctx) => widget.builder(ctx, _menu.close),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ],
      builder: (context, menu, _) {
        void toggle() {
          if (menu.isOpen) {
            menu.close();
          } else {
            _focus.requestFocus();
            menu.open();
          }
        }

        final isActive = widget.active || menu.isOpen;
        if (widget.icon != null) {
          return Tooltip(
            message: widget.tooltip,
            child: M3EIconButton(
              focusNode: _focus,
              semanticLabel: widget.tooltip,
              variant: isActive
                  ? M3EIconButtonVariant.tonal
                  : M3EIconButtonVariant.standard,
              size: M3EIconButtonSize.sm,
              isSelected: isActive ? true : null,
              icon: widget.icon!,
              onPressed: toggle,
            ),
          );
        }
        return Tooltip(
          message: widget.tooltip,
          child: M3EButton(
            focusNode: _focus,
            semanticLabel: widget.tooltip,
            onPressed: toggle,
            style: isActive ? M3EButtonStyle.tonal : M3EButtonStyle.text,
            size: M3EButtonSize.sm,
            isSelected: isActive,
            child: Text(widget.label, maxLines: 1),
          ),
        );
      },
    );
  }
}
