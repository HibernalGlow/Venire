import 'dart:io';

import 'package:flutter_rust_bridge/flutter_rust_bridge_for_generated.dart';

import 'rust/frb_generated.dart';

Future<bool>? _initFuture;

/// FRB 2.13.0 小说核心是否已初始化。
bool get isVenireNovelRustAvailable => VenireNovelRustLib.instance.initialized;

/// 幂等初始化 `VenireNovelRustLib`（ADR-0025 §2.3）。
/// 探测顺序：显式路径 → `VENIRE_NOVEL_LIB_PATH` → 应用包 → `CARGO_TARGET_DIR`
/// → `nsh/workbench/target` → `/Volumes/BOX/rossi-target`（旧版回退）→ 仓库内 target → 默认加载器。
Future<bool> ensureVenireNovelRustInitialized({String? libraryPath}) {
  if (VenireNovelRustLib.instance.initialized) return Future.value(true);
  return _initFuture ??= () async {
    for (final path in _candidates(libraryPath)) {
      if (path.contains(Platform.pathSeparator) && !File(path).existsSync()) {
        continue;
      }
      try {
        await VenireNovelRustLib.init(
          externalLibrary: ExternalLibrary.open(path),
        );
        return true;
      } catch (_) {
        // 尝试下一个候选路径
      }
    }
    try {
      await VenireNovelRustLib.init();
      return true;
    } catch (_) {
      _initFuture = null;
      return false;
    }
  }();
}

List<String> _candidates(String? explicit) {
  final name = switch (Platform.operatingSystem) {
    'macos' || 'ios' => 'libvenire_novel_core.dylib',
    'windows' => 'venire_novel_core.dll',
    _ => 'libvenire_novel_core.so',
  };
  final out = <String>[];
  void add(String? p) {
    if (p != null && p.trim().isNotEmpty) out.add(p.trim());
  }

  add(explicit);
  add(Platform.environment['VENIRE_NOVEL_LIB_PATH']);
  final exeDir = File(Platform.resolvedExecutable).parent.path;
  out.add('$exeDir/$name');
  if (Platform.isMacOS) out.add('$exeDir/../Frameworks/$name');
  final target = Platform.environment['CARGO_TARGET_DIR']?.trim();
  if (target != null && target.isNotEmpty) {
    out
      ..add('$target/release/$name')
      ..add('$target/debug/$name');
  }
  var dir = Directory.current;
  for (var i = 0; i < 6; i++) {
    out
      ..add('${dir.path}/nsh/workbench/target/release/$name')
      ..add('${dir.path}/nsh/workbench/target/debug/$name');
    if (dir.parent.path == dir.path) break;
    dir = dir.parent;
  }
  out
    ..add('/Volumes/BOX/rossi-target/release/$name')
    ..add('/Volumes/BOX/rossi-target/debug/$name');
  dir = Directory.current;
  for (var i = 0; i < 6; i++) {
    out
      ..add('${dir.path}/core/venire_novel_core/target/release/$name')
      ..add('${dir.path}/core/venire_novel_core/target/debug/$name');
    if (dir.parent.path == dir.path) break;
    dir = dir.parent;
  }
  out.add(name);
  return out;
}
