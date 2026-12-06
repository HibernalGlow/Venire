import 'dart:io';

import 'ptilo_backend_router.dart';
import 'ptilo_core_transport.dart';
import 'vendor_reused/ptilo_single_rust_transport.dart';
import 'vendor_reused/ptilo_vendor_pixiv_ffi.dart';

/// 自动定位单 Rust 原生动态库 `libptilo_vendor_pixiv` 与（正在逐步淘汰的）
/// Kotlin `ptilo-bridge-daemon` 兜底守护进程。
/// - 默认优先启用单 Rust 引擎（`PtiloSingleRustTransport`），仅对尚未迁移的遗留域回退 Kotlin；
/// - 若设置 `PTILO_DISABLE_RUST_ENGINE=1` 则强制回退纯 Kotlin；
/// - 在 `flutter test` 环境或两者均未构建时回退 `LoopbackPtiloTransport`。
final class PtiloDaemonLocator {
  const PtiloDaemonLocator._();

  static const String _relativeBinaryPath =
      'core_jvm/ptilo_bridge/build/install/ptilo-bridge-daemon/bin/ptilo-bridge-daemon';

  static String? locateDaemonExecutable() {
    if (Platform.environment.containsKey('FLUTTER_TEST')) return null;

    final envBin = Platform.environment['PTILO_BRIDGE_BIN'];
    if (envBin != null && envBin.isNotEmpty && File(envBin).existsSync()) {
      return envBin;
    }

    return _findUpwards(_relativeBinaryPath);
  }

  /// 自动探测与 Ptilo CMP 共用的唯一单 Rust 动态库 `libptilo_uniffi` 路径。
  static String? locateVendorPixivLibrary() {
    if (Platform.environment.containsKey('FLUTTER_TEST')) return null;

    final envLib =
        Platform.environment['PTILO_RUST_LIB'] ??
        Platform.environment['PTILO_VENDOR_PIXIV_LIB'];
    if (envLib != null && envLib.isNotEmpty && File(envLib).existsSync()) {
      return envLib;
    }

    final libName = PtiloVendorPixivFfi.defaultLibraryName();
    final relativePaths = [
      'core/ptilo_rust/target/release/$libName',
      'core/ptilo_rust/target/debug/$libName',
    ];
    for (final rel in relativePaths) {
      final found = _findUpwards(rel);
      if (found != null) return found;
    }

    final sharedCacheRelease = '/Volumes/BOX/rossi-target/release/$libName';
    if (File(sharedCacheRelease).existsSync()) return sharedCacheRelease;

    final sharedCacheDebug = '/Volumes/BOX/rossi-target/debug/$libName';
    if (File(sharedCacheDebug).existsSync()) return sharedCacheDebug;

    final tmpDebug = '/tmp/venire-ptilo-target/debug/$libName';
    if (File(tmpDebug).existsSync()) return tmpDebug;

    final exeDir = File(Platform.resolvedExecutable).parent.path;
    final bundleFrameworks = '$exeDir/../Frameworks/$libName';
    if (File(bundleFrameworks).existsSync()) return bundleFrameworks;
    return null;
  }

  /// 默认传输层：单 Rust 引擎优先，Kotlin 仅作为遗留方法兜底（逐步淘汰）。
  static PtiloCoreTransport createDefaultTransport() {
    if (Platform.environment['PTILO_DISABLE_RUST_ENGINE'] == '1') {
      return _createKotlinOrLoopbackTransport();
    }
    return createSingleRustTransport();
  }

  /// 装配单 Rust 原生传输层；若同时存在 Kotlin 守护进程则包裹进 `PtiloBackendRouter`
  /// 仅对遗留方法（如 `sync.*` / `settings.*`）做最后兜底，否则纯单 Rust 独立运行。
  static PtiloCoreTransport createSingleRustTransport({
    PtiloCoreTransport? legacyKotlinFallback,
    PtiloBackendRoutingConfig routingConfig =
        PtiloBackendRoutingConfig.singleRustFirst,
  }) {
    final vendorLib = locateVendorPixivLibrary();
    if (vendorLib == null) {
      return legacyKotlinFallback ?? _createKotlinOrLoopbackTransport();
    }

    try {
      final rustTransport = PtiloSingleRustTransport(
        PtiloVendorPixivFfi.open(libraryPath: vendorLib),
      );
      final kotlin = legacyKotlinFallback ?? _createKotlinOnlyTransport();
      if (kotlin == null) return rustTransport;

      return PtiloBackendRouter(
        kotlinTransport: kotlin,
        rustTransport: rustTransport,
        config: routingConfig,
      );
    } catch (_) {
      return legacyKotlinFallback ?? _createKotlinOrLoopbackTransport();
    }
  }

  /// 兼容旧名。
  static PtiloCoreTransport createHybridTransport({
    PtiloCoreTransport? kotlinFallback,
    PtiloBackendRoutingConfig routingConfig =
        PtiloBackendRoutingConfig.singleRustFirst,
  }) => createSingleRustTransport(
    legacyKotlinFallback: kotlinFallback,
    routingConfig: routingConfig,
  );

  static PtiloCoreTransport? _createKotlinOnlyTransport() {
    final bin = locateDaemonExecutable();
    if (bin == null) return null;

    final env = Map<String, String>.from(Platform.environment);
    const homebrewJdk21 =
        '/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home';
    if (!env.containsKey('JAVA_HOME') && Directory(homebrewJdk21).existsSync()) {
      env['JAVA_HOME'] = homebrewJdk21;
    }
    return PtiloNdjsonDaemonTransport(
      executable: bin,
      arguments: const [],
      environment: env,
      requestTimeout: const Duration(seconds: 30),
    );
  }

  static PtiloCoreTransport _createKotlinOrLoopbackTransport() =>
      _createKotlinOnlyTransport() ?? LoopbackPtiloTransport();

  static String? _findUpwards(String relativePath) {
    final candidates = <String>['${Directory.current.path}/$relativePath'];

    for (final start in [
      Directory.current,
      File(Platform.resolvedExecutable).parent,
    ]) {
      var dir = start;
      for (var depth = 0; depth < 12; depth++) {
        candidates.add('${dir.path}/$relativePath');
        final parent = dir.parent;
        if (parent.path == dir.path) break;
        dir = parent;
      }
    }

    for (final path in candidates) {
      if (File(path).existsSync()) return path;
    }
    return null;
  }
}
