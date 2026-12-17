import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:venire_contracts/venire_contracts.dart';

/// Holds one video surface while its element moves between a detail region and
/// a Reader region. Both regions build the same keyed child from this owner.
final class VideoSurfacePortalController extends ChangeNotifier
    implements ReaderPlaybackSurface {
  VideoSurfacePortalController({String mediaIdentity = ''})
    : _mediaIdentity = mediaIdentity.trim();

  final GlobalKey _surfaceKey = GlobalKey();
  final List<_VideoSurfacePortalSlotRegistration> _slots =
      <_VideoSurfacePortalSlotRegistration>[];
  String _mediaIdentity;
  Widget? _surface;
  _VideoSurfacePortalSlotRegistration? _activeSlot;
  bool _disposed = false;
  bool _readerOwned = false;
  bool _sourceDisposed = false;
  bool _notifyScheduled = false;
  Future<void> Function()? _releaseSource;

  @override
  String get mediaIdentity => _mediaIdentity;

  @override
  bool get isAvailable =>
      !_disposed && _mediaIdentity.isNotEmpty && _activeSlot != null;

  @override
  bool get isReaderOwned => _readerOwned;

  void updateMediaIdentity(String identity) {
    if (_disposed) return;
    final next = identity.trim();
    if (_mediaIdentity == next) return;
    _mediaIdentity = next;
    _scheduleNotify();
  }

  void setSurface(Widget surface) {
    if (_disposed) return;
    _surface = surface;
    _scheduleNotify();
  }

  void setReleaseSource(Future<void> Function()? callback) {
    _releaseSource = callback;
  }

  bool _isSurfaceActiveAt(_VideoSurfacePortalSlotRegistration? slot) =>
      slot != null && slot.active && (!_readerOwned || slot.isReaderSlot);

  Widget buildSurface({required bool active}) {
    final surface = _surface;
    if (_disposed || surface == null) return const SizedBox.shrink();
    return VideoSurfacePortalActivity(
      active: active,
      child: KeyedSubtree(key: _surfaceKey, child: surface),
    );
  }

  @override
  bool claimForReader() {
    if (!isAvailable) return false;
    _readerOwned = true;
    _reselect();
    return true;
  }

  @override
  Future<void> releaseFromReader() async {
    if (!_readerOwned) return;
    _readerOwned = false;
    if (_sourceDisposed) await _finishSourceRelease();
    _reselect();
  }

  Future<void> releaseSource() async {
    _sourceDisposed = true;
    if (!_readerOwned) await _finishSourceRelease();
  }

  Future<void> _finishSourceRelease() async {
    final release = _releaseSource;
    _releaseSource = null;
    _surface = null;
    await release?.call();
    if (_slots.isEmpty) dispose();
  }

  void _register(_VideoSurfacePortalSlotRegistration slot) {
    if (_disposed || _slots.contains(slot)) return;
    _slots.add(slot);
    _reselect();
  }

  void _unregister(_VideoSurfacePortalSlotRegistration slot) {
    if (!_slots.remove(slot)) return;
    _reselect();
    if (_sourceDisposed && !_readerOwned && _slots.isEmpty) {
      dispose();
    }
  }

  void _setSlotActive(_VideoSurfacePortalSlotRegistration slot, bool active) {
    if (!_slots.contains(slot) || slot.active == active) return;
    slot.active = active;
    _scheduleNotify();
  }

  void _reselect() {
    if (_disposed) return;
    _VideoSurfacePortalSlotRegistration? next;
    for (final slot in _slots.reversed) {
      if (slot.isReaderSlot) {
        if (_readerOwned) {
          next = slot;
          break;
        }
        continue;
      }
      next ??= slot;
    }
    if (identical(next, _activeSlot)) return;
    _activeSlot = next;
    _scheduleNotify();
  }

  void _scheduleNotify() {
    if (_disposed || _notifyScheduled) return;
    _notifyScheduled = true;
    scheduleMicrotask(() {
      _notifyScheduled = false;
      if (!_disposed) notifyListeners();
    });
  }

  bool _isSelected(_VideoSurfacePortalSlotRegistration slot) =>
      identical(_activeSlot, slot);

  bool _isActiveAt(_VideoSurfacePortalSlotRegistration slot) =>
      _isSelected(slot) && _isSurfaceActiveAt(slot);

  @override
  void dispose() {
    if (_disposed) return;
    _disposed = true;
    _slots.clear();
    _activeSlot = null;
    super.dispose();
  }
}

