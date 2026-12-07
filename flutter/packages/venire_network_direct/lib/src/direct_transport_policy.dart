/// 跨平台免代理直连传输模式（ADR-0010）：
/// 参考 PixEz-Flutter (`rhttp` + DoH + ECH / SNI Bypass 兼容模式) 与 PiliPlus (`dio` 管线)，
/// 并保留原版 Ptilo JVM (`OkHttp` + Conscrypt/Cronet) 作为桌面/Android 可选回退。
enum DirectTransportMode {
  /// 主通道：Rust `rhttp` + DoH HTTPS/SVCB 记录 + ECH（零 JVM 依赖）
  rhttpEch('Rust rhttp · ECH 直连'),

  /// 兼容主通道：Rust `rhttp` + DoH/静态池 + `TlsSettings(sni: false)`（复刻 PixEz-Flutter SNI 绕过模式）
  rhttpSniBypass('Rust rhttp · SNI 绕过直连'),

  /// 标准直连 / 系统或自定义代理（HTTP / SOCKS5）
  systemDirect('系统直连 / 代理'),

  /// 备选回退通道：原版 Ptilo JVM（OkHttp + Conscrypt / Cronet）
  jvmConscryptFallback('原版 Ptilo JVM 回退');

  const DirectTransportMode(this.label);

  final String label;

  bool get requiresJvm => this == jvmConscryptFallback;
  bool get usesRustRhttp => this == rhttpEch || this == rhttpSniBypass;
}

/// DoH（DNS over HTTPS）上游解析预设。
enum DohProviderPreset {
  cloudflare('Cloudflare DoH', 'https://1.1.1.1/dns-query'),
  aliDns('AliDNS DoH', 'https://223.5.5.5/dns-query'),
  dnsPod('DNSPod DoH', 'https://1.12.12.12/dns-query'),
  custom('自定义 DoH', '');

  const DohProviderPreset(this.label, this.defaultEndpoint);

  final String label;
  final String defaultEndpoint;
}

/// 单条 DoH JSON 应答记录（对齐 PixEz-Flutter `Hoster` 的最大 TTL 择优规则）。
final class DohAnswerRecord {
  const DohAnswerRecord({
    required this.ip,
    required this.ttl,
  });

  final String ip;
  final int ttl;

  bool get isValidIpv4 {
    final parts = ip.split('.');
    if (parts.length != 4) return false;
    return parts.every((seg) {
      final v = int.tryParse(seg);
      return v != null && v >= 0 && v <= 255;
    });
  }
}

/// 直连路由配置。
final class DirectTransportConfig {
  const DirectTransportConfig({
    this.mode = DirectTransportMode.rhttpSniBypass,
    this.dohPreset = DohProviderPreset.cloudflare,
    this.customDohUrl,
    this.customHostOverrides = const {},
    this.autoFallbackEchToSniBypass = true,
    this.proxyUrl,
  });

  final DirectTransportMode mode;
  final DohProviderPreset dohPreset;
  final String? customDohUrl;
  final Map<String, List<String>> customHostOverrides;
  final bool autoFallbackEchToSniBypass;
  final String? proxyUrl;

  String get effectiveDohEndpoint =>
      dohPreset == DohProviderPreset.custom &&
          (customDohUrl?.trim().isNotEmpty ?? false)
      ? customDohUrl!.trim()
      : dohPreset.defaultEndpoint;
}

/// 单次请求的最终直连执行计划（直接映射至 `rhttp` `ClientSettings` / `TlsSettings` / `DnsSettings`）。
final class DirectRoutePlan {
  const DirectRoutePlan({
    required this.host,
    required this.effectiveMode,
    required this.sendSni,
    required this.useEch,
    required this.resolvedIps,
    required this.dohEndpoint,
    this.fallbackReason,
  });

  final String host;
  final DirectTransportMode effectiveMode;
  final bool sendSni;
  final bool useEch;
  final List<String> resolvedIps;
  final String dohEndpoint;
  final String? fallbackReason;
}

/// Pixiv 与多图源直连路由求解器：
/// - 覆盖 `app-api.pixiv.net`、`oauth.secure.pixiv.net`、`i.pximg.net`、`s.pximg.net`；
/// - 优先采用用户自定义 Host 覆盖，其次采用 DoH 最大 TTL 有效 IPv4，最后回退内置直连池；
/// - 若检测到 ECH 握手被阻断且开启自动降级，则无缝切换为 `rhttpSniBypass` (`TlsSettings(sni: false)`).
final class DirectRouteResolver {
  const DirectRouteResolver({
    this.staticFallbackPool = defaultPixivFallbackPool,
  });

  /// 默认静态直连回退 IP 池（可由远端/用户动态刷新覆盖）。
  static const Map<String, List<String>> defaultPixivFallbackPool = {
    'app-api.pixiv.net': ['104.18.42.239', '172.64.145.17'],
    'oauth.secure.pixiv.net': ['104.18.42.239', '172.64.145.17'],
    'www.pixiv.net': ['104.18.42.239', '172.64.145.17'],
    'i.pximg.net': ['210.140.139.134', '210.140.139.133', '210.140.139.131'],
    's.pximg.net': ['210.140.139.134', '210.140.139.133'],
  };

