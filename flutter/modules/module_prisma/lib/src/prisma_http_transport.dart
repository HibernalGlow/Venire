import 'dart:async';
import 'dart:convert';
import 'dart:io' as io;
import 'dart:math' as math;

/// Prisma 默认请求头常量（对齐 `vendor/Prisma/lib/core/http/app_headers.dart`）。
abstract final class PrismaHttpHeaders {
  static const String appDisplayVersion = '4.2.4-beta.2';
  static const String defaultUserAgent =
      'Prisma/$appDisplayVersion Flutter local booru browser';
  static const String defaultAccept =
      'application/json, text/xml;q=0.9, */*;q=0.8';
  static const String pawchiveReferer = 'https://pawchive.pw/';

  static Map<String, String> apiHeaders({
    Map<String, String> extra = const {},
  }) {
    return {
      'User-Agent': defaultUserAgent,
      'Accept': defaultAccept,
      ...extra,
    };
  }

  static Map<String, String> pawchiveMediaHeaders({
    String referer = pawchiveReferer,
    Map<String, String> extra = const {},
  }) {
    return {
      'User-Agent': defaultUserAgent,
      'Referer': referer.endsWith('/') ? referer : '$referer/',
      ...extra,
    };
  }
}

/// 标准化 HTTP 响应对象。
final class PrismaHttpResponse {
  const PrismaHttpResponse({
    required this.statusCode,
    required this.body,
    this.headers = const {},
    this.decodedJson,
  });

  final int statusCode;
  final String body;
  final Map<String, String> headers;
  final Object? decodedJson;

  bool get isSuccess => statusCode >= 200 && statusCode < 300;

  Object? parseJson() {
    if (decodedJson != null) return decodedJson;
    final trimmed = body.trim();
    if (trimmed.isEmpty) return null;
    return jsonDecode(trimmed);
  }
}

/// HTTP 请求异常。
final class PrismaHttpException implements Exception {
  const PrismaHttpException({
    required this.uri,
    required this.message,
    this.statusCode,
    this.cause,
  });

  final Uri uri;
  final int? statusCode;
  final String message;
  final Object? cause;

  @override
  String toString() {
    final code = statusCode != null ? 'HTTP $statusCode ' : '';
    return 'PrismaHttpException($code$uri: $message)';
  }
}

/// 可注入 HTTP 传输层接口，便于真实网络请求与离线测试替换。
abstract interface class PrismaHttpTransport {
  Future<PrismaHttpResponse> get(
    Uri uri, {
    Map<String, String> headers = const {},
    Duration timeout = const Duration(seconds: 20),
  });
}

/// 基于 `dart:io` `HttpClient` 的默认真实 HTTP 传输层。
/// 复刻 `vendor/Prisma/lib/core/http/dio_client.dart` 的请求头与 429/5xx 重试策略。
final class DartIoPrismaHttpTransport implements PrismaHttpTransport {
  DartIoPrismaHttpTransport({
    io.HttpClient Function()? clientFactory,
    int maxRetryAttempts = 3,
    Duration maxRetryAfter = const Duration(seconds: 15),
  }) : _clientFactory = clientFactory ?? _defaultClientFactory,
       _maxRetryAttempts = maxRetryAttempts,
       _maxRetryAfter = maxRetryAfter;

  final io.HttpClient Function() _clientFactory;
  final int _maxRetryAttempts;
  final Duration _maxRetryAfter;

  /// 共享客户端：复用连接池与 keep-alive，避免每个请求重复 TCP/TLS 握手。
  io.HttpClient? _sharedClient;

  io.HttpClient get _client => _sharedClient ??= _clientFactory();

  /// 主动释放连接池（例如切换账号/代理后）。下次请求会惰性重建。
  void close({bool force = false}) {
    _sharedClient?.close(force: force);
    _sharedClient = null;
  }

