import 'dart:typed_data';

import 'package:test/test.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

final class _FakeQjsHost implements VenireQjsPluginHost {
  @override
  String get hostName => 'fake_qjs';

  @override
  bool get isAvailable => available;

  bool available = true;
  int ensureBundleCalls = 0;
  final List<String> installedBundles = [];
  final List<({String runtimeName, String sourceId, String fnPath, Map<String, Object?> args, Map<String, Object?>? siteNetworkProfile})> calls = [];

  @override
  Future<VenireQjsBundleInstallResult> ensureBundle({
    required String runtimeName,
    required String bundleName,
    required String bundleJs,
    Uint8List? bytecode,
    bool forceReplace = false,
  }) async {
    ensureBundleCalls++;
    installedBundles.add('$runtimeName::$bundleName');
    return const VenireQjsBundleInstallResult(usedBytecode: false);
  }

  @override
  Future<Map<String, Object?>> callJson({
    required String runtimeName,
    required String sourceId,
    required String fnPath,
    required Map<String, Object?> args,
    Map<String, Object?> extern = const {},
    Map<String, Object?>? siteNetworkProfile,
    String taskGroupKey = '',
  }) async {
    calls.add((
      runtimeName: runtimeName,
      sourceId: sourceId,
      fnPath: fnPath,
      args: args,
      siteNetworkProfile: siteNetworkProfile,
    ));
    return <String, Object?>{
      'items': [
        {'id': '42', 'title': 'Sample'},
      ],
      'hasNextPage': true,
    };
  }

  @override
  Future<void> cancelTaskGroup({
    required String runtimeName,
    required String taskGroupKey,
  }) async {}

  @override
  Future<bool> dropRuntime(String runtimeName) async => true;
}

void main() {
  test('VenireQjsSitePluginRegistry deduplicates bundle install and invokes site', () async {
    final hostRegistry = VenireQjsPluginHostRegistry();
    final siteRegistry = VenireQjsSitePluginRegistry(hostRegistry: hostRegistry);
    final plugin = VenireQjsSitePlugin(
      pluginId: 'test.danbooru',
      sourceId: 'danbooru',
      runtimeName: 'test_site_danbooru',
      version: '1.0.0',
      aliases: const ['booru.danbooru'],
      bundleJs: 'module.exports = {};',
      descriptor: const ContentSourceDescriptor(
        id: 'danbooru',
        displayName: 'Danbooru',
        category: ContentSourceCategory.booru,
        baseUrl: 'https://example.invalid',
        originProvider: 'test_qjs',
        description: 'Test QJS plugin',
        capabilities: ProviderCapabilities(),
      ),
    );
    siteRegistry.register(plugin);

    // No host registered -> returns null cleanly (fallback path).
    expect(siteRegistry.hasAvailableHost, isFalse);
    final withoutHost = await siteRegistry.invokeSite(
      sourceId: 'booru.danbooru',
      fnPath: 'search',
      args: const {'query': 'cat'},
    );
    expect(withoutHost, isNull);

    // Register host -> installs bundle once across concurrent/repeated calls.
    final host = _FakeQjsHost();
    hostRegistry.registerHost(host);
    expect(siteRegistry.hasAvailableHost, isTrue);

    final results = await Future.wait([
      siteRegistry.invokeSite(
        sourceId: 'booru.danbooru',
        fnPath: 'search',
        args: const {'query': 'cat', 'page': 1},
        siteNetworkProfile: const {
          'sourceId': 'danbooru',
          'mode': 'rust_rhttp_direct',
        },
      ),
      siteRegistry.invokeSite(
        sourceId: 'danbooru',
        fnPath: 'popular',
        args: const {'range': 'day', 'page': 1},
      ),
    ]);

    expect(host.ensureBundleCalls, 1);
    expect(host.installedBundles, ['test_site_danbooru::test.danbooru@1.0.0']);
    expect(host.calls.length, 2);
    expect(host.calls.first.siteNetworkProfile?['mode'], 'rust_rhttp_direct');
    expect(results[0]?['hasNextPage'], isTrue);
    expect(results[1]?['hasNextPage'], isTrue);

    // Unregister host -> falls back to unavailable.
    hostRegistry.unregisterHost(host);
    expect(siteRegistry.hasAvailableHost, isFalse);
  });

  test('VenireQjsSitePluginRegistry supports external override hot-reload and revert', () async {
    final hostRegistry = VenireQjsPluginHostRegistry();
    final siteRegistry = VenireQjsSitePluginRegistry(hostRegistry: hostRegistry);
    final host = _FakeQjsHost();
    hostRegistry.registerHost(host);

    var changeNotifications = 0;
    siteRegistry.addListener(() => changeNotifications++);

    final builtIn = VenireQjsSitePlugin(
      pluginId: 'test.danbooru',
      sourceId: 'danbooru',
      runtimeName: 'test_site_danbooru',
      version: '1.0.0',
      aliases: const ['booru.danbooru'],
      bundleJs: 'module.exports = { v: 1 };',
      descriptor: const ContentSourceDescriptor(
        id: 'danbooru',
        displayName: 'Danbooru',
        category: ContentSourceCategory.booru,
        baseUrl: '',
        originProvider: 'test_qjs',
        description: 'Built-in QJS plugin',
        capabilities: ProviderCapabilities(),
      ),
    );
    siteRegistry.register(builtIn);

    await siteRegistry.invokeSite(
      sourceId: 'danbooru',
      fnPath: 'search',
      args: const {'page': 1},
    );
    expect(host.ensureBundleCalls, 1);
    expect(host.installedBundles.last, 'test_site_danbooru::test.danbooru@1.0.0');

    // Apply external override and hot-reload.
    final overridePlugin = builtIn.copyWith(
      version: '2.0.0',
      bundleJs: 'module.exports = { v: 2 };',
      isExternalOverride: true,
      overrideSourceLabel: 'local:danbooru.cjs',
    );
    await siteRegistry.applyOverrideAndReload(overridePlugin);

    expect(siteRegistry.hasOverride('danbooru'), isTrue);
    expect(siteRegistry.bySourceId('booru.danbooru')?.version, '2.0.0');
    expect(siteRegistry.builtInBySourceId('danbooru')?.version, '1.0.0');
    expect(host.ensureBundleCalls, 2);
    expect(
      host.installedBundles.last,
      'test_site_danbooru::test.danbooru@2.0.0#g1',
    );
    expect(changeNotifications, 1);

    // Revert to built-in and verify next invoke reloads built-in cleanly.
    final reverted = await siteRegistry.removeOverrideAndReload('danbooru');
    expect(reverted, isTrue);
    expect(siteRegistry.hasOverride('danbooru'), isFalse);
    expect(siteRegistry.bySourceId('danbooru')?.version, '1.0.0');
    expect(changeNotifications, 2);

    await siteRegistry.invokeSite(
      sourceId: 'danbooru',
      fnPath: 'search',
      args: const {'page': 1},
    );
    expect(host.ensureBundleCalls, 3);
    expect(
      host.installedBundles.last,
      'test_site_danbooru::test.danbooru@1.0.0#g2',
    );
  });
}
