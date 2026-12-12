import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'venire_settings_live_preview_models.dart';
import 'venire_settings_live_preview_painters.dart';
import 'venire_settings_preview_layers.dart';

/// 自由画布模式的交互式节点画布（移动端与桌面端通用）：
/// - 支持平移、双指/滚轮缩放、一键适配居中；
/// - 设置开关/编辑节点、独立图层节点与真实预览组件均可自由拖动，彩色贝塞尔引线实时重绘；
/// - 可选开启「图层拆解」中间层：在最终合成的真实组件之前，将各项设置拆解为独立可拖动图层节点，
///   形成「设置控件 → 独立图层 → 最终合成组件」的可视化数据流。
class VenireSettingsNodeCanvas extends StatefulWidget {
  const VenireSettingsNodeCanvas({
    super.key,
    required this.items,
    required this.stage,
    required this.stageKey,
    required this.targetKeyOf,
    required this.accentFor,
    required this.cardBuilder,
    required this.highlightId,
    required this.onHighlightChanged,
    required this.strings,
    this.cardWidth = 236,
    this.viewportHeight = 520,
    this.initialLayerBreakdown = false,
  });

  final List<VenireLivePreviewItem> items;
  final Widget stage;
  final GlobalKey stageKey;
  final GlobalKey Function(String id) targetKeyOf;
  final Color Function(BuildContext context, VenireLivePreviewItem item)
  accentFor;
  final Widget Function(VenireLivePreviewItem item) cardBuilder;
  final String? highlightId;
  final ValueChanged<String?> onHighlightChanged;
  final VenireLivePreviewStrings strings;
  final double cardWidth;
  final double viewportHeight;
  final bool initialLayerBreakdown;

  @override
  State<VenireSettingsNodeCanvas> createState() =>
      _VenireSettingsNodeCanvasState();
}

class _VenireSettingsNodeCanvasState extends State<VenireSettingsNodeCanvas> {
  static const _stageNodeId = '__stage__';
  static const _layerWidth = 188.0;
  static const _stageWidth = 380.0;

  final _layers = VenirePreviewLayerRegistry();
  final _worldKey = GlobalKey();
  final _transform = TransformationController();
  final _cardNodeKeys = <String, GlobalKey>{};
  final _layerNodeKeys = <String, GlobalKey>{};
  final _positions = <String, Offset>{};

  late bool _layerBreakdown = widget.initialLayerBreakdown;
  List<VenirePreviewLead> _edges = const [];
  Size _lastViewportSize = Size.zero;
  bool _cameraInitialized = false;

  GlobalKey _cardKey(String id) => _cardNodeKeys.putIfAbsent(id, GlobalKey.new);
  GlobalKey _layerKey(String id) =>
      _layerNodeKeys.putIfAbsent(id, GlobalKey.new);

  double get _currentScale =>
      _transform.value.getMaxScaleOnAxis().clamp(0.25, 4.0);

  int get _captureRevision => Object.hashAll(
    widget.items.map(
      (item) => Object.hash(item.id, item.visible, item.interaction),
    ),
  );

  bool _isTargetVisible(String id) {
    for (final item in widget.items) {
      if (item.id == id) return item.visible;
    }
    return true;
  }

  Size get _worldSize {
    final count = math.max(widget.items.length, 2);
    final rows = _layerBreakdown ? count : (count + 1) ~/ 2;
    final h = math.max(620.0, rows * (_layerBreakdown ? 240.0 : 168.0) + 180.0);
    final w = _layerBreakdown ? 1140.0 : 1080.0;
    return Size(w, h);
  }

