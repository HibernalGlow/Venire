import 'package:flutter/gestures.dart';
import 'package:flutter/widgets.dart';

/// Lets a detail panel hand an outward drag starting at its top edge to the
/// surrounding canvas without competing against the scroll view for the gesture.
/// All other drags keep the scroll view's native physics and recognizer.
class DetailEdgeDragScrollController extends ScrollController {
  DetailEdgeDragScrollController({required this.onPull});

  /// Called on the first downward motion of a drag that started at the top.
  /// Return null to leave the entire drag with the scroll view.
  final Drag? Function() onPull;

  @override
  ScrollPosition createScrollPosition(
    ScrollPhysics physics,
    ScrollContext context,
    ScrollPosition? oldPosition,
  ) => _DetailEdgeDragPosition(
    physics: physics,
    context: context,
    oldPosition: oldPosition,
    onPull: onPull,
  );
}

class _DetailEdgeDragPosition extends ScrollPositionWithSingleContext {
  _DetailEdgeDragPosition({
    required super.physics,
    required super.context,
    super.oldPosition,
    required this.onPull,
  });

  final Drag? Function() onPull;

  @override
  Drag drag(DragStartDetails details, VoidCallback dragCancelCallback) {
    final canPull =
        axisDirection == AxisDirection.down && pixels == minScrollExtent;
    final scrollDrag = super.drag(details, dragCancelCallback);
    return canPull ? _DetailEdgeDrag(scrollDrag, onPull) : scrollDrag;
  }
}

class _DetailEdgeDrag extends Drag {
  _DetailEdgeDrag(this._scrollDrag, this._onPull);

  final Drag _scrollDrag;
  final Drag? Function() _onPull;
  Drag? _pullDrag;
  bool _directionDecided = false;

  @override
  void update(DragUpdateDetails details) {
    final dy = details.primaryDelta ?? 0;
    if (!_directionDecided && dy != 0) {
      _directionDecided = true;
      if (dy > 0) _pullDrag = _onPull();
    }
    (_pullDrag ?? _scrollDrag).update(details);
  }

  @override
  void end(DragEndDetails details) {
    if (_pullDrag case final pull?) {
      pull.end(details);
      // Do not send canvas velocity to the scroll view as a fling.
      _scrollDrag.cancel();
    } else {
      _scrollDrag.end(details);
    }
  }

  @override
  void cancel() {
    _pullDrag?.cancel();
    _scrollDrag.cancel();
  }
}
