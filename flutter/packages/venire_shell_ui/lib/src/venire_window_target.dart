import 'package:flutter/foundation.dart';

/// Stable identity for one host window.
///
/// A target without [instanceId] retains the existing one-window-per-module
/// behavior. Modules that opt into [VenireWindowedUiModule] can use an
/// instance ID for isolated workspace state within the same module.
@immutable
final class VenireWindowTarget {
  const VenireWindowTarget({required this.moduleId, this.instanceId})
    : assert(moduleId != ''),
      assert(instanceId == null || instanceId != '');

  final String moduleId;
  final String? instanceId;

  bool get isModuleWindow => instanceId == null;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VenireWindowTarget &&
          other.moduleId == moduleId &&
          other.instanceId == instanceId;

  @override
  int get hashCode => Object.hash(moduleId, instanceId);

  @override
  String toString() => instanceId == null
      ? 'VenireWindowTarget($moduleId)'
      : 'VenireWindowTarget($moduleId, $instanceId)';
}
