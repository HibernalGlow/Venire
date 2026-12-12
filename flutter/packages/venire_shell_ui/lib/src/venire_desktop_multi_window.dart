// ignore_for_file: invalid_use_of_internal_member
// ignore_for_file: implementation_imports

import 'dart:async';
import 'dart:ui' show AppExitType;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter/src/foundation/_features.dart' show isWindowingEnabled;
import 'package:flutter/src/widgets/_window.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_runtime/venire_runtime.dart';

import 'ui_module.dart';
import 'venire_host_shell.dart';
import 'venire_host_themes.dart';
import 'venire_window_service.dart';

/// 是否具备启用 Flutter 官方桌面多窗口（`flutter channel main` + `--enable-windowing`）的条件。
bool get isVenireDesktopWindowingAvailable {
  if (kIsWeb) return false;
  final isDesktop =
      defaultTargetPlatform == TargetPlatform.macOS ||
      defaultTargetPlatform == TargetPlatform.windows ||
      defaultTargetPlatform == TargetPlatform.linux;
  return isDesktop && isWindowingEnabled;
}

/// Venire 统一启动入口：
/// - 桌面端且已开启 `flutter config --enable-windowing` 时，走官方 `runWidget` + `WindowController`
///   多窗口宿主（Rossi 与 Ptilo 各自拥有独立原生窗口，单 Widget 树共享主题与状态）；
/// - Android 端通过路由 `/window/rossi`、`/window/ptilo` 自动绑定对应独立 `FlutterActivity`；
/// - 其余环境（未开启实验标志或 iOS/Web）平滑回退到单窗口 `runApp(VenireApp(...))`。
void runVenireApp({
  required String title,
  required List<VenireUiModule> modules,
  String? preferredEntryModuleId,
  VenirePalettePreset initialPreset = VenirePalettePreset.system,
  Color? customSeedColor,
  bool amoledBlack = false,
  VenireMotionTier initialMotionTier = VenireMotionTier.rich,
  VenireRefreshStyle initialRefreshStyle = VenireRefreshStyle.auto,
  ThemeMode initialThemeMode = ThemeMode.dark,
  ValueChanged<VenireMotionTier>? onMotionTierChanged,
  ValueChanged<VenireRefreshStyle>? onRefreshStyleChanged,
  bool openAllDesktopWindowsOnStart = false,
}) {
  WidgetsFlutterBinding.ensureInitialized();

  // Android 多任务 Activity 会经由 initialRoute (`/window/rossi` 或 `/window/ptilo`) 指定所属模块。
  final routeEntry = _moduleIdFromInitialRoute(
    WidgetsBinding.instance.platformDispatcher.defaultRouteName,
    modules,
  );
  final effectiveEntry = routeEntry ?? preferredEntryModuleId;

  if (isVenireDesktopWindowingAvailable) {
    runWidget(
      VenireDesktopMultiWindowApp(
        title: title,
        modules: modules,
        preferredEntryModuleId: effectiveEntry,
        initialPreset: initialPreset,
        customSeedColor: customSeedColor,
        amoledBlack: amoledBlack,
        initialMotionTier: initialMotionTier,
        initialRefreshStyle: initialRefreshStyle,
        initialThemeMode: initialThemeMode,
        onMotionTierChanged: onMotionTierChanged,
        onRefreshStyleChanged: onRefreshStyleChanged,
        openAllModulesOnStart: openAllDesktopWindowsOnStart,
      ),
    );
    return;
  }

  runApp(
    VenireApp(
      title: title,
      modules: modules,
      preferredEntryModuleId: effectiveEntry,
      initialPreset: initialPreset,
      customSeedColor: customSeedColor,
      amoledBlack: amoledBlack,
      initialMotionTier: initialMotionTier,
      initialRefreshStyle: initialRefreshStyle,
      initialThemeMode: initialThemeMode,
      onMotionTierChanged: onMotionTierChanged,
      onRefreshStyleChanged: onRefreshStyleChanged,
      androidTaskModuleId: routeEntry,
    ),
  );
}

String? _moduleIdFromInitialRoute(
  String routeName,
  List<VenireUiModule> modules,
) {
  const prefix = '/window/';
  if (!routeName.startsWith(prefix)) return null;
  final candidate = routeName.substring(prefix.length).trim();
  for (final module in modules) {
    if (module.descriptor.id == candidate) return candidate;
  }
  return null;
}

