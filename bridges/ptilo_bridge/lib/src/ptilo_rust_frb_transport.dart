import 'dart:async';
import 'dart:convert';
import 'dart:isolate';

import 'package:meta/meta.dart' show visibleForTesting;
import 'package:flutter_rust_bridge/flutter_rust_bridge_for_generated.dart';

import 'ptilo_bridge_models.dart';
import 'ptilo_content_models.dart';
import 'ptilo_core_transport.dart';
import 'rust/api.dart';
import 'rust/frb_generated.dart';

/// Host bootstrap result returned by Android/platform hosts before first FRB call.
typedef PtiloFrbHostBootstrap = ({String cacheDir, String? storageSpec});

/// Dual-mode FRB 2.13.0 transport for the unified Ptilo Rust engine:
/// - **Direct Mode** (`fetchImageDirect` / `prefetchImagesDirect`): zero-JSON typed async FRB
///   fast-path for high-concurrency Discover/Feed image loading and batch prefetch.
/// - **Async RPC Mode** (`invoke`): true async JSON-RPC dispatched natively on FRB's Tokio
///   executor (zero `block_on` OS thread blocking across all 41 domains).
final class PtiloRustFrbTransport implements PtiloCoreTransport {
  PtiloRustFrbTransport({
    this.libraryPath,
    this.prepareImageCache,
    this.prepareHost,
    this.connectTimeout = const Duration(seconds: 8),
    this.connectFailureCooldown = const Duration(seconds: 5),
  });

  final String? libraryPath;

  /// Legacy Android callback returning only the private image cache directory.
  final Future<String> Function()? prepareImageCache;

  /// Pure-Rust Android host bootstrap returning both image cache dir and Freya/SQLite storage spec.
  final Future<PtiloFrbHostBootstrap> Function()? prepareHost;
  final Duration connectTimeout;
  final Duration connectFailureCooldown;
  static Future<String?>? _initializing;
  static DateTime? _connectBlockedUntil;
  static Object? _lastConnectError;

  /// Optional telemetry hook invoked on every Rust RPC / Direct call (for Release diagnostics & perf monitoring).
  static void Function({
    required String method,
    required int durationMs,
    required bool ok,
    String? errorCode,
    String? errorMessage,
  })?
  onRpcTelemetry;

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
  String get transportName => 'rust-frb-2.13.0';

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
      String? cacheDirectory;
      String? storageSpec;
      if (prepareHost != null) {
        final host = await prepareHost!();
        cacheDirectory = host.cacheDir;
        storageSpec = host.storageSpec;
      } else if (prepareImageCache != null) {
        cacheDirectory = await prepareImageCache!();
      }
      if (!PtiloRustLib.instance.initialized) {
        final path = libraryPath;
        final library = path == null ? null : ExternalLibrary.open(path);
        await PtiloRustLib.init(externalLibrary: library);
      }
      if (storageSpec != null && storageSpec.isNotEmpty) {
        ptiloFrbInitStorageSpec(specOrPath: storageSpec);
      }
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
    _connected = false;
  }

  /// Direct Fast-Path: zero-JSON typed async image fetch with Rust singleflight
  /// deduplication, 12-way foreground concurrency, and HTTP/2 ECH/DirectTLS.
  Future<PtiloCachedImage> fetchImageDirect(
    String url, {
    String? cacheDir,
  }) async {
    await connect();
    final effectiveDir = cacheDir ?? _imageCacheDirectory;
    final res = await ptiloFrbFetchImageDirect(
      url: url,
      cacheDir: effectiveDir,
    );
    return PtiloCachedImage(
      url: res.url,
      path: res.path,
      sizeBytes: res.sizeBytes.toInt(),
      cached: res.cached,
    );
  }

  /// Direct Fast-Path: zero-JSON batch thumbnail prefetch for Discover/Feed scrolling.
  Future<int> prefetchImagesDirect(
    List<String> urls, {
    String? cacheDir,
    int maxCount = 12,
  }) async {
    if (urls.isEmpty) return 0;
    await connect();
    final effectiveDir = cacheDir ?? _imageCacheDirectory;
    return ptiloFrbPrefetchImagesDirect(
      urls: urls,
      cacheDir: effectiveDir,
      maxCount: maxCount,
    );
  }

  @override
  Future<PtiloBridgeResponse> invoke(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    final id = 'frb_${++_seq}';
    final sw = Stopwatch()..start();
    try {
      await connect();
      // Hot-path media methods transparently take the Direct Fast-Path even when called via RPC.
      if (method == 'media.fetch_image') {
        final url = params['url'] as String?;
        if (url != null && url.isNotEmpty) {
          final cached = await fetchImageDirect(
            url,
            cacheDir: params['cacheDir'] as String?,
          );
          onRpcTelemetry?.call(
            method: method,
            durationMs: sw.elapsedMilliseconds,
            ok: true,
          );
          return PtiloBridgeResponse(
            id: id,
            ok: true,
            result: {
              'url': cached.url,
              'path': cached.path,
              'sizeBytes': cached.sizeBytes,
              'cached': cached.cached,
            },
            backend: '$transportName:direct',
          );
        }
      }
      if (method == 'media.prefetch_images') {
        final rawUrls = params['urls'];
        if (rawUrls is List) {
          final urls = rawUrls.whereType<String>().toList(growable: false);
          final maxCount = (params['maxCount'] as num?)?.toInt() ?? 12;
          final scheduled = await prefetchImagesDirect(
            urls,
            cacheDir: params['cacheDir'] as String?,
            maxCount: maxCount,
          );
          onRpcTelemetry?.call(
            method: method,
            durationMs: sw.elapsedMilliseconds,
            ok: true,
          );
          return PtiloBridgeResponse(
            id: id,
            ok: true,
            result: {
              'ok': true,
              'data': {'scheduled': scheduled},
            },
            backend: '$transportName:direct',
          );
        }
      }

      final imageCacheDirectory = _imageCacheDirectory;
      final needsCacheDir =
          method == 'media.fetch_image' ||
          method == 'search.iqdb' ||
          method == 'illustration.ugoira_resolve_gif' ||
          method == 'media.cache_stats' ||
          method == 'media.cache_clear' ||
          method == 'media.cache_prune';
      final rpcParams =
          needsCacheDir &&
              imageCacheDirectory != null &&
              !params.containsKey('cacheDir')
          ? {...params, 'cacheDir': imageCacheDirectory}
          : params;
      final dispatch = method.startsWith('telegram.')
          ? ptiloFrbTelegram
          : ptiloFrbDispatchJson;
      final raw = await dispatch(
        method: method,
        paramsJson: jsonEncode(rpcParams),
      );
      final decoded =
          method == 'telegram.messages.image' ||
              method == 'telegram.chats.photo'
          ? await decodeTelegramImageResponse(raw)
          : jsonDecode(raw);
      if (decoded is Map<String, Object?> && decoded['ok'] == false) {
        final err = decoded['error'] as Map<String, Object?>?;
        final data = decoded['data'] as Map<String, Object?>?;
        final code = (err?['code'] as String?) ?? 'RUST_FRB_ERROR';
        final dataMsg =
            (data?['message'] as String?) ??
            (data?['lastSummary'] as String?);
        final message =
            (err?['message'] as String?) ??
            (dataMsg != null && dataMsg.trim().isNotEmpty
                ? dataMsg.trim()
                : 'Rust dispatch failed');
        onRpcTelemetry?.call(
          method: method,
          durationMs: sw.elapsedMilliseconds,
          ok: false,
          errorCode: code,
          errorMessage: message,
        );
        return PtiloBridgeResponse(
          id: id,
          ok: false,
          backend: transportName,
          error: PtiloBridgeError(
            code: code,
            message: message,
            retryable: (err?['retryable'] as bool?) ?? false,
          ),
        );
      }
      onRpcTelemetry?.call(
        method: method,
        durationMs: sw.elapsedMilliseconds,
        ok: true,
      );
      return PtiloBridgeResponse(
        id: id,
        ok: true,
        result: decoded,
        backend: transportName,
      );
    } catch (e) {
      final mapped = mapPtiloRustFrbTransportException(method, e);
      final code = mapped.code;
      final message = mapped.message;
      onRpcTelemetry?.call(
        method: method,
        durationMs: sw.elapsedMilliseconds,
        ok: false,
        errorCode: code,
        errorMessage: message,
      );
      return PtiloBridgeResponse(
        id: id,
        ok: false,
        backend: transportName,
        error: PtiloBridgeError(code: code, message: message, retryable: false),
      );
    }
  }
}

