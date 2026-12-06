import 'dart:convert';

import 'package:flutter_rust_bridge/flutter_rust_bridge_for_generated.dart';

import 'ptilo_bridge_models.dart';
import 'ptilo_core_transport.dart';
import 'rust/api.dart';
import 'rust/frb_generated.dart';

/// FRB 2.12.0 Rust Core transport implementing [PtiloCoreTransport].
/// Can be paired with [PtiloBackendRouter] to migrate capabilities off the
/// Kotlin NDJSON Daemon / Android MethodChannel one domain at a time.
/// When [vendorPixivDispatcher] is attached (backed by `core/ptilo_vendor_pixiv`
/// wrapping `vendor/pixiv-api`), Pixiv App API methods execute directly in Rust.
final class PtiloRustFrbTransport implements PtiloCoreTransport {
  PtiloRustFrbTransport({this.externalLibrary, this.vendorPixivDispatcher});

  final ExternalLibrary? externalLibrary;
  final PtiloVendorPixivDispatcher? vendorPixivDispatcher;

  static const Set<String> _vendorPixivMethods = {
    'auth.status',
    'auth.login_refresh_token',
    'feed.home',
    'feed.new_illusts',
    'feed.following',
    'ranking.feed',
    'search.trending_tags',
    'search.illustrations',
    'illustration.detail',
    'illustration.related',
    'illustration.comments',
    'illustration.ugoira_metadata',
    'bookmark.list',
    'bookmark.add',
    'bookmark.remove',
    'user.detail',
    'user.illustrations',
    'user.manga',
    'user.novels',
    'user.bookmarks',
    'user.follow',
    'user.unfollow',
    'novel.recommended',
    'novel.following',
    'novel.read',
    'media.fetch_image',
    'download.illust',
    'illustration.ugoira_to_gif',
    'system.resolve_pixiv_ip',
  };

  bool _connected = false;
  int _seq = 0;

  @override
  String get transportName => 'rust-frb-2.12.0';

  @override
  bool get isConnected => _connected;

  @override
  Future<void> connect() async {
    if (_connected) return;
    if (!PtiloRustLib.instance.initialized) {
      await PtiloRustLib.init(externalLibrary: externalLibrary);
    }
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
    if (!_connected) {
      await connect();
    }
    final id = 'frb_${++_seq}';
    try {
      switch (method) {
        case 'system.ping':
          return PtiloBridgeResponse(
            id: id,
            ok: true,
            result: {'pong': 'true', 'engine': ptiloFrbPing()},
          );
        case 'gesture.recognize':
          final strokeJson = jsonEncode({
            'points': params['points'] ?? const <Object?>[],
          });
          final scopes =
              (params['activeScopes'] as List<Object?>? ?? const ['global'])
                  .map((e) => e.toString())
                  .toList();
          final raw = ptiloFrbRecognizeGestureJson(
            strokeJson: strokeJson,
            activeScopes: scopes,
          );
          return PtiloBridgeResponse(id: id, ok: true, result: jsonDecode(raw));
        case 'ranking.secondary_filter':
          final raw = ptiloFrbSecondaryFilterJson(
            worksJson: jsonEncode(params['works'] ?? const <Object?>[]),
            filterJson: jsonEncode(
              params['filter'] ?? const <String, Object?>{},
            ),
            aiTagAssist: params['aiTagAssist'] as bool? ?? true,
          );
          return PtiloBridgeResponse(id: id, ok: true, result: jsonDecode(raw));
        case 'booru.plan_query':
          final raw = ptiloFrbPlanBooruQueryJson(
            engine: (params['engine'] ?? 'danbooru').toString(),
            rawTags: (params['tags'] as List<Object?>? ?? const <Object?>[])
                .map((e) => e.toString())
                .toList(),
          );
          return PtiloBridgeResponse(id: id, ok: true, result: jsonDecode(raw));
        case 'storage.inspect':
          final dbPath = (params['dbPath'] ?? '').toString();
          final raw = ptiloFrbInspectSqliteJson(dbPath: dbPath);
          return PtiloBridgeResponse(id: id, ok: true, result: jsonDecode(raw));
        default:
          if (vendorPixivDispatcher != null &&
              _vendorPixivMethods.contains(method)) {
            final raw = await vendorPixivDispatcher!(
              method,
              jsonEncode(params),
            );
            return PtiloBridgeResponse(
              id: id,
              ok: true,
              result: jsonDecode(raw),
            );
          }
          return PtiloBridgeResponse(
            id: id,
            ok: false,
            error: PtiloBridgeError(
              code: 'RUST_UNIMPLEMENTED',
              message: '方法尚未迁入 Rust FRB，交由路由回退: $method',
              retryable: false,
            ),
          );
      }
    } catch (e) {
      return PtiloBridgeResponse(
        id: id,
        ok: false,
        error: PtiloBridgeError(
          code: 'RUST_FRB_ERROR',
          message: e.toString(),
          retryable: false,
        ),
      );
    }
  }
}
