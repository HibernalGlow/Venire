part of 'venire_settings_node_canvas.dart';

extension _CanvasLayout on _VenireSettingsNodeCanvasState {
  bool _updateHeights(Rect? Function(GlobalKey) rectOf) {
    var changed = false;
    void measure(String id, GlobalKey key) {
      final height = rectOf(key)?.height;
      if (height == null || height == _heights[id]) return;
      _heights[id] = height;
      changed = true;
    }

    measure(_VenireSettingsNodeCanvasState._stageNodeId, _stageNodeKey);
    for (final item in widget.items) {
      measure(item.id, _cardKey(item.id));
      if (_layerBreakdown) measure('layer:${item.id}', _layerKey(item.id));
    }
    return changed;
  }

  // Reflow the automatic positions while preserving explicit drag deltas.
  void _initDefaultPositions({bool force = false}) {
    const stage = _VenireSettingsNodeCanvasState._stageNodeId;
    const stageWidth = _VenireSettingsNodeCanvasState._stageWidth;
    const layerWidth = _VenireSettingsNodeCanvasState._layerWidth;
    const margin = 12.0;
    const gutter = 36.0;
    const gap = 12.0;
    if (force) {
      _manualOffsets.clear();
      _autoFit = true;
    }
    final ids = widget.items.map((item) => item.id).toSet().toList();
    final width = widget.cardWidth;
    final centerX = margin + width + gutter;
    final rightX =
        centerX + (_layerBreakdown ? layerWidth : stageWidth) + gutter;
    final split = _layerBreakdown ? ids.length : (ids.length + 1) ~/ 2;
    final left = ids.take(split);
    final right = ids.skip(split);
    double height(String id) {
      final h = _heights[id] ?? 128;
      return _layerBreakdown ? math.max(h, _heights['layer:$id'] ?? 160) : h;
    }

    double stackHeight(Iterable<String> column) =>
        column.fold(0.0, (y, id) => y + height(id) + gap) - gap;
    final stageHeight = _heights[stage] ?? 260;
    final content = math.max(
      stageHeight,
      math.max(stackHeight(left), stackHeight(right)),
    );
    _worldSize = Size(
      rightX + (_layerBreakdown ? stageWidth : width) + margin,
      content + 2 * margin,
    );
    void place(String id, double x, double y) {
      _positions[id] = Offset(x, y) + (_manualOffsets[id] ?? Offset.zero);
    }

    void stack(Iterable<String> column, double x) {
      var y = margin + (content - stackHeight(column)) / 2;
      for (final id in column) {
        place(id, x, y);
        if (_layerBreakdown) place('layer:$id', centerX, y);
        y += height(id) + gap;
      }
    }

    stack(left, margin);
    stack(right, rightX);
    place(
      stage,
      _layerBreakdown ? rightX : centerX,
      margin + (content - stageHeight) / 2,
    );
  }
}