/// Maps transport-level exceptions to fixed non-retryable bridge error codes,
/// redacting sensitive Telegram and X payloads from messages and telemetry.
@visibleForTesting
({String code, String message}) mapPtiloRustFrbTransportException(
  String method,
  Object error,
) {
  if (method.startsWith('telegram.')) {
    return (
      code: method == 'telegram.messages.send'
          ? 'SEND_RESULT_UNKNOWN'
          : 'RUST_FRB_ERROR',
      message: 'Telegram transport failed',
    );
  }
  if (method.startsWith('x.')) {
    const xWriteMethods = {
      'x.like',
      'x.unlike',
      'x.retweet',
      'x.unretweet',
      'x.bookmark',
      'x.unbookmark',
      'x.deletePost',
      'x.notInterested',
      'x.publishPost',
      'x.uploadMedia',
      'x.createPoll',
      'x.follow',
      'x.unfollow',
      'x.block',
      'x.unblock',
      'x.mute',
      'x.unmute',
      'x.createList',
      'x.updateList',
      'x.deleteList',
      'x.listAddMember',
      'x.listRemoveMember',
      'x.dmSend',
      'x.dmDeleteMessage',
      'x.dmLeaveRoom',
      'x.dmCreateRoom',
      'x.dmMarkRead',
    };
    return (
      code: xWriteMethods.contains(method)
          ? 'X_RESULT_UNKNOWN'
          : 'X_UNAVAILABLE',
      message: 'X transport failed',
    );
  }
  return (code: 'RUST_FRB_ERROR', message: error.toString());
}

/// Decode private image data outside the UI isolate while preserving local
/// disk cache path metadata (`path`, `cached`).
@visibleForTesting
Future<Object?> decodeTelegramImageResponse(String raw) => Isolate.run(() {
  final response = jsonDecode(raw) as Map<String, Object?>;
  if (response['ok'] == true) {
    final data = response['data'] as Map<String, Object?>;
    final rawBytes = data['bytes'];
    if (rawBytes is String && rawBytes.isNotEmpty) {
      data['bytes'] = base64Decode(rawBytes);
    }
  }
  return response;
});
