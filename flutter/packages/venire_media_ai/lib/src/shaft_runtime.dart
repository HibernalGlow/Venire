/// Shaft ncnn CLI 运行时探测：对接 Android 薄壳 `venire/media_ai`。
/// 非 Android 平台返回不可用（桌面端 CLI 分发另行处理）。
library;

import 'dart:io';

import 'package:flutter/services.dart';
import 'package:path/path.dart' as p;

import 'shaft_model_catalog.dart';

final class ShaftRuntime {
  const ShaftRuntime({required this.nativeLibraryDir, required this.tools});

  static const unavailable = ShaftRuntime(nativeLibraryDir: null, tools: {});

  final String? nativeLibraryDir;
  final Map<ShaftTool, bool> tools;

  bool isAvailable(ShaftTool tool) => tools[tool] ?? false;

  /// CLI 可执行文件路径（`lib<name>_ncnn.so`）；不可用时为 null。
  String? executableFor(ShaftTool tool) {
    final dir = nativeLibraryDir;
    if (dir == null || !isAvailable(tool)) return null;
    return p.join(dir, 'lib${tool.name}_ncnn.so');
  }
}

abstract final class ShaftRuntimeProbe {
  static const _channel = MethodChannel('venire/media_ai');
  static ShaftRuntime? _cached;

  static Future<ShaftRuntime> load({bool refresh = false}) async {
    if (!refresh && _cached != null) return _cached!;
    if (!Platform.isAndroid) return _cached = ShaftRuntime.unavailable;
    try {
      final raw = await _channel.invokeMapMethod<String, Object?>('runtime');
      if (raw == null) return _cached = ShaftRuntime.unavailable;
      final toolMap = (raw['tools'] as Map?) ?? const {};
      final tools = <ShaftTool, bool>{
        for (final t in ShaftTool.values) t: toolMap[t.name] == true,
      };
      return _cached = ShaftRuntime(
        nativeLibraryDir: raw['nativeLibraryDir'] as String?,
        tools: tools,
      );
    } on PlatformException {
      return _cached = ShaftRuntime.unavailable;
    } on MissingPluginException {
      return _cached = ShaftRuntime.unavailable;
    }
  }
}
