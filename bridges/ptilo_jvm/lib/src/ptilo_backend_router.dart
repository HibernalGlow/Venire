import 'dart:developer' as developer;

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

  /// Send Rust-backed domains through the generated FRB binding first.
  /// Kotlin remains a compatibility fallback during the migration.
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
      try {
        await rustTransport.connect();
        // Pure Kotlin remains lazy unless this caller actually takes fallback.
        return;
      } catch (error, stack) {
        if (!config.fallbackToKotlinOnRustError) rethrow;
        developer.log(
          'Rust transport initialization failed; trying Kotlin compatibility',
          name: 'PtiloBackendRouter',
          error: error,
          stackTrace: stack,
        );
      }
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
