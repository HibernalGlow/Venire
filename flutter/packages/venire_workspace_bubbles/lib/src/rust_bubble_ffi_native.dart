import 'dart:convert';
import 'dart:io';

import 'package:flutter_rust_bridge/flutter_rust_bridge_for_generated.dart';

import 'rust/frb_api.dart';
import 'rust/frb_generated.dart';

/// FRB 2.13.0 气泡核心运行时初始化协调器：
/// - 彻底取代手写 `dart:ffi` / `DynamicLibrary.lookupFunction` / `alloc` / `dealloc`；
/// - 应用启动或测试 `setUpAll` 调用 [ensureVenireBubblesRustInitialized] 后，
///   所有 `#[frb(sync)]` 气泡状态机操作均在同步热路径中零拷贝、零 `unsafe` 执行。
Future<bool> ensureVenireBubblesRustInitialized({String? libraryPath}) =>
    RustBubbleEngineHandle.ensureInitialized(libraryPath: libraryPath);

/// 薄型 Rust 气泡状态机 FRB 句柄：所有状态迁移、LRU 休眠、摆位裁决与序列化均在
/// `core/venire_bubbles_core` 通过 FRB 2.13.0 `#[frb(sync)]` 执行。
final class RustBubbleEngineHandle {
  RustBubbleEngineHandle._(this._handle);

  BigInt _handle;
  bool _disposed = false;

  static Future<bool>? _initFuture;

  /// 当前 FRB 2.13.0 Rust 气泡核心是否已初始化就绪。
  static bool get isLibraryAvailable => VenireBubblesRustLib.instance.initialized;

  /// 幂等初始化 FRB 2.13.0 `VenireBubblesRustLib`。
  /// 优先使用显式 [libraryPath]，否则按平台依次探测应用包 Frameworks、
  /// `VENIRE_BUBBLES_LIB_PATH`、`CARGO_TARGET_DIR`、`nsh/workbench/target`、
  /// `/Volumes/BOX/rossi-target`（旧版回退）及仓库内 `core/venire_bubbles_core/target`。
  static Future<bool> ensureInitialized({String? libraryPath}) {
    if (VenireBubblesRustLib.instance.initialized) {
      return Future<bool>.value(true);
    }
    return _initFuture ??= () async {
      final candidates = _candidateLibraryPaths(explicitPath: libraryPath);
      for (final path in candidates) {
        if (path.contains(Platform.pathSeparator) && !File(path).existsSync()) {
          continue;
        }
        try {
          await VenireBubblesRustLib.init(
            externalLibrary: ExternalLibrary.open(path),
          );
          return true;
        } catch (_) {
          // 尝试下一个候选动态库路径
        }
      }
      // 静态链接或默认加载器回退（Android jniLibs / iOS 静态库）
      try {
        await VenireBubblesRustLib.init();
        return true;
      } catch (_) {
        _initFuture = null;
        return false;
      }
    }();
  }

  static List<String> _candidateLibraryPaths({String? explicitPath}) {
    final fileName = switch (Platform.operatingSystem) {
      'macos' || 'ios' => 'libvenire_bubbles_core.dylib',
      'windows' => 'venire_bubbles_core.dll',
      _ => 'libvenire_bubbles_core.so',
    };
    final out = <String>[];
    if (explicitPath != null && explicitPath.trim().isNotEmpty) {
      out.add(explicitPath.trim());
    }
    final envPath = Platform.environment['VENIRE_BUBBLES_LIB_PATH'];
    if (envPath != null && envPath.trim().isNotEmpty) {
      out.add(envPath.trim());
    }

    // 应用包内（macOS Frameworks / 可执行文件同目录）
    final exeDir = File(Platform.resolvedExecutable).parent.path;
    out.add('$exeDir/$fileName');
    if (Platform.isMacOS) {
      out.add('$exeDir/../Frameworks/$fileName');
    }

    // Venire 统一 Rust target 缓存（默认 nsh/workbench/target，旧版回退 /Volumes/BOX/rossi-target）
    final cargoTarget = Platform.environment['CARGO_TARGET_DIR'];
    if (cargoTarget != null && cargoTarget.trim().isNotEmpty) {
      out.add('${cargoTarget.trim()}/release/$fileName');
      out.add('${cargoTarget.trim()}/debug/$fileName');
    }
    var dir = Directory.current;
    for (var depth = 0; depth < 6; depth++) {
      out.add('${dir.path}/nsh/workbench/target/release/$fileName');
      out.add('${dir.path}/nsh/workbench/target/debug/$fileName');
      final parent = dir.parent;
      if (parent.path == dir.path) break;
      dir = parent;
    }
    out.add('/Volumes/BOX/rossi-target/release/$fileName');
    out.add('/Volumes/BOX/rossi-target/debug/$fileName');

    // 向上探测 Venire 仓库内 core/venire_bubbles_core/target
    dir = Directory.current;
    for (var depth = 0; depth < 6; depth++) {
      out.add('${dir.path}/core/venire_bubbles_core/target/release/$fileName');
      out.add('${dir.path}/core/venire_bubbles_core/target/debug/$fileName');
      final parent = dir.parent;
      if (parent.path == dir.path) break;
      dir = parent;
    }

    // 系统动态库搜索路径
    out.add(fileName);
    return out;
  }

  static RustBubbleEngineHandle? tryCreate(Map<String, Object?> initPayload) {
    if (!isLibraryAvailable) return null;
    try {
      final handle = bubblesEngineCreate(initJson: jsonEncode(initPayload));
      if (handle == BigInt.zero) return null;
      return RustBubbleEngineHandle._(handle);
    } catch (_) {
      return null;
    }
  }

  static Map<String, Object?>? resolvePlacement(Map<String, Object?> input) {
    if (!isLibraryAvailable) return null;
    try {
      final raw = bubblesResolvePlacement(inputJson: jsonEncode(input));
      if (raw.isEmpty) return null;
      final decoded = jsonDecode(raw);
      return decoded is Map<String, Object?>
          ? decoded
          : (decoded is Map ? Map<String, Object?>.from(decoded) : null);
    } catch (_) {
      return null;
    }
  }

  static int? estimateBytes(Map<String, Object?> input) {
    if (!isLibraryAvailable) return null;
    try {
      return bubblesEstimateBytes(inputJson: jsonEncode(input));
    } catch (_) {
      return null;
    }
  }

  Map<String, Object?>? dispatch(Map<String, Object?> command) {
    if (_disposed || !isLibraryAvailable) return null;
    try {
      final raw = bubblesEngineDispatch(
        handle: _handle,
        commandJson: jsonEncode(command),
      );
      if (raw.isEmpty) return null;
      final decoded = jsonDecode(raw);
      if (decoded is Map) {
        return Map<String, Object?>.from(decoded);
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  Map<String, Object?>? snapshot() {
    if (_disposed || !isLibraryAvailable) return null;
    try {
      final raw = bubblesEngineSnapshot(handle: _handle);
      if (raw.isEmpty) return null;
      final decoded = jsonDecode(raw);
      if (decoded is Map) {
        return Map<String, Object?>.from(decoded);
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  void dispose() {
    if (!_disposed && isLibraryAvailable) {
      _disposed = true;
      try {
        bubblesEngineDispose(handle: _handle);
      } catch (_) {}
      _handle = BigInt.zero;
    }
  }
}
