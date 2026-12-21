import 'dart:async';

import 'package:test/test.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

final class _NoopBreezeBridge implements VenireBreezePluginBridge {
  @override
  Stream<void> get onPluginsChanged => const Stream<void>.empty();

  @override
  Future<List<BreezePluginSummary>> listEnabledPlugins({
    bool refresh = false,
  }) async => const [];

  @override
  Future<List<BreezeHomeTabDescriptor>> fetchHomeTabs(String pluginId) async =>
      const [];

  @override
  Future<BreezeComicListPage> fetchHomeTabPage({
    required String pluginId,
    required String tabId,
    required int page,
    Map<String, Object?> extern = const {},
  }) async => const BreezeComicListPage(items: [], page: 1, hasNextPage: false);

  @override
  Future<BreezeComicListPage> searchComics({
    required String pluginId,
    required String keyword,
    required int page,
    Map<String, Object?> extern = const {},
  }) async => const BreezeComicListPage(items: [], page: 1, hasNextPage: false);

  @override
  Future<MediaWork> fetchComicDetail({
    required String pluginId,
    required String comicId,
  }) => throw UnimplementedError();

  @override
  Future<BreezeChapterPagesResult> fetchChapterPages({
    required String pluginId,
    required String comicId,
    required MediaChapterSummary chapter,
  }) => throw UnimplementedError();

  @override
  Future<String?> resolvePictureFile(BreezePictureRef ref) async => null;

  @override
  Future<bool> openPluginInRossi(String pluginId, {String? comicId}) async =>
      false;
}

void main() {
  test('breeze source ID helpers encode, detect, and extract plugin IDs', () {
    expect(venireBreezeSourceId('jm-comic'), 'breeze.jm-comic');
    expect(isVenireBreezeSourceId('breeze.jm-comic'), isTrue);
    expect(isVenireBreezeSourceId('breeze.'), isFalse);
    expect(isVenireBreezeSourceId('danbooru'), isFalse);
    expect(extractVenireBreezePluginId('breeze.jm-comic'), 'jm-comic');
    expect(extractVenireBreezePluginId('danbooru'), isNull);
  });

  test('VenireBreezePictureUrl round-trips BreezePictureRef with extern', () {
    const ref = BreezePictureRef(
      pluginId: 'bika',
      url: 'https://img.example.test/static/001.jpg',
      path: 'static/001.jpg',
      cartoonId: 'c_42',
      chapterId: 'ep_3',
      storageChapterId: 'store_ep_3',
      pictureType: 'comic',
      extern: {'scramble': true, 'seed': 12345, 'label': '中文'},
    );
    final encoded = VenireBreezePictureUrl.encode(ref);
    expect(VenireBreezePictureUrl.isBreezePictureUrl(encoded), isTrue);
    expect(
      VenireBreezePictureUrl.isBreezePictureUrl('https://example.com/a.jpg'),
      isFalse,
    );

    final decoded = VenireBreezePictureUrl.tryDecode(encoded);
    expect(decoded, isNotNull);
    expect(decoded!.pluginId, 'bika');
    expect(decoded.url, 'https://img.example.test/static/001.jpg');
    expect(decoded.path, 'static/001.jpg');
    expect(decoded.cartoonId, 'c_42');
    expect(decoded.chapterId, 'ep_3');
    expect(decoded.storageChapterId, 'store_ep_3');
    expect(decoded.pictureType, 'comic');
    expect(decoded.extern['scramble'], isTrue);
    expect(decoded.extern['seed'], 12345);
    expect(decoded.extern['label'], '中文');

    expect(VenireBreezePictureUrl.tryDecode(''), isNull);
    expect(VenireBreezePictureUrl.tryDecode('venire-breeze://pic?d=!!!'), isNull);
  });

  test('VenireBreezePluginBridgeRegistry notifies on register and unregister', () {
    final registry = VenireBreezePluginBridgeRegistry.instance;
    final previous = registry.bridge;
    addTearDown(() {
      if (previous != null) {
        registry.registerBridge(previous);
      } else if (registry.bridge != null) {
        registry.unregisterBridge(registry.bridge!);
      }
    });

    final bridgeA = _NoopBreezeBridge();
    final bridgeB = _NoopBreezeBridge();
    var notifications = 0;
    void onChange() => notifications++;

    registry.addListener(onChange);
    addTearDown(() => registry.removeListener(onChange));

    registry.registerBridge(bridgeA);
    expect(registry.bridge, same(bridgeA));
    expect(notifications, 1);

    // Unregistering a different instance must be a no-op.
    registry.unregisterBridge(bridgeB);
    expect(registry.bridge, same(bridgeA));
    expect(notifications, 1);

    registry.unregisterBridge(bridgeA);
    expect(registry.bridge, isNull);
    expect(notifications, 2);
  });
}
