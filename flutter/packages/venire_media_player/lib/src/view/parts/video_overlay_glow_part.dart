part of '../video_control_overlay.dart';

/// Read actual segment bounds so RTL layouts, spacing and custom icons work.
/// Pointer-down only starts the gather. The button's accepted action commits it.
class _GlowTransportGroupHook extends StatefulWidget {
  const _GlowTransportGroupHook({
    required this.controller,
    required this.labels,
    required this.playing,
    required this.icons,
  });

  final ReaderVideoController controller;
  final VideoLabels labels;
  final bool playing;
  final VideoControlIcons? icons;

  @override
  State<_GlowTransportGroupHook> createState() =>
      _GlowTransportGroupHookState();
}

class _GlowTransportGroupHookState extends State<_GlowTransportGroupHook> {
  final _keys = List.generate(3, (_) => GlobalKey());
  int? _heldPointer;
  VenireActionGlowSignal? _heldSignal;

  Rect? _bounds(int index) {
    final box = _keys[index].currentContext?.findRenderObject() as RenderBox?;
    if (box == null || !box.attached || !box.hasSize) return null;
    return MatrixUtils.transformRect(
      box.getTransformTo(null),
      Offset.zero & box.size,
    );
  }

  void _commit(int index) {
    final signal = context.venireActionGlow;
    if (signal == null) return;
    final rect = _bounds(index);
    if (rect == null) return;
    signal.recordTapDots(rect, lean: index - 1);
    if (index == 1) {
      signal.recordTap(rect.center, VenireTransportTapKind.playPause);
    } else {
      signal.recordSeek();
      signal.fireGlow(VenireActionGlowKind.seekRelease, rect);
    }
  }

  void _release(int? pointer) {
    if (pointer != _heldPointer) return;
    _heldPointer = null;
    _heldSignal?.playHeld.value = false;
    _heldSignal = null;
  }

  @override
  void dispose() {
    _release(_heldPointer);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final labels = widget.labels;
    final icons = widget.icons;
    final group = ConnectedButtonGroup(
      height: 36,
      size: ConnectedButtonSize.s,
      style: ConnectedButtonStyle.filled,
      spacing: 2,
      items: <ConnectedButtonItem>[
        ConnectedButtonItem(
          key: _keys[0],
          tooltip: labels.backward,
          icon:
              icons?.skipPrevious ??
              const GlyphIcon(AppGlyphs.seekBackward, size: 18),
          onPressed: () {
            _commit(0);
            widget.controller.seekBackward();
          },
        ),
        ConnectedButtonItem(
          key: _keys[1],
          tooltip: widget.playing ? labels.pause : labels.play,
          selected: widget.playing,
          icon: widget.playing
              ? (icons?.playPauseBuilder?.call(true) ??
                    const GlyphIcon(AppGlyphs.pause, size: 18))
              : (icons?.playPauseBuilder?.call(false) ??
                    const GlyphIcon(AppGlyphs.play, fill: 1.0, size: 18)),
          onPressed: () {
            _commit(1);
            widget.controller.togglePlay();
          },
        ),
        ConnectedButtonItem(
          key: _keys[2],
          tooltip: labels.forward,
          icon:
              icons?.skipNext ??
              const GlyphIcon(AppGlyphs.seekForward, size: 18),
          onPressed: () {
            _commit(2);
            widget.controller.seekForward();
          },
        ),
      ],
    );
    final signal = context
        .dependOnInheritedWidgetOfExactType<VenireActionGlowScope>()
        ?.signal;
    if (signal == null) return group;
    return VenireReportGlowBounds(
      probe: signal.playKey,
      child: Listener(
        onPointerDown: (event) {
          if (_heldPointer != null ||
              event.buttons != kPrimaryButton ||
              _bounds(1)?.contains(event.position) != true) {
            return;
          }
          _heldPointer = event.pointer;
          _heldSignal = signal;
          signal.playHeld.value = true;
        },
        onPointerMove: (event) {
          if (_heldPointer == event.pointer &&
              _bounds(1)?.contains(event.position) != true) {
            _release(event.pointer);
          }
        },
        onPointerUp: (event) => _release(event.pointer),
        onPointerCancel: (event) => _release(event.pointer),
        child: group,
      ),
    );
  }
}
