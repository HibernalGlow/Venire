part of 'venire_feature_fault_boundary.dart';

class _FeatureFaultHooks {
  _FeatureFaultHooks()
    : _previousBuilder = ErrorWidget.builder,
      _previousHandler = FlutterError.onError;

  static _FeatureFaultHooks? _installed;
  var _references = 0;

  final ErrorWidgetBuilder _previousBuilder;
  final FlutterExceptionHandler? _previousHandler;
  late final ErrorWidgetBuilder _builder = (details) {
    final fallback = _previousBuilder(details);
    // Keep custom host fallback widgets intact. Flutter's default error box
    // allows a leaf wrapper; avoid running extra widget builds during failure.
    if (_references == 0 || fallback.runtimeType != ErrorWidget) {
      return fallback;
    }
    return _ScopedErrorBox(fallback as ErrorWidget, details);
  };
  late final FlutterExceptionHandler _handler = (details) {
    // Flutter's debug-only overflow warnings have no caught exception stack.
    // Keep reporting them without disabling the feature.
    if (_references != 0 &&
        details.library == 'rendering library' &&
        details.stack != null) {
      _renderOwner(details)?.trip(details, frameworkReported: true);
    }
    _previousHandler?.call(details);
  };

  static VoidCallback attach() {
    final hooks = _installed ??= _FeatureFaultHooks().._install();
    hooks._references++;
    return hooks._detach;
  }

  void _install() {
    ErrorWidget.builder = _builder;
    FlutterError.onError = _handler;
  }

  void _detach() {
    if (--_references != 0) return;
    if (identical(ErrorWidget.builder, _builder)) {
      ErrorWidget.builder = _previousBuilder;
    }
    if (identical(FlutterError.onError, _handler)) {
      FlutterError.onError = _previousHandler;
    }
    _installed = null;
  }

  static _FeatureAttempt? _renderOwner(FlutterErrorDetails details) {
    // The first RenderObject is the one Flutter was processing. Do not use
    // debugCreator (absent in release) or guess from the selected feature.
    try {
      for (final node
          in details.informationCollector?.call() ??
              const <DiagnosticsNode>[]) {
        final value = node.value;
        if (value is! RenderObject) continue;
        for (
          RenderObject? object = value;
          object != null;
          object = object.parent
        ) {
          if (object is _FeatureRenderBox) return object.attempt;
        }
        return null;
      }
    } catch (_) {
      // Broken diagnostic collectors must not interfere with error logging.
    }
    return null;
  }
}

class _ScopedErrorBox extends LeafRenderObjectWidget {
  _ScopedErrorBox(this.fallback, this.details) : super(key: fallback.key);

  final ErrorWidget fallback;
  final FlutterErrorDetails details;

  @override
  RenderBox createRenderObject(BuildContext context) {
    // The placeholder mounts exactly where the build failed. Inherited lookup
    // provides actual ownership even for deferred builds and in release.
    final attempt = _FeatureOwner.of(context);
    if (attempt == null) return fallback.createRenderObject(context);
    attempt.trip(details, frameworkReported: true);
    // The default error box can grow to 100,000 logical pixels in an
    // unbounded axis, provoking unrelated layout failures on this frame.
    return RenderConstrainedBox(
      additionalConstraints: const BoxConstraints.tightFor(width: 0, height: 0),
    );
  }
}

class _FeatureRenderMarker extends SingleChildRenderObjectWidget {
  const _FeatureRenderMarker({required this.attempt, required super.child});

  final _FeatureAttempt attempt;

  @override
  _FeatureRenderBox createRenderObject(BuildContext context) =>
      _FeatureRenderBox(attempt);

  @override
  void updateRenderObject(
    BuildContext context,
    _FeatureRenderBox renderObject,
  ) {
    renderObject.attempt = attempt;
  }
}

class _FeatureRenderBox extends RenderProxyBox {
  _FeatureRenderBox(this.attempt);

  _FeatureAttempt attempt;

  @override
  void performLayout() {
    if (!attempt.slot.quarantined) {
      try {
        super.performLayout();
      } catch (_) {
        // RenderObject.layout may have reported a child error and returned
        // without setting its size. Do not propagate a second size error into
        // the surrounding navigation or into an enclosing feature.
        if (!attempt.slot.quarantined) rethrow;
      }
    }
    if (attempt.slot.quarantined) size = constraints.smallest;
  }
}
