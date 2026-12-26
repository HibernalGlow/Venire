part of '../video_control_overlay.dart';

class _PositionBuilder extends StatefulWidget {
  const _PositionBuilder({
    required this.controller,
    required this.initialSnapshot,
    required this.enabled,
    required this.builder,
    this.interval = const Duration(milliseconds: 100),
  });

  final ReaderVideoController controller;
  final ReaderVideoSnapshot initialSnapshot;
  final bool enabled;
  final Duration interval;
  final Widget Function(BuildContext, ReaderVideoSnapshot) builder;

  @override
  State<_PositionBuilder> createState() => _PositionBuilderState();
}

class _PositionBuilderState extends State<_PositionBuilder> {
  late ReaderVideoSnapshot _snapshot = widget.initialSnapshot;

  @override
  void initState() {
    super.initState();
    if (widget.enabled) widget.controller.addListener(_update);
  }

  @override
  void didUpdateWidget(_PositionBuilder oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.controller != widget.controller ||
        oldWidget.enabled != widget.enabled) {
      if (oldWidget.enabled) oldWidget.controller.removeListener(_update);
      if (widget.enabled) widget.controller.addListener(_update);
    }
    _snapshot = widget.initialSnapshot;
  }

  void _update() {
    final next = widget.controller.snapshot;
    final step = widget.interval.inMicroseconds;
    if (next.playing &&
        _snapshot.playing &&
        next.duration == _snapshot.duration &&
        next.currentTime.inMicroseconds ~/ step ==
            _snapshot.currentTime.inMicroseconds ~/ step) {
      return;
    }
    setState(() => _snapshot = next);
  }

  @override
  void dispose() {
    if (widget.enabled) widget.controller.removeListener(_update);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.builder(context, _snapshot);
}

class _ScrubBar extends StatefulWidget {
  const _ScrubBar({
    required this.snapshot,
    required this.controller,
    required this.progressLabel,
    this.framePreview,
    this.onScrubChanged,
    this.waveform = VideoWaveformStrip.empty,
    this.reduceMotion = false,
    this.animateWave = true,
  });

  final ReaderVideoSnapshot snapshot;
  final ReaderVideoController controller;
  final String progressLabel;
  final VideoFramePreviewProvider? framePreview;
  final VideoWaveformStrip waveform;
  final ValueChanged<bool>? onScrubChanged;
  final bool reduceMotion;
  final bool animateWave;

  @override
  State<_ScrubBar> createState() => _ScrubBarState();
}

class _ScrubBarState extends State<_ScrubBar> {
  bool _scrubbing = false;
  Duration? _hoverAt;
  Offset? _hoverLocal;
  VideoFramePreview? _previewFrame;
  bool _previewStale = false;
  bool _pendingUpdate = false;
  Timer? _hoverHide;

  void _setScrubbing(bool value) {
    _scrubbing = value;
    widget.onScrubChanged?.call(value);
  }

  void _previewFrom(Offset local) {
    final duration = widget.snapshot.duration;
    if (duration <= Duration.zero) return;
    final box = context.findRenderObject() as RenderBox?;
    if (box == null || box.size.width <= 0) return;
    final fraction = (local.dx / box.size.width).clamp(0.0, 1.0);
    final at = duration * fraction;
    final cached = widget.framePreview?.peek(at);
    setState(() {
      _hoverLocal = local;
      _hoverAt = at;
      if (cached != null) {
        _previewFrame = cached;
        _previewStale = false;
      } else {
        _previewStale = _previewFrame != null;
      }
    });
    _requestPreviewFrame(at);
  }

  void _requestPreviewFrame(Duration at) {
    final provider = widget.framePreview;
    if (provider == null || _pendingUpdate) return;
    _pendingUpdate = true;
    provider
        .request(at)
        .then((frame) {
          _pendingUpdate = false;
          if (!mounted) return;
          if (frame != null) {
            setState(() {
              _previewFrame = frame;
              _previewStale = false;
            });
            return;
          }
          if (_hoverAt != null) {
            Future<void>.delayed(const Duration(milliseconds: 120), () {
              if (!mounted || _hoverAt == null) return;
              final next = provider.peek(_hoverAt!);
              if (next != null) {
                setState(() {
                  _previewFrame = next;
                  _previewStale = false;
                });
              }
            });
          }
        })
        .catchError((_) {
          _pendingUpdate = false;
        });
  }

