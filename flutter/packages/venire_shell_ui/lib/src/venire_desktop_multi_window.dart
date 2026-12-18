// ignore_for_file: invalid_use_of_internal_member
// ignore_for_file: implementation_imports

import 'dart:async';
import 'dart:ui' show AppExitType, ViewFocusEvent, ViewFocusState;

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
import 'venire_desktop_menu.dart';
import 'venire_host_shell.dart';
import 'venire_host_themes.dart';
import 'venire_window_service.dart';
import 'venire_window_target.dart';
import 'venire_window_target_registry.dart';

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
  List<VenireUiModule> embeddedModules = const [],
  String? preferredEntryModuleId,
  VenirePalettePreset initialPreset = VenirePalettePreset.system,
  String initialThemePackId = ExpressiveThemePack.packId,
  Color? customSeedColor,
  bool amoledBlack = false,
  bool initialUseDynamicColor = true,
  VenireMotionTier initialMotionTier = VenireMotionTier.rich,
  VenireRefreshStyle initialRefreshStyle = VenireRefreshStyle.auto,
  ThemeMode initialThemeMode = ThemeMode.dark,
  ValueChanged<VenirePalettePreset>? onPresetChanged,
  ValueChanged<String>? onThemePackIdChanged,
  ValueChanged<ThemeMode>? onThemeModeChanged,
  ValueChanged<bool>? onAmoledBlackChanged,
  ValueChanged<bool>? onUseDynamicColorChanged,
  ValueChanged<VenireMotionTier>? onMotionTierChanged,
  ValueChanged<VenireRefreshStyle>? onRefreshStyleChanged,
  Locale? locale,
  List<Locale>? supportedLocales,
  Iterable<LocalizationsDelegate<dynamic>>? localizationsDelegates,
  GlobalKey<NavigatorState>? navigatorKey,
  Widget Function(Widget child)? primaryWindowWrapper,
  Widget Function(String moduleId, Widget child)? moduleWindowWrapper,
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
        embeddedModules: embeddedModules,
        preferredEntryModuleId: effectiveEntry,
        initialPreset: initialPreset,
        initialThemePackId: initialThemePackId,
        customSeedColor: customSeedColor,
        amoledBlack: amoledBlack,
        initialUseDynamicColor: initialUseDynamicColor,
        initialMotionTier: initialMotionTier,
        initialRefreshStyle: initialRefreshStyle,
        initialThemeMode: initialThemeMode,
        onPresetChanged: onPresetChanged,
        onThemePackIdChanged: onThemePackIdChanged,
        onThemeModeChanged: onThemeModeChanged,
        onAmoledBlackChanged: onAmoledBlackChanged,
        onUseDynamicColorChanged: onUseDynamicColorChanged,
        onMotionTierChanged: onMotionTierChanged,
        onRefreshStyleChanged: onRefreshStyleChanged,
        locale: locale,
        supportedLocales: supportedLocales,
        localizationsDelegates: localizationsDelegates,
        navigatorKey: navigatorKey,
        primaryWindowWrapper: primaryWindowWrapper,
        moduleWindowWrapper: moduleWindowWrapper,
        openAllModulesOnStart: openAllDesktopWindowsOnStart,
      ),
    );
    return;
  }

  runApp(
    VenireApp(
      title: title,
      modules: modules,
      embeddedModules: embeddedModules,
      preferredEntryModuleId: effectiveEntry,
      initialPreset: initialPreset,
      initialThemePackId: initialThemePackId,
      customSeedColor: customSeedColor,
      amoledBlack: amoledBlack,
      initialUseDynamicColor: initialUseDynamicColor,
      initialMotionTier: initialMotionTier,
      initialRefreshStyle: initialRefreshStyle,
      initialThemeMode: initialThemeMode,
      onPresetChanged: onPresetChanged,
      onThemePackIdChanged: onThemePackIdChanged,
      onThemeModeChanged: onThemeModeChanged,
      onAmoledBlackChanged: onAmoledBlackChanged,
      onUseDynamicColorChanged: onUseDynamicColorChanged,
      onMotionTierChanged: onMotionTierChanged,
      onRefreshStyleChanged: onRefreshStyleChanged,
      locale: locale,
      supportedLocales: supportedLocales,
      localizationsDelegates: localizationsDelegates,
      navigatorKey: navigatorKey,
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
    required this.target,
    required this.onCloseRequested,
    required this.onDestroyed,
  });

  final VenireWindowTarget target;
  final void Function(VenireWindowTarget target, WindowController controller)
  onCloseRequested;
  final void Function(VenireWindowTarget target, WindowController controller)
  onDestroyed;

  @override
  void onWindowCloseRequested(WindowController controller) {
    Timer.run(() => onCloseRequested(target, controller));
  }

  @override
  void onWindowDestroyed() {
    super.onWindowDestroyed();
    // WindowController is supplied by the host in the callback captured when
    // the delegate is created, so a late destroy event cannot remove a newer
    // window opened for the same target.
    Timer.run(() => onDestroyed(target, controller));
  }

  late final WindowController controller;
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
    this.embeddedModules = const [],
    this.preferredEntryModuleId,
    this.initialPreset = VenirePalettePreset.system,
    this.initialThemePackId = ExpressiveThemePack.packId,
    this.customSeedColor,
    this.amoledBlack = false,
    this.initialUseDynamicColor = true,
    this.initialMotionTier = VenireMotionTier.rich,
    this.initialRefreshStyle = VenireRefreshStyle.auto,
    this.initialThemeMode = ThemeMode.dark,
    this.onPresetChanged,
    this.onThemePackIdChanged,
    this.onThemeModeChanged,
    this.onAmoledBlackChanged,
    this.onUseDynamicColorChanged,
    this.onMotionTierChanged,
    this.onRefreshStyleChanged,
    this.locale,
    this.supportedLocales,
    this.localizationsDelegates,
    this.navigatorKey,
    this.primaryWindowWrapper,
    this.moduleWindowWrapper,
    this.openAllModulesOnStart = false,
    this.windowMenuBuilder,
    this.windowMenuChanges,
  });

  final String title;
  final List<VenireUiModule> modules;
  final List<VenireUiModule> embeddedModules;
  final String? preferredEntryModuleId;
  final VenirePalettePreset initialPreset;
  final String initialThemePackId;
  final Color? customSeedColor;
  final bool amoledBlack;
  final bool initialUseDynamicColor;
  final VenireMotionTier initialMotionTier;
  final VenireRefreshStyle initialRefreshStyle;
  final ThemeMode initialThemeMode;
  final ValueChanged<VenirePalettePreset>? onPresetChanged;
  final ValueChanged<String>? onThemePackIdChanged;
  final ValueChanged<ThemeMode>? onThemeModeChanged;
  final ValueChanged<bool>? onAmoledBlackChanged;
  final ValueChanged<bool>? onUseDynamicColorChanged;
  final ValueChanged<VenireMotionTier>? onMotionTierChanged;
  final ValueChanged<VenireRefreshStyle>? onRefreshStyleChanged;
  final Locale? locale;
  final List<Locale>? supportedLocales;
  final Iterable<LocalizationsDelegate<dynamic>>? localizationsDelegates;
  final GlobalKey<NavigatorState>? navigatorKey;
  final Widget Function(Widget child)? primaryWindowWrapper;
  final Widget Function(String moduleId, Widget child)? moduleWindowWrapper;
  final bool openAllModulesOnStart;
  final Listenable? windowMenuChanges;
  final List<PlatformMenuItem> Function(BuildContext)? windowMenuBuilder;

  @override
  State<VenireDesktopMultiWindowApp> createState() =>
      _VenireDesktopMultiWindowAppState();
}

