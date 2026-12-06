import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

import 'package:venire_media_player/src/view/active_video_scope.dart';

class ReaderVideoControls {
  const ReaderVideoControls({
    required this.owner,
    required this.isCurrent,
    required this.builder,
    required this.pinned,
    required this.visible,
    required this.panelsOpen,
  });

  final Object owner;
  final bool Function() isCurrent;
  final Widget Function(bool embedded, bool visible) builder;
  final bool pinned;
  final bool visible;
  final ValueListenable<bool> panelsOpen;
}

class ReaderVideoControlsSlot extends ValueNotifier<ReaderVideoControls?> {
  ReaderVideoControlsSlot() : super(null);

  bool _disposed = false;

  void publish(ReaderVideoControls controls) {
    scheduleMicrotask(() {
      if (!_disposed && controls.isCurrent()) value = controls;
    });
  }

  void release(Object owner) {
    scheduleMicrotask(() {
      if (!_disposed && identical(value?.owner, owner)) value = null;
    });
  }

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }
}

class ReaderVideoControlsHost extends StatefulWidget {
  const ReaderVideoControlsHost({
    super.key,
    required this.child,
    required this.onToggleControls,
  });

  final Widget child;
  final VoidCallback onToggleControls;

  @override
  State<ReaderVideoControlsHost> createState() =>
      _ReaderVideoControlsHostState();
}

class _ReaderVideoControlsHostState extends State<ReaderVideoControlsHost> {
  final ReaderVideoControlsSlot _slot = ReaderVideoControlsSlot();

  @override
  void dispose() {
    _slot.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ValueListenableBuilder<bool>(
    valueListenable: VideoSettingsStore.integrateControlsWithBottomBar,
    child: widget.child,
    builder: (context, enabled, child) => ReaderVideoControlsScope(
      enabled: enabled,
      slot: _slot,
      onToggleControls: widget.onToggleControls,
      child: child!,
    ),
  );
}

class ReaderVideoControlsScope extends InheritedWidget {
  const ReaderVideoControlsScope({
    super.key,
    required this.enabled,
    required this.slot,
    required this.onToggleControls,
    required super.child,
  });

  final bool enabled;
  final ReaderVideoControlsSlot slot;
  final VoidCallback onToggleControls;

  static ReaderVideoControlsScope? of(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<ReaderVideoControlsScope>();

  @override
  bool updateShouldNotify(ReaderVideoControlsScope oldWidget) =>
      enabled != oldWidget.enabled || slot != oldWidget.slot;
}