  void _clearHover() {
    _hoverHide?.cancel();
    setState(() {
      _hoverAt = null;
      _hoverLocal = null;
      _previewStale = false;
    });
  }

  @override
  void dispose() {
    _hoverHide?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final snapshot = widget.snapshot;
    final chapters =
        widget.controller.transport?.metadata.chapters ??
        const <VideoChapter>[];
    final reduceMotion =
        widget.reduceMotion || MediaQuery.disableAnimationsOf(context);
    return MouseRegion(
      onHover: (e) => _previewFrom(e.localPosition),
      onExit: (_) => _clearHover(),
      child: Listener(
        behavior: HitTestBehavior.translucent,
        onPointerMove: (e) {
          if (_scrubbing) {
            _previewFrom(e.localPosition);
            return;
          }
          if (e.kind != PointerDeviceKind.mouse &&
              e.kind != PointerDeviceKind.stylus) {
            return;
          }
          _previewFrom(e.localPosition);
        },
        child: LayoutBuilder(
          builder: (context, constraints) {
            final width = constraints.maxWidth.isFinite
                ? constraints.maxWidth
                : 320.0;
            return SizedBox(
              height: 40,
              child: Stack(
                clipBehavior: Clip.none,
                children: <Widget>[
                  Positioned.fill(
                    child: _ProgressBar(
                      snapshot: snapshot,
                      chapters: chapters,
                      fushiBackTargets: widget.controller.fushiJumpBackTargets,
                      fushiForwardTargets:
                          widget.controller.fushiJumpForwardTargets,
                      waveform: widget.waveform,
                      progressLabel: widget.progressLabel,
                      reduceMotion: reduceMotion,
                      animateWave: widget.animateWave,
                      onChanged: widget.controller.seekFraction,
                      onScrubChanged: _setScrubbing,
                      onScrubStart: widget.controller.beginFushiTimelineScrub,
                      onScrubEnd: widget.controller.endFushiTimelineScrub,
                      onScrubCancel: widget.controller.cancelFushiTimelineScrub,
                    ),
                  ),
                  if (_hoverAt != null && snapshot.duration > Duration.zero)
                    Positioned(
                      left: (_hoverLocal!.dx - 80).clamp(
                        0.0,
                        math.max(0, width - 160),
                      ),
                      bottom: 36,
                      child: _FramePreviewBubble(
                        at: _hoverAt!,
                        frame: _previewFrame,
                        stale: _previewStale,
                      ),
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

class _ProgressBar extends StatelessWidget {
  const _ProgressBar({
    required this.snapshot,
    required this.chapters,
    required this.progressLabel,
    required this.onChanged,
    required this.onScrubStart,
    required this.onScrubEnd,
    required this.onScrubCancel,
    this.fushiBackTargets = const <Duration>[],
    this.fushiForwardTargets = const <Duration>[],
    this.onScrubChanged,
    this.waveform = VideoWaveformStrip.empty,
    this.reduceMotion = false,
    this.animateWave = true,
  });

  final ReaderVideoSnapshot snapshot;
  final List<VideoChapter> chapters;
  final List<Duration> fushiBackTargets;
  final List<Duration> fushiForwardTargets;
  final String progressLabel;
  final ValueChanged<double> onChanged;
  final VoidCallback onScrubStart;
  final VoidCallback onScrubEnd;
  final VoidCallback onScrubCancel;
  final ValueChanged<bool>? onScrubChanged;
  final VideoWaveformStrip waveform;
  final bool reduceMotion;
  final bool animateWave;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final durationMs = math.max(1, snapshot.duration.inMilliseconds);
    final useWavy = snapshot.playing && !reduceMotion && animateWave;
    final enabled = snapshot.duration > Duration.zero;
    final value = snapshot.progress;
    final currentText = formatVideoTime(snapshot.currentTime);
    final totalText = formatVideoTime(snapshot.duration);

    final ambient = VenireMotionScope.of(context).enableActionGlowAmbient;
    void scrubGlow(Offset position, {bool release = false}) {
      final signal = context.venireActionGlow;
      if (signal == null || !enabled || reduceMotion) return;
      if (release) {
        if (signal.glowHold.value?.kind == VenireGlowHoldKind.scrub) {
          signal.glowHold.value = null;
        }
        signal.recordSeek();
      } else if (!ambient) {
        return;
      }
      final box = context.findRenderObject() as RenderBox?;
      if (box == null || !box.attached || !box.hasSize) return;
      final bar = MatrixUtils.transformRect(
        box.getTransformTo(null),
        Offset.zero & box.size,
      );
      final point = Offset(
        position.dx.clamp(bar.left, bar.right),
        bar.center.dy,
      );
      if (release) {
        signal.fireGlow(
          VenireActionGlowKind.seekRelease,
          Rect.fromCircle(center: point, radius: 1),
        );
      } else {
        signal.glowHold.value = VenireGlowHold(
          kind: VenireGlowHoldKind.scrub,
          pointRoot: point,
          barRoot: bar,
        );
      }
    }

    return Stack(
      alignment: Alignment.center,
      children: <Widget>[
        Positioned.fill(
          left: 12,
          right: 12,
          top: 8,
          bottom: 8,
          child: IgnorePointer(
            child: LayoutBuilder(
              builder: (context, constraints) {
                final width = constraints.maxWidth;
                double x(Duration at) =>
                    (at.inMilliseconds / durationMs * width).clamp(0, width);
                final ab = snapshot.abLoop;
                return Stack(
                  children: <Widget>[
                    if (!waveform.isEmpty)
                      Positioned.fill(
                        child: CustomPaint(
                          painter: _WaveformPainter(
                            waveform,
                            colors.onSurfaceVariant.withValues(alpha: 0.24),
                          ),
                        ),
                      ),
                    if (ab != null)
                      Positioned(
                        left: x(ab.a),
                        width: math.max(0, x(ab.b) - x(ab.a)),
                        top: 0,
                        bottom: 0,
                        child: ColoredBox(color: colors.tertiaryContainer),
                      ),
                    for (final chapter in chapters)
                      Positioned(
                        left: x(chapter.at),
                        top: 4,
                        bottom: 4,
                        width: 2,
                        child: Tooltip(
                          message: chapter.title,
                          child: ColoredBox(color: colors.onSurfaceVariant),
                        ),
                      ),
                    if (enabled) ...<Widget>[
                      for (final target in fushiBackTargets)
                        if (timelineJumpMarkFraction(
                              target.inMilliseconds,
                              snapshot.duration.inMilliseconds,
                            )
                            case final fraction?)
                          Positioned(
                            key: ValueKey(
                              'fushi-jump-back-mark-${target.inMilliseconds}',
                            ),
                            left: (fraction * width - 2).clamp(0.0, width - 4),
                            top: 2,
                            bottom: 2,
                            width: 4,
                            child: DecoratedBox(
                              decoration: BoxDecoration(
                                color: colors.secondary,
                                borderRadius: BorderRadius.circular(2),
                              ),
                            ),
                          ),
                      for (final target in fushiForwardTargets)
                        if (timelineJumpMarkFraction(
                              target.inMilliseconds,
                              snapshot.duration.inMilliseconds,
                            )
                            case final fraction?)
                          Positioned(
                            key: ValueKey(
                              'fushi-jump-forward-mark-${target.inMilliseconds}',
                            ),
                            left: (fraction * width - 2).clamp(0.0, width - 4),
                            top: 2,
                            bottom: 2,
                            width: 4,
                            child: DecoratedBox(
                              decoration: BoxDecoration(
                                color: colors.tertiary,
                                borderRadius: BorderRadius.circular(2),
                              ),
                            ),
                          ),
                    ],
                  ],
                );
              },
            ),
          ),
        ),
        Listener(
          behavior: HitTestBehavior.translucent,
          onPointerDown: (e) {
            onScrubStart();
            onScrubChanged?.call(true);
            scrubGlow(e.position);
          },
          onPointerMove: (e) => scrubGlow(e.position),
          onPointerUp: (e) {
            scheduleMicrotask(onScrubEnd);
            onScrubChanged?.call(false);
            scrubGlow(e.position, release: true);
          },
          onPointerCancel: (_) {
            onScrubCancel();
            onScrubChanged?.call(false);
            final signal = VenireActionGlowScope.maybeOf(context);
            if (signal?.glowHold.value?.kind == VenireGlowHoldKind.scrub) {
              signal?.glowHold.value = null;
            }
          },
          child: useWavy
              ? M3ESlider.wavy(
                  key: const ValueKey('video-progress-bar'),
                  value: value,
                  enabled: enabled,
                  size: M3ESliderSize.xs,
                  trackThickness: 4,
                  wavelength: 24,
                  waveSpeed: 24,
                  amplitude: 0.55,
                  semanticLabel: progressLabel,
                  semanticFormatterCallback: (v) {
                    final at = Duration(milliseconds: (v * durationMs).round());
                    return '${formatVideoTime(at)} / $totalText';
                  },
                  label: '$currentText / $totalText',
                  onChanged: enabled ? onChanged : null,
                )
              : M3ESlider(
                  key: const ValueKey('video-progress-bar'),
                  value: value,
                  enabled: enabled,
                  size: M3ESliderSize.xs,
                  trackThickness: 4,
                  semanticLabel: progressLabel,
                  semanticFormatterCallback: (v) {
                    final at = Duration(milliseconds: (v * durationMs).round());
                    return '${formatVideoTime(at)} / $totalText';
                  },
                  label: '$currentText / $totalText',
                  onChanged: enabled ? onChanged : null,
                ),
        ),
      ],
    );
  }
}

class _FramePreviewBubble extends StatelessWidget {
  const _FramePreviewBubble({
    required this.at,
    required this.frame,
    required this.stale,
  });

  final Duration at;
  final VideoFramePreview? frame;
  final bool stale;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final hasFile = frame != null && File(frame!.filePath).existsSync();
    return M3ECard(
      variant: M3ECardVariant.elevated,
      color: colors.surfaceContainerHigh,
      elevation: 6,
      padding: EdgeInsets.zero,
      child: SizedBox(
        width: 160,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            SizedBox(
              height: 90,
              width: 160,
              child: Stack(
                fit: StackFit.expand,
                children: <Widget>[
                  ColoredBox(
                    color: colors.surfaceContainerHighest,
                    child: hasFile
                        ? Image.file(
                            File(frame!.filePath),
                            fit: BoxFit.cover,
                            gaplessPlayback: true,
                          )
                        : Center(
                            child: M3ELoadingIndicator(
                              key: const ValueKey('video-preview-busy'),
                              size: 24,
                              color: colors.primary,
                            ),
                          ),
                  ),
                  if (hasFile && stale)
                    Positioned(
                      right: 6,
                      bottom: 6,
                      child: M3ECard(
                        variant: M3ECardVariant.filled,
                        borderRadius: const BorderRadius.all(
                          Radius.circular(8),
                        ),
                        padding: const EdgeInsets.all(4),
                        child: M3ELoadingIndicator(
                          key: const ValueKey('video-preview-busy'),
                          size: 16,
                          color: colors.primary,
                        ),
                      ),
                    ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 4),
              child: Text(
                formatVideoTime(at),
                style: theme.textTheme.labelSmall?.copyWith(
                  color: colors.onSurface,
                  fontFeatures: const <FontFeature>[
                    FontFeature.tabularFigures(),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _WaveformPainter extends CustomPainter {
  const _WaveformPainter(this.strip, this.color);

  final VideoWaveformStrip strip;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final n = strip.samples.length;
    if (n == 0) return;
    final paint = Paint()..color = color;
    final slot = size.width / n;
    final barWidth = math.max(1.0, slot * 0.65);
    for (var i = 0; i < n; i++) {
      final h = math.max(2.0, strip.samples[i] * size.height);
      final left = i * slot;
      final top = (size.height - h) / 2;
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(left, top, barWidth, h),
          const Radius.circular(1),
        ),
        paint,
      );
    }
  }

  @override
  bool shouldRepaint(_WaveformPainter old) =>
      old.strip != strip || old.color != color;
}