/// Source-side display region for a shared video surface.
class VideoSurfacePortal extends StatefulWidget {
  const VideoSurfacePortal({
    super.key,
    required this.controller,
    required this.child,
    this.active = true,
  });

  final VideoSurfacePortalController controller;
  final Widget child;
  final bool active;

  @override
  State<VideoSurfacePortal> createState() => _VideoSurfacePortalState();
}

class _VideoSurfacePortalState extends State<VideoSurfacePortal> {
  late _VideoSurfacePortalSlotRegistration _sourceSlot;

  @override
  void initState() {
    super.initState();
    _sourceSlot = _VideoSurfacePortalSlotRegistration(isReaderSlot: false);
    _sourceSlot.active = widget.active;
    widget.controller.setSurface(widget.child);
    widget.controller._register(_sourceSlot);
  }

  @override
  void didUpdateWidget(covariant VideoSurfacePortal oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!identical(oldWidget.controller, widget.controller)) {
      oldWidget.controller._unregister(_sourceSlot);
      widget.controller.setSurface(widget.child);
      widget.controller._register(_sourceSlot);
    } else if (oldWidget.child != widget.child) {
      widget.controller.setSurface(widget.child);
    }
    widget.controller._setSlotActive(_sourceSlot, widget.active);
  }

  @override
  void dispose() {
    widget.controller._unregister(_sourceSlot);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
    listenable: widget.controller,
    builder: (context, _) => LayoutBuilder(
      builder: (context, constraints) {
        _sourceSlot.size = Size(
          constraints.hasBoundedWidth ? constraints.maxWidth : 0,
          constraints.hasBoundedHeight ? constraints.maxHeight : 0,
        );
        if (widget.controller.isReaderOwned &&
            widget.controller._activeSlot?.isReaderSlot != true) {
          return Offstage(child: widget.controller.buildSurface(active: false));
        }
        if (widget.controller._isSelected(_sourceSlot)) {
          return widget.controller.buildSurface(
            active: widget.controller._isActiveAt(_sourceSlot),
          );
        }
        return const SizedBox.expand();
      },
    ),
  );
}

/// Reader-side region that mounts the source's exact keyed video element.
class VideoSurfacePortalSlot extends StatefulWidget {
  const VideoSurfacePortalSlot({
    super.key,
    required this.controller,
    required this.fallback,
    this.active = true,
  });

  final ReaderPlaybackSurface controller;
  final Widget fallback;
  final bool active;

  @override
  State<VideoSurfacePortalSlot> createState() =>
      _VideoSurfacePortalSlotWidgetState();
}

class _VideoSurfacePortalSlotWidgetState extends State<VideoSurfacePortalSlot> {
  late final _VideoSurfacePortalSlotRegistration _slot;
  VideoSurfacePortalController? _controller;

  @override
  void initState() {
    super.initState();
    _bind(widget.controller);
  }

  @override
  void didUpdateWidget(covariant VideoSurfacePortalSlot oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!identical(oldWidget.controller, widget.controller)) {
      _unbind();
      _bind(widget.controller);
    } else {
      _controller?._setSlotActive(_slot, widget.active);
    }
  }

  void _bind(ReaderPlaybackSurface surface) {
    final controller = surface is VideoSurfacePortalController ? surface : null;
    _controller = controller;
    _slot = _VideoSurfacePortalSlotRegistration(isReaderSlot: true);
    _slot.active = widget.active;
    if (controller?.claimForReader() == true) controller?._register(_slot);
  }

  void _unbind() {
    _controller?._unregister(_slot);
    _controller = null;
  }

  @override
  void dispose() {
    _unbind();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final controller = _controller;
    if (controller == null) return widget.fallback;
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) => controller._isSelected(_slot)
          ? controller.buildSurface(active: controller._isActiveAt(_slot))
          : widget.fallback,
    );
  }
}

class _VideoSurfacePortalSlotRegistration {
  _VideoSurfacePortalSlotRegistration({required this.isReaderSlot});

  final bool isReaderSlot;
  bool active = true;
  Size size = Size.zero;
}

/// Carries the active playback state with the reparented video widget.
class VideoSurfacePortalActivity extends InheritedWidget {
  const VideoSurfacePortalActivity({
    super.key,
    required this.active,
    required super.child,
  });

  final bool active;

  static bool? maybeActiveOf(BuildContext context) => context
      .dependOnInheritedWidgetOfExactType<VideoSurfacePortalActivity>()
      ?.active;

  @override
  bool updateShouldNotify(VideoSurfacePortalActivity oldWidget) =>
      active != oldWidget.active;
}
