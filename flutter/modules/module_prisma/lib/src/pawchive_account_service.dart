// Pawchive 账号登录与收藏同步。
//
// 移植自 RarDog/Prisma（MIT）`lib/features/artists/domain/pawchive_sync_service.dart`
// 的 loginWithCredentials / loginWithSession / fetchRemoteFavoriteArtists /
// toggleRemoteFavorite；去掉了 dio、riverpod 与 Prisma AppSettings 依赖，
// 改为可注入传输层，cookie 持久化交由宿主（钥匙串/安全存储）负责。
//
// TODO(ADR-0018, 可选): 后续可迁移到 `vendor/ptilo/rust` 的 pawchive crate
// （`pawchive.login` / `pawchive.favorites` / `pawchive.favorite_set`），经 FRB
// 暴露后本文件退化为薄适配层。CMP 已停止维护，届时只需 FRB 单绑定。
import 'dart:async';
import 'dart:convert';
import 'dart:io' as io;

import 'prisma_http_transport.dart';

/// 账号请求的原始响应：保留多值 `set-cookie` 与 `location`，不跟随重定向。
final class PawchiveRawResponse {
  const PawchiveRawResponse({
    required this.statusCode,
    this.body = '',
    this.headers = const {},
  });

  final int statusCode;
  final String body;

  /// 小写 header 名 → 全部取值。
  final Map<String, List<String>> headers;

  List<String> header(String name) => headers[name.toLowerCase()] ?? const [];
}

/// 账号接口专用传输层（现有 [PrismaHttpTransport] 只支持 GET 且会合并 header）。
abstract interface class PawchiveAccountTransport {
  Future<PawchiveRawResponse> send(
    String method,
    Uri uri, {
    Map<String, String> headers = const {},
    Map<String, String>? form,
  });
}

final class DartIoPawchiveAccountTransport implements PawchiveAccountTransport {
  DartIoPawchiveAccountTransport({this.timeout = const Duration(seconds: 20)});

  final Duration timeout;

  /// 共享客户端：复用 keep-alive 连接，避免每次登录/校验请求重复握手。
  io.HttpClient? _sharedClient;

  io.HttpClient get _client => _sharedClient ??= io.HttpClient()
    ..idleTimeout = const Duration(seconds: 60)
    ..maxConnectionsPerHost = 6;

  void close({bool force = false}) {
    _sharedClient?.close(force: force);
    _sharedClient = null;
  }

  @override
  Future<PawchiveRawResponse> send(
    String method,
    Uri uri, {
    Map<String, String> headers = const {},
    Map<String, String>? form,
  }) async {
    final client = _client;
    try {
      final req = await client.openUrl(method, uri).timeout(timeout);
      req.followRedirects = false;
      headers.forEach(req.headers.set);
      if (form != null) {
        req.headers.contentType = io.ContentType(
          'application',
          'x-www-form-urlencoded',
          charset: 'utf-8',
        );
        req.write(Uri(queryParameters: form).query);
      }
      final resp = await req.close().timeout(timeout);
      final body = await resp.transform(utf8.decoder).join().timeout(timeout);
      final out = <String, List<String>>{};
      resp.headers.forEach((k, v) => out[k.toLowerCase()] = List.of(v));
      return PawchiveRawResponse(
        statusCode: resp.statusCode,
        body: body,
        headers: out,
      );
    } on TimeoutException catch (e) {
      close(force: true);
      throw PawchiveAccountException(PawchiveAccountError.network, '$e');
    } on io.IOException catch (e) {
      // 连接层错误时丢弃可能损坏的连接池，下次请求重建。
      close(force: true);
      throw PawchiveAccountException(PawchiveAccountError.network, '$e');
    }
  }
}

/// 错误类型；UI 侧按枚举映射到 slang 文案，不直接展示 [detail]。
enum PawchiveAccountError {
  emptyInput,
  invalidCredentials,
  sessionExpired,
  server,
  network,
}

final class PawchiveAccountException implements Exception {
  const PawchiveAccountException(this.kind, [this.detail, this.statusCode]);

  final PawchiveAccountError kind;
  final String? detail;
  final int? statusCode;

  @override
  String toString() =>
      'PawchiveAccountException(${kind.name}'
      '${statusCode != null ? ' HTTP $statusCode' : ''}'
      '${detail != null ? ': $detail' : ''})';
}

/// 已验证的会话；[cookie] 为 `session` 值本身（不含 `session=` 前缀）。
final class PawchiveSession {
  const PawchiveSession({
    required this.username,
    required this.cookie,
    required this.baseUrl,
    required this.favorites,
  });