  void _initDefaultPositions({bool force = false}) {
    final world = _worldSize;
    final items = widget.items;

    if (force) {
      _positions.clear();
    }

    if (_layerBreakdown) {
      // 三列数据流：左列设置节点 -> 中列独立图层 -> 右列最终合成真实组件
      const cardX = 36.0;
      const layerX = 352.0;
      const stageX = 648.0;
      const rowStep = 240.0;
      const startY = 48.0;
      for (var i = 0; i < items.length; i++) {
        final id = items[i].id;
        _positions.putIfAbsent(id, () => Offset(cardX, startY + i * rowStep));
        _positions.putIfAbsent(
          'layer:$id',
          () => Offset(layerX, startY + i * rowStep + 14),
        );
      }
      final stageY = math.max(
        72.0,
        (startY + math.max(0, items.length - 1) * rowStep) * 0.42,
      );
      _positions.putIfAbsent(_stageNodeId, () => Offset(stageX, stageY));
    } else {
      // 双侧环绕：左右设置节点自由分布，真实组件居中悬浮（无卡片壳）
      final centerX = (world.width - _stageWidth) / 2;
      _positions.putIfAbsent(_stageNodeId, () => Offset(centerX, 110));

      final leftCount = (items.length + 1) ~/ 2;
      const startY = 48.0;
      const rowStep = 152.0;
      for (var i = 0; i < items.length; i++) {
        final id = items[i].id;
        final isLeft = i < leftCount;
        final row = isLeft ? i : (i - leftCount);
        final x = isLeft ? 36.0 : (world.width - widget.cardWidth - 36.0);
        _positions.putIfAbsent(id, () => Offset(x, startY + row * rowStep));
      }
    }
  }

  void _fitCamera(Size viewport) {
    if (viewport.isEmpty) return;
    final world = _worldSize;
    final scaleX = (viewport.width - 24) / world.width;
    final scaleY = (viewport.height - 24) / world.height;
    final scale = math.min(1.0, math.min(scaleX, scaleY)).clamp(0.42, 1.0);
    final dx = (viewport.width - world.width * scale) / 2;
    final dy = math.max(12.0, (viewport.height - world.height * scale) / 2);
    _transform.value = Matrix4.identity()
      ..translateByDouble(dx, dy, 0, 1)
      ..scaleByDouble(scale, scale, 1, 1);
  }

  void _zoomBy(double factor) {
    if (_lastViewportSize.isEmpty) return;
    final current = _currentScale;
    final next = (current * factor).clamp(0.42, 2.0);
    final ratio = next / current;
    final focal = Offset(
      _lastViewportSize.width / 2,
      _lastViewportSize.height / 2,
    );
    final m = _transform.value.clone();
    final adjust = Matrix4.identity()
      ..translateByDouble(focal.dx, focal.dy, 0, 1)
      ..scaleByDouble(ratio, ratio, 1, 1)
      ..translateByDouble(-focal.dx, -focal.dy, 0, 1);
    _transform.value = adjust * m;
  }

  void _resetLayout() {
    setState(() {
      _initDefaultPositions(force: true);
      _fitCamera(_lastViewportSize);
    });
    _scheduleEdgeMeasure();
  }

  void _toggleLayerBreakdown() {
    setState(() {
      _layerBreakdown = !_layerBreakdown;
      _initDefaultPositions(force: true);
      _fitCamera(_lastViewportSize);
    });
    _scheduleEdgeMeasure();
  }

  void _dragNode(String key, Offset screenDelta) {
    final scale = _currentScale;
    final prev = _positions[key] ?? Offset.zero;
    final world = _worldSize;
    final next = Offset(
      (prev.dx + screenDelta.dx / scale).clamp(-120.0, world.width + 120.0),
      (prev.dy + screenDelta.dy / scale).clamp(-80.0, world.height + 120.0),
    );
    setState(() {
      _positions[key] = next;
    });
    _scheduleEdgeMeasure();
  }

  void _scheduleEdgeMeasure() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final worldBox =
          _worldKey.currentContext?.findRenderObject() as RenderBox?;
      if (worldBox == null || !worldBox.hasSize) return;

      Rect? rectOf(GlobalKey k) {
        final box = k.currentContext?.findRenderObject() as RenderBox?;
        if (box == null || !box.hasSize || !box.attached) return null;
        final tl = box.localToGlobal(Offset.zero, ancestor: worldBox);
        return tl & box.size;
      }

