import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';

/// Install before plugins or runApp initialize the default binding.
WidgetsBinding initializeVenireBinding() {
  if (!kIsWeb &&
      defaultTargetPlatform == TargetPlatform.macOS &&
      BindingBase.debugBindingType() == null) {
    return _MacOSBinding();
  }
  return WidgetsFlutterBinding.ensureInitialized();
}

class _MacOSBinding extends WidgetsFlutterBinding {
  _MacOSBinding() {
    addSemanticsEnabledListener(_tree.clear);
  }

  final _tree = MacOSSemanticsTree();

  @override
  ui.SemanticsUpdateBuilder createSemanticsUpdateBuilder() {
    final builder = super.createSemanticsUpdateBuilder();
    final view = platformDispatcher.implicitView;
    // The builder API has no view ID. Never send a partial update to a
    // different window or reuse one window's node IDs for another.
    if (view == null || platformDispatcher.views.length != 1) {
      _tree.clear();
      return builder;
    }
    return _tree.wrap(builder, view.updateSemantics);
  }
}

/// Index of the current AX traversal edges. Never retain node payloads, widget
/// references or past frames. Hit testing can use a different tree (portals).
class MacOSSemanticsTree {
  final _children = <int, Int32List>{};
  final _parents = <int, int>{};

  @visibleForTesting
  int get edgeCount => _parents.length;

  @visibleForTesting
  int get branchCount => _children.length;

  ui.SemanticsUpdateBuilder wrap(
    ui.SemanticsUpdateBuilder delegate,
    void Function(ui.SemanticsUpdate) send,
  ) => _MacOSUpdateBuilder(delegate, this, send);

  void clear() {
    _children.clear();
    _parents.clear();
  }

  /// Returns the old parents whose outgoing edges must be cut before Flutter
  /// submits the frame. Only changed child lists are needed.
  Map<int, Int32List> apply(Map<int, Int32List> changes) {
    if (changes.isEmpty) return const {};
    final removed = <int>{};
    final moved = <int>{};
    for (final MapEntry(key: parent, value: children) in changes.entries) {
      final previous = _children[parent];
      if (previous != null) {
        final remaining = children.toSet();
        removed.addAll(previous.where((child) => !remaining.contains(child)));
      }
      for (final child in children) {
        final before = _parents[child];
        if (before != null && before != parent) moved.add(child);
      }
    }

    // Flutter 3.50 AccessibilityBridge::CreateRemoveReparentedNodesUpdate
    // removes moved nodes in unordered_map order. Removing an ancestor first
    // makes the old parent of a deeper move unreachable (accessibility_bridge.cc:65).
    // Cut only at surviving parents. An old wrapper may itself have disappeared.
    final cuts = <int, Int32List>{};
    if (moved.length > 1) {
      for (final id in moved) {
        var nested = false;
        int? boundary;
        var child = id;
        while (_parents.containsKey(child)) {
          final parent = _parents[child]!;
          if (removed.contains(child)) boundary = parent;
          if (moved.contains(parent)) nested = true;
          child = parent;
        }
        if (nested && boundary != null && !cuts.containsKey(boundary)) {
          cuts[boundary] = Int32List.fromList(
            _children[boundary]!.where((id) => !removed.contains(id)).toList(),
          );
        }
      }
    }

    // Install new edges before pruning so that a moved subtree survives the
    // destruction of its previous ancestors, independent of update order.
    for (final MapEntry(key: parent, value: children) in changes.entries) {
      if (children.isEmpty) {
        _children.remove(parent);
      } else {
        _children[parent] = children;
        for (final child in children) {
          _parents[child] = parent;
        }
      }
    }
    final retired = removed.difference(moved).toList();
    while (retired.isNotEmpty) {
      final id = retired.removeLast();
      _parents.remove(id);
      final children = _children.remove(id);
      if (children != null) {
        retired.addAll(children.where((child) => _parents[child] == id));
      }
    }
    return cuts;
  }
}

typedef _WriteNode = void Function(ui.SemanticsUpdateBuilder, Int32List);

class _MacOSUpdateBuilder implements ui.SemanticsUpdateBuilder {
  _MacOSUpdateBuilder(this._delegate, this._tree, this._send);

  final ui.SemanticsUpdateBuilder _delegate;
  final MacOSSemanticsTree _tree;
  final void Function(ui.SemanticsUpdate) _send;
  final _changes = <int, Int32List>{};
  final _writers = <int, _WriteNode>{};
  final _actions = <void Function(ui.SemanticsUpdateBuilder)>[];