/// 每个桌面原生窗口的生命周期代理：
/// 使用 `Timer.run` 规避 macOS 非激活窗口下 `onWindowCloseRequested` 微任务延迟问题（flutter#195963）。
class _VenireWindowDelegate with WindowControllerDelegate {
  _VenireWindowDelegate({
    required this.moduleId,
    required this.onCloseRequested,
    required this.onDestroyed,
  });

  final String moduleId;
  final void Function(String moduleId, WindowController controller)
  onCloseRequested;
  final void Function(String moduleId) onDestroyed;

  @override
  void onWindowCloseRequested(WindowController controller) {
    Timer.run(() => onCloseRequested(moduleId, controller));
  }

  @override
  void onWindowDestroyed() {
    super.onWindowDestroyed();
    Timer.run(() => onDestroyed(moduleId));
  }
}

/// 包装 `VenireModuleRegistry`：当跨模块能力路由命中另一个模块时，自动打开/激活该模块的独立桌面窗口。
final class _MultiWindowCapabilityDispatcher implements CapabilityDispatcher {
  _MultiWindowCapabilityDispatcher({
    required this.registry,
    required this.onModuleActivated,
  });

  final VenireModuleRegistry registry;
  final Future<void> Function(String moduleId) onModuleActivated;

  @override
  Future<CapabilityResult> dispatch(CapabilityRequest request) async {
    final result = await registry.dispatch(request);
    final handledBy = result.handledByModuleId;
    if (request is! DownloadMediaRequest &&
        result.success &&
        handledBy != null) {
      await onModuleActivated(handledBy);
    }
    return result;
  }
}

/// 桌面端官方多窗口宿主：
/// - 单 Engine、单 Widget 树、单 `VenireModuleRegistry`，所有窗口共享主题、色板与原生桥接；
/// - 每个模块（Rossi / Ptilo）拥有独立的 `WindowController` 与 `Window`；
/// - 关闭副窗口仅释放该窗口；关闭最后一个窗口时优雅退出应用。
class VenireDesktopMultiWindowApp extends StatefulWidget {
  const VenireDesktopMultiWindowApp({
    super.key,
    required this.title,
    required this.modules,
    this.preferredEntryModuleId,
    this.initialPreset = VenirePalettePreset.system,
    this.customSeedColor,
    this.amoledBlack = false,
    this.initialMotionTier = VenireMotionTier.rich,
    this.initialRefreshStyle = VenireRefreshStyle.auto,
    this.initialThemeMode = ThemeMode.dark,
    this.onMotionTierChanged,
    this.onRefreshStyleChanged,
    this.openAllModulesOnStart = false,
  });

  final String title;
  final List<VenireUiModule> modules;
  final String? preferredEntryModuleId;
  final VenirePalettePreset initialPreset;
  final Color? customSeedColor;
  final bool amoledBlack;
  final VenireMotionTier initialMotionTier;
  final VenireRefreshStyle initialRefreshStyle;
  final ThemeMode initialThemeMode;
  final ValueChanged<VenireMotionTier>? onMotionTierChanged;
  final ValueChanged<VenireRefreshStyle>? onRefreshStyleChanged;
  final bool openAllModulesOnStart;

  @override
  State<VenireDesktopMultiWindowApp> createState() =>
      _VenireDesktopMultiWindowAppState();
}

