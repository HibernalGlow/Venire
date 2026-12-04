import 'dart:io';

import 'ptilo_core_transport.dart';

/// 自动定位桌面端已打包的纯血 Kotlin `ptilo-bridge-daemon` 启动脚本。
/// 在 `flutter test` 环境或未构建分发包时，自动回退到 `LoopbackPtiloTransport`。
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

    final candidates = <String>[
      '${Directory.current.path}/$_relativeBinaryPath',
    ];

    for (final start in [
      Directory.current,
      File(Platform.resolvedExecutable).parent,
    ]) {
      var dir = start;
      for (var depth = 0; depth < 12; depth++) {
        candidates.add('${dir.path}/$_relativeBinaryPath');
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

  static PtiloCoreTransport createDefaultTransport() {
    final bin = locateDaemonExecutable();
    if (bin == null) return LoopbackPtiloTransport();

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
}