  @override
  ui.SemanticsUpdate build() {
    final cuts = _tree.apply(_changes);
    if (cuts.isNotEmpty) {
      final detach = ui.SemanticsUpdateBuilder();
      for (final MapEntry(key: parent, value: kept) in cuts.entries) {
        _writers[parent]!(detach, kept);
      }
      for (final write in _actions) {
        write(detach);
      }
      _send(detach.build());
    }
    return _delegate.build();
  }

  @override
  void updateCustomAction({
    required int id,
    String? label,
    String? hint,
    int overrideId = -1,
  }) {
    void write(ui.SemanticsUpdateBuilder target) => target.updateCustomAction(
      id: id,
      label: label,
      hint: hint,
      overrideId: overrideId,
    );
    write(_delegate);
    _actions.add(write);
  }

  @override
  void updateNode({
    required int id,
    required ui.SemanticsFlags flags,
    required int actions,
    required int maxValueLength,
    required int currentValueLength,
    required int textSelectionBase,
    required int textSelectionExtent,
    required int platformViewId,
    required int scrollChildren,
    required int scrollIndex,
    required int traversalParent,
    required double scrollPosition,
    required double scrollExtentMax,
    required double scrollExtentMin,
    required ui.Rect rect,
    required String identifier,
    required String label,
    required List<ui.StringAttribute> labelAttributes,
    required String value,
    required List<ui.StringAttribute> valueAttributes,
    required String increasedValue,
    required List<ui.StringAttribute> increasedValueAttributes,
    required String decreasedValue,
    required List<ui.StringAttribute> decreasedValueAttributes,
    required String hint,
    required List<ui.StringAttribute> hintAttributes,
    required String tooltip,
    required ui.TextDirection? textDirection,
    required Float64List transform,
    required Float64List hitTestTransform,
    required Int32List childrenInTraversalOrder,
    required Int32List childrenInHitTestOrder,
    required Int32List additionalActions,
    int headingLevel = 0,
    String linkUrl = '',
    ui.SemanticsRole role = ui.SemanticsRole.none,
    required List<String>? controlsNodes,
    ui.SemanticsValidationResult validationResult =
        ui.SemanticsValidationResult.none,
    ui.SemanticsHitTestBehavior hitTestBehavior =
        ui.SemanticsHitTestBehavior.defer,
    required ui.SemanticsInputType inputType,
    required ui.Locale? locale,
    required String minValue,
    required String maxValue,
  }) {
    void write(
      ui.SemanticsUpdateBuilder target,
      Int32List traversal,
      Int32List hitTest,
    ) {
      target.updateNode(
        id: id,
        flags: flags,
        actions: actions,
        maxValueLength: maxValueLength,
        currentValueLength: currentValueLength,
        textSelectionBase: textSelectionBase,
        textSelectionExtent: textSelectionExtent,
        platformViewId: platformViewId,
        scrollChildren: scrollChildren,
        scrollIndex: scrollIndex,
        traversalParent: traversalParent,
        scrollPosition: scrollPosition,
        scrollExtentMax: scrollExtentMax,
        scrollExtentMin: scrollExtentMin,
        rect: rect,
        identifier: identifier,
        label: label,
        labelAttributes: labelAttributes,
        value: value,
        valueAttributes: valueAttributes,
        increasedValue: increasedValue,
        increasedValueAttributes: increasedValueAttributes,
        decreasedValue: decreasedValue,
        decreasedValueAttributes: decreasedValueAttributes,
        hint: hint,
        hintAttributes: hintAttributes,
        tooltip: tooltip,
        textDirection: textDirection,
        transform: transform,
        hitTestTransform: hitTestTransform,
        childrenInTraversalOrder: traversal,
        childrenInHitTestOrder: hitTest,
        additionalActions: additionalActions,
        headingLevel: headingLevel,
        linkUrl: linkUrl,
        role: role,
        controlsNodes: controlsNodes,
        validationResult: validationResult,
        hitTestBehavior: hitTestBehavior,
        inputType: inputType,
        locale: locale,
        minValue: minValue,
        maxValue: maxValue,
      );
    }

    write(_delegate, childrenInTraversalOrder, childrenInHitTestOrder);
    final previous = _tree._children[id];
    if (previous == null
        ? childrenInTraversalOrder.isEmpty
        : listEquals(previous, childrenInTraversalOrder)) {
      return;
    }
    _changes[id] = childrenInTraversalOrder;
    if (previous != null) {
      _writers[id] = (target, kept) {
        // Preserve the independent hit-test order, including portal children.
        final added = childrenInTraversalOrder.toSet()..removeAll(kept);
        final hitTest = childrenInHitTestOrder.where(
          (id) => !added.contains(id),
        );
        write(target, kept, Int32List.fromList(hitTest.toList()));
      };
    }
  }
}
