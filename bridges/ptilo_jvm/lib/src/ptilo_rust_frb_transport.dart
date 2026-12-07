import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart' show visibleForTesting;
import 'package:flutter_rust_bridge/flutter_rust_bridge_for_generated.dart';

import 'ptilo_bridge_models.dart';
import 'ptilo_core_transport.dart';
import 'rust/api.dart';
import 'rust/frb_generated.dart';

/// The generated FRB 2.12 binding is the only Flutter entry to the Rust engine.
/// All RPCs, including IO, dispatch on FRB workers rather than the UI isolate.
final class PtiloRustFrbTransport implements PtiloCoreTransport {
  PtiloRustFrbTransport({
    this.libraryPath,
    this.prepareImageCache,
    this.connectTimeout = const Duration(seconds: 8),
    this.connectFailureCooldown = const Duration(seconds: 5),
  });

  final String? libraryPath;

  /// Android prepares the shared process storage and supplies its private
  /// image cache directory before the first generated Rust call.
  final Future<String> Function()? prepareImageCache;
  final Duration connectTimeout;
  final Duration connectFailureCooldown;
  static Future<String?>? _initializing;
  static DateTime? _connectBlockedUntil;
  static Object? _lastConnectError;
  String? _imageCacheDirectory;
  bool _connected = false;
  int _seq = 0;

  @visibleForTesting
  static void resetConnectStateForTest() {
    _initializing = null;
    _connectBlockedUntil = null;
    _lastConnectError = null;
  }

  @override
  String get transportName => 'rust-frb-2.12.0';

  @override
  bool get isConnected => _connected;

  @override
  Future<void> connect() async {
    if (_connected) return;
    final blockedUntil = _connectBlockedUntil;
    if (blockedUntil != null && DateTime.now().isBefore(blockedUntil)) {
      throw StateError(
        'Ptilo Rust transport connect cooldown active: $_lastConnectError',
      );
    }
    final initialization = _initializing ??= Future.sync(() async {
      final cacheDirectory = await prepareImageCache?.call();
      if (PtiloRustLib.instance.initialized) return cacheDirectory;
      final path = libraryPath;
      // Opening the library is handled by the FRB runtime. No symbols are
      // looked up or invoked here outside the generated bindings.
      final library = path == null ? null : ExternalLibrary.open(path);
      await PtiloRustLib.init(externalLibrary: library);
      return cacheDirectory;
    }).timeout(connectTimeout);
    try {
      _imageCacheDirectory = await initialization;
      _connectBlockedUntil = null;
      _lastConnectError = null;
      _connected = true;
    } catch (error) {
      _lastConnectError = error;
      _connectBlockedUntil = DateTime.now().add(connectFailureCooldown);
      if (!PtiloRustLib.instance.initialized &&
          identical(_initializing, initialization)) {
        _initializing = null;
      }
      rethrow;
    }
  }

  @override
  Future<void> disconnect() async {
    // FRB is process-scoped, shared by all Ptilo hosts in this isolate.
    _connected = false;
  }

  @override
  Future<PtiloBridgeResponse> invoke(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    final id = 'frb_${++_seq}';
    try {
      await connect();
      final imageCacheDirectory = _imageCacheDirectory;
      final rpcParams =
          method == 'media.fetch_image' &&
              imageCacheDirectory != null &&
              !params.containsKey('cacheDir')
          ? {...params, 'cacheDir': imageCacheDirectory}
          : params;
      final raw = await ptiloFrbDispatchJson(
        method: method,
        paramsJson: jsonEncode(rpcParams),
      );
      final decoded = jsonDecode(raw);
      if (decoded is Map<String, Object?> && decoded['ok'] == false) {
        final err = decoded['error'] as Map<String, Object?>?;
        return PtiloBridgeResponse(
          id: id,
          ok: false,
          backend: transportName,
          error: PtiloBridgeError(
            code: (err?['code'] as String?) ?? 'RUST_FRB_ERROR',
            message: (err?['message'] as String?) ?? 'Rust dispatch failed',
            retryable: (err?['retryable'] as bool?) ?? false,
          ),
        );
      }
      return PtiloBridgeResponse(
        id: id,
        ok: true,
        result: decoded,
        backend: transportName,
      );
    } catch (e) {
      return PtiloBridgeResponse(
        id: id,
        ok: false,
        backend: transportName,
        error: PtiloBridgeError(
          code: 'RUST_FRB_ERROR',
          message: e.toString(),
          retryable: false,
        ),
      );
    }
  }
}
