/// Shaft ncnn CLI 进程调度。模型目录 = `<modelsDir>/ncnn/<assetDir>`，modelsDir 由宿主注入。
library;

import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:path/path.dart' as p;

import 'shaft_model_catalog.dart';
import 'shaft_runtime.dart';

final class ShaftRunResult {
  const ShaftRunResult({required this.exitCode, required this.stderr});
  final int exitCode;
  final String stderr;
  bool get ok => exitCode == 0;
}

class ShaftUnavailableException implements Exception {
  ShaftUnavailableException(this.message);
  final String message;
  @override
  String toString() => 'ShaftUnavailableException: $message';
}

final class ShaftRunner {
  ShaftRunner({required this.runtime, required this.modelsDir});

  final ShaftRuntime runtime;

  /// 宿主注入的共享模型根目录（~/.freya/shared/models）。
  final String modelsDir;

  String modelPath(ShaftModel model) =>
      p.join(modelsDir, 'ncnn', model.assetDir);

  /// 模型文件是否齐全。
  bool isModelInstalled(ShaftModel model) => model.files
      .every((f) => File(p.join(modelPath(model), f)).existsSync());

  /// 超分（realcugan / realsr），标准 ncnn-vulkan 参数。
  Future<ShaftRunResult> upscale({
    required ShaftModel model,
    required String input,
    required String output,
    int scale = 2,
    int? noise,
    void Function(String line)? onLog,
  }) {
    assert(model.tool == ShaftTool.realcugan || model.tool == ShaftTool.realsr);
    return run(
      model: model,
      args: [
        '-i', input,
        '-o', output,
        '-m', modelPath(model),
        '-s', '$scale',
        if (noise != null && model.tool == ShaftTool.realcugan) ...['-n', '$noise'],
      ],
      onLog: onLog,
    );
  }

  /// 通用调用：rembg / rife 等参数由调用方提供。
  Future<ShaftRunResult> run({
    required ShaftModel model,
    required List<String> args,
    void Function(String line)? onLog,
    Duration timeout = const Duration(minutes: 10),
  }) async {
    final exe = runtime.executableFor(model.tool);
    if (exe == null) {
      throw ShaftUnavailableException('${model.tool.name} CLI 不可用');
    }
    if (!isModelInstalled(model)) {
      throw ShaftUnavailableException('模型未安装：${modelPath(model)}');
    }
    final proc = await Process.start(exe, args,
        environment: {'LD_LIBRARY_PATH': runtime.nativeLibraryDir!});
    final err = StringBuffer();
    final errSub = proc.stderr
        .transform(utf8.decoder)
        .transform(const LineSplitter())
        .listen((l) {
      err.writeln(l);
      onLog?.call(l);
    });
    final outSub = proc.stdout
        .transform(utf8.decoder)
        .transform(const LineSplitter())
        .listen((l) => onLog?.call(l));
    final code = await proc.exitCode.timeout(timeout, onTimeout: () {
      proc.kill();
      return -1;
    });
    await errSub.cancel();
    await outSub.cancel();
    return ShaftRunResult(exitCode: code, stderr: err.toString());
  }
}