  final String username;
  final String cookie;
  final String baseUrl;

  /// 登录验证时顺带拉取的收藏，避免宿主再请求一次。
  final List<PawchiveFavoriteCreator> favorites;

  String get accountId => username.toLowerCase();
}

final class PawchiveFavoriteCreator {
  const PawchiveFavoriteCreator({
    required this.service,
    required this.id,
    required this.name,
    required this.avatarUrl,
    required this.bannerUrl,
    this.postCount,
    this.updatedAt,
  });

  final String service;
  final String id;
  final String name;
  final String avatarUrl;
  final String bannerUrl;
  final int? postCount;
  final DateTime? updatedAt;

  /// 去重键，与 Prisma 一致：`service:id` 小写。
  String get pairKey => '$service:$id'.toLowerCase();
}

final class PawchiveAccountService {
  PawchiveAccountService({PawchiveAccountTransport? transport})
    : _transport = transport ?? DartIoPawchiveAccountTransport();

  static const defaultBaseUrl = 'https://pawchive.pw';

  final PawchiveAccountTransport _transport;

  static String normalizeBase(String base) {
    final b = base.trim().isEmpty ? defaultBaseUrl : base.trim();
    return b.endsWith('/') ? b.substring(0, b.length - 1) : b;
  }

  /// 去掉 `session=` 前缀与 `;` 之后的属性。
  static String normalizeCookie(String raw) {
    var c = raw.trim();
    if (c.startsWith('session=')) c = c.substring('session='.length);
    final semi = c.indexOf(';');
    if (semi != -1) c = c.substring(0, semi);
    return c.trim();
  }

  /// 从 `set-cookie` 列表取 `session` 值。
  static String? sessionFromSetCookie(Iterable<String> setCookies) {
    final re = RegExp(r'(?:^|[;,\s])session=([^;,\s]+)');
    for (final c in setCookies) {
      final m = re.firstMatch(c);
      if (m != null && m.group(1)!.isNotEmpty) return m.group(1);
    }
    return null;
  }

  /// Flask 签名 session 的 payload 段若含 flash 错误则视为登录失败。
  static bool sessionCarriesLoginError(String session) {
    try {
      var payload = session;
      if (payload.startsWith('.')) payload = payload.substring(1); // 压缩标记
      final dot = payload.indexOf('.');
      if (dot != -1) payload = payload.substring(0, dot);
      final text = utf8.decode(
        base64Url.decode(base64Url.normalize(payload)),
        allowMalformed: true,
      );
      return text.contains('is incorrect') || text.contains('_flashes');
    } catch (_) {
      return false;
    }
  }

  Map<String, String> _authHeaders(String cookie, {bool json = false}) => {
    'User-Agent': PrismaHttpHeaders.defaultUserAgent,
    'Cookie': 'session=$cookie',
    if (json) 'Accept': 'application/json',
  };

