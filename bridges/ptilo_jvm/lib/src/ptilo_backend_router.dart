import 'ptilo_bridge_models.dart';
import 'ptilo_core_transport.dart';

/// Per-capability routing configuration for ADR-0018 Strangler Fig migration.
/// Methods whose prefix matches [rustCapabilityPrefixes] are dispatched to
/// `rustTransport`; all other methods stay on `kotlinTransport`.
final class PtiloBackendRoutingConfig {
  const PtiloBackendRoutingConfig({
    this.rustCapabilityPrefixes = const {},
    this.fallbackToKotlinOnRustError = true,
  });

  /// Single-Rust-First preset: routes all 18 Rust-implemented domains to the
  /// unified `libptilo_vendor_pixiv` native engine and falls back to Kotlin
  /// only for legacy domains (`sync.*`, `settings.*`) during final Kotlin phase-out.
  static const PtiloBackendRoutingConfig singleRustFirst =
      PtiloBackendRoutingConfig(
        rustCapabilityPrefixes: {
          'system',
          'auth',
          'feed',
          'ranking',
          'search',
          'illustration',
          'bookmark',
          'user',
          'novel',
          'media',
          'download',
          'keep',
          'watch_later',
          'mute',
          'pool',
          'gesture',
          'booru',
          'storage',
          'settings',
          'history',
          'sync',
          'tasks',
          'spotlight',
          'network',
          'reader',
          'source',
          'source_bookmark',
          'mirror',
          'query',
          'workspace',
          'mcp',
          'discovery',
          'tags',
          'subscription',
          'booru_download',
        },
        fallbackToKotlinOnRustError: true,
      );

  /// Alias preserved for compatibility with existing callers.
  static const PtiloBackendRoutingConfig vendorPixivRustFirst = singleRustFirst;

  final Set<String> rustCapabilityPrefixes;
  final bool fallbackToKotlinOnRustError;

  bool shouldRouteToRust(String method) {
    for (final prefix in rustCapabilityPrefixes) {
      if (method == prefix || method.startsWith('$prefix.')) {
        return true;
      }
    }
    return false;
  }
}

/// Strangler Fig dual-core router implementing [PtiloCoreTransport].
/// Keeps `module_ptilo` and `PtiloCoreClient` completely agnostic to whether
/// a capability is currently served by Rust (`ptilo-frb`) or Kotlin (`ptilo_bridge`).
final class PtiloBackendRouter implements PtiloCoreTransport {
  PtiloBackendRouter({
    required this.kotlinTransport,
    required this.rustTransport,
    this.config = const PtiloBackendRoutingConfig(),
  });

  final PtiloCoreTransport kotlinTransport;
  final PtiloCoreTransport rustTransport;
  PtiloBackendRoutingConfig config;

  @override
  String get transportName =>
      'strangler-router(${rustTransport.transportName} | ${kotlinTransport.transportName})';

  @override
  bool get isConnected =>
      rustTransport.isConnected || kotlinTransport.isConnected;

  @override
  Future<void> connect() async {
    if (config.rustCapabilityPrefixes.isNotEmpty) {
      await rustTransport.connect();
    }
    await kotlinTransport.connect();
  }

  @override
  Future<void> disconnect() async {
    await Future.wait([
      rustTransport.disconnect(),
      kotlinTransport.disconnect(),
    ]);
  }

  @override
  Future<PtiloBridgeResponse> invoke(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    if (!config.shouldRouteToRust(method)) {
      return kotlinTransport.invoke(method, params);
    }

    final rustResp = await rustTransport.invoke(method, params);
    if (rustResp.ok || !config.fallbackToKotlinOnRustError) {
      return rustResp;
    }
    return kotlinTransport.invoke(method, params);
  }
}
