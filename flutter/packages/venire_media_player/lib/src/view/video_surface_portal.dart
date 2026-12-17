import 'dart:async';

import 'package:flutter/material.dart';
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

  Widget buildSurface() {
    final surface = _surface;
    if (_disposed || surface == null) return const SizedBox.shrink();
    return KeyedSubtree(key: _surfaceKey, child: surface);
  }

  @override
  bool claimForReader() {
    if (!isAvailable) return false;
    _readerOwned = true;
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

  void _reselect() {
    if (_disposed) return;
    _VideoSurfacePortalSlotRegistration? next;
    for (final slot in _slots.reversed) {
      if (slot.isReaderSlot) {
        next = slot;
        break;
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
  });

  final VideoSurfacePortalController controller;
  final Widget child;

  @override
  State<VideoSurfacePortal> createState() => _VideoSurfacePortalState();
}

class _VideoSurfacePortalState extends State<VideoSurfacePortal> {
  late _VideoSurfacePortalSlotRegistration _sourceSlot;

  @override
  void initState() {
    super.initState();
    _sourceSlot = _VideoSurfacePortalSlotRegistration(isReaderSlot: false);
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
        return widget.controller._isSelected(_sourceSlot)
            ? widget.controller.buildSurface()
            : const SizedBox.expand();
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
  });

  final ReaderPlaybackSurface controller;
  final Widget fallback;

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
    }
  }

  void _bind(ReaderPlaybackSurface surface) {
    final controller = surface is VideoSurfacePortalController ? surface : null;
    _controller = controller;
    _slot = _VideoSurfacePortalSlotRegistration(isReaderSlot: true);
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
          ? controller.buildSurface()
          : widget.fallback,
    );
  }
}

class _VideoSurfacePortalSlotRegistration {
  _VideoSurfacePortalSlotRegistration({required this.isReaderSlot});

  final bool isReaderSlot;
  Size size = Size.zero;
}