  Future<PawchiveSession> loginWithCredentials({
    required String username,
    required String password,
    String baseUrl = defaultBaseUrl,
  }) async {
    final user = username.trim();
    if (user.isEmpty || password.isEmpty) {
      throw const PawchiveAccountException(PawchiveAccountError.emptyInput);
    }
    final base = normalizeBase(baseUrl);
    final resp = await _transport.send(
      'POST',
      Uri.parse('$base/account/login'),
      headers: {
        'User-Agent': PrismaHttpHeaders.defaultUserAgent,
        'Accept':
            'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      form: {'username': user, 'password': password, 'location': '/artists'},
    );
    if (resp.statusCode == 401 || resp.statusCode == 403) {
      throw const PawchiveAccountException(
        PawchiveAccountError.invalidCredentials,
      );
    }
    if (resp.statusCode >= 400) {
      throw PawchiveAccountException(
        PawchiveAccountError.server,
        null,
        resp.statusCode,
      );
    }
    final session = sessionFromSetCookie(resp.header('set-cookie'));
    final location = resp.header('location').join();
    if (session == null ||
        location.contains('/login') ||
        sessionCarriesLoginError(session)) {
      throw const PawchiveAccountException(
        PawchiveAccountError.invalidCredentials,
      );
    }
    final favorites = await fetchFavorites(baseUrl: base, cookie: session);
    return PawchiveSession(
      username: user,
      cookie: session,
      baseUrl: base,
      favorites: favorites,
    );
  }

  /// 粘贴 cookie 登录；站点有风控时优先走这条。
  Future<PawchiveSession> loginWithCookie({
    required String cookie,
    String username = '',
    String baseUrl = defaultBaseUrl,
  }) async {
    final clean = normalizeCookie(cookie);
    if (clean.isEmpty) {
      throw const PawchiveAccountException(PawchiveAccountError.emptyInput);
    }
    final base = normalizeBase(baseUrl);
    final favorites = await fetchFavorites(baseUrl: base, cookie: clean);
    return PawchiveSession(
      username: username.trim().isEmpty ? 'Pawchive' : username.trim(),
      cookie: clean,
      baseUrl: base,
      favorites: favorites,
    );
  }

  Future<List<PawchiveFavoriteCreator>> fetchFavorites({
    required String cookie,
    String baseUrl = defaultBaseUrl,
  }) async {
    final base = normalizeBase(baseUrl);
    final resp = await _transport.send(
      'GET',
      Uri.parse('$base/api/v1/account/favorites')
          .replace(queryParameters: {'type': 'artist'}),
      headers: _authHeaders(normalizeCookie(cookie), json: true),
    );
    if (resp.statusCode == 401 || resp.statusCode == 403) {
      throw const PawchiveAccountException(PawchiveAccountError.sessionExpired);
    }
    if (resp.statusCode != 200) {
      throw PawchiveAccountException(
        PawchiveAccountError.server,
        null,
        resp.statusCode,
      );
    }
    return parseFavorites(resp.body, base);
  }

  static List<PawchiveFavoriteCreator> parseFavorites(
    String body,
    String base,
  ) {
    final Object? data;
    try {
      data = jsonDecode(body);
    } on FormatException {
      throw const PawchiveAccountException(PawchiveAccountError.server);
    }
    if (data is! List) {
      throw const PawchiveAccountException(PawchiveAccountError.server);
    }
    int? asInt(Object? v) => v is int ? v : int.tryParse('${v ?? ''}');
    DateTime? asDate(Object? v) => v == null ? null : DateTime.tryParse('$v');
    final out = <PawchiveFavoriteCreator>[];
    for (final raw in data) {
      if (raw is! Map) continue;
      final id = '${raw['id'] ?? ''}';
      final service = '${raw['service'] ?? ''}';
      if (id.isEmpty || service.isEmpty) continue;
      out.add(
        PawchiveFavoriteCreator(
          service: service,
          id: id,
          name: '${raw['name'] ?? id}',
          avatarUrl: '$base/icons/$service/$id',
          bannerUrl: '$base/banners/$service/$id',
          postCount: asInt(raw['favorited']) ?? asInt(raw['count']),
          updatedAt: asDate(raw['updated']) ?? asDate(raw['updated_at']),
        ),
      );
    }
    return out;
  }

  /// 收藏（POST）或取消（DELETE）创作者；仅 2xx 视为成功。
  Future<bool> setFavorite({
    required String cookie,
    required String service,
    required String creatorId,
    required bool favorite,
    String baseUrl = defaultBaseUrl,
  }) async {
    final base = normalizeBase(baseUrl);
    final resp = await _transport.send(
      favorite ? 'POST' : 'DELETE',
      Uri.parse(
        '$base/api/v1/favorites/creator/'
        '${Uri.encodeComponent(service)}/${Uri.encodeComponent(creatorId)}',
      ),
      headers: _authHeaders(normalizeCookie(cookie)),
    );
    if (resp.statusCode == 401 || resp.statusCode == 403) {
      throw const PawchiveAccountException(PawchiveAccountError.sessionExpired);
    }
    return resp.statusCode >= 200 && resp.statusCode < 300;
  }

  /// 推送：把远端没有的本地 `service:id` 逐个收藏，返回成功数。
  Future<int> pushMissing({
    required String cookie,
    required Iterable<({String service, String id})> local,
    String baseUrl = defaultBaseUrl,
  }) async {
    final remote = await fetchFavorites(cookie: cookie, baseUrl: baseUrl);
    final have = {for (final r in remote) r.pairKey};
    var pushed = 0;
    for (final l in local) {
      final key = '${l.service}:${l.id}'.toLowerCase();
      if (l.service.isEmpty || l.id.isEmpty || !have.add(key)) continue;
      if (await setFavorite(
        cookie: cookie,
        service: l.service,
        creatorId: l.id,
        favorite: true,
        baseUrl: baseUrl,
      )) {
        pushed++;
      }
    }
    return pushed;
  }
}
