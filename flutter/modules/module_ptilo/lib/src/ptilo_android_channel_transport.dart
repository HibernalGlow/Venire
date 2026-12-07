import 'dart:async';

import 'package:module_ptilo/i18n/strings.g.dart';

import 'dart:convert';
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:ptilo_bridge/ptilo_bridge.dart';

/// Android 进程内纯血 Kotlin Ptilo 桥接传输层（ADR-0011）：
/// - 经 Flutter `MethodChannel("org.venire.ptilo/bridge")` 直接调用宿主进程中的
///   `PtiloAndroidBridgeHost` → `PtiloBridgeDispatcher` → `vendor/ptilo` KMP 核心；
/// - 与桌面端 `PtiloNdjsonDaemonTransport` 共享 100% 一致的 `BridgeRequest` / `BridgeResponse`
///   JSON 契约，无需在 Android 上启动外部 JVM 子进程。
final class PtiloAndroidChannelTransport implements PtiloCoreTransport {
  PtiloAndroidChannelTransport({
    MethodChannel? channel,
    this.requestTimeout = const Duration(seconds: 30),
  }) : _channel = channel ?? const MethodChannel(channelName);

  static const String channelName = 'org.venire.ptilo/bridge';

  final MethodChannel _channel;
  final Duration requestTimeout;

  int _seq = 0;
  bool _connected = false;

  @override
  String get transportName => 'android-kotlin-method-channel';

  @override
  bool get isConnected => _connected;

  @override
  Future<void> connect() async {
    if (_connected) return;
    try {
      final ok = await _channel
          .invokeMethod<bool>('ping')
          .timeout(const Duration(seconds: 5));
      _connected = ok == true;
    } on MissingPluginException {
      _connected = false;
    } catch (_) {
      _connected = false;
    }
  }

  @override
  Future<void> disconnect() async {
    _connected = false;
  }

  @override
  Future<PtiloBridgeResponse> invoke(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    if (!_connected) {
      await connect();
    }
    final id = 'and-${++_seq}';
    final requestJson = jsonEncode({
      'id': id,
      'method': method,
      'params': params,
    });
    try {
      final raw = await _channel
          .invokeMethod<String>('invoke', {'requestJson': requestJson})
          .timeout(requestTimeout);
      if (raw == null || raw.trim().isEmpty) {
        return PtiloBridgeResponse(
          id: id,
          ok: false,
          error: PtiloBridgeError(
            code: 'EMPTY_RESPONSE',
            message: t.ptilo.android_kotlin_bridge_returned_an_empty_response,
            retryable: true,
          ),
        );
      }
      final decoded = jsonDecode(raw) as Map<String, Object?>;
      return PtiloBridgeResponse.fromJson(decoded);
    } on TimeoutException {
      return PtiloBridgeResponse(
        id: id,
        ok: false,
        error: PtiloBridgeError(
          code: 'TIMEOUT',
          message: t.ptilo.android_kotlin_bridge_request_timed_out_method(
            ph1: method,
          ),
          retryable: true,
        ),
      );
    } on PlatformException catch (e) {
      return PtiloBridgeResponse(
        id: id,
        ok: false,
        error: PtiloBridgeError(
          code: e.code,
          message: e.message ?? t.ptilo.android_kotlin_bridge_call_failed,
          retryable: true,
        ),
      );
    } on MissingPluginException {
      return PtiloBridgeResponse(
        id: id,
        ok: false,
        error: PtiloBridgeError(
          code: 'MISSING_CHANNEL',
          message: t
              .ptilo
              .the_current_android_host_has_not_registered_the_org_venire_ptilo_bridge_channel,
        ),
      );
    } catch (e) {
      return PtiloBridgeResponse(
        id: id,
        ok: false,
        error: PtiloBridgeError(
          code: 'CHANNEL_ERROR',
          message: e.toString(),
          retryable: true,
        ),
      );
    }
  }

  Future<String> _prepareFrbHost() async {
    final path = await _channel
        .invokeMethod<String>('prepareFrbHost')
        .timeout(requestTimeout);
    if (path == null || path.isEmpty) {
      throw StateError('Ptilo Android host did not return an image cache path');
    }
    return path;
  }

  /// On Android the packaged shared library is resolved by the FRB loader;
  /// the existing MethodChannel remains a separate Kotlin compatibility path.
  static PtiloCoreTransport resolvePlatformTransport() {
    if (!Platform.environment.containsKey('FLUTTER_TEST') &&
        Platform.isAndroid) {
      final kotlin = PtiloAndroidChannelTransport();
      if (Platform.environment['PTILO_DISABLE_RUST_ENGINE'] == '1') {
        return kotlin;
      }
      return PtiloBackendRouter(
        kotlinTransport: kotlin,
        rustTransport: PtiloRustFrbTransport(
          libraryPath: 'libptilo_uniffi.so',
          prepareImageCache: kotlin._prepareFrbHost,
        ),
        config: PtiloBackendRoutingConfig.singleRustFirst,
      );
    }
    return PtiloDaemonLocator.createDefaultTransport();
  }
}