      final stageRect = rectOf(widget.stageKey);
      Rect? tightContentRect;
      for (final item in widget.items) {
        final r = rectOf(widget.targetKeyOf(item.id));
        if (r != null) {
          tightContentRect = tightContentRect == null
              ? r
              : tightContentRect.expandToInclude(r);
        }
      }
      final anchorBounds = tightContentRect ?? stageRect;
      final nextEdges = <VenirePreviewLead>[];
      var orphanIndex = 0;

      for (final item in widget.items) {
        final cardRect = rectOf(_cardKey(item.id));
        if (cardRect == null) continue;
        final accent = widget.accentFor(context, item);

        var targetRect = rectOf(widget.targetKeyOf(item.id));
        var isOrphan = false;
        if (targetRect == null && anchorBounds != null) {
          isOrphan = true;
          final y = (anchorBounds.top + 24 + orphanIndex * 28)
              .clamp(
                anchorBounds.top + 10,
                math.max(anchorBounds.top + 10, anchorBounds.bottom - 10),
              )
              .toDouble();
          final anchorX = _layerBreakdown
              ? anchorBounds.left
              : (cardRect.center.dx <= anchorBounds.center.dx
                    ? anchorBounds.left
                    : anchorBounds.right);
          targetRect = Rect.fromCenter(
            center: Offset(anchorX, y),
            width: 0,
            height: 0,
          );
          orphanIndex++;
        }
        if (targetRect == null) continue;

        if (_layerBreakdown) {
          final layerRect = rectOf(_layerKey(item.id));
          if (layerRect != null) {
            // 1) 设置节点 -> 独立图层节点
            final cardOnLeft = cardRect.center.dx <= layerRect.center.dx;
            nextEdges.add(
              VenirePreviewLead(
                id: item.id,
                from: Offset(
                  cardOnLeft ? cardRect.right : cardRect.left,
                  cardRect.top + (cardRect.height / 2).clamp(18.0, 28.0),
                ),
                to: Offset(
                  cardOnLeft ? layerRect.left : layerRect.right,
                  layerRect.center.dy,
                ),
                color: accent,
                isOrphan: false,
              ),
            );
            // 2) 独立图层节点 -> 最终合成组件锚点
            final layerOnLeft = layerRect.center.dx <= targetRect.center.dx;
            nextEdges.add(
              VenirePreviewLead(
                id: item.id,
                from: Offset(
                  layerOnLeft ? layerRect.right : layerRect.left,
                  layerRect.center.dy,
                ),
                to: Offset(
                  layerOnLeft ? targetRect.left : targetRect.right,
                  targetRect.center.dy,
                ),
                color: accent,
                isOrphan: isOrphan,
              ),
            );
            continue;
          }
        }

        // 直连模式：设置节点自动吸附到靠近目标锚点的一侧
        final cardOnLeft = cardRect.center.dx <= targetRect.center.dx;
        nextEdges.add(
          VenirePreviewLead(
            id: item.id,
            from: Offset(
              cardOnLeft ? targetRect.left : targetRect.right,
              targetRect.center.dy,
            ),
            to: Offset(
              cardOnLeft ? cardRect.right : cardRect.left,
              cardRect.top + (cardRect.height / 2).clamp(18.0, 28.0),
            ),
            color: accent,
            isOrphan: isOrphan,
          ),
        );
      }

