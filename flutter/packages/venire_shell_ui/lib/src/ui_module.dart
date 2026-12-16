import 'package:flutter/material.dart';
import 'package:venire_contracts/venire_contracts.dart';

import 'venire_window_target.dart';

/// 带 Flutter UI 渲染能力的隔离模块契约。
/// 各子模块在 buildWorkspace 内部自行挂载各自的 BLoC / Riverpod / 嵌套路由，
/// 彻底避免全局状态树互相污染。
abstract interface class VenireUiModule implements VenireModule {
  IconData get icon;

  /// 构建该模块的主工作区子树（由外壳 IndexedStack 保活，切走不重载）。
  Widget buildWorkspace(BuildContext context, CapabilityDispatcher dispatcher);
}

/// Optional contract for modules that can host multiple isolated workspace
/// instances in separate windows.
///
/// Implementations continue to provide [VenireUiModule.buildWorkspace] for
/// existing single-window hosts. Hosts call [buildWindowWorkspace] only when a
/// [VenireWindowTarget] contains an instance ID.
abstract interface class VenireWindowedUiModule implements VenireUiModule {
  Widget buildWindowWorkspace(
    BuildContext context,
    CapabilityDispatcher dispatcher,
    VenireWindowTarget target,
  );
}

/// 可选契约：声明模块可作为宿主模块内的嵌入式面板运行（例如在 Rossi 泳道中挂载 Ptilo）。
abstract interface class VenireEmbeddedPanelModule implements VenireUiModule {
  /// 构建作为嵌入式面板运行时的工作区子树。
  Widget buildEmbeddedPanel(
    BuildContext context,
    CapabilityDispatcher dispatcher,
  );
}

/// 可选契约：向其他模块直接提供可原地内嵌的图片/漫画阅读器组件及设置面板（由 Rossi 实现）。
/// 调用方（如 Ptilo）直接渲染返回的 Widget，无需跨模块跳转或 import `module_rossi`。
abstract interface class VenireEmbeddedImageReaderProvider
    implements VenireUiModule {
  /// 缓存调用方传入的配色方案（支持单色板或亮/暗双色板），后续打开阅读器自动复用，
  /// 调用方无需每次打开都重复传参。
  void cacheImageReaderPalette({
    ColorScheme? colorScheme,
    ColorScheme? lightScheme,
    ColorScheme? darkScheme,
    ThemeMode? themeMode,
  });

  Widget? buildImageReader(
    BuildContext context,
    OpenMediaRequest request, {
    ColorScheme? colorScheme,
  });

  /// Provides the settings panel for the calling module's reader, when scoped.
  Widget? buildImageReaderSettings(
    BuildContext context, {
    String? consumerModuleId,
  });
}

/// 可选契约：向其他模块直接提供可原地内嵌的小说阅读器组件及排版设置面板（由 Fushi 实现）。
/// 调用方（如 Ptilo）直接渲染返回的 Widget，无需跨模块跳转或 import `module_fushi`。
abstract interface class VenireEmbeddedNovelReaderProvider
    implements VenireUiModule {
  Widget? buildNovelReader(BuildContext context, OpenNovelRequest request);

  /// 提供原地内嵌的小说阅读器排版与阅读偏好设置面板（直接读写 Fushi 配置源）。
  Widget? buildNovelReaderSettings(BuildContext context);
}

/// 跨模块共享的 WebDAV 账户凭据快照（经由外壳安全复用账户，绝不直接跨 import 模块源码）。
/// 调用方（如 Ptilo）复用该账户时必须保留自身独立的远端同步路径（如 `/Ptilo/ptilo-sync.json`），
/// 避免覆盖提供方（如 Rossi）自身的远端同步目录。
final class VenireSharedWebDavCredentials {
  const VenireSharedWebDavCredentials({
    required this.sourceModuleId,
    required this.sourceDisplayName,
    required this.host,
    required this.username,
    required this.password,
  });

  final String sourceModuleId;
  final String sourceDisplayName;
  final String host;
  final String username;
  final String password;

  bool get isConfigured => host.trim().isNotEmpty;
}

/// 可选契约：向其他模块暴露已配置的 WebDAV 同步账户（由 Rossi 实现）。
/// 允许 Ptilo 在「同步配置」中一键复用 Rossi 的 WebDAV 服务器与凭据，同时保持各自远端路径隔离。
abstract interface class VenireWebDavAccountProvider implements VenireUiModule {
  VenireSharedWebDavCredentials? readSharedWebDavAccount();
}
