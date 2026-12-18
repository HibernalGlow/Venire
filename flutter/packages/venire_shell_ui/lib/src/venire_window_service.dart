import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

import 'venire_window_target.dart';

/// Venire 窗口运行形态。
enum VenireWindowMode {
  /// 单窗口模式（iPhone / Web / 未开启 windowing 标志的桌面回退）。
  singleWindow,

  /// 桌面端官方多窗口模式（Flutter main + `--enable-windowing` + `WindowController`）。
  desktopMultiWindow,

  /// Android 独立多任务栈模式（双 `FlutterActivity` + `FlutterEngineGroup` + 独立小窗）。
  androidMultiTask,
}

/// 跨平台窗口与快捷方式协调服务：
/// - 桌面端由 `VenireDesktopMultiWindowApp` 驱动官方 `WindowController`；
/// - Android 端通过 `dev.venire/window_router` MethodChannel 拉起/唤回独立 Task Activity 与桌面快捷方式；
/// - 单窗口环境自动回退到同窗口切换。
class VenireWindowService extends ChangeNotifier {
  VenireWindowService({
    required this.mode,
    required Future<void> Function(String moduleId) onOpenModuleWindow,
    Future<void> Function(String moduleId)? onCloseModuleWindow,
    Future<void> Function(VenireWindowTarget target)? onOpenWindow,
    Future<void> Function(VenireWindowTarget target)? onCloseWindow,
    Future<bool> Function(String moduleId)? onPinShortcut,
    Set<String> initialOpenModuleIds = const {},
  }) : _onOpenModuleWindow = onOpenModuleWindow,
       _onCloseModuleWindow = onCloseModuleWindow,
       _onOpenWindow = onOpenWindow,
       _onCloseWindow = onCloseWindow,
       _onPinShortcut = onPinShortcut,
       _openTargets = {
         for (final id in initialOpenModuleIds)
           VenireWindowTarget(moduleId: id),
       },
       _openModuleIds = {...initialOpenModuleIds};

  /// Android 独立多任务栈与快捷方式原生通道名。
  static const String androidChannelName = 'dev.venire/window_router';

  static const MethodChannel _androidChannel = MethodChannel(
    androidChannelName,
  );

  /// 构造 Android 端多任务窗口服务。
  factory VenireWindowService.android({
    required String currentModuleId,
    Future<void> Function(String moduleId)? fallbackSwitch,
  }) {
    return VenireWindowService(
      mode: VenireWindowMode.androidMultiTask,
      initialOpenModuleIds: {currentModuleId},
      onOpenModuleWindow: (moduleId) async {
        try {
          final handled = await _androidChannel.invokeMethod<bool>(
            'openModuleTask',
            {'moduleId': moduleId},
          );
          if (handled == true) return;
        } on PlatformException {
          // 单元测试或未注册原生通道时降级回单窗口切换。
        } on MissingPluginException {
          // 单元测试或非 Android 宿主降级。
        }
        await fallbackSwitch?.call(moduleId);
      },
      onCloseModuleWindow: (moduleId) async {
        try {
          await _androidChannel.invokeMethod<void>('closeModuleTask', {
            'moduleId': moduleId,
          });
        } on PlatformException {
          // 忽略通道不可用。
        } on MissingPluginException {
          // 忽略通道不可用。
        }
      },
      onPinShortcut: (moduleId) async {
        try {
          final pinned = await _androidChannel.invokeMethod<bool>(
            'requestPinShortcut',
            {'moduleId': moduleId},
          );
          return pinned ?? false;
        } on PlatformException {
          return false;
        } on MissingPluginException {
          return false;
        }
      },
    );
  }

  /// 向 Android 原生同步全局外观（主题模式与色板），使另一个独立 Task 窗口实时同步。
  static Future<void> broadcastAndroidAppearance({
    required String themeMode,
    required String presetName,
  }) async {
    if (kIsWeb || defaultTargetPlatform != TargetPlatform.android) return;
    try {
      await _androidChannel.invokeMethod<void>('syncAppearance', {
        'themeMode': themeMode,
        'preset': presetName,
      });
    } on PlatformException {
      // 忽略未接入通道。
    } on MissingPluginException {
      // 忽略未接入通道。
    }
  }

  /// 向 Android 原生跨窗口移交媒体打开请求（例如 Ptilo 独立窗口移交 Rossi 独立窗口）。
  static Future<bool> dispatchAndroidHandoff({
    required String targetModuleId,
    required String uri,
    String? title,
    int initialPage = 0,
  }) async {
    if (kIsWeb || defaultTargetPlatform != TargetPlatform.android) return false;
    try {
      final ok = await _androidChannel.invokeMethod<bool>('dispatchHandoff', {
        'targetModuleId': targetModuleId,
        'uri': uri,
        'title': title,
        'initialPage': initialPage,
      });
      return ok ?? false;
    } on PlatformException {
      return false;
    } on MissingPluginException {
      return false;
    }
  }

