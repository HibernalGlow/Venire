import 'dart:convert';

import '../ptilo_bridge_models.dart';
import '../ptilo_core_transport.dart';
import 'ptilo_vendor_pixiv_ffi.dart';

/// Single-Rust unified `PtiloCoreTransport` backed directly by
/// `libptilo_vendor_pixiv` (`core/ptilo_vendor_pixiv`) via pure `dart:ffi`.
///
/// Serves both self-owned Rust engines (`keep`, `watch_later`, `mute`, `pool`,
/// `gesture`, `booru`, `storage`, `ranking.secondary_filter`, `system`) and
/// `vendor/pixiv-api` + `vendor/freepiv` Ugoira endpoints in one native library
/// with zero JVM startup overhead.
final class PtiloSingleRustTransport implements PtiloCoreTransport {
  PtiloSingleRustTransport(this._ffi);

  final PtiloVendorPixivFfi _ffi;
  bool _connected = false;
  int _seq = 0;

  @override
  String get transportName => 'single-rust-ffi';

  @override
  bool get isConnected => _connected;

  @override
  Future<void> connect() async {
    _connected = true;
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
    _connected = true;
    final id = 'rust_${++_seq}';
    try {
      final raw = _ffi.dispatchJsonSync(method, jsonEncode(params));
      final decoded = jsonDecode(raw);
      if (decoded is Map<String, Object?> && decoded['ok'] == false) {
        final err = decoded['error'] as Map<String, Object?>?;
        return PtiloBridgeResponse(
          id: id,
          ok: false,
          error: PtiloBridgeError(
            code: (err?['code'] as String?) ?? 'SINGLE_RUST_ERROR',
            message: (err?['message'] as String?) ?? 'Rust 引擎调用失败',
            retryable: (err?['retryable'] as bool?) ?? false,
          ),
        );
      }
      return PtiloBridgeResponse(id: id, ok: true, result: decoded);
    } catch (e) {
      return PtiloBridgeResponse(
        id: id,
        ok: false,
        error: PtiloBridgeError(
          code: 'SINGLE_RUST_FFI_ERROR',
          message: e.toString(),
          retryable: false,
        ),
      );
    }
  }
}
