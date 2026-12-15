import 'dart:ui' show Color;

import 'package:flutter/foundation.dart';
import 'package:flutter_rust_bridge/flutter_rust_bridge_for_generated.dart';
import 'package:window_manager/window_manager.dart' as wm;

import 'rust/api.dart' as material_api;
import 'rust/frb_generated.dart';
import 'window_material_platform.dart' as platform_io;
import 'venire_title_bar_style.dart';

/// 把 [VenireTitleBarStyle] 落到真实窗口上。
///
/// macOS 侧由 `window_manager` 0.7 的 nativeapi 实现完成，等价于：
///
/// ```swift
/// titleVisibility = .hidden
/// titlebarAppearsTransparent = true
/// styleMask.insert(.fullSizeContentView)
/// isOpaque = false
/// ```
///
/// 也就是 Rossi（`WindowManager.swift:setTitleBarStyle`）与 FlClash
/// （`window_macos.mm:NativeApiApplyTitleBarAppearance`）用的同一套口径。
/// 因此这里不需要在 Runner 里手写 Swift，也不需要新增原生通道。
class VenireWindowChrome {
  const VenireWindowChrome._();

  static Future<bool>? _materialInit;

  /// 初始化仅包含窗口材质 API 的 FRB 动态库。移动端和其他平台直接跳过。
  static Future<bool> ensureMaterialInitialized() {
    if (!venireWindowMaterialSupported) return Future.value(false);
    if (VenireWindowMaterialRustLib.instance.initialized)
      return Future.value(true);
    return _materialInit ??= () async {
      final fileName = platform_io.operatingSystem == 'macos'
          ? 'libvenire_window_material.dylib'
          : 'venire_window_material.dll';
      final executablePath = platform_io.resolvedExecutable.replaceAll(
        '\\',
        '/',
      );
      final separator = executablePath.lastIndexOf('/');
      final executableDir = separator < 0
          ? ''
          : executablePath.substring(0, separator);
      final candidates = <String>[
        if (executableDir.isNotEmpty) '$executableDir/$fileName',
        if (platform_io.operatingSystem == 'macos' && executableDir.isNotEmpty)
          '$executableDir/../Frameworks/$fileName',
        if (platform_io.environment('VENIRE_WINDOW_MATERIAL_LIB')
            case final path?)
          path,
        if (platform_io.environment('CARGO_TARGET_DIR') case final path?)
          '$path/release/$fileName',
      ];
      for (final path in candidates) {
        if (!platform_io.fileExists(path)) continue;
        try {
          await VenireWindowMaterialRustLib.init(
            externalLibrary: ExternalLibrary.open(path),
          );
          return true;
        } catch (error) {
          debugPrint('Window material library load failed at $path: $error');
        }
      }
      _materialInit = null;
      return false;
    }();
  }

  /// 对当前窗口应用 FlClash 风格的系统材质。失败时安全返回 false。
  static Future<bool> applySidebarMaterial({
    required bool enabled,
    required Color tint,
    required Brightness brightness,
    wm.Window? window,
  }) async {
    if (!venireWindowMaterialSupported) return false;
    final target = window ?? _currentWindow();
    if (target == null || !await ensureMaterialInitialized()) return false;
    try {
      // The nativeapi Window identity matches FlClash's window_manager ID
      // convention: NSWindow number on macOS and HWND on Windows.
      final id = platform_io.operatingSystem == 'macos'
          ? target.nativeNumber
          : target.nativeObject.address;
      final supported = await material_api.supportedWindowMaterials(
        windowId: BigInt.from(id),
      );
      final preferred = platform_io.operatingSystem == 'macos'
          ? [
              material_api.WindowMaterial.glass,
              material_api.WindowMaterial.blur,
            ]
          : [
              material_api.WindowMaterial.mica,
              material_api.WindowMaterial.blur,
            ];
      final material = enabled
          ? preferred.where(supported.contains).firstOrNull ??
                material_api.WindowMaterial.none
          : material_api.WindowMaterial.none;
      await material_api.applyWindowMaterial(
        windowId: BigInt.from(id),
        effect: material,
        tintArgb: tint.toARGB32(),
        dark: brightness == Brightness.dark,
      );
      return enabled ? material != material_api.WindowMaterial.none : true;
    } catch (error) {
      debugPrint('Window material apply failed: $error');
      return false;
    }
  }

  /// 应用标题栏档位。非桌面平台直接返回，不抛异常。
  ///
  /// [window] 为 null 时按当前窗口处理；多窗口场景可显式传入。
  static Future<void> apply(
    VenireTitleBarStyle style, {
    wm.Window? window,
  }) async {
    if (!venireWindowChromeSupported) return;
    final target = window ?? _currentWindow();
    if (target == null) return;

    // 透明档与内嵌档都要收起原生栏：标题文字隐藏、标题栏不画底色、
    // 内容视图覆盖整个窗口。两档的区别只在 Flutter 侧要不要让出顶部高度。
    target.titleBarStyle = style.hidesNativeTitleBar
        ? wm.TitleBarStyle.hidden
        : wm.TitleBarStyle.normal;

    // 红绿灯在收起原生栏后仍然保留；显式写一次，避免被上一次的
    // 无边框设置残留影响。
    target.isWindowControlButtonsVisible = true;

    if (style.hidesNativeTitleBar) {
      // 不透明窗口会让 AppKit 在透明标题栏后面合成一层黑底。
      target.backgroundColor = const Color(0x00000000).toNative();
      target.hasShadow = true;
    }
  }

  /// 窗口当前是否已收起原生标题栏。
  ///
  /// nativeapi 只暴露「标题栏是否隐藏」，不区分透明档与内嵌档；
  /// 具体档位以调用方持久化的值为准，这里只用于启动时校正。
  static bool isNativeTitleBarHidden({wm.Window? window}) {
    if (!venireWindowChromeSupported) return false;
    final target = window ?? _currentWindow();
    if (target == null) return false;
    return target.titleBarStyle == wm.TitleBarStyle.hidden;
  }

  static wm.Window? _currentWindow() {
    try {
      return wm.WindowManager.instance.getCurrent();
    } catch (_) {
      // 窗口尚未创建，或运行在不支持窗口控制的宿主里。
      return null;
    }
  }
}

/// 系统材质仅由 macOS 与 Windows 原生实现支持。
bool get venireWindowMaterialSupported =>
    !kIsWeb &&
    (defaultTargetPlatform == TargetPlatform.macOS ||
        defaultTargetPlatform == TargetPlatform.windows);
