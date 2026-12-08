import 'dart:convert';
import 'dart:io';

import 'ptilo_backend_router.dart';
import 'ptilo_core_transport.dart';
import 'ptilo_rust_frb_transport.dart';

/// Resolves the canonical Rust library for generated FRB bindings and the
/// optional desktop Kotlin compatibility daemon.
final class PtiloDaemonLocator {
  const PtiloDaemonLocator._();

  static const String _freyaBinaryPath =
      'core_jvm/ptilo_bridge/build/install/ptilo-bridge-daemon-freya-v1/bin/ptilo-bridge-daemon-freya-v1';

  static const String _relativeBinaryPath =
      'core_jvm/ptilo_bridge/build/install/ptilo-bridge-daemon/bin/ptilo-bridge-daemon';

  static String? locateDaemonExecutable() {
    if (Platform.environment.containsKey('FLUTTER_TEST')) return null;

    final envBin = Platform.environment['PTILO_BRIDGE_BIN'];
    if (envBin != null && envBin.isNotEmpty && File(envBin).existsSync()) {
      return envBin;
    }

    return _findUpwards(_freyaBinaryPath) ?? _findUpwards(_relativeBinaryPath);
  }

  /// 自动探测与 Ptilo CMP 共用的唯一单 Rust 动态库 `libptilo_uniffi` 路径。
  static String? locateRustLibrary() {
    if (Platform.environment.containsKey('FLUTTER_TEST')) return null;

    final envLib =
        Platform.environment['PTILO_RUST_LIB'] ??
        Platform.environment['PTILO_VENDOR_PIXIV_LIB'];
    if (envLib != null && envLib.isNotEmpty && File(envLib).existsSync()) {
      return envLib;
    }

    // Android：.so 位于 APK 的 nativeLibraryDir，文件路径探测必然失败；
    // 按库名交给系统链接器加载（libptilo_uniffi 已导出 FRB 入口符号）。
    if (Platform.isAndroid) return 'libptilo_uniffi.so';

    final libName = Platform.isWindows
        ? 'ptilo_uniffi.dll'
        : Platform.isMacOS || Platform.isIOS
        ? 'libptilo_uniffi.dylib'
        : 'libptilo_uniffi.so';
    final exeDir = File(Platform.resolvedExecutable).parent.path;
    final bundleFrameworks = '$exeDir/../Frameworks/$libName';
    if (File(bundleFrameworks).existsSync()) return bundleFrameworks;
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

    return null;
  }

  /// 默认传输层：单 Rust 引擎优先，Kotlin 仅作为遗留方法兜底（逐步淘汰）。
  static PtiloCoreTransport createDefaultTransport() {
    final freya = _resolveDesktopFreyaRoot();
    if (freya != null) {
      if (File('$freya/system/locks/maintenance').existsSync()) {
        throw StateError('Freya storage is under maintenance');
      }
      final manifestFile = File('$freya/manifest.json');
      final projectDir = Directory('$freya/projects/ptilo');
      if (manifestFile.existsSync()) {
        final decoded = jsonDecode(manifestFile.readAsStringSync());
        final projects = decoded is Map ? decoded['projects'] : null;
        final entry = projects is Map ? projects['ptilo'] : null;
        if (entry is Map) {
          final status = (entry['status'] as String?)?.trim();
          final mode = (entry['mode'] as String?)?.trim();
          if (status == 'active') {
            final dbDir = '$freya/projects/ptilo/database';
            switch (mode) {
              case 'room-v1':
                if (!File('$dbDir/ptilo_room.db').existsSync()) {
                  throw StateError('Invalid Freya Ptilo activation');
                }
                final registeredLauncher = File('$freya/system/registry/ptilo.bridge');
                final registeredPath = registeredLauncher.existsSync()
                    ? registeredLauncher.readAsStringSync().trim()
                    : null;
                final launcher = registeredPath ?? _findUpwards(_freyaBinaryPath);
                if (launcher == null ||
                    !_isAbsolutePath(launcher) ||
                    !launcher.endsWith('/ptilo-bridge-daemon-freya-v1') ||
                    !File(launcher).existsSync()) {
                  throw StateError('Freya Ptilo requires the freya-v1 Room bridge');
                }
                return _daemonTransport(launcher);
              case 'rust-v1':
                if (!File('$dbDir/ptilo_rust.db').existsSync()) {
                  throw StateError('Invalid Freya Ptilo activation');
                }
              case 'dual-v1':
                if (!File('$dbDir/ptilo_rust.db').existsSync() ||
                    !File('$dbDir/ptilo_room.db').existsSync()) {
                  throw StateError('Invalid Freya Ptilo activation');
                }
              default:
                throw StateError('Invalid Freya Ptilo activation');
            }
          } else if (status != 'rolled_back') {
            throw StateError('Invalid Freya Ptilo activation');
          }
        } else if (projectDir.existsSync()) {
          throw StateError('Freya Ptilo cutover is incomplete');
        }
      } else if (projectDir.existsSync()) {
        throw StateError('Freya Ptilo cutover is incomplete');
      }
    }
    if (Platform.environment['PTILO_DISABLE_RUST_ENGINE'] == '1') {
      return _createKotlinOrLoopbackTransport();
    }
    return createSingleRustTransport();
  }

