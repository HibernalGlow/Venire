import 'dart:convert';
import 'dart:io';

import 'direct_transport_policy.dart';

/// 直接复用 `ref/pixez-flutter`（`pixez_network_settings.dart` + `er/hoster.dart` + `onezero_client.dart`）
/// 的 Pixiv 免代理直连常量、URL 校验器、DoH 解析器与 `rhttp` / `dart:io` 执行规格。
abstract final class PixezNetworkConstants {
  static const String appApiHost = 'app-api.pixiv.net';
  static const String oauthHost = 'oauth.secure.pixiv.net';
  static const String accountHost = 'accounts.pixiv.net';
  static const String imageHost = 'i.pximg.net';
  static const String imageStaticHost = 's.pximg.net';

  /// PixEz-Flutter 默认 ECH HTTPS/SVCB 查询端点（AliDNS）。
  static const String defaultEchLookupUrl = 'https://223.5.5.5/resolve';

  /// PixEz-Flutter 默认 DoH JSON 查询主机与直连 IP（绕过 DNS 污染）。
  static const String defaultDohHost = '1dot1dot1dot1.cloudflare-dns.com';
  static const List<String> defaultDohIps = [
    '104.16.248.249',
    '104.16.249.249',
  ];

  /// PixEz-Flutter ECH 路由静态 Cloudflare Edge IP。
  static const List<String> echEdgeIps = ['104.18.10.118', '104.18.11.118'];

  /// PixEz-Flutter `Hoster._constMap` 默认直连回退 IP 映射。
  static const Map<String, String> defaultCompatHostMap = {
    appApiHost: '210.140.139.155',
    oauthHost: '210.140.139.155',
    imageHost: '210.140.139.133',
    imageStaticHost: '210.140.139.133',
  };

  /// 需要通过 DoH 动态刷新的 Pixiv 核心主机列表。
  static const List<String> queryHosts = [
    imageHost,
    imageStaticHost,
    appApiHost,
    oauthHost,
  ];
}

/// 1:1 复用 `ref/pixez-flutter/lib/network/pixez_network_settings.dart` 的代理与 ECH URL 校验规则。
abstract final class PixezUrlValidators {
  static bool isValidProxyUrl(String value) {
    if (RegExp(r'\s').hasMatch(value)) return false;
    try {
      final url = Uri.parse(value);
      return const {'http', 'https', 'socks5', 'socks5h'}
              .contains(url.scheme.toLowerCase()) &&
          url.host.isNotEmpty &&
          url.port > 0 &&
          url.port <= 65535 &&
          !url.hasQuery &&
          !url.hasFragment;
    } on FormatException {
      return false;
    }
  }

  static bool isValidEchLookupUrl(String value) {
    if (RegExp(r'\s').hasMatch(value)) return false;
    try {
      final url = Uri.parse(value);
      return url.scheme == 'https' &&
          url.host.isNotEmpty &&
          url.port > 0 &&
          url.port <= 65535 &&
          url.userInfo.isEmpty &&
          !url.hasFragment;
    } on FormatException {
      return false;
    }
  }
}

/// 1:1 复用 `ref/pixez-flutter/lib/er/hoster.dart` 的动态主机 IP 缓存与图床请求头策略。
class PixezHoster {
  PixezHoster({Map<String, String>? initialOverrides}) {
    if (initialOverrides != null) {
      _dynamicMap.addAll(initialOverrides);
    }
  }

  final Map<String, String> _dynamicMap = <String, String>{};

  String api() =>
      _dynamicMap[PixezNetworkConstants.appApiHost] ??
      PixezNetworkConstants.defaultCompatHostMap[PixezNetworkConstants.appApiHost]!;

  String oauth() =>
      _dynamicMap[PixezNetworkConstants.oauthHost] ??
      PixezNetworkConstants.defaultCompatHostMap[PixezNetworkConstants.oauthHost]!;

  String iPximgNet() =>
      _dynamicMap[PixezNetworkConstants.imageHost] ??
      PixezNetworkConstants.defaultCompatHostMap[PixezNetworkConstants.imageHost]!;