  /// 注册 Android 原生下发到当前 FlutterEngine 的外观同步与移交监听。
  static void setAndroidInboundHandler({
    void Function(String themeMode, String presetName)? onAppearanceChanged,
    void Function(String targetModuleId, String uri, String? title, int page)?
    onHandoffReceived,
  }) {
    if (kIsWeb || defaultTargetPlatform != TargetPlatform.android) return;
    _androidChannel.setMethodCallHandler((call) async {
      final args =
          (call.arguments as Map?)?.cast<Object?, Object?>() ?? const {};
      switch (call.method) {
        case 'onAppearanceChanged':
          final mode = args['themeMode'] as String?;
          final preset = args['preset'] as String?;
          if (mode != null && preset != null) {
            onAppearanceChanged?.call(mode, preset);
          }
          return null;
        case 'onHandoffReceived':
          final target = args['targetModuleId'] as String?;
          final uri = args['uri'] as String?;
          final title = args['title'] as String?;
          final page = (args['initialPage'] as num?)?.toInt() ?? 0;
          if (target != null && uri != null) {
            onHandoffReceived?.call(target, uri, title, page);
          }
          return null;
        default:
          return null;
      }
    });
  }

  final VenireWindowMode mode;
  final Future<void> Function(String moduleId) _onOpenModuleWindow;
  final Future<void> Function(String moduleId)? _onCloseModuleWindow;
  final Future<void> Function(VenireWindowTarget target)? _onOpenWindow;
  final Future<void> Function(VenireWindowTarget target)? _onCloseWindow;
  final Future<bool> Function(String moduleId)? _onPinShortcut;
  Set<VenireWindowTarget> _openTargets;
  Set<String> _openModuleIds;

  bool get supportsIndependentWindows => mode != VenireWindowMode.singleWindow;

  /// Whether the host can represent more than one workspace window per module.
  bool get supportsWindowInstances =>
      mode == VenireWindowMode.desktopMultiWindow;

  bool get supportsPinnedShortcuts => mode == VenireWindowMode.androidMultiTask;

  Set<String> get openModuleIds => Set.unmodifiable(_openModuleIds);

  Set<VenireWindowTarget> get openWindowTargets =>
      Set.unmodifiable(_openTargets);

  /// A site window does not stand in for the module's main window.
  bool isWindowOpen(String moduleId) =>
      isWindowTargetOpen(VenireWindowTarget(moduleId: moduleId));

  bool isWindowTargetOpen(VenireWindowTarget target) =>
      _openTargets.contains(target);

  Future<void> openModuleWindow(String moduleId) =>
      _onOpenModuleWindow(moduleId);

  /// Opens or focuses one module/workspace target.
  ///
  /// Hosts that do not support window instances fall back to their existing
  /// module-level route. Callers should check [supportsWindowInstances] before
  /// offering per-instance window actions.
  Future<void> openWindow(VenireWindowTarget target) async {
    final openTarget = _onOpenWindow;
    if (openTarget != null) {
      await openTarget(target);
      return;
    }
    await _onOpenModuleWindow(target.moduleId);
  }

  Future<void> closeModuleWindow(String moduleId) async {
    await _onCloseModuleWindow?.call(moduleId);
  }

  Future<void> closeWindow(VenireWindowTarget target) async {
    final closeTarget = _onCloseWindow;
    if (closeTarget != null) {
      await closeTarget(target);
      return;
    }
    await _onCloseModuleWindow?.call(target.moduleId);
  }

  Future<bool> pinModuleShortcut(String moduleId) async {
    final handler = _onPinShortcut;
    if (handler == null) return false;
    return handler(moduleId);
  }

  void updateOpenModules(Set<String> ids) {
    final targets = {for (final id in ids) VenireWindowTarget(moduleId: id)};
    if (setEquals(_openModuleIds, ids) && setEquals(_openTargets, targets)) {
      return;
    }
    _openTargets = targets;
    _openModuleIds = {...ids};
    notifyListeners();
  }

  void updateOpenWindows(Set<VenireWindowTarget> targets) {
    final moduleIds = targets.map((target) => target.moduleId).toSet();
    if (setEquals(_openTargets, targets) &&
        setEquals(_openModuleIds, moduleIds)) {
      return;
    }
    _openTargets = {...targets};
    _openModuleIds = moduleIds;
    notifyListeners();
  }
}
