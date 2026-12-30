import 'dart:convert';
import 'dart:io';

import 'ptilo_backend_router.dart';
import 'ptilo_core_transport.dart';
import 'ptilo_rust_frb_transport.dart';

/// Resolves the canonical single-Rust FRB library (`libptilo_uniffi`).
/// Room and Kotlin daemon runtimes are retired; legacy `ptilo_room.db` data is
/// never deleted or auto-imported on startup and must use explicit offline import.
final class PtiloDaemonLocator {
  const PtiloDaemonLocator._();

  /// 已退役：桌面端不再启动 Kotlin/Room 兼容守护进程。
  static String? locateDaemonExecutable() => null;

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
      'nsh/workbench/target/release/$libName',
      'nsh/workbench/target/debug/$libName',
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

  /// 默认传输层：纯 Rust 引擎直连，无 Room / Kotlin 回退。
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
                throw StateError(
                  'Freya Ptilo Room runtime is retired; migrate offline to rust-v1',
                );
              case 'rust-v1':
              case 'dual-v1':
                if (!File('$dbDir/ptilo_rust.db').existsSync()) {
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

  /// 装配纯 Rust FRB 传输层（已移除 Kotlin/Room 回退）。
  static PtiloCoreTransport createSingleRustTransport({
    PtiloCoreTransport? legacyKotlinFallback,
    PtiloBackendRoutingConfig routingConfig =
        PtiloBackendRoutingConfig.singleRustFirst,
  }) {
    final vendorLib = locateRustLibrary();
    if (vendorLib == null) {
      final env = Platform.environment;
      if (env.containsKey('FLUTTER_TEST') || env['PTILO_ALLOW_LOOPBACK'] == '1') {
        return LoopbackPtiloTransport();
      }
      throw StateError(
        'Ptilo Rust 后端未找到（libptilo_uniffi）；Kotlin/Room 回退已退役。'
        '可设置 PTILO_RUST_LIB 指定库路径。',
      );
    }

    return PtiloRustFrbTransport(libraryPath: vendorLib);
  }

  /// 兼容旧名：直接返回纯 Rust FRB 传输层。
  static PtiloCoreTransport createHybridTransport({
    PtiloCoreTransport? kotlinFallback,
    PtiloBackendRoutingConfig routingConfig =
        PtiloBackendRoutingConfig.singleRustFirst,
  }) => createSingleRustTransport(
    legacyKotlinFallback: kotlinFallback,
    routingConfig: routingConfig,
  );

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
