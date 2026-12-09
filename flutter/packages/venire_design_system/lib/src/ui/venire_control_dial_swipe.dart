part of 'venire_control_dial.dart';

/// PieMenu 仅在长按后跟踪拖动。这里用 Flutter 的 pan 识别器补上
/// 不经长按的方向手势：pan 和 PieMenu 的长按/点击竞争同一个 gesture arena。
class _VenireControlDialSwipe<T> extends StatefulWidget {
  const _VenireControlDialSwipe({
    required this.anchoredRight,
    required this.bindings,
    required this.onTrigger,
    required this.builder,
  });

  final bool anchoredRight;
  final VenireControlDialBindings<T> bindings;
  final ValueChanged<T> onTrigger;
  final Widget Function(PieMenuController, bool Function()) builder;

  @override
  State<_VenireControlDialSwipe<T>> createState() =>
      _VenireControlDialSwipeState<T>();
}

class _VenireControlDialSwipeState<T>
    extends State<_VenireControlDialSwipe<T>> {
  static const _triggerDistance = 26.0;
  final _menu = PieMenuController();
  Offset? _origin;
  Offset _movement = Offset.zero;
  bool _preview = false;
  Timer? _close;

  @override
  void dispose() {
    _close?.cancel();
    _menu.dispose();
    super.dispose();
  }

  T? get _action {
    if (_movement.distance < _triggerDistance) return null;
    final inward = widget.anchoredRight ? -_movement.dx : _movement.dx;
    final angle = math.atan2(-_movement.dy, inward) * 180 / math.pi;
    // Keep the three slots stable even when a petal is disabled or hidden.
    return switch (angle) {
      >= -22.5 && < 22.5 => widget.bindings.horizontalAction,
      >= 22.5 && < 67.5 => widget.bindings.diagonalAction,
      >= 67.5 && <= 112.5 => widget.bindings.upAction,
      _ => null,
    };
  }

  void _update(DragUpdateDetails details) {
    final origin = _origin;
    if (origin == null) return;
    _movement = details.globalPosition - origin;
    if (!_preview && _action != null) {
      _preview = true;
      _menu.openMenu();
    }
  }

  void _finish({required bool cancelled}) {
    if (_origin == null) return;
    final action = cancelled ? null : _action;
    _origin = null;
    _movement = Offset.zero;
    if (_preview) {
      // PieMenu schedules attachment for the next event-loop turn. Close after
      // attachment even when the user releases in the same frame as the flick.
      _close?.cancel();
      _close = Timer(Duration.zero, () => _menu.closeMenu());
    }
    if (action != null) widget.onTrigger(action);
  }

  @override
  Widget build(BuildContext context) {
    final child = widget.builder(_menu, () => !_preview);
    if (MediaQuery.accessibleNavigationOf(context)) return child;
    return Listener(
      onPointerDown: (_) {
        if (_origin == null) _preview = false;
      },
      // Flutter ends an accepted pan even on PointerCancel; consume the
      // cancellation before that end callback can dispatch an action.
      onPointerCancel: (_) => _finish(cancelled: true),
      child: GestureDetector(
        excludeFromSemantics: true,
        dragStartBehavior: DragStartBehavior.down,
        onPanStart: (details) {
          _origin = details.globalPosition;
          _movement = Offset.zero;
        },
        onPanUpdate: _update,
        onPanEnd: (_) => _finish(cancelled: false),
        onPanCancel: () => _finish(cancelled: true),
        child: child,
      ),
    );
  }
}
