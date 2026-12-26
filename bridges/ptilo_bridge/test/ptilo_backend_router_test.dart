import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

final class _RecordingTransport implements PtiloCoreTransport {
  _RecordingTransport(this.transportName, {this.failMethods = const {}});

  @override
  final String transportName;
  final Set<String> failMethods;
  final List<String> invokedMethods = [];
  bool _connected = false;

  @override
  bool get isConnected => _connected;

  @override
  Future<void> connect() async => _connected = true;

  @override
  Future<void> disconnect() async => _connected = false;

  @override
  Future<PtiloBridgeResponse> invoke(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    invokedMethods.add(method);
    if (failMethods.contains(method)) {
      return PtiloBridgeResponse(
        id: 'err_$method',
        ok: false,
        error: PtiloBridgeError(code: 'RUST_UNIMPLEMENTED', message: method),
      );
    }
    return PtiloBridgeResponse(
      id: 'ok_$method',
      ok: true,
      result: {'engine': transportName, 'method': method},
    );
  }
}

void main() {
  test(
    'routes enabled capability prefixes to Rust and others to Kotlin',
    () async {
      final kotlin = _RecordingTransport('kotlin');
      final rust = _RecordingTransport('rust');
      final router = PtiloBackendRouter(
        kotlinTransport: kotlin,
        rustTransport: rust,
        config: const PtiloBackendRoutingConfig(
          rustCapabilityPrefixes: {'gesture', 'keep'},
        ),
      );

      final g = await router.invoke('gesture.recognize');
      final k = await router.invoke('keep.toggle');
      final p = await router.invoke('pool.list');

      expect(g.ok, isTrue);
      expect((g.result as Map)['engine'], 'rust');
      expect((k.result as Map)['engine'], 'rust');
      expect((p.result as Map)['engine'], 'kotlin');
      expect(rust.invokedMethods, ['gesture.recognize', 'keep.toggle']);
      expect(kotlin.invokedMethods, ['pool.list']);
    },
  );

  test(
    'falls back to Kotlin when Rust returns an error and fallback is enabled',
    () async {
      final kotlin = _RecordingTransport('kotlin');
      final rust = _RecordingTransport(
        'rust',
        failMethods: {'download.illust'},
      );
      final router = PtiloBackendRouter(
        kotlinTransport: kotlin,
        rustTransport: rust,
        config: const PtiloBackendRoutingConfig(
          rustCapabilityPrefixes: {'download'},
          fallbackToKotlinOnRustError: true,
        ),
      );

      final resp = await router.invoke('download.illust');
      expect(resp.ok, isTrue);
      expect((resp.result as Map)['engine'], 'kotlin');
      expect(rust.invokedMethods, ['download.illust']);
      expect(kotlin.invokedMethods, ['download.illust']);
    },
  );
  test('settings reads and writes never split across Rust and Room', () async {
    final kotlin = _RecordingTransport('kotlin');
    final rust = _RecordingTransport('rust', failMethods: {'settings.set'});
    final router = PtiloBackendRouter(
      kotlinTransport: kotlin,
      rustTransport: rust,
      config: PtiloBackendRoutingConfig.singleRustFirst,
    );
    expect((await router.invoke('settings.set')).ok, isFalse);
    expect((await router.invoke('settings.get')).ok, isTrue);
    expect(rust.invokedMethods, ['settings.set', 'settings.get']);
    expect(kotlin.invokedMethods, isEmpty);
  });

  test('snapshot and feed progress RPCs never fall back to Kotlin', () async {
    final kotlin = _RecordingTransport('kotlin');
    const methods = [
      'quick_review.load',
      'quick_review.save',
      'quick_review.reset',
      'feed_progress.get',
    ];
    final rust = _RecordingTransport(
      'rust',
      failMethods: {'quick_review.save'},
    );
    final router = PtiloBackendRouter(
      kotlinTransport: kotlin,
      rustTransport: rust,
      config: PtiloBackendRoutingConfig.singleRustFirst,
    );
    for (final method in methods) {
      final response = await router.invoke(method);
      if (method == 'quick_review.save') {
        expect(response.error?.code, 'RUST_UNIMPLEMENTED');
      } else {
        expect((response.result as Map)['engine'], 'rust');
      }
    }
    expect(rust.invokedMethods, methods);
    expect(kotlin.invokedMethods, isEmpty);
  });

  test('sync, local_ranking, search.presets, and search.history never fall back to Kotlin', () async {
    final kotlin = _RecordingTransport('kotlin');
    const methods = [
      'sync.now',
      'sync.import_zip',
      'local_ranking.list',
      'search.presets.list',
      'search.history.list',
    ];
    final rust = _RecordingTransport(
      'rust',
      failMethods: methods.toSet(),
    );
    final router = PtiloBackendRouter(
      kotlinTransport: kotlin,
      rustTransport: rust,
      config: PtiloBackendRoutingConfig.singleRustFirst,
    );
    for (final method in methods) {
      final response = await router.invoke(method);
      expect(response.ok, isFalse);
      expect(response.error?.code, 'RUST_UNIMPLEMENTED');
    }
    expect(rust.invokedMethods, methods);
    expect(kotlin.invokedMethods, isEmpty);
  });

  test('artist.* and source_follow.* route Rust-only without Kotlin fallback', () async {
    final kotlin = _RecordingTransport('kotlin');
    const methods = [
      'artist.resolve',
      'artist.identities.get',
      'artist.identities.list',
      'artist.identities.upsert',
      'artist.link',
      'artist.unlink',
      'source_follow.add',
      'source_follow.list',
    ];
    final rust = _RecordingTransport('rust', failMethods: {'artist.identities.upsert'});
    final router = PtiloBackendRouter(
      kotlinTransport: kotlin,
      rustTransport: rust,
      config: PtiloBackendRoutingConfig.singleRustFirst,
    );
    for (final method in methods) {
      final resp = await router.invoke(method);
      if (method == 'artist.identities.upsert') {
        expect(resp.ok, isFalse);
      } else {
        expect(resp.ok, isTrue);
      }
    }
    expect(rust.invokedMethods, methods);
    expect(kotlin.invokedMethods, isEmpty);
  });

  test(
    'dictionary, agent_ops, and bookmarks RPCs are Rust-only without Kotlin fallback',
    () async {
      final kotlin = _RecordingTransport('kotlin');
      const methods = [
        'dictionary.status',
        'dictionary.import',
        'agent_ops.bookmarks.plan',
        'agent_ops.bookmarks.apply',
        'bookmarks.list',
        'bookmarks.inspect',
        'reactions.get',
        'reactions.toggle',
        'reactions.rating.set',
        'saved_views.list',
      ];
      final rust = _RecordingTransport(
        'rust',
        failMethods: {
          'agent_ops.bookmarks.apply',
          'reactions.toggle',
          'reactions.rating.set',
        },
      );
      final router = PtiloBackendRouter(
        kotlinTransport: kotlin,
        rustTransport: rust,
        config: PtiloBackendRoutingConfig.singleRustFirst,
      );
      for (final method in methods) {
        final resp = await router.invoke(method);
        if (method == 'agent_ops.bookmarks.apply' ||
            method == 'reactions.toggle' ||
            method == 'reactions.rating.set') {
          expect(resp.ok, isFalse);
        } else {
          expect(resp.ok, isTrue);
        }
      }
      expect(rust.invokedMethods, methods);
      expect(kotlin.invokedMethods, isEmpty);
    },
  );

  test('PtiloArtistIdentitySnapshot tolerates full and minimal JSON payloads', () {
    final minimal = PtiloArtistIdentitySnapshot.fromJson({
      'handles': [
        {'workspaceId': '42', 'engine': 'pixiv', 'confidence': 1.0},
        {'workspaceId': 'booru:danbooru:river', 'engine': 'danbooru', 'confidence': 0.9},
      ],
    });
    expect(minimal.pixivUserId, '42');
    expect(minimal.handles, hasLength(2));
    expect(minimal.platformIds, isEmpty);

    final full = PtiloArtistIdentitySnapshot.fromJson({
      'identityId': 'pixiv:123456',
      'displayName': 'River Owl',
      'primary': 'danbooru:tag:river_owl',
      'pixivUserId': '123456',
      'bio': 'Illustrator bio',
      'aliases': ['河鸮'],
      'platformIds': [
        {
          'platform': 'pixiv',
          'nativeId': '123456',
          'workspaceId': '123456',
          'displayLabel': 'UID 123456',
          'confidence': 0.95,
          'linkOrigin': 'auto:artist_urls',
          'isActive': true,
        },
        {
          'platform': 'twitter',
          'nativeId': 'river_x',
          'profileUrl': 'https://x.com/river_x',
          'displayLabel': '@river_x',
        },
      ],
      'fetchedFromRemote': true,
      'updatedAt': 999,
    });
    expect(full.pixivUserId, '123456');
    expect(full.aliases, ['河鸮']);
    expect(full.platformIds, hasLength(2));
    expect(full.platformIds[1].displayLabel, '@river_x');
    expect(full.fetchedFromRemote, isTrue);
  });
}
