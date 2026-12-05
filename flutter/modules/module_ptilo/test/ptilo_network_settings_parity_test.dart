import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_ptilo/src/ptilo_network_settings_pane.dart';
import 'package:module_ptilo/src/ptilo_settings_store.dart';
import 'package:module_ptilo/src/ptilo_workspace_controller.dart';
import 'package:ptilo_jvm/ptilo_jvm.dart';

/// 代理记录真实桥接 RPC 调用，验证设置 UI 修改确实落到 Kotlin Bridge 而非本地假状态。
final class _RecordingPtiloTransport implements PtiloCoreTransport {
  _RecordingPtiloTransport(this._inner);

  final PtiloCoreTransport _inner;
  final List<(String method, Map<String, Object?> params)> calls = [];

  @override
  String get transportName => 'recording(${_inner.transportName})';

  @override
  bool get isConnected => _inner.isConnected;

  @override
  Future<void> connect() => _inner.connect();

  @override
  Future<PtiloBridgeResponse> invoke(
    String method, [
    Map<String, Object?> params = const {},
  ]) {
    calls.add((method, Map<String, Object?>.from(params)));
    return _inner.invoke(method, params);
  }

  @override
  Future<void> disconnect() => _inner.disconnect();
}

void main() {
  testWidgets(
    'PtiloNetworkSettingsPane 1:1 覆盖 PixivConnectionSettings 全部 14 字段并真实回写 Bridge',
    (tester) async {
      tester.view.physicalSize = const Size(1200, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);

      final recording = _RecordingPtiloTransport(LoopbackPtiloTransport());
      final client = PtiloCoreClient(transport: recording);
      final controller = PtiloWorkspaceController(client: client);
      final store = PtiloSettingsStore(client: client);
      addTearDown(() {
        store.dispose();
        controller.dispose();
      });

      var booruOpened = false;
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: ListenableBuilder(
              listenable: Listenable.merge([controller, store]),
              builder: (context, _) => PtiloNetworkSettingsPane(
                controller: controller,
                settingsStore: store,
                onOpenBooruSources: () => booruOpened = true,
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // 1. pixivNetworkPolicy
      await tester.tap(find.byKey(const ValueKey('net_pixiv_policy_PIPIXIV_ECH')));
      await tester.pumpAndSettle();
      expect(
        store.stringValue('network.pixivNetworkPolicy', 'AUTO'),
        'PIPIXIV_ECH',
      );

      // 2. directConnect + imageReadTimeout + imageReadTimeoutSeconds
      await tester.tap(find.byKey(const ValueKey('net_direct_connect')));
      await tester.pumpAndSettle();
      expect(store.boolValue('network.direct_connect', false), isTrue);
      expect(store.intValue('network.imageReadTimeout', 0), 20);
      expect(store.intValue('network.imageReadTimeoutSeconds', 0), 20);

      // 3. useSecureDns
      await tester.tap(find.byKey(const ValueKey('net_secure_dns')));
      await tester.pumpAndSettle();
      expect(store.boolValue('network.secure_dns', true), isFalse);

      // 4. imageLoadRetryOnStall & allowInsecureNoSniImageTls
      await tester.tap(find.byKey(const ValueKey('net_image_retry_on_stall')));
      await tester.tap(find.byKey(const ValueKey('net_allow_insecure_no_sni')));
      await tester.pumpAndSettle();
      expect(store.boolValue('network.imageLoadRetryOnStall', false), isTrue);
      expect(
        store.boolValue('network.allowInsecureNoSniImageTls', false),
        isTrue,
      );

      // 5. imageHostMode = CUSTOM + customImageHost
      await tester.ensureVisible(find.byKey(const ValueKey('net_host_CUSTOM')));
      await tester.tap(find.byKey(const ValueKey('net_host_CUSTOM')));
      await tester.pumpAndSettle();
      expect(store.stringValue('network.image_host_mode', ''), 'CUSTOM');
      await tester.enterText(
        find.byKey(const ValueKey('net_custom_image_host')),
        'i.pixiv.re',
      );
      await tester.pumpAndSettle();
      expect(store.stringValue('network.customImageHost', ''), 'i.pixiv.re');

      // 6. appApiProxy & githubProxy
      await tester.enterText(
        find.byKey(const ValueKey('net_app_api_proxy')),
        'https://proxy.example.com',
      );
      await tester.enterText(
        find.byKey(const ValueKey('net_github_proxy')),
        'https://gh.example.com',
      );
      await tester.pumpAndSettle();
      expect(
        store.stringValue('network.appApiProxy', ''),
        'https://proxy.example.com',
      );
      expect(
        store.stringValue('network.githubProxy', ''),
        'https://gh.example.com',
      );

      // 7. desktopProxyType = SOCKS5 + desktopProxyHost + desktopProxyPort
      await tester.ensureVisible(
        find.byKey(const ValueKey('net_proxy_type_SOCKS5')),
      );
      await tester.tap(find.byKey(const ValueKey('net_proxy_type_SOCKS5')));
      await tester.pumpAndSettle();
      expect(store.stringValue('network.desktopProxyType', ''), 'SOCKS5');
      await tester.enterText(
        find.byKey(const ValueKey('net_proxy_host')),
        '127.0.0.1',
      );
      await tester.enterText(
        find.byKey(const ValueKey('net_proxy_port')),
        '10808',
      );
      await tester.pumpAndSettle();
      expect(store.stringValue('network.desktopProxyHost', ''), '127.0.0.1');
      expect(store.intValue('network.desktopProxyPort', 0), 10808);

      // 8. 真实触发 system.diagnostics 与 Booru 快捷入口
      await tester.ensureVisible(find.byKey(const ValueKey('net_run_diagnostics')));
      await tester.tap(find.byKey(const ValueKey('net_run_diagnostics')));
      await tester.pumpAndSettle();
      expect(find.byKey(const ValueKey('net_diagnostics_output')), findsOneWidget);

      await tester.tap(find.byKey(const ValueKey('net_open_booru_shortcut')));
      await tester.pumpAndSettle();
      expect(booruOpened, isTrue);

      // 9. 验证所有 14 个字段改动都真实触发了 Bridge RPC（settings.set + system.diagnostics）
      final methods = recording.calls.map((c) => c.$1).toSet();
      expect(methods, contains('settings.set'));
      expect(methods, contains('system.diagnostics'));
      final setKeys = recording.calls
          .where((c) => c.$1 == 'settings.set')
          .map((c) => c.$2['key'])
          .toSet();
      expect(
        setKeys,
        containsAll(const [
          'network.pixivNetworkPolicy',
          'network.direct_connect',
          'network.secure_dns',
          'network.imageReadTimeout',
          'network.imageReadTimeoutSeconds',
          'network.imageLoadRetryOnStall',
          'network.allowInsecureNoSniImageTls',
          'network.image_host_mode',
          'network.customImageHost',
          'network.appApiProxy',
          'network.githubProxy',
          'network.desktopProxyType',
          'network.desktopProxyHost',
          'network.desktopProxyPort',
        ]),
      );
    },
  );
}