  static io.HttpClient _defaultClientFactory() {
    final client = io.HttpClient();
    client.idleTimeout = const Duration(seconds: 120);
    client.maxConnectionsPerHost = 15;
    client.autoUncompress = true;
    return client;
  }

  @override
  Future<PrismaHttpResponse> get(
    Uri uri, {
    Map<String, String> headers = const {},
    Duration timeout = const Duration(seconds: 20),
  }) async {
    final mergedHeaders = PrismaHttpHeaders.apiHeaders(extra: headers);
    Object? lastError;

    for (var attempt = 0; attempt <= _maxRetryAttempts; attempt++) {
      final client = _client;
      try {
        final request = await client.getUrl(uri).timeout(timeout);
        mergedHeaders.forEach((key, value) {
          request.headers.set(key, value);
        });
        final response = await request.close().timeout(timeout);
        final body = await response.transform(utf8.decoder).join().timeout(
          timeout,
        );
        final respHeaders = <String, String>{};
        response.headers.forEach((name, values) {
          if (values.isNotEmpty) {
            respHeaders[name.toLowerCase()] = values.join(', ');
          }
        });
        final result = PrismaHttpResponse(
          statusCode: response.statusCode,
          body: body,
          headers: respHeaders,
        );
        if (result.isSuccess) return result;

        if (!_shouldRetryStatus(response.statusCode) ||
            attempt >= _maxRetryAttempts) {
          throw PrismaHttpException(
            uri: uri,
            statusCode: response.statusCode,
            message: 'Unexpected HTTP status ${response.statusCode}',
          );
        }

        final delay = _retryDelay(
          statusCode: response.statusCode,
          retryAfterRaw: respHeaders[io.HttpHeaders.retryAfterHeader],
          attempt: attempt,
        );
        await Future<void>.delayed(delay);
      } on PrismaHttpException {
        rethrow;
      } on TimeoutException catch (e) {
        lastError = e;
        if (attempt >= _maxRetryAttempts) {
          throw PrismaHttpException(
            uri: uri,
            message: 'Request timed out after ${timeout.inSeconds}s',
            cause: e,
          );
        }
        await Future<void>.delayed(_exponentialBackoff(attempt, is429: false));
      } on io.IOException catch (e) {
        lastError = e;
        if (attempt >= _maxRetryAttempts) {
          throw PrismaHttpException(
            uri: uri,
            message: e.toString(),
            cause: e,
          );
        }
        // 连接层错误时丢弃可能已损坏的连接池，下次重试重建。
        close(force: true);
        await Future<void>.delayed(_exponentialBackoff(attempt, is429: false));
      }
    }

    throw PrismaHttpException(
      uri: uri,
      message: lastError?.toString() ?? 'Request failed',
      cause: lastError,
    );
  }

  bool _shouldRetryStatus(int status) {
    return status == 429 || (status >= 500 && status != 501);
  }

  Duration _retryDelay({
    required int statusCode,
    required String? retryAfterRaw,
    required int attempt,
  }) {
    final parsed = _parseRetryAfter(retryAfterRaw);
    if (parsed != null) return parsed;
    return _exponentialBackoff(attempt, is429: statusCode == 429);
  }

  Duration _exponentialBackoff(int attempt, {required bool is429}) {
    final baseDelay = is429 ? 800 : 350;
    return Duration(milliseconds: baseDelay * math.pow(2, attempt).toInt());
  }

  Duration? _parseRetryAfter(String? raw) {
    if (raw == null || raw.trim().isEmpty) return null;
    final trimmed = raw.trim();
    final seconds = int.tryParse(trimmed);
    if (seconds != null) {
      return Duration(seconds: seconds.clamp(0, _maxRetryAfter.inSeconds));
    }
    try {
      final retryAt = io.HttpDate.parse(trimmed);
      final delta = retryAt.difference(DateTime.now());
      if (delta.isNegative) return Duration.zero;
      return delta < _maxRetryAfter ? delta : _maxRetryAfter;
    } on FormatException {
      return null;
    }
  }
}