  final Map<String, List<String>> staticFallbackPool;

  /// 从 DoH 返回记录中按 PixEz-Flutter 策略挑选最大 TTL 的有效 IPv4 列表。
  List<String> selectBestDohIps(List<DohAnswerRecord> answers) {
    final valid = answers.where((a) => a.isValidIpv4).toList()
      ..sort((a, b) => b.ttl.compareTo(a.ttl));
    final seen = <String>{};
    final result = <String>[];
    for (final rec in valid) {
      if (seen.add(rec.ip)) {
        result.add(rec.ip);
      }
    }
    return result;
  }

  /// 为指定域名生成直连执行计划。
  DirectRoutePlan resolve({
    required String host,
    required DirectTransportConfig config,
    List<DohAnswerRecord> dohAnswers = const [],
    bool echBlockedDetected = false,
  }) {
    final normalizedHost = host.trim().toLowerCase();
    var mode = config.mode;
    String? fallbackReason;

    if (mode == DirectTransportMode.rhttpEch &&
        echBlockedDetected &&
        config.autoFallbackEchToSniBypass) {
      mode = DirectTransportMode.rhttpSniBypass;
      fallbackReason = '检测到 ECH 握手受阻，自动切换至 Rust rhttp SNI 绕过兼容模式';
    }

    if (mode == DirectTransportMode.systemDirect ||
        mode == DirectTransportMode.jvmConscryptFallback) {
      return DirectRoutePlan(
        host: normalizedHost,
        effectiveMode: mode,
        sendSni: true,
        useEch: false,
        resolvedIps: const [],
        dohEndpoint: config.effectiveDohEndpoint,
        fallbackReason: fallbackReason,
      );
    }

    final customIps = config.customHostOverrides[normalizedHost];
    final dohIps = selectBestDohIps(dohAnswers);
    final poolIps = staticFallbackPool[normalizedHost] ?? const [];

    final ips = (customIps != null && customIps.isNotEmpty)
        ? customIps
        : (dohIps.isNotEmpty ? dohIps : poolIps);

    return DirectRoutePlan(
      host: normalizedHost,
      effectiveMode: mode,
      sendSni: mode == DirectTransportMode.rhttpEch,
      useEch: mode == DirectTransportMode.rhttpEch,
      resolvedIps: ips,
      dohEndpoint: config.effectiveDohEndpoint,
      fallbackReason: fallbackReason,
    );
  }
}

/// GAP-NET-003: 按目标（App API / OAuth / Web / Image）独立传输配置与序列化。
enum PixivTransportTarget {
  appApi('appApiMode'),
  oauth('oauthMode'),
  web('webMode'),
  image('imageMode');

  const PixivTransportTarget(this.settingsField);
  final String settingsField;
}

final class PerTargetDirectTransportPolicy {
  PerTargetDirectTransportPolicy({
    Map<PixivTransportTarget, DirectTransportConfig>? configs,
  }) : _configs = {
         for (final t in PixivTransportTarget.values)
           t: configs?[t] ?? const DirectTransportConfig(),
       };

  final Map<PixivTransportTarget, DirectTransportConfig> _configs;

  DirectTransportConfig configFor(PixivTransportTarget target) =>
      _configs[target] ?? const DirectTransportConfig();

  PerTargetDirectTransportPolicy withTargetConfig(
    PixivTransportTarget target,
    DirectTransportConfig config,
  ) => PerTargetDirectTransportPolicy(
    configs: {..._configs, target: config},
  );

  Map<String, Object?> toJson() => {
    for (final entry in _configs.entries)
      entry.key.settingsField: {
        'mode': entry.value.mode.name,
        'dohPreset': entry.value.dohPreset.name,
        if (entry.value.customDohUrl != null)
          'customDohUrl': entry.value.customDohUrl,
        if (entry.value.proxyUrl != null) 'proxyUrl': entry.value.proxyUrl,
      },
  };

  factory PerTargetDirectTransportPolicy.fromJson(Map<String, Object?> json) {
    final map = <PixivTransportTarget, DirectTransportConfig>{};
    for (final target in PixivTransportTarget.values) {
      final raw = json[target.settingsField];
      if (raw is Map) {
        final modeName = raw['mode']?.toString();
        final dohName = raw['dohPreset']?.toString();
        map[target] = DirectTransportConfig(
          mode: DirectTransportMode.values.firstWhere(
            (m) => m.name == modeName,
            orElse: () => DirectTransportMode.rhttpSniBypass,
          ),
          dohPreset: DohProviderPreset.values.firstWhere(
            (d) => d.name == dohName,
            orElse: () => DohProviderPreset.cloudflare,
          ),
          customDohUrl: raw['customDohUrl']?.toString(),
          proxyUrl: raw['proxyUrl']?.toString(),
        );
      }
    }
    return PerTargetDirectTransportPolicy(configs: map);
  }
}
