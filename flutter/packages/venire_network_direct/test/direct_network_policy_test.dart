import 'package:test/test.dart';
import 'package:venire_network_direct/venire_network_direct.dart';

void main() {
  const resolver = DirectRouteResolver();

  test('SNI Bypass 模式按 DoH 最大 TTL 择优并关闭 TLS SNI（覆盖 Pixiv API 与图床）', () {
    const config = DirectTransportConfig(
      mode: DirectTransportMode.rhttpSniBypass,
      dohPreset: DohProviderPreset.aliDns,
    );

    final plan = resolver.resolve(
      host: 'i.pximg.net',
      config: config,
      dohAnswers: const [
        DohAnswerRecord(ip: 'not-an-ip', ttl: 999),
        DohAnswerRecord(ip: '210.140.92.140', ttl: 120),
        DohAnswerRecord(ip: '210.140.92.149', ttl: 300),
      ],
    );

    expect(plan.effectiveMode, DirectTransportMode.rhttpSniBypass);
    expect(plan.effectiveMode.usesRustRhttp, isTrue);
    expect(plan.effectiveMode.requiresJvm, isFalse);
    expect(plan.sendSni, isFalse);
    expect(plan.useEch, isFalse);
    expect(plan.resolvedIps, ['210.140.92.149', '210.140.92.140']);
    expect(plan.dohEndpoint, 'https://223.5.5.5/dns-query');
  });

  test('ECH 握手受阻时自动降级至 rhttpSniBypass 兼容模式并回退内置静态直连池', () {
    const config = DirectTransportConfig(
      mode: DirectTransportMode.rhttpEch,
      autoFallbackEchToSniBypass: true,
    );

    final plan = resolver.resolve(
      host: 'app-api.pixiv.net',
      config: config,
      echBlockedDetected: true,
    );

    expect(plan.effectiveMode, DirectTransportMode.rhttpSniBypass);
    expect(plan.sendSni, isFalse);
    expect(plan.useEch, isFalse);
    expect(plan.resolvedIps, isNotEmpty);
    expect(plan.fallbackReason, contains('SNI 绕过'));
  });

  test('自定义 Host 覆盖优先级高于 DoH 与静态回退池', () {
    const config = DirectTransportConfig(
      mode: DirectTransportMode.rhttpSniBypass,
      customHostOverrides: {
        'app-api.pixiv.net': ['104.18.42.1'],
      },
    );

    final plan = resolver.resolve(
      host: 'APP-API.PIXIV.NET',
      config: config,
      dohAnswers: const [DohAnswerRecord(ip: '210.140.139.155', ttl: 600)],
    );

    expect(plan.resolvedIps, ['104.18.42.1']);
  });
}