  String sPximgNet() =>
      _dynamicMap[PixezNetworkConstants.imageStaticHost] ??
      PixezNetworkConstants.defaultCompatHostMap[PixezNetworkConstants.imageStaticHost]!;

  String? compatibleIpFor(String host) {
    final normalized = host.trim().toLowerCase();
    if (normalized == PixezNetworkConstants.appApiHost) return api();
    if (normalized == PixezNetworkConstants.oauthHost) return oauth();
    if (normalized == PixezNetworkConstants.imageHost) return iPximgNet();
    if (normalized == PixezNetworkConstants.imageStaticHost) return sPximgNet();
    return _dynamicMap[normalized];
  }

  /// 对齐 `Hoster.dnsQuery`：按 TTL 降序选择首个合法 IPv4 写入缓存。
  String? updateFromDohAnswers(String host, List<DohAnswerRecord> answers) {
    final best = const DirectRouteResolver().selectBestDohIps(answers);
    if (best.isEmpty) return null;
    final normalized = host.trim().toLowerCase();
    _dynamicMap[normalized] = best.first;
    return best.first;
  }

  /// 解析 `application/dns-json`（Cloudflare / AliDNS / DNS.SB）JSON 应答。
  static List<DohAnswerRecord> parseDohJson(String rawJson) {
    final decoded = jsonDecode(rawJson);
    if (decoded is! Map) return const [];
    final rawAnswers = decoded['Answer'];
    if (rawAnswers is! List) return const [];
    final records = <DohAnswerRecord>[];
    for (final item in rawAnswers) {
      if (item is! Map) continue;
      final data = item['data'];
      final ttl = item['TTL'] ?? item['ttl'];
      if (data is String && ttl is num) {
        records.add(DohAnswerRecord(ip: data.trim(), ttl: ttl.toInt()));
      }
    }
    return records;
  }

  Map<String, String> exportOverrides() => Map.unmodifiable(_dynamicMap);

  /// 1:1 对齐 `Hoster.header`：Pixiv 图床防盗链请求头。
  static Map<String, String> imageHeaders() => const {
    'referer': 'https://app-api.pixiv.net/',
    'User-Agent': 'PixivIOSApp/5.8.0',
  };
}

/// 1:1 映射 `ref/pixez-flutter` `rhttp` `ClientSettings` 的不可变直连规格对象。
final class PixezRhttpClientSpec {
  const PixezRhttpClientSpec({
    required this.enableEch,
    required this.requireEch,
    this.echLookupUrl,
    this.proxyUrl,
    required this.verifyCertificates,
    required this.sendSni,
    this.staticDnsOverrides = const {},
    this.useDynamicCompatResolver = false,
  });

  final bool enableEch;
  final bool requireEch;
  final String? echLookupUrl;
  final String? proxyUrl;
  final bool verifyCertificates;
  final bool sendSni;
  final Map<String, List<String>> staticDnsOverrides;
  final bool useDynamicCompatResolver;
}

/// 1:1 复用 `ref/pixez-flutter/lib/network/pixez_network_settings.dart` 的 `forHost` / `forImages` / `compatible` 规则。
abstract final class PixezDirectSettingsBuilder {
  static PixezRhttpClientSpec? forHost(
    String host,
    DirectTransportMode mode, {
    String? echLookupUrl,
    String? proxyUrl,
  }) {
    final validProxy =
        proxyUrl != null && PixezUrlValidators.isValidProxyUrl(proxyUrl)
        ? proxyUrl
        : null;
    if (mode == DirectTransportMode.systemDirect ||
        mode == DirectTransportMode.jvmConscryptFallback) {
      return validProxy == null
          ? null
          : PixezRhttpClientSpec(
              enableEch: false,
              requireEch: false,
              proxyUrl: validProxy,
              verifyCertificates: true,
              sendSni: true,
            );
    }
    if (mode == DirectTransportMode.rhttpEch) {
      final validEch =
          echLookupUrl != null &&
              PixezUrlValidators.isValidEchLookupUrl(echLookupUrl)
          ? echLookupUrl
          : PixezNetworkConstants.defaultEchLookupUrl;
      return PixezRhttpClientSpec(
        enableEch: true,
        requireEch: true,
        echLookupUrl: validEch,
        proxyUrl: validProxy,
        verifyCertificates: true,
        sendSni: true,
        staticDnsOverrides: const {
          PixezNetworkConstants.appApiHost: PixezNetworkConstants.echEdgeIps,
          PixezNetworkConstants.oauthHost: PixezNetworkConstants.echEdgeIps,
          PixezNetworkConstants.accountHost: PixezNetworkConstants.echEdgeIps,
        },
      );
    }
    return compatible(proxyUrl: validProxy);
  }

