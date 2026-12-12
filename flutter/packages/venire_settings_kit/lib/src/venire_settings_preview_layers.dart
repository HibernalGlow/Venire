import 'dart:ui' as ui;

import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// Mirrors painted anchor subtrees from a responsive capture stage.
/// The canvas owns the images, while each real stage tree retains its own state
/// and layout constraints.
class VenirePreviewLayerRegistry extends ChangeNotifier {
  final _frames = <String, _LayerFrame>{};
  bool _disposed = false;

  bool contains(String id) => _frames.containsKey(id);

  void capture(String id, RenderRepaintBoundary source) {
    if (_disposed ||
        !source.attached ||
        !source.hasSize ||
        source.size.isEmpty) {
      return;
    }
    if (source.debugNeedsPaint) return;
    final ui.Image image;
    try {
      image = source.toImageSync();
    } on Object {
      return;
    }
    final previous = _frames[id];
    _frames[id] = _LayerFrame(source, image, source.size);
    notifyListeners();
    previous?.image.dispose();
  }

  void remove(String id, RenderRepaintBoundary source) {
    if (_disposed || _frames[id]?.source != source) return;
    _frames.remove(id)?.image.dispose();
    notifyListeners();
  }

  Widget preview(String id) {
    final frame = _frames[id];
    if (frame == null) return const SizedBox.shrink();
    return ExcludeSemantics(
      child: IgnorePointer(
        child: SizedBox(
          width: frame.size.width,
          height: frame.size.height,
          child: RawImage(
            key: ValueKey('venire-preview-layer-image-$id'),
            image: frame.image,
            fit: BoxFit.contain,
          ),
        ),
      ),
    );
  }

  @override
  void dispose() {
    _disposed = true;
    for (final frame in _frames.values) {
      frame.image.dispose();
    }
    _frames.clear();
    super.dispose();
  }
}

class _LayerFrame {
  const _LayerFrame(this.source, this.image, this.size);

  final RenderRepaintBoundary source;
  final ui.Image image;
  final Size size;
}

class VenirePreviewLayerScope extends InheritedWidget {
  const VenirePreviewLayerScope({
    super.key,
    required this.registry,
    required super.child,
  });

  final VenirePreviewLayerRegistry registry;

  static VenirePreviewLayerRegistry? maybeOf(BuildContext context) => context
      .dependOnInheritedWidgetOfExactType<VenirePreviewLayerScope>()
      ?.registry;

  @override
  bool updateShouldNotify(VenirePreviewLayerScope oldWidget) =>
      oldWidget.registry != registry;
}

/// Uses the ID already resolved by the settings anchor bridge.
/// Rebuilds the real preview stage under the layer node's width before the
/// anchored subtrees are captured.  The layer image is only a transport; the
/// responsive layout is still performed by the original widget tree.
class VenirePreviewLayerCaptureStage extends StatelessWidget {
  const VenirePreviewLayerCaptureStage({
    super.key,
    required this.registry,
    required this.stage,
    required this.width,
    required this.revision,
    required this.isTargetVisible,
  });

  final VenirePreviewLayerRegistry registry;
  final Widget stage;
  final double width;
  final int revision;
  final bool Function(String id) isTargetVisible;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: width,
      child: VenirePreviewLayerScope(
        registry: registry,
        child: VenireSettingAnchorScope(
          revision: revision,
          isTargetVisible: isTargetVisible,
          wrapTarget: (context, id, child) =>
              VenirePreviewLayerTarget(id: id, child: child),
          child: stage,
        ),
      ),
    );
  }
}

class VenirePreviewLayerTarget extends StatelessWidget {
  const VenirePreviewLayerTarget({
    super.key,
    required this.id,
    required this.child,
  });

  final String id;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final registry = VenirePreviewLayerScope.maybeOf(context);
    if (registry == null) return child;
    return _LayerBoundary(registry: registry, id: id, child: child);
  }
}

class _LayerBoundary extends SingleChildRenderObjectWidget {
  const _LayerBoundary({
    required this.registry,
    required this.id,
    required super.child,
  });

  final VenirePreviewLayerRegistry registry;
  final String id;

  @override
  _RenderLayerBoundary createRenderObject(BuildContext context) =>
      _RenderLayerBoundary(registry, id);

  @override
  void updateRenderObject(
    BuildContext context,
    _RenderLayerBoundary renderObject,
  ) => renderObject.update(registry, id);
}

class _RenderLayerBoundary extends RenderRepaintBoundary {
  _RenderLayerBoundary(this._registry, this._id);

  VenirePreviewLayerRegistry _registry;
  String _id;
  bool _captureScheduled = false;

  void update(VenirePreviewLayerRegistry registry, String id) {
    if (_registry == registry && _id == id) return;
    _removeFrame();
    _registry = registry;
    _id = id;
    markNeedsPaint();
  }

  @override
  void paint(PaintingContext context, Offset offset) {
    super.paint(context, offset);
    if (_captureScheduled) return;
    _captureScheduled = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _captureScheduled = false;
      _registry.capture(_id, this);
    });
  }

  void _removeFrame() {
    final registry = _registry;
    final id = _id;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      registry.remove(id, this);
    });
  }

  @override
  void detach() {
    _removeFrame();
    super.detach();
  }
}