  static String? _resolveDesktopFreyaRoot() {
    if (Platform.isMacOS || Platform.isLinux) {
      final home = Platform.environment['HOME'];
      if (home != null && home.startsWith('/')) {
        return '$home/.freya';
      }
    } else if (Platform.isWindows) {
      final profile = Platform.environment['USERPROFILE'];
      if (profile != null && profile.isNotEmpty && _isAbsolutePath(profile)) {
        final trimmed = profile.replaceAll(RegExp(r'[\\/]+$'), '');
        return '$trimmed${Platform.pathSeparator}.freya';
      }
    }
    return null;
  }

  static bool _isAbsolutePath(String value) {
    if (value.startsWith('/')) return true;
    return value.length >= 3 &&
        value[1] == ':' &&
        (value[2] == '\\' || value[2] == '/');
  }

  /// 装配 FRB 传输层；若有 Kotlin 兼容后端则由 `PtiloBackendRouter` 管理回退，
  /// 否则只运行 Rust 后端。
  static PtiloCoreTransport createSingleRustTransport({
    PtiloCoreTransport? legacyKotlinFallback,
    PtiloBackendRoutingConfig routingConfig =
        PtiloBackendRoutingConfig.singleRustFirst,
  }) {
    final vendorLib = locateRustLibrary();
    if (vendorLib == null) {
      return legacyKotlinFallback ?? _createKotlinOrLoopbackTransport();
    }

    final rust = PtiloRustFrbTransport(libraryPath: vendorLib);
    final kotlin = legacyKotlinFallback ?? _createKotlinOnlyTransport();
    return kotlin == null
        ? rust
        : PtiloBackendRouter(
            kotlinTransport: kotlin,
            rustTransport: rust,
            config: routingConfig,
          );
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
    return bin == null ? null : _daemonTransport(bin);
  }

  static PtiloCoreTransport _daemonTransport(String bin) {
    final env = Map<String, String>.from(Platform.environment);
    const homebrewJdk21 =
        '/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home';
    if (!env.containsKey('JAVA_HOME') &&
        Directory(homebrewJdk21).existsSync()) {
      env['JAVA_HOME'] = homebrewJdk21;
    }
    return PtiloNdjsonDaemonTransport(
      executable: bin,
      arguments: const [],
      environment: env,
      requestTimeout: const Duration(seconds: 30),
    );
  }

  /// Loopback 只是内存桩（sync.* 不发网络请求），仅允许在测试或显式开关下使用，
  /// 否则直接报错，避免移动端静默“假同步成功”。
  static PtiloCoreTransport _createKotlinOrLoopbackTransport() {
    final kotlin = _createKotlinOnlyTransport();
    if (kotlin != null) return kotlin;
    final env = Platform.environment;
    if (env.containsKey('FLUTTER_TEST') || env['PTILO_ALLOW_LOOPBACK'] == '1') {
      return LoopbackPtiloTransport();
    }
    throw StateError(
      'Ptilo Rust 后端未找到（libptilo_uniffi），且无 Kotlin 兼容后端；'
      '拒绝回退到内存 Loopback。可设置 PTILO_RUST_LIB 指定库路径。',
    );
  }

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
