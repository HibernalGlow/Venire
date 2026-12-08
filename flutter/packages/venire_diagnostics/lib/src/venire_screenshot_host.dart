import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';

/// 截屏产物（PNG 字节 + 已保存的本地路径）。
class VenireScreenshotCapture {
  const VenireScreenshotCapture({
    required this.bytes,
    required this.width,
    required this.height,
    this.filePath,
  });

  final Uint8List bytes;
  final int width;
  final int height;
  final String? filePath;
}

/// 全局截屏边界宿主：包裹应用根部后，任何页面/报错条均可一键截取当前画面 PNG（Release 可用）。
class VenireScreenshotHost extends StatelessWidget {
  const VenireScreenshotHost({super.key, required this.child});

  static final GlobalKey _boundaryKey = GlobalKey(
    debugLabel: 'venire_screenshot_boundary',
  );

  final Widget child;

  /// 截取当前应用画面为 PNG 字节流。
  static Future<VenireScreenshotCapture?> capturePng({
    double pixelRatio = 1.5,
  }) async {
    try {
      final ctx = _boundaryKey.currentContext;
      if (ctx == null) return null;
      final renderObject = ctx.findRenderObject();
      if (renderObject is! RenderRepaintBoundary) return null;
      final image = await renderObject.toImage(pixelRatio: pixelRatio);
      try {
        final byteData = await image.toByteData(format: ui.ImageByteFormat.png);
        if (byteData == null) return null;
        final bytes = byteData.buffer.asUint8List();
        return VenireScreenshotCapture(
          bytes: bytes,
          width: image.width,
          height: image.height,
        );
      } finally {
        image.dispose();
      }
    } catch (_) {
      return null;
    }
  }

  /// 截屏并保存到本地目录（默认系统临时目录下的 `venire_bug_reports/`），返回带文件路径的产物。
  static Future<VenireScreenshotCapture?> captureAndSave({
    String prefix = 'venire_bug',
    Directory? directory,
    double pixelRatio = 1.5,
  }) async {
    final captured = await capturePng(pixelRatio: pixelRatio);
    if (captured == null) return null;
    if (kIsWeb) return captured;
    try {
      final dir =
          directory ?? Directory('${Directory.systemTemp.path}/venire_bug_reports');
      if (!await dir.exists()) {
        await dir.create(recursive: true);
      }
      final now = DateTime.now();
      final stamp =
          '${now.year}${now.month.toString().padLeft(2, '0')}${now.day.toString().padLeft(2, '0')}_'
          '${now.hour.toString().padLeft(2, '0')}${now.minute.toString().padLeft(2, '0')}${now.second.toString().padLeft(2, '0')}';
      final file = File('${dir.path}/${prefix}_$stamp.png');
      await file.writeAsBytes(captured.bytes, flush: true);
      return VenireScreenshotCapture(
        bytes: captured.bytes,
        width: captured.width,
        height: captured.height,
        filePath: file.path,
      );
    } catch (_) {
      return captured;
    }
  }

  @override
  Widget build(BuildContext context) {
    return RepaintBoundary(key: _boundaryKey, child: child);
  }
}
