import 'package:flutter/foundation.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/widgets.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'venire_log_hub.dart';

part 'venire_feature_fault_hooks.dart';

/// Starts each feature healthy and remembers quarantines until explicit retry.
/// Use stable, namespaced feature IDs, not IDs derived from user content.
class VenireFeatureFaultRegistry {
  static final shared = VenireFeatureFaultRegistry();

  final _slots = <String, _FeatureSlot>{};

  _FeatureSlot _slot(String id) => _slots.putIfAbsent(id, _FeatureSlot.new);
}

/// Isolates a box subtree after an attributable build or rendering exception,
/// or an uncaught failure from an explicitly guarded action.
///
/// Quarantine survives navigation within the lifetime of [registry]. Retry
/// remounts just this feature. Native crashes, a blocked UI isolate and errors
/// with no known owning subtree are not recoverable here.
class VenireFeatureFaultBoundary extends StatefulWidget {
  const VenireFeatureFaultBoundary({
    super.key,
    required this.featureId,
    required this.child,
    this.registry,
    this.fallbackBuilder,
  });

  final String featureId;
  final Widget child;
  final VenireFeatureFaultRegistry? registry;
  final Widget Function(BuildContext context, VoidCallback retry)?
  fallbackBuilder;

  /// Binds a synchronous action to its nearest mounted feature, if any.
  /// Outside a boundary the original error propagation is unchanged.
  static VoidCallback guard(BuildContext context, VoidCallback action) {
    final attempt = _FeatureOwner.of(context);
    if (attempt == null) return action;
    return () {
      if (!attempt.isCurrent) return;
      try {
        action();
      } catch (error, stack) {
        attempt.reportActionError(error, stack);
      }
    };
  }

  /// Like [guard], for an awaited operation. Detached futures are not guarded.
  static Future<void> Function() guardAsync(
    BuildContext context,
    Future<void> Function() action,
  ) {
    final attempt = _FeatureOwner.of(context);
    if (attempt == null) return action;
    return () async {
      if (!attempt.isCurrent) return;
      try {
        await action();
      } catch (error, stack) {
        attempt.reportActionError(error, stack);
      }
    };
  }

  @override
  State<VenireFeatureFaultBoundary> createState() => _FeatureBoundaryState();
}

class _FeatureSlot extends ChangeNotifier {
  var quarantined = false;
  var generation = 0;

  void publishFault() => notifyListeners();

  void retry() {
    if (!quarantined) return;
    generation++;
    quarantined = false;
    notifyListeners();
  }
}

class _FeatureAttempt {
  _FeatureAttempt(this.id, this.slot) : generation = slot.generation;

  final String id;
  final _FeatureSlot slot;
  final int generation;
  var mounted = true;

  bool get isCurrent =>
      mounted && generation == slot.generation && !slot.quarantined;

  void reportActionError(Object error, StackTrace stack) {
    final details = FlutterErrorDetails(exception: error, stack: stack);
    if (!trip(details)) {
      // Keep diagnostics for late failures without disabling a newer mount.
      FlutterError.reportError(details);
    }
  }

  bool trip(FlutterErrorDetails details, {bool frameworkReported = false}) {
    if (!isCurrent) return false;
    slot.quarantined = true;
    // Never tear down a subtree while Flutter is building/laying it out.
    final binding = SchedulerBinding.instance;
    binding.addPostFrameCallback((_) {
      if (generation != slot.generation) return;
      slot.publishFault();
      final hub = VenireLogHub.instance;
      const tag = 'feature.quarantine';
      if (frameworkReported) {
        // The existing Flutter error hook already records the original stack.
        hub.record(id, tag: tag, level: VenireLogLevel.error);
      } else {
        hub.recordError(
          details.exception,
          details.stack,
          tag: tag,
          message: id,
        );
      }
    });
    binding.ensureVisualUpdate();
    return true;
  }
}

class _FeatureBoundaryState extends State<VenireFeatureFaultBoundary> {
  late _FeatureSlot _slot;
  late _FeatureAttempt _attempt;
  late final VoidCallback _detachHooks;

  @override
  void initState() {
    super.initState();
    _detachHooks = _FeatureFaultHooks.attach();
    _bind();
  }

  void _bind() {
    _slot = (widget.registry ?? VenireFeatureFaultRegistry.shared)._slot(
      widget.featureId,
    );
    _attempt = _FeatureAttempt(widget.featureId, _slot);
    _slot.addListener(_refresh);
  }

  void _unbind() {
    _attempt.mounted = false;
    _slot.removeListener(_refresh);
  }

  void _refresh() {
    setState(() {
      if (_slot.generation == _attempt.generation) return;
      _attempt.mounted = false;
      _attempt = _FeatureAttempt(widget.featureId, _slot);
    });
  }

  @override
  void didUpdateWidget(covariant VenireFeatureFaultBoundary oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.featureId != oldWidget.featureId ||
        widget.registry != oldWidget.registry) {
      _unbind();
      _bind();
    }
  }

  @override
  void dispose() {
    _unbind();
    _detachHooks();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_slot.quarantined) {
      final retry = _slot.retry;
      return widget.fallbackBuilder?.call(context, retry) ??
          VenireErrorState(
            title: VenireUiStringsScope.of(context).loadFailed,
            onRetry: retry,
          );
    }
    return _FeatureOwner(
      attempt: _attempt,
      child: _FeatureRenderMarker(attempt: _attempt, child: widget.child),
    );
  }
}

class _FeatureOwner extends InheritedWidget {
  const _FeatureOwner({required this.attempt, required super.child});

  final _FeatureAttempt attempt;

  static _FeatureAttempt? of(BuildContext context) =>
      context.getInheritedWidgetOfExactType<_FeatureOwner>()?.attempt;

  @override
  bool updateShouldNotify(_FeatureOwner oldWidget) =>
      !identical(attempt, oldWidget.attempt);
}