class _VenireDesktopMultiWindowAppState
    extends State<VenireDesktopMultiWindowApp>
    with WidgetsBindingObserver {
  late final VenireModuleRegistry _registry;
  late final _MultiWindowCapabilityDispatcher _dispatcher;
  late final VenireWindowService _windowService;
  final VenireWindowTargetRegistry<WindowController> _windowControllers =
      VenireWindowTargetRegistry<WindowController>();
  final Map<VenireWindowTarget, VenireShellController> _shellControllers = {};

  late VenirePalettePreset _preset;
  late String _themePackId;
  late ThemeMode _themeMode;
  late bool _amoledBlack;
  late bool _useDynamicColor;
  late VenireMotionTier _motionTier;
  late VenireRefreshStyle _refreshStyle;
  late VenireWindowTarget _primaryTarget;
  late VenireWindowTarget _focusedTarget;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _preset = widget.initialPreset;
    _themePackId = widget.initialThemePackId;
    _themeMode = widget.initialThemeMode;
    _amoledBlack = widget.amoledBlack;
    _useDynamicColor = widget.initialUseDynamicColor;
    _motionTier = widget.initialMotionTier;
    _refreshStyle = widget.initialRefreshStyle;
    final preferredEntry = widget.preferredEntryModuleId;
    _registry = VenireModuleRegistry(
      [...widget.modules, ...widget.embeddedModules],
      preferredEntryModuleId:
          widget.modules.any((module) => module.descriptor.id == preferredEntry)
          ? preferredEntry
          : widget.modules.first.descriptor.id,
    );
    _primaryTarget = VenireWindowTarget(moduleId: _registry.activeModuleId);
    _focusedTarget = _primaryTarget;
    _dispatcher = _MultiWindowCapabilityDispatcher(
      registry: _registry,
      onModuleActivated: openOrFocusModuleWindow,
    );
    _windowService = VenireWindowService(
      mode: VenireWindowMode.desktopMultiWindow,
      onOpenModuleWindow: openOrFocusModuleWindow,
      onCloseModuleWindow: closeModuleWindow,
      onOpenWindow: openOrFocusWindow,
      onCloseWindow: closeWindow,
    );

    if (widget.openAllModulesOnStart) {
      // Create the preferred window last so it receives native key focus.
      for (final module in widget.modules) {
        if (module.descriptor.id == _primaryTarget.moduleId) continue;
        _ensureWindowCreated(
          module,
          VenireWindowTarget(moduleId: module.descriptor.id),
        );
        unawaited(_ensureModuleInitialized(module.descriptor.id));
      }
    }
    final entryModule = _findModule(_primaryTarget.moduleId);
    if (entryModule != null) {
      _ensureWindowCreated(
        entryModule,
        VenireWindowTarget(moduleId: entryModule.descriptor.id),
      );
      unawaited(_activateModule(entryModule.descriptor.id));
    }
    if (_windowControllers[_primaryTarget] != null) {
      _windowControllers.focus(_primaryTarget);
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

  WindowController _ensureWindowCreated(
    VenireUiModule module,
    VenireWindowTarget requestedTarget,
  ) {
    final target =
        requestedTarget.instanceId != null && module is! VenireWindowedUiModule
        ? VenireWindowTarget(moduleId: module.descriptor.id)
        : requestedTarget;
    final controller = _windowControllers.getOrCreate(target, () {
      final delegate = _VenireWindowDelegate(
        target: target,
        onCloseRequested: _handleWindowCloseRequested,
        onDestroyed: _handleWindowDestroyed,
      );
      final created = WindowController(
        title: target.instanceId == null
            ? '${module.descriptor.displayName} · ${widget.title}'
            : '${module.descriptor.displayName} · ${target.instanceId} · ${widget.title}',
        size: _defaultWindowSize(module.descriptor.id),
        delegate: delegate,
      );
      delegate.controller = created;
      _shellControllers[target] = _createShellControllerFor(target);
      return created;
    });
    _windowService.updateOpenWindows(_windowControllers.targets.toSet());
    return controller;
  }

  VenireShellController _createShellControllerFor(
    VenireWindowTarget windowTarget,
  ) {
    return VenireShellController(
      modules: widget.modules,
      embeddedModules: widget.embeddedModules,
      activeModuleId: windowTarget.moduleId,
      statusOf: _registry.statusOf,
      switchToModule: openOrFocusModuleWindow,
      themeMode: _themeMode,
      preset: _preset,
      themePackId: _themePackId,
      amoledBlack: _amoledBlack,
      useDynamicColor: _useDynamicColor,
      motionTier: _motionTier,
      refreshStyle: _refreshStyle,
      setThemeMode: _setThemeMode,
      setPreset: _setPreset,
      setThemePackId: _setThemePackId,
      setAmoledBlack: _setAmoledBlack,
      setUseDynamicColor: _setUseDynamicColor,
      setMotionTier: _setMotionTier,
      setRefreshStyle: _setRefreshStyle,
      windowService: _windowService,
      ensureModuleInitialized: _ensureModuleInitialized,
      lastErrorOf: _registry.lastErrorOf,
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
    await openOrFocusWindow(VenireWindowTarget(moduleId: moduleId));
  }

  Future<void> openOrFocusWindow(VenireWindowTarget requestedTarget) async {
    final module = _findModule(requestedTarget.moduleId);
    if (module == null) return;

    final target =
        requestedTarget.instanceId != null && module is! VenireWindowedUiModule
        ? VenireWindowTarget(moduleId: module.descriptor.id)
        : requestedTarget;
    final controller = _ensureWindowCreated(module, target);
    _windowControllers.focus(target);
    _focusedTarget = target;
    controller.activate();
    if (mounted) {
      setState(() {});
    }
    await _activateModule(module.descriptor.id);
  }

  Future<void> closeModuleWindow(String moduleId) async {
    await closeWindow(VenireWindowTarget(moduleId: moduleId));
  }

  Future<void> closeWindow(VenireWindowTarget target) async {
    final controller = _windowControllers[target];
    if (controller == null) return;
    _handleWindowCloseRequested(target, controller);
  }

  void _handleWindowCloseRequested(
    VenireWindowTarget target,
    WindowController controller,
  ) {
    controller.destroy();
  }

  void _handleWindowDestroyed(
    VenireWindowTarget target,
    WindowController controller,
  ) {
    final result = _windowControllers.remove(target, expected: controller);
    if (result == VenireWindowRemovalResult.notFound) return;
    controller.dispose();
    _shellControllers.remove(target)?.dispose();

    _windowService.updateOpenWindows(_windowControllers.targets.toSet());
    if (result == VenireWindowRemovalResult.lastWindow) {
      unawaited(ServicesBinding.instance.exitApplication(AppExitType.required));
      return;
    }

    _focusedTarget = _windowControllers.focusedTarget!;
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
    widget.onThemeModeChanged?.call(mode);
  }

  void _setPreset(VenirePalettePreset preset) {
    if (_preset == preset) return;
    setState(() {
      _preset = preset;
      _syncAllShellControllers();
    });
    widget.onPresetChanged?.call(preset);
  }

  void _setThemePackId(String packId) {
    if (_themePackId == packId) return;
    var presetChanged = false;
    setState(() {
      _themePackId = packId;
      if (packId == ExpressiveThemePack.packId &&
          _preset == VenirePalettePreset.energy) {
        _preset = _useDynamicColor
            ? VenirePalettePreset.system
            : VenirePalettePreset.ptiloSage;
        presetChanged = true;
      }
      _syncAllShellControllers();
    });
    widget.onThemePackIdChanged?.call(packId);
    if (presetChanged) {
      widget.onPresetChanged?.call(_preset);
    }
  }

  void _setAmoledBlack(bool enabled) {
    if (_amoledBlack == enabled) return;
    setState(() {
      _amoledBlack = enabled;
      _syncAllShellControllers();
    });
    widget.onAmoledBlackChanged?.call(enabled);
  }

  void _setUseDynamicColor(bool enabled) {
    if (_useDynamicColor == enabled) return;
    var presetChanged = false;
    setState(() {
      _useDynamicColor = enabled;
      if (enabled && _preset == VenirePalettePreset.energy) {
        _preset = VenirePalettePreset.system;
        presetChanged = true;
      }
      _syncAllShellControllers();
    });
    widget.onUseDynamicColorChanged?.call(enabled);
    if (presetChanged) {
      widget.onPresetChanged?.call(_preset);
    }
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
        activeModuleId: entry.key.moduleId,
        statusOf: _registry.statusOf,
        switchToModule: openOrFocusModuleWindow,
        themeMode: _themeMode,
        preset: _preset,
        themePackId: _themePackId,
        amoledBlack: _amoledBlack,
        useDynamicColor: _useDynamicColor,
        motionTier: _motionTier,
        refreshStyle: _refreshStyle,
        setThemeMode: _setThemeMode,
        setPreset: _setPreset,
        setThemePackId: _setThemePackId,
        setAmoledBlack: _setAmoledBlack,
        setUseDynamicColor: _setUseDynamicColor,
        setMotionTier: _setMotionTier,
        setRefreshStyle: _setRefreshStyle,
        ensureModuleInitialized: _ensureModuleInitialized,
        dispatcher: _registry,
        forceNotify: forceNotify,
      );
    }
  }

  @override
  void didChangeViewFocus(ViewFocusEvent event) {
    if (event.state != ViewFocusState.focused) return;
    for (final entry in _windowControllers.entries) {
      if (entry.value.rootView.viewId != event.viewId) continue;
      if (_focusedTarget != entry.key) {
        _windowControllers.focus(entry.key);
        setState(() => _focusedTarget = entry.key);
      }
      return;
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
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
    final views = VenireSystemColorsBuilder(
      enabled: _useDynamicColor,
      builder: (systemColors) {
        final themes = VenireHostThemes.resolve(
          preset: _preset,
          themePackId: _themePackId,
          systemColors: systemColors,
          customSeedColor: widget.customSeedColor,
          amoledBlack: _amoledBlack,
        );
        return VenireColorScope(
          colors: themes.colors,
          themeMode: _themeMode,
          child: ViewCollection(
            views: [
              for (final entry in _windowControllers.entries)
                _buildModuleWindow(
                  target: entry.key,
                  controller: entry.value,
                  themes: themes,
                ),
            ],
          ),
        );
      },
    );
    final focused = _shellControllers[_focusedTarget];
    if (kIsWeb ||
        defaultTargetPlatform != TargetPlatform.macOS ||
        focused == null) {
      return views;
    }
    Widget menu(BuildContext context, Widget? child) => VenireDesktopMenu(
      title: widget.title,
      shellController: focused,
      windowItems: widget.windowMenuBuilder?.call(context) ?? const [],
      child: child!,
    );
    final changes = widget.windowMenuChanges;
    if (changes == null) return menu(context, views);
    return ListenableBuilder(listenable: changes, builder: menu, child: views);
  }

  Widget _buildModuleWindow({
    required VenireWindowTarget target,
    required WindowController controller,
    required VenireHostThemes themes,
  }) {
    final module = _findModule(target.moduleId)!;
    final shellController = _shellControllers[target]!;
    final isPrimary = target == _primaryTarget;

    Widget windowContent = VenireShellScope(
      controller: shellController,
      child: MaterialApp(
        navigatorKey: isPrimary ? widget.navigatorKey : null,
        title: '${module.descriptor.displayName} · ${widget.title}',
        debugShowCheckedModeBanner: false,
        themeMode: _themeMode,
        theme: themes.light,
        darkTheme: themes.dark,
        themeAnimationDuration:
            (_motionTier.isOff || _motionTier.enableThemeCrossFade)
            ? Duration.zero
            : VenireMotion.fastEffects,
        locale: widget.locale,
        supportedLocales:
            widget.supportedLocales ?? const <Locale>[Locale('en', 'US')],
        localizationsDelegates: [
          const VenirePrismUiLocalizationsDelegate(),
          ...?widget.localizationsDelegates,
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
          onRetry: () => _activateModule(target.moduleId),
          windowTarget: target,
        ),
      ),
    );
    if (isPrimary && widget.primaryWindowWrapper != null) {
      windowContent = widget.primaryWindowWrapper!(windowContent);
    }
    if (widget.moduleWindowWrapper case final wrap?) {
      windowContent = wrap(target.moduleId, windowContent);
    }

    return Window(
      key: ValueKey('venire_desktop_window_$target'),
      controller: controller,
      child: windowContent,
    );
  }
}