class _VenireDesktopMultiWindowAppState
    extends State<VenireDesktopMultiWindowApp> {
  late final VenireModuleRegistry _registry;
  late final _MultiWindowCapabilityDispatcher _dispatcher;
  late final VenireWindowService _windowService;
  final Map<String, WindowController> _windowControllers = {};
  final Map<String, VenireShellController> _shellControllers = {};

  late VenirePalettePreset _preset;
  late ThemeMode _themeMode;
  late VenireMotionTier _motionTier;
  late VenireRefreshStyle _refreshStyle;
  late String _focusedModuleId;

  @override
  void initState() {
    super.initState();
    _preset = widget.initialPreset;
    _themeMode = widget.initialThemeMode;
    _motionTier = widget.initialMotionTier;
    _refreshStyle = widget.initialRefreshStyle;
    _registry = VenireModuleRegistry(
      widget.modules,
      preferredEntryModuleId: widget.preferredEntryModuleId,
    );
    _focusedModuleId = _registry.activeModuleId;
    _dispatcher = _MultiWindowCapabilityDispatcher(
      registry: _registry,
      onModuleActivated: openOrFocusModuleWindow,
    );
    _windowService = VenireWindowService(
      mode: VenireWindowMode.desktopMultiWindow,
      onOpenModuleWindow: openOrFocusModuleWindow,
      onCloseModuleWindow: closeModuleWindow,
    );

    if (widget.openAllModulesOnStart) {
      for (final module in widget.modules) {
        _ensureWindowCreated(module);
        unawaited(_activateModule(module.descriptor.id));
      }
    } else {
      final entryModule = _findModule(_registry.activeModuleId);
      if (entryModule != null) {
        _ensureWindowCreated(entryModule);
        unawaited(_activateModule(entryModule.descriptor.id));
      }
    }
  }

  VenireUiModule? _findModule(String moduleId) {
    for (final module in widget.modules) {
      if (module.descriptor.id == moduleId) return module;
    }
    return null;
  }

  Size _defaultWindowSize(String moduleId) {
    return switch (moduleId) {
      'rossi' => const Size(1280, 860),
      'ptilo' => const Size(1360, 880),
      _ => const Size(1200, 820),
    };
  }

  WindowController _ensureWindowCreated(VenireUiModule module) {
    final id = module.descriptor.id;
    final existing = _windowControllers[id];
    if (existing != null) return existing;

    final controller = WindowController(
      title: '${module.descriptor.displayName} · ${widget.title}',
      size: _defaultWindowSize(id),
      delegate: _VenireWindowDelegate(
        moduleId: id,
        onCloseRequested: _handleWindowCloseRequested,
        onDestroyed: _handleWindowDestroyed,
      ),
    );
    _windowControllers[id] = controller;
    _shellControllers[id] = _createShellControllerFor(id);
    _windowService.updateOpenModules(_windowControllers.keys.toSet());
    return controller;
  }

  VenireShellController _createShellControllerFor(String windowModuleId) {
    return VenireShellController(
      modules: widget.modules,
      activeModuleId: windowModuleId,
      statusOf: _registry.statusOf,
      switchToModule: openOrFocusModuleWindow,
      themeMode: _themeMode,
      preset: _preset,
      motionTier: _motionTier,
      refreshStyle: _refreshStyle,
      setThemeMode: _setThemeMode,
      setPreset: _setPreset,
      setMotionTier: _setMotionTier,
      setRefreshStyle: _setRefreshStyle,
      windowService: _windowService,
      ensureModuleInitialized: _ensureModuleInitialized,
      dispatcher: _registry,
    );
  }

  Future<void> _ensureModuleInitialized(String moduleId) async {
    await _registry.ensureInitialized(moduleId);
    if (!mounted) return;
    _syncAllShellControllers(forceNotify: true);
    setState(() {});
  }

  Future<void> _activateModule(String moduleId) async {
    await _registry.activate(moduleId);
    if (!mounted) return;
    _syncAllShellControllers();
    setState(() {});
  }

  Future<void> openOrFocusModuleWindow(String moduleId) async {
    final module = _findModule(moduleId);
    if (module == null) return;

    final controller = _ensureWindowCreated(module);
    _focusedModuleId = moduleId;
    controller.activate();
    if (mounted) {
      setState(() {});
    }
    await _activateModule(moduleId);
  }

  Future<void> closeModuleWindow(String moduleId) async {
    final controller = _windowControllers[moduleId];
    if (controller == null) return;
    _handleWindowCloseRequested(moduleId, controller);
  }

  void _handleWindowCloseRequested(
    String moduleId,
    WindowController controller,
  ) {
    controller.destroy();
  }

  void _handleWindowDestroyed(String moduleId) {
    final removedController = _windowControllers.remove(moduleId);
    removedController?.dispose();
    final removedShell = _shellControllers.remove(moduleId);
    removedShell?.dispose();

    _windowService.updateOpenModules(_windowControllers.keys.toSet());
    if (_windowControllers.isEmpty) {
      unawaited(ServicesBinding.instance.exitApplication(AppExitType.required));
      return;
    }

    if (_focusedModuleId == moduleId) {
      _focusedModuleId = _windowControllers.keys.first;
    }
    if (mounted) {
      _syncAllShellControllers();
      setState(() {});
    }
  }

  void _setThemeMode(ThemeMode mode) {
    if (_themeMode == mode) return;
    setState(() {
      _themeMode = mode;
      _syncAllShellControllers();
    });
  }

  void _setPreset(VenirePalettePreset preset) {
    if (_preset == preset) return;
    setState(() {
      _preset = preset;
      _syncAllShellControllers();
    });
  }

  void _setMotionTier(VenireMotionTier tier) {
    if (_motionTier == tier) return;
    setState(() {
      _motionTier = tier;
      _syncAllShellControllers();
    });
    widget.onMotionTierChanged?.call(tier);
  }

  void _setRefreshStyle(VenireRefreshStyle style) {
    if (_refreshStyle == style) return;
    setState(() {
      _refreshStyle = style;
      _syncAllShellControllers();
    });
    widget.onRefreshStyleChanged?.call(style);
  }

  void _syncAllShellControllers({bool forceNotify = false}) {
    for (final entry in _shellControllers.entries) {
      entry.value.syncState(
        modules: widget.modules,
        activeModuleId: entry.key,
        statusOf: _registry.statusOf,
        switchToModule: openOrFocusModuleWindow,
        themeMode: _themeMode,
        preset: _preset,
        motionTier: _motionTier,
        refreshStyle: _refreshStyle,
        setThemeMode: _setThemeMode,
        setPreset: _setPreset,
        setMotionTier: _setMotionTier,
        setRefreshStyle: _setRefreshStyle,
        ensureModuleInitialized: _ensureModuleInitialized,
        dispatcher: _registry,
        forceNotify: forceNotify,
      );
    }
  }

  @override
  void dispose() {
    for (final controller in _windowControllers.values) {
      controller.dispose();
    }
    _windowControllers.clear();
    for (final shell in _shellControllers.values) {
      shell.dispose();
    }
    _shellControllers.clear();
    _windowService.dispose();
    unawaited(_registry.disposeAll());
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return VenireSystemColorsBuilder(
      builder: (systemColors) {
        final themes = VenireHostThemes.resolve(
          preset: _preset,
          systemColors: systemColors,
          customSeedColor: widget.customSeedColor,
          amoledBlack: widget.amoledBlack,
        );
        return VenireColorScope(
          colors: themes.colors,
          themeMode: _themeMode,
          child: ViewCollection(
            views: [
              for (final entry in _windowControllers.entries)
                _buildModuleWindow(
                  moduleId: entry.key,
                  controller: entry.value,
                  themes: themes,
                ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildModuleWindow({
    required String moduleId,
    required WindowController controller,
    required VenireHostThemes themes,
  }) {
    final module = _findModule(moduleId)!;
    final shellController = _shellControllers[moduleId]!;

    return Window(
      key: ValueKey('venire_desktop_window_$moduleId'),
      controller: controller,
      child: VenireShellScope(
        controller: shellController,
        child: MaterialApp(
          title: '${module.descriptor.displayName} · ${widget.title}',
          debugShowCheckedModeBanner: false,
          themeMode: _themeMode,
          theme: themes.light,
          darkTheme: themes.dark,
          themeAnimationDuration:
              (_motionTier.isOff || _motionTier.enableThemeCrossFade)
              ? Duration.zero
              : VenireMotion.fastEffects,
          localizationsDelegates: const [
            VenirePrismUiLocalizationsDelegate(),
            ...GlobalMaterialLocalizations.delegates,
            ...kVenireMaterialUiLocalizationsDelegates,
          ],
          builder: (_, child) => VenireMotionScope(
            tier: _motionTier,
            child: VenireRefreshStyleScope(
              style: _refreshStyle,
              child: VenireExpressiveThemeBridge(
                child: VenireThemeCrossFade(
                  child: child ?? const SizedBox.shrink(),
                ),
              ),
            ),
          ),
          home: VenireWindowPane(
            title: widget.title,
            module: module,
            registry: _registry,
            dispatcher: _dispatcher,
            shellController: shellController,
            onRetry: () => _activateModule(moduleId),
            enablePlatformMenuBar:
                !kIsWeb &&
                defaultTargetPlatform == TargetPlatform.macOS &&
                moduleId == _focusedModuleId,
          ),
        ),
      ),
    );
  }
}
