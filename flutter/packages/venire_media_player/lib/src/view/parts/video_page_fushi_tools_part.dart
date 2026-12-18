part of '../video_page_surface.dart';

extension _VideoPageFushiTools on _VideoPageSurfaceState {
  Widget _withFushiHoldSpeed(Widget child) {
    final controller = _controller;
    if (!widget.active || controller?.hasFushiTools != true) return child;
    return _FushiHoldSpeed(
      key: ObjectKey(controller),
      controller: controller!,
      strings: _desktopStrings,
      child: child,
    );
  }

  Widget _fushiToolsButton(ReaderVideoController controller) {
    final strings = _desktopStrings;
    return M3EIconButton(
      key: const ValueKey('fushi-playback-tools'),
      tooltip: strings.fushiTools,
      semanticLabel: strings.fushiTools,
      variant: M3EIconButtonVariant.tonal,
      size: M3EIconButtonSize.xs,
      icon: VenireAutoGlyphIcon.fromIconData(Icons.subtitles_outlined),
      onPressed: () => _openFushiTools(controller),
    );
  }

  Future<void> _openFushiTools(ReaderVideoController controller) async {
    final strings = _desktopStrings;
    final back = controller.fushiReturnTarget;
    final forward = controller.fushiAdvanceTarget;
    final subtitle = controller.fushiPrimarySubtitleText;
    final hasChapters = controller.snapshot.chapters.isNotEmpty;
    final action = await showVenireDialog<_FushiTool>(
      context: context,
      title: strings.fushiTools,
      builder: (dialogContext) => ListenableBuilder(
        listenable: controller,
        builder: (dialogContext, _) => Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 8,
          children: [
            if (back != null)
              M3EButton(
                onPressed: () =>
                    Navigator.of(dialogContext).pop(_FushiTool.back),
                child: Text(
                  strings.fushiJumpBack(position: formatVideoTime(back)),
                ),
              ),
            if (forward != null)
              M3EButton(
                onPressed: () =>
                    Navigator.of(dialogContext).pop(_FushiTool.forward),
                child: Text(
                  strings.fushiJumpForward(position: formatVideoTime(forward)),
                ),
              ),
            if (hasChapters)
              Row(
                spacing: 8,
                children: [
                  Expanded(
                    child: M3EButton(
                      style: M3EButtonStyle.tonal,
                      size: M3EButtonSize.xs,
                      onPressed: () => Navigator.of(
                        dialogContext,
                      ).pop(_FushiTool.previousChapter),
                      child: const Text('⏮ Chapter'),
                    ),
                  ),
                  Expanded(
                    child: M3EButton(
                      style: M3EButtonStyle.tonal,
                      size: M3EButtonSize.xs,
                      onPressed: () => Navigator.of(
                        dialogContext,
                      ).pop(_FushiTool.nextChapter),
                      child: const Text('Chapter ⏭'),
                    ),
                  ),
                ],
              ),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                Text(
                  'Sub ${controller.subtitleDelay.inMilliseconds >= 0 ? '+' : ''}${controller.subtitleDelay.inMilliseconds}ms',
                  style: Theme.of(dialogContext).textTheme.labelMedium,
                ),
                M3EButton(
                  style: M3EButtonStyle.tonal,
                  size: M3EButtonSize.xs,
                  onPressed: () => unawaited(
                    controller.nudgeSubtitleDelay(
                      const Duration(milliseconds: -100),
                    ),
                  ),
                  child: const Text('-0.1s'),
                ),
                M3EButton(
                  style: M3EButtonStyle.text,
                  size: M3EButtonSize.xs,
                  onPressed: () =>
                      unawaited(controller.setSubtitleDelay(Duration.zero)),
                  child: const Text('0'),
                ),
                M3EButton(
                  style: M3EButtonStyle.tonal,
                  size: M3EButtonSize.xs,
                  onPressed: () => unawaited(
                    controller.nudgeSubtitleDelay(
                      const Duration(milliseconds: 100),
                    ),
                  ),
                  child: const Text('+0.1s'),
                ),
              ],
            ),
            if (subtitle != null) ...[
              SelectableText(subtitle),
              M3EButton(
                onPressed: () =>
                    Navigator.of(dialogContext).pop(_FushiTool.copy),
                child: Text(strings.fushiCopySubtitle),
              ),
            ] else
              Text(strings.fushiNoSubtitle),
          ],
        ),
      ),
    );
    if (!mounted || !widget.active || !identical(_controller, controller)) {
      return;
    }
    switch (action) {
      case _FushiTool.back:
        await controller.returnFromFushiJump();
      case _FushiTool.forward:
        await controller.advanceFushiJump();
      case _FushiTool.previousChapter:
        await controller.previousChapter();
      case _FushiTool.nextChapter:
        await controller.nextChapter();
      case _FushiTool.copy:
        if (subtitle == null) return;
        await Clipboard.setData(ClipboardData(text: subtitle));
        if (mounted) {
          ScaffoldMessenger.maybeOf(
            context,
          )?.showSnackBar(SnackBar(content: Text(strings.fushiSubtitleCopied)));
        }
      case null:
        break;
    }
  }
}

enum _FushiTool { back, forward, previousChapter, nextChapter, copy }

class _FushiHoldSpeed extends StatefulWidget {
  const _FushiHoldSpeed({
    super.key,
    required this.controller,
    required this.strings,
    required this.child,
  });

  final ReaderVideoController controller;
  final Translations strings;
  final Widget child;

  @override
  State<_FushiHoldSpeed> createState() => _FushiHoldSpeedState();
}

class _FushiHoldSpeedState extends State<_FushiHoldSpeed> {
  static const double _holdSpeed = 2;
  double? _shownRate;

  void _start(LongPressStartDetails details) {
    if (widget.controller.beginFushiSpeedHold()) _requestRate(_holdSpeed);
  }

  void _move(LongPressMoveUpdateDetails details) {
    if (_shownRate == null) return;
    _requestRate(
      longPressDragSpeedFor(_holdSpeed, details.offsetFromOrigin.dx),
    );
  }

  void _requestRate(double rate) {
    final controller = widget.controller;
    final clamped = controller.clampPlaybackRate(rate);
    if (_shownRate == clamped) return;
    setState(() => _shownRate = clamped);
    unawaited(controller.setTemporaryFushiRate(clamped));
  }

  void _finish() {
    if (_shownRate == null) return;
    if (mounted) setState(() => _shownRate = null);
    unawaited(widget.controller.endFushiSpeedHold());
  }

  @override
  Widget build(BuildContext context) => VideoLongPressSessionDetector(
    onLongPressStart: _start,
    onLongPressMoveUpdate: _move,
    onLongPressEnd: _finish,
    child: Stack(
      fit: StackFit.expand,
      children: [
        widget.child,
        if (_shownRate case final rate?)
          PositionedDirectional(
            top: 54,
            start: 8,
            child: IgnorePointer(
              child: Chip(
                label: Text(
                  widget.strings.fushiTemporarySpeed(
                    speed: rate.toStringAsFixed(1),
                  ),
                ),
              ),
            ),
          ),
      ],
    ),
  );
}