  static PixezRhttpClientSpec? forImages(
    String? host,
    DirectTransportMode mode, {
    String? proxyUrl,
  }) {
    final validProxy =
        proxyUrl != null && PixezUrlValidators.isValidProxyUrl(proxyUrl)
        ? proxyUrl
        : null;
    if (mode == DirectTransportMode.systemDirect ||
        mode == DirectTransportMode.jvmConscryptFallback ||
        host != PixezNetworkConstants.imageHost) {
      return validProxy == null
          ? null
          : PixezRhttpClientSpec(
              enableEch: false,
              requireEch: false,
              proxyUrl: validProxy,
              verifyCertificates: true,
              sendSni: true,
            );
    }
    return compatible(proxyUrl: validProxy);
  }

  static PixezRhttpClientSpec compatible({String? proxyUrl}) {
    return PixezRhttpClientSpec(
      enableEch: false,
      requireEch: false,
      proxyUrl: proxyUrl,
      verifyCertificates: false,
      sendSni: false,
      useDynamicCompatResolver: true,
    );
  }
}

/// 单次 DoH + 直连连通性探测结果。
final class DirectProbeResult {
  const DirectProbeResult({
    required this.host,
    required this.ok,
    required this.resolvedIps,
    required this.latencyMs,
    required this.message,
  });

  final String host;
  final bool ok;
  final List<String> resolvedIps;
  final int latencyMs;
  final String message;
}

/// 纯 Dart `dart:io` DoH 探测执行器（无需等待额外原生依赖即可执行真实 DoH JSON 解析）。
class PixezDohClient {
  PixezDohClient({this.endpoint = 'https://223.5.5.5/resolve'});

  final String endpoint;

  Future<DirectProbeResult> queryHost(
    String host, {
    Duration timeout = const Duration(seconds: 6),
  }) async {
    final sw = Stopwatch()..start();
    final client = HttpClient()..connectionTimeout = timeout;
    try {
      final base = Uri.parse(endpoint);
      final uri = base.replace(
        queryParameters: {...base.queryParameters, 'name': host, 'type': 'A'},
      );
      final req = await client.getUrl(uri).timeout(timeout);
      req.headers.set('accept', 'application/dns-json');
      final resp = await req.close().timeout(timeout);
      final body = await resp.transform(utf8.decoder).join().timeout(timeout);
      sw.stop();
      if (resp.statusCode != 200) {
        return DirectProbeResult(
          host: host,
          ok: false,
          resolvedIps: const [],
          latencyMs: sw.elapsedMilliseconds,
          message: 'DoH HTTP ${resp.statusCode}',
        );
      }
      final records = PixezHoster.parseDohJson(body);
      final ips = const DirectRouteResolver().selectBestDohIps(records);
      return DirectProbeResult(
        host: host,
        ok: ips.isNotEmpty,
        resolvedIps: ips,
        latencyMs: sw.elapsedMilliseconds,
        message: ips.isNotEmpty
            ? 'DoH 解析成功 (${sw.elapsedMilliseconds}ms): ${ips.join(", ")}'
            : 'DoH 返回无有效 IPv4 记录',
      );
    } catch (e) {
      sw.stop();
      return DirectProbeResult(
        host: host,
        ok: false,
        resolvedIps: const [],
        latencyMs: sw.elapsedMilliseconds,
        message: 'DoH 查询失败: $e',
      );
    } finally {
      client.close(force: true);
    }
  }
}