      if (!listEquals(nextEdges, _edges)) {
        setState(() => _edges = nextEdges);
      }
    });
  }

  @override
  void initState() {
    super.initState();
    _initDefaultPositions();
    _layers.addListener(_scheduleEdgeMeasure);
    _scheduleEdgeMeasure();
  }

  @override
  void didUpdateWidget(VenireSettingsNodeCanvas oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.items.length != widget.items.length) {
      _initDefaultPositions();
    }
    _scheduleEdgeMeasure();
  }

  @override
  void dispose() {
    _layers.removeListener(_scheduleEdgeMeasure);
    _layers.dispose();
    _transform.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    _initDefaultPositions();
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final energy = theme.extension<VenireEnergyTheme>();
    final isDark = scheme.brightness == Brightness.dark;
    final world = _worldSize;

    final canvasBg = energy != null
        ? energy.surfaceLow
        : (isDark ? scheme.surfaceContainerLowest : scheme.surfaceContainerLow);
    final dotColor = (energy != null ? energy.outline : scheme.outlineVariant)
        .withValues(alpha: isDark ? 0.24 : 0.36);
    final rimColor = energy != null
        ? energy.outlineVariant
        : scheme.outlineVariant.withValues(alpha: 0.45);

    return VenirePreviewLayerScope(
      registry: _layers,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final viewportSize = Size(
            constraints.maxWidth,
            widget.viewportHeight,
          );
          if (!_cameraInitialized ||
              (viewportSize.width - _lastViewportSize.width).abs() > 24) {
            _lastViewportSize = viewportSize;
            _cameraInitialized = true;
            WidgetsBinding.instance.addPostFrameCallback((_) {
              if (!mounted) return;
              _fitCamera(viewportSize);
              _scheduleEdgeMeasure();
            });
          }

          return SizedBox(
            height: widget.viewportHeight,
            width: double.infinity,
            child: DecoratedBox(
              decoration: ShapeDecoration(
                color: canvasBg,
                shape: RoundedSuperellipseBorder(
                  borderRadius: BorderRadius.circular(28),
                  side: BorderSide(color: rimColor, width: 1),
                ),
              ),
              child: ClipRSuperellipse(
                borderRadius: BorderRadius.circular(28),
                child: Stack(
                  children: [
                    Positioned.fill(
                      child: InteractiveViewer(
                        key: const ValueKey('venire-preview-node-canvas'),
                        transformationController: _transform,
                        constrained: false,
                        boundaryMargin: const EdgeInsets.all(420),
                        minScale: 0.42,
                        maxScale: 2.0,
                        child: SizedBox(
                          key: _worldKey,
                          width: world.width,
                          height: world.height,
                          child: CustomPaint(
                            painter: _CanvasDotGridPainter(dotColor: dotColor),
                            child: Stack(
                              clipBehavior: Clip.none,
                              children: [
                                // 1) 连线画布层
                                Positioned.fill(
                                  child: IgnorePointer(
                                    child: ExcludeSemantics(
                                      child: CustomPaint(
                                        key: const ValueKey(
                                          'venire-preview-canvas-edges',
                                        ),
                                        painter: VenirePreviewLeadPainter(
                                          leads: _edges,
                                          highlight: widget.highlightId,
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                                // 2) 响应式图层捕获舞台。它是第二份真实组件树，
                                // 在图层节点宽度下重新走 LayoutBuilder / Wrap / 分支布局；
                                // 外层几乎透明且无语义，只为让 RepaintBoundary 得到正确尺寸。
                                if (_layerBreakdown)
                                  Positioned(
                                    left: 0,
                                    top: 0,
                                    child: IgnorePointer(
                                      child: ExcludeSemantics(
                                        child: Opacity(
                                          opacity: 0.004,
                                          child: VenirePreviewLayerCaptureStage(
                                            registry: _layers,
                                            stage: widget.stage,
                                            width: _layerWidth,
                                            revision: _captureRevision,
                                            isTargetVisible: _isTargetVisible,
                                          ),
                                        ),
                                      ),
                                    ),
                                  ),
                                // 3) 真实 UI 预览组件（无卡片壳，仅顶部悬停轻量拖动手柄）
                                Positioned(
                                  left: _positions[_stageNodeId]?.dx ?? 360,
                                  top: _positions[_stageNodeId]?.dy ?? 110,
                                  child: SizedBox(
                                    width: _stageWidth,
                                    child: Column(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        _CanvasDragPill(
                                          label: _layerBreakdown
                                              ? '最终合成组件'
                                              : '拖动预览',
                                          icon: Icons.open_with_rounded,
                                          onDrag: (d) =>
                                              _dragNode(_stageNodeId, d),
                                        ),
                                        const SizedBox(height: 6),
                                        KeyedSubtree(
                                          key: widget.stageKey,
                                          child: widget.stage,
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                                // 4) 可选：中间「独立图层拆解」节点层
                                if (_layerBreakdown)
                                  Positioned.fill(
                                    child: ListenableBuilder(
                                      listenable: _layers,
                                      builder: (context, _) {
                                        final seenLayerIds = <String>{};
                                        final items = widget.items
                                            .where(
                                              (item) =>
                                                  _layers.contains(item.id) &&
                                                  seenLayerIds.add(item.id),
                                            )
                                            .toList(growable: false);
                                        return Stack(
                                          clipBehavior: Clip.none,
                                          children: [
                                            for (
                                              var i = 0;
                                              i < items.length;
                                              i++
                                            )
                                              _buildLayerNode(
                                                context,
                                                index: i,
                                                item: items[i],
                                              ),
                                          ],
                                        );
                                      },
                                    ),
                                  ),
                                // 5) 可自由拖动的设置开关/编辑节点层
                                ...() {
                                  final seenNodeIds = <String>{};
                                  return [
                                    for (final item in widget.items)
                                      if (seenNodeIds.add(item.id))
                                        _buildDraggableSettingNode(
                                          context,
                                          item,
                                        ),
                                  ];
                                }(),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                    // 顶部左侧轻量提示
                    Positioned(
                      top: 12,
                      left: 12,
                      child: IgnorePointer(
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 5,
                          ),
                          decoration: ShapeDecoration(
                            color: scheme.surfaceContainerHigh.withValues(
                              alpha: 0.88,
                            ),
                            shape: VenireShapes.pillShape,
                            shadows: const [],
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                _layerBreakdown
                                    ? Icons.layers_rounded
                                    : Icons.pan_tool_alt_outlined,
                                size: 13,
                                color: scheme.onSurfaceVariant,
                              ),
                              const SizedBox(width: 5),
                              Text(
                                _layerBreakdown
                                    ? '设置 → 独立图层 (${widget.items.length}) → 合成组件'
                                    : '拖动画布缩放 · 拖动节点重排',
                                style: theme.textTheme.labelSmall?.copyWith(
                                  color: scheme.onSurfaceVariant,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                    // 底部右侧悬浮画布控制栏：图层拆解 + 缩放 + 适配居中
                    Positioned(
                      right: 12,
                      bottom: 12,
                      child: _CanvasHudControls(
                        layerBreakdown: _layerBreakdown,
                        layerLabel: widget.strings.layerBreakdown,
                        resetTooltip: widget.strings.resetView,
                        onToggleLayerBreakdown: _toggleLayerBreakdown,
                        onZoomOut: () => _zoomBy(0.84),
                        onZoomIn: () => _zoomBy(1.18),
                        onReset: _resetLayout,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildDraggableSettingNode(
    BuildContext context,
    VenireLivePreviewItem item,
  ) {
    final pos = _positions[item.id] ?? Offset.zero;
    final accent = widget.accentFor(context, item);
    final scheme = Theme.of(context).colorScheme;
    final hi = widget.highlightId == item.id;

    return Positioned(
      left: pos.dx,
      top: pos.dy,
      child: SizedBox(
        width: widget.cardWidth,
        child: KeyedSubtree(
          key: _cardKey(item.id),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // 顶部专属抓手条：拖动不与内部滑块/开关冲突
              MouseRegion(
                cursor: SystemMouseCursors.grab,
                onEnter: (_) => widget.onHighlightChanged(item.id),
                onExit: (_) => widget.onHighlightChanged(null),
                child: GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onPanUpdate: (details) => _dragNode(item.id, details.delta),
                  child: Container(
                    height: 18,
                    margin: const EdgeInsets.symmetric(horizontal: 28),
                    decoration: BoxDecoration(
                      color: hi
                          ? accent.withValues(alpha: 0.28)
                          : scheme.surfaceContainerHigh.withValues(alpha: 0.85),
                      borderRadius: const BorderRadius.vertical(
                        top: Radius.circular(10),
                      ),
                      border: Border(
                        top: BorderSide(
                          color: accent.withValues(alpha: hi ? 0.85 : 0.35),
                        ),
                        left: BorderSide(
                          color: accent.withValues(alpha: hi ? 0.85 : 0.35),
                        ),
                        right: BorderSide(
                          color: accent.withValues(alpha: hi ? 0.85 : 0.35),
                        ),
                      ),
                    ),
                    alignment: Alignment.center,
                    child: Icon(
                      Icons.drag_handle_rounded,
                      size: 14,
                      color: hi ? accent : scheme.onSurfaceVariant,
                    ),
                  ),
                ),
              ),
              widget.cardBuilder(item),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildLayerNode(
    BuildContext context, {
    required int index,
    required VenireLivePreviewItem item,
  }) {
    final keyId = 'layer:${item.id}';
    final pos = _positions[keyId] ?? Offset.zero;
    final accent = widget.accentFor(context, item);
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    final hi = widget.highlightId == item.id;

    return Positioned(
      left: pos.dx,
      top: pos.dy,
      child: MouseRegion(
        cursor: SystemMouseCursors.grab,
        onEnter: (_) => widget.onHighlightChanged(item.id),
        onExit: (_) => widget.onHighlightChanged(null),
        child: GestureDetector(
          key: ValueKey('venire-preview-layer-${item.id}'),
          onPanUpdate: (details) => _dragNode(keyId, details.delta),
          child: SizedBox(
            width: _layerWidth,
            child: Stack(
              clipBehavior: Clip.none,
              alignment: Alignment.center,
              children: [
                AnimatedContainer(
                  key: _layerKey(item.id),
                  duration: const Duration(milliseconds: 160),
                  padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
                  decoration: BoxDecoration(
                    color: hi
                        ? Color.alphaBlend(
                            accent.withValues(alpha: 0.12),
                            scheme.surfaceContainerHigh,
                          )
                        : scheme.surfaceContainer,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(
                      color: accent.withValues(
                        alpha: hi ? 0.95 : (item.visible ? 0.55 : 0.25),
                      ),
                      width: hi ? 1.8 : 1.2,
                    ),
                  ),
                  child: Semantics(
                    container: true,
                    explicitChildNodes: true,
                    label: '${widget.strings.layerBreakdown}: ${item.label}',
                    toggled: item.visible,
                    child: Opacity(
                      opacity: item.visible ? 1.0 : 0.48,
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 6,
                                  vertical: 2,
                                ),
                                decoration: BoxDecoration(
                                  color: accent,
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child: Text(
                                  'L${index + 1}',
                                  style: tt.labelSmall?.copyWith(
                                    fontSize: 10,
                                    fontWeight: FontWeight.w800,
                                    color: venireContrastOn(accent),
                                  ),
                                ),
                              ),
                              const SizedBox(width: 6),
                              Expanded(
                                child: Text(
                                  item.label,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: tt.labelMedium?.copyWith(
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                              IconButton(
                                key: ValueKey(
                                  'venire-preview-layer-toggle-${item.id}',
                                ),
                                tooltip: item.visible
                                    ? widget.strings.hidden
                                    : widget.strings.show,
                                visualDensity: VisualDensity.compact,
                                isSelected: item.visible,
                                onPressed: item.onVisibleChanged == null
                                    ? null
                                    : () =>
                                          item.onVisibleChanged!(!item.visible),
                                icon: Icon(
                                  item.visible
                                      ? Icons.visibility_rounded
                                      : Icons.visibility_off_outlined,
                                  size: 14,
                                  color: item.visible
                                      ? accent
                                      : scheme.onSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          ConstrainedBox(
                            constraints: const BoxConstraints(maxHeight: 180),
                            child: FittedBox(
                              fit: BoxFit.scaleDown,
                              alignment: Alignment.centerLeft,
                              child: _layers.preview(item.id),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
                // 左输入端口
                Positioned(
                  left: -5,
                  child: _CanvasPortDot(color: accent, active: hi),
                ),
                // 右输出端口
                Positioned(
                  right: -5,
                  child: _CanvasPortDot(color: accent, active: hi),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _CanvasPortDot extends StatelessWidget {
  const _CanvasPortDot({required this.color, required this.active});

  final Color color;
  final bool active;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      width: active ? 11 : 9,
      height: active ? 11 : 9,
      decoration: BoxDecoration(
        color: color,
        shape: BoxShape.circle,
        border: Border.all(color: scheme.surface, width: 1.6),
      ),
    );
  }
}

class _CanvasDragPill extends StatelessWidget {
  const _CanvasDragPill({
    required this.label,
    required this.icon,
    required this.onDrag,
  });

  final String label;
  final IconData icon;
  final ValueChanged<Offset> onDrag;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return MouseRegion(
      cursor: SystemMouseCursors.grab,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onPanUpdate: (d) => onDrag(d.delta),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
          decoration: ShapeDecoration(
            color: scheme.surfaceContainerHigh.withValues(alpha: 0.9),
            shape: VenireShapes.pillShape,
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 12, color: scheme.onSurfaceVariant),
              const SizedBox(width: 4),
              Text(
                label,
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                  fontSize: 10.5,
                  color: scheme.onSurfaceVariant,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _CanvasHudControls extends StatelessWidget {
  const _CanvasHudControls({
    required this.layerBreakdown,
    required this.layerLabel,
    required this.resetTooltip,
    required this.onToggleLayerBreakdown,
    required this.onZoomOut,
    required this.onZoomIn,
    required this.onReset,
  });

  final bool layerBreakdown;
  final String layerLabel;
  final String resetTooltip;
  final VoidCallback onToggleLayerBreakdown;
  final VoidCallback onZoomOut;
  final VoidCallback onZoomIn;
  final VoidCallback onReset;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Material(
      color: scheme.surfaceContainerHigh.withValues(alpha: 0.94),
      shape: RoundedSuperellipseBorder(
        borderRadius: BorderRadius.circular(999),
        side: BorderSide(color: scheme.outlineVariant.withValues(alpha: 0.5)),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            InkWell(
              key: const ValueKey('venire-preview-layer-toggle'),
              borderRadius: BorderRadius.circular(999),
              onTap: onToggleLayerBreakdown,
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 160),
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 5,
                ),
                decoration: BoxDecoration(
                  color: layerBreakdown
                      ? scheme.primaryContainer
                      : Colors.transparent,
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      Icons.layers_rounded,
                      size: 14,
                      color: layerBreakdown
                          ? scheme.onPrimaryContainer
                          : scheme.onSurfaceVariant,
                    ),
                    const SizedBox(width: 5),
                    Text(
                      layerLabel,
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                        color: layerBreakdown
                            ? scheme.onPrimaryContainer
                            : scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(width: 2),
            IconButton(
              visualDensity: VisualDensity.compact,
              constraints: const BoxConstraints.tightFor(width: 28, height: 28),
              padding: EdgeInsets.zero,
              icon: const VenireAutoGlyphIcon.fromIconData(
                Icons.remove_rounded,
                size: 16,
              ),
              onPressed: onZoomOut,
            ),
            IconButton(
              visualDensity: VisualDensity.compact,
              constraints: const BoxConstraints.tightFor(width: 28, height: 28),
              padding: EdgeInsets.zero,
              icon: const VenireAutoGlyphIcon.fromIconData(
                Icons.add_rounded,
                size: 16,
              ),
              onPressed: onZoomIn,
            ),
            IconButton(
              key: const ValueKey('venire-preview-canvas-reset'),
              visualDensity: VisualDensity.compact,
              constraints: const BoxConstraints.tightFor(width: 28, height: 28),
              padding: EdgeInsets.zero,
              tooltip: resetTooltip,
              icon: const VenireAutoGlyphIcon.fromIconData(
                Icons.center_focus_strong_rounded,
                size: 15,
              ),
              onPressed: onReset,
            ),
          ],
        ),
      ),
    );
  }
}

class _CanvasDotGridPainter extends CustomPainter {
  const _CanvasDotGridPainter({required this.dotColor});

  final Color dotColor;

  @override
  void paint(Canvas canvas, Size size) {
    const step = 22.0;
    final paint = Paint()
      ..color = dotColor
      ..style = PaintingStyle.fill;
    for (double y = 14; y < size.height; y += step) {
      for (double x = 14; x < size.width; x += step) {
        canvas.drawCircle(Offset(x, y), 1.15, paint);
      }
    }
  }

  @override
  bool shouldRepaint(_CanvasDotGridPainter old) => old.dotColor != dotColor;
}
