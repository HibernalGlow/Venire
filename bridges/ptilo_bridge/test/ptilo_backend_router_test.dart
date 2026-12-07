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
}
