import 'dart:async';
import 'dart:convert';

import 'extension_models.dart';

/// Single key delta inside one extension's local storage namespace.
typedef VenireExtensionStorageChange = ({Object? oldValue, Object? newValue});

/// Broadcast event emitted whenever an extension's storage changes.
typedef VenireExtensionStorageEvent = ({
  String extensionId,
  Map<String, VenireExtensionStorageChange> changes,
});

/// Optional persistence backend for [VenireBrowserExtensionStorage].
abstract interface class VenireExtensionStorageBackend {
  Future<Map<String, Object?>> loadNamespace(String extensionId);
  Future<void> saveNamespace(String extensionId, Map<String, Object?> data);
}

/// Default in-memory backend (used by tests and ephemeral hosts).
final class MemoryVenireExtensionStorageBackend
    implements VenireExtensionStorageBackend {
  final Map<String, Map<String, Object?>> _store =
      <String, Map<String, Object?>>{};

  @override
  Future<Map<String, Object?>> loadNamespace(String extensionId) async =>
      Map<String, Object?>.from(_store[extensionId] ?? const {});

  @override
  Future<void> saveNamespace(
    String extensionId,
    Map<String, Object?> data,
  ) async {
    _store[extensionId] = Map<String, Object?>.from(data);
  }
}

/// Per-extension isolated key-value storage (`chrome.storage.local` subset)
/// adapted from Fushi's `WebBrowserExtensionStorage`.
///
/// Enforces key-count and serialized byte quotas per extension so an untrusted
/// page cannot exhaust memory or disk even if it intercepts the main-world
/// session secret.
class VenireBrowserExtensionStorage {
  VenireBrowserExtensionStorage({
    VenireExtensionStorageBackend? backend,
    this.maxKeysPerExtension = 64,
    this.maxSerializedBytesPerExtension = 128 * 1024,
  }) : _backend = backend ?? MemoryVenireExtensionStorageBackend();

  final VenireExtensionStorageBackend _backend;
  final int maxKeysPerExtension;
  final int maxSerializedBytesPerExtension;

  final Map<String, Map<String, Object?>> _cache =
      <String, Map<String, Object?>>{};
  final Map<String, Future<void>> _writeQueues = <String, Future<void>>{};
  final StreamController<VenireExtensionStorageEvent> _changes =
      StreamController<VenireExtensionStorageEvent>.broadcast();

  bool _disposed = false;

  Stream<VenireExtensionStorageEvent> get changes => _changes.stream;

  Future<Map<String, Object?>> _ensureLoaded(String extensionId) async {
    final Map<String, Object?>? cached = _cache[extensionId];
    if (cached != null) return cached;
    final Map<String, Object?> loaded = await _backend.loadNamespace(
      extensionId,
    );
    return _cache.putIfAbsent(extensionId, () => loaded);
  }

  Future<T> _serialized<T>(String extensionId, Future<T> Function() action) {
    final Future<void> previous = _writeQueues[extensionId] ?? Future.value();
    final Completer<T> completer = Completer<T>();
    final Future<void> next = previous.whenComplete(() async {
      try {
        completer.complete(await action());
      } catch (e, s) {
        completer.completeError(e, s);
      }
    });
    _writeQueues[extensionId] = next;
    return completer.future;
  }

  Future<Map<String, Object?>> get(
    String extensionId, [
    List<String>? keys,
  ]) async {
    if (_disposed || !isValidVenireExtensionId(extensionId)) {
      return const <String, Object?>{};
    }
    final Map<String, Object?> data = await _ensureLoaded(extensionId);
    if (keys == null) return Map<String, Object?>.from(data);
    return <String, Object?>{
      for (final String k in keys)
        if (data.containsKey(k)) k: data[k],
    };
  }

  Future<bool> set(String extensionId, Map<String, Object?> items) {
    if (_disposed || !isValidVenireExtensionId(extensionId) || items.isEmpty) {
      return Future<bool>.value(false);
    }
    return _serialized(extensionId, () async {
      if (_disposed) return false;
      final Map<String, Object?> current = await _ensureLoaded(extensionId);
      final Map<String, Object?> candidate = Map<String, Object?>.from(current);
      final Map<String, VenireExtensionStorageChange> delta =
          <String, VenireExtensionStorageChange>{};

      for (final MapEntry<String, Object?> entry in items.entries) {
        final String key = entry.key.trim();
        if (key.isEmpty || key.length > 128) continue;
        final Object? oldValue = candidate[key];
        final Object? newValue = entry.value;
        if (_jsonEquals(oldValue, newValue) && candidate.containsKey(key)) {
          continue;
        }
        candidate[key] = newValue;
        delta[key] = (oldValue: oldValue, newValue: newValue);
      }
      if (delta.isEmpty) return true;
      if (candidate.length > maxKeysPerExtension) return false;
      final String encoded;
      try {
        encoded = jsonEncode(candidate);
      } on JsonUnsupportedObjectError {
        return false;
      }
      if (utf8.encode(encoded).length > maxSerializedBytesPerExtension) {
        return false;
      }
      current
        ..clear()
        ..addAll(candidate);
      await _backend.saveNamespace(extensionId, current);
      if (!_disposed) {
        _changes.add((extensionId: extensionId, changes: delta));
      }
      return true;
    });
  }

  Future<void> remove(String extensionId, List<String> keys) {
    if (_disposed || !isValidVenireExtensionId(extensionId) || keys.isEmpty) {
      return Future<void>.value();
    }
    return _serialized(extensionId, () async {
      if (_disposed) return;
      final Map<String, Object?> current = await _ensureLoaded(extensionId);
      final Map<String, VenireExtensionStorageChange> delta =
          <String, VenireExtensionStorageChange>{};
      for (final String key in keys) {
        if (!current.containsKey(key)) continue;
        delta[key] = (oldValue: current.remove(key), newValue: null);
      }
      if (delta.isEmpty) return;
      await _backend.saveNamespace(extensionId, current);
      if (!_disposed) {
        _changes.add((extensionId: extensionId, changes: delta));
      }
    });
  }

  void dispose() {
    if (_disposed) return;
    _disposed = true;
    unawaited(_changes.close());
  }
}

bool _jsonEquals(Object? a, Object? b) {
  if (identical(a, b)) return true;
  try {
    return jsonEncode(a) == jsonEncode(b);
  } on Object {
    return false;
  }
}

Map<String, Map<String, Object?>> venireExtensionChangesToJson(
  Map<String, VenireExtensionStorageChange> changes,
) => <String, Map<String, Object?>>{
  for (final MapEntry<String, VenireExtensionStorageChange> e in changes.entries)
    e.key: <String, Object?>{
      if (e.value.oldValue != null) 'oldValue': e.value.oldValue,
      if (e.value.newValue != null) 'newValue': e.value.newValue,
    },
};
