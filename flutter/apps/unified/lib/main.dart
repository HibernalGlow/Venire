import 'dart:async';
import 'dart:io';

// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:module_fushi/module_fushi.dart';
import 'package:module_novel/module_novel.dart';
import 'package:module_prisma/module_prisma.dart';
import 'package:module_ptilo/module_ptilo.dart';
import 'package:module_ptilo/ptilo_locale_host.dart';
import 'package:module_rossi/module_rossi.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_notifications/venire_notifications.dart';
import 'package:venire_diagnostics/venire_diagnostics.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';
import 'package:venire_window_chrome/venire_window_chrome.dart';
import 'package:venire_workspace_bubbles/venire_workspace_bubbles.dart';

import 'startup_config.dart';
import 'unified_preferences.dart';
import 'unified_settings.dart';
import 'workspace_windows.dart';

// An explicit developer launch override, never written to user preferences.
const _entryOverride = String.fromEnvironment('VENIRE_ENTRY');

const MethodChannel _freyaStoreChannel = MethodChannel(
  'com.hibernalglow.freya/store',
);
final GlobalKey<NavigatorState> _unifiedNavigatorKey =
    GlobalKey<NavigatorState>();

Future<void> main(List<String> args) async {
  initializeVenireBinding();
  _configureGlobalImageCache();
  final preferences = UnifiedPreferences(
    SharedPreferencesAsync(),
    // 默认启动入口同时落到 ~/.freya/system/startup.json：应用起不来时
    // 用户可以只改这个文件换工作区。
    startupConfig: StartupConfigFile.defaults(),
  );
  try {
    await preferences.load();
  } catch (error) {
    debugPrint('Venire preferences unavailable: $error');
  }
  try {
    // Rossi 惰性初始化晚于视频播放器等宿主侧 prefs 访问，后端须在此最先安装；
    // 跨进程 ContentProvider 超时/异常时快速退回本机存储，不能卡死在启动阶段。
    try {
      await installFreyaPreferencesBackendAsync(registerVenire: true)
          .timeout(const Duration(seconds: 5), onTimeout: () {});
    } catch (error, stackTrace) {
      debugPrint('Freya preferences init skipped: $error\n$stackTrace');
    }
    // 启动即注册全部 13 个 Prisma 站点适配器至共享协议中心，直接融入 Ptilo 工作区。
    PrismaSourceRegistrar.registerAll();
    try {
      await PtiloLocaleHost.initialize().timeout(
        const Duration(seconds: 2),
        onTimeout: () {},
      );
    } catch (error, stackTrace) {
      debugPrint('Ptilo locale init fallback: $error\n$stackTrace');
    }
    try {
      await ensureVenireBubblesRustInitialized().timeout(
        const Duration(seconds: 2),
        onTimeout: () => false,
      );
    } catch (error, stackTrace) {
      debugPrint('Venire bubbles FRB init fallback: $error\n$stackTrace');
    }

    final ptiloModule = PtiloModule();
    VenireLogHub.instance.installGlobalErrorHooks(appName: 'Venire');
    VenirePerformanceMonitor.instance.attachFrameObserver();
    PtiloSavedAppearance savedAppearance = defaultPtiloAppearance;
    try {
      savedAppearance =
          await loadSavedPtiloAppearance(
            client: ptiloModule.client,
            settingsStore: ptiloModule.settingsStore,
          ).timeout(
            const Duration(seconds: 4),
            onTimeout: () => defaultPtiloAppearance,
          );
    } catch (error, stackTrace) {
      debugPrint('Ptilo appearance load fallback: $error\n$stackTrace');
    }
    var titleBarStyle = defaultPtiloTitleBarStyle;
    try {
      titleBarStyle =
          await loadPtiloTitleBarStyle(
            client: ptiloModule.client,
            settingsStore: ptiloModule.settingsStore,
          ).timeout(
            const Duration(seconds: 4),
            onTimeout: () => defaultPtiloTitleBarStyle,
          );
    } catch (error, stackTrace) {
      debugPrint('Ptilo title bar style load fallback: $error\n$stackTrace');
    }
    if (isVenireDesktopWindowingAvailable) {
      runWidget(
        buildUnifiedMultiWindowApp(
          ptiloModule: ptiloModule,
          savedAppearance: savedAppearance,
          titleBarStyle: titleBarStyle,
          entrypointArguments: args,
          preferences: preferences,
          entryOverride: _entryOverride,
        ),
      );
    } else {
      runApp(
        buildUnifiedApp(
          ptiloModule: ptiloModule,
          savedAppearance: savedAppearance,
          titleBarStyle: titleBarStyle,
          entrypointArguments: args,
          preferences: preferences,
          entryOverride: _entryOverride,
        ),
      );
    }
  } catch (error, stackTrace) {
    runApp(_VenireBootFailureApp(error: error, stackTrace: stackTrace));
  }
}

void _configureGlobalImageCache() {
  final cache = PaintingBinding.instance.imageCache;
  final isDesktop =
      Platform.isMacOS || Platform.isWindows || Platform.isLinux;
  cache.maximumSizeBytes = isDesktop ? 256 << 20 : 128 << 20;
  cache.maximumSize = isDesktop ? 1500 : 800;
}

class _VenireBootFailureApp extends StatelessWidget {
  const _VenireBootFailureApp({required this.error, required this.stackTrace});

  final Object error;
  final StackTrace stackTrace;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: ThemeData.dark(useMaterial3: true),
      home: Scaffold(
        body: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(24),
              child: SelectableText(
                'Venire 启动失败\n\n$error\n\n$stackTrace',
                style: const TextStyle(fontFamily: 'monospace', fontSize: 12),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

Widget buildUnifiedApp({
  required PtiloModule ptiloModule,
  required PtiloSavedAppearance savedAppearance,
  RossiModule? rossiModule,
  VenireTitleBarStyle titleBarStyle = defaultPtiloTitleBarStyle,
  String preferredEntryModuleId = 'rossi',
  String? entryOverride,
  UnifiedPreferences? preferences,
  List<String> entrypointArguments = const [],
}) {
  final modules = [rossiModule ?? RossiModule(), ptiloModule];
  final embeddedModules = [NovelModule(), FushiModule()];
  // Android shortcut Activities select their workspace independently of the
  // Navigator's initial route and the launcher's build-time default.
  final taskModuleId = parseVenireEntry(entrypointArguments.firstOrNull)?.name;
  final entry = resolveVenireEntry(
    arguments: entrypointArguments,
    fallback: preferredEntryModuleId,
    stored: preferences?.entry,
    override: entryOverride,
  );
  // 后台通知（如云端覆盖本地设置）没有调用点上下文，回落到根导航。
  VenireNotifyGateway.instance.rootContext = () =>
      _unifiedNavigatorKey.currentState?.overlay?.context;
  final screenshotApp = VenireScreenshotHost(
    child: PtiloLocaleHost(
      builder: (_, locale) => _FreyaAndroidPermissionPrompt(
        navigatorKey: _unifiedNavigatorKey,
        child: VenireApp(
          navigatorKey: _unifiedNavigatorKey,
          title: 'Venire',
          preferredEntryModuleId: entry,
          androidTaskModuleId: taskModuleId,
          modules: modules,
          embeddedModules: embeddedModules,
          initialPreset: savedAppearance.preset,
          initialThemePackId: savedAppearance.themePackId,
          initialThemeMode: savedAppearance.themeMode,
          amoledBlack: savedAppearance.amoledBlack,
          initialUseDynamicColor: savedAppearance.useDynamicColor,
          initialMotionTier: savedAppearance.motionTier,
          initialRefreshStyle: savedAppearance.refreshStyle,
          onPresetChanged: ptiloModule.settingsStore.persistShellPreset,
          onThemePackIdChanged:
              ptiloModule.settingsStore.persistShellThemePackId,
          onThemeModeChanged: ptiloModule.settingsStore.persistShellThemeMode,
          onAmoledBlackChanged:
              ptiloModule.settingsStore.persistShellAmoledBlack,
          onUseDynamicColorChanged:
              ptiloModule.settingsStore.persistShellUseDynamicColor,
          onMotionTierChanged: ptiloModule.settingsStore.persistShellMotionTier,
          onRefreshStyleChanged:
              ptiloModule.settingsStore.persistShellRefreshStyle,
          locale: locale,
          supportedLocales: PtiloLocaleHost.supportedLocales,
          // 保留 SDK 委托，兼容现有 Flutter 分发工具链。
          // ignore: deprecated_member_use
          localizationsDelegates: GlobalMaterialLocalizations.delegates,
        ),
      ),
    ),
  );
  final app = ListenableBuilder(
    listenable: ptiloModule.settingsStore,
    child: screenshotApp,
    builder: (_, child) => VenireWindowChromeHost(
      style: workspaceTitleStyle(ptiloModule, titleBarStyle),
      sidebarMaterialEnabled: ptiloModule.settingsStore.boolValue(
        'appearance.sidebarMaterial',
        false,
      ),
      child: child!,
    ),
  );
  if (preferences == null) return app;
  return VenireHostSettings(
    builder: (_) => UnifiedSettings(
      preferences: preferences,
      fallbackEntry:
          parseVenireEntry(preferredEntryModuleId) ?? VenireEntry.rossi,
    ),
    child: app,
  );
}

/// 桌面多窗口根组件（配合 `runWidget` 使用）：
/// - Rossi 与 Ptilo 各自拥有独立原生窗口，单 Engine / 单 Widget 树共享主题、语言与能力路由；
/// - `VenireScreenshotHost` 放在主窗口内部（`primaryWindowWrapper`），避免在 `ViewCollection` 外引入 `RenderObject`。
Widget buildUnifiedMultiWindowApp({
  required PtiloModule ptiloModule,
  required PtiloSavedAppearance savedAppearance,
  RossiModule? rossiModule,
  VenireTitleBarStyle titleBarStyle = defaultPtiloTitleBarStyle,
  String preferredEntryModuleId = 'rossi',
  String? entryOverride,
  UnifiedPreferences? preferences,
  List<String> entrypointArguments = const [],
}) {
  final modules = [rossiModule ?? RossiModule(), ptiloModule];
  final embeddedModules = [NovelModule(), FushiModule()];
  final entry = resolveVenireEntry(
    arguments: entrypointArguments,
    fallback: preferredEntryModuleId,
    stored: preferences?.entry,
    override: entryOverride,
  );
  VenireNotifyGateway.instance.rootContext = () =>
      _unifiedNavigatorKey.currentState?.overlay?.context;
  final windows = Platform.isMacOS ? WorkspaceWindows.instance : null;
  final chromeChanges = Listenable.merge([ptiloModule.settingsStore, windows]);
  final app = PtiloLocaleHost(
    builder: (_, locale) => VenireDesktopMultiWindowApp(
      windowMenuChanges: chromeChanges,
      windowMenuBuilder: (_) =>
          windows?.menu(locale, ptiloModule, titleBarStyle) ?? const [],
      openAllModulesOnStart: const bool.fromEnvironment(
        'VENIRE_OPEN_ALL_WINDOWS',
      ),
      navigatorKey: _unifiedNavigatorKey,
      title: 'Venire',
      preferredEntryModuleId: entry,
      modules: modules,
      embeddedModules: embeddedModules,
      initialPreset: savedAppearance.preset,
      initialThemePackId: savedAppearance.themePackId,
      initialThemeMode: savedAppearance.themeMode,
      amoledBlack: savedAppearance.amoledBlack,
      initialUseDynamicColor: savedAppearance.useDynamicColor,
      initialMotionTier: savedAppearance.motionTier,
      initialRefreshStyle: savedAppearance.refreshStyle,
      onPresetChanged: ptiloModule.settingsStore.persistShellPreset,
      onThemePackIdChanged: ptiloModule.settingsStore.persistShellThemePackId,
      onThemeModeChanged: ptiloModule.settingsStore.persistShellThemeMode,
      onAmoledBlackChanged: ptiloModule.settingsStore.persistShellAmoledBlack,
      onUseDynamicColorChanged:
          ptiloModule.settingsStore.persistShellUseDynamicColor,
      onMotionTierChanged: ptiloModule.settingsStore.persistShellMotionTier,
      onRefreshStyleChanged: ptiloModule.settingsStore.persistShellRefreshStyle,
      locale: locale,
      supportedLocales: PtiloLocaleHost.supportedLocales,
      // ignore: deprecated_member_use
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      primaryWindowWrapper: (child) => VenireScreenshotHost(child: child),
      moduleWindowWrapper: (moduleId, child) => ListenableBuilder(
        listenable: chromeChanges,
        child: child,
        builder: (context, child) {
          final style = workspaceTitleStyle(ptiloModule, titleBarStyle);
          final inset =
              windows?.contentInset(View.of(context).viewId, style) ?? 0;
          return VenireWindowChromeHost(
            windowNumberForView: windows?.register,
            style: style,
            sidebarMaterialEnabled:
                moduleId == 'ptilo' &&
                ptiloModule.settingsStore.boolValue(
                  'appearance.sidebarMaterial',
                  false,
                ),
            child: Padding(
              padding: EdgeInsets.only(top: inset),
              child: child!,
            ),
          );
        },
      ),
    ),
  );
  if (preferences == null) return app;
  return VenireHostSettings(
    builder: (_) => UnifiedSettings(
      preferences: preferences,
      fallbackEntry:
          parseVenireEntry(preferredEntryModuleId) ?? VenireEntry.rossi,
    ),
    child: app,
  );
}

class _FreyaAndroidPermissionPrompt extends StatefulWidget {
  const _FreyaAndroidPermissionPrompt({
    required this.navigatorKey,
    required this.child,
  });

  final GlobalKey<NavigatorState> navigatorKey;
  final Widget child;

  @override
  State<_FreyaAndroidPermissionPrompt> createState() =>
      _FreyaAndroidPermissionPromptState();
}

class _FreyaAndroidPermissionPromptState
    extends State<_FreyaAndroidPermissionPrompt>
    with WidgetsBindingObserver {
  bool _promptShown = false;
  bool _awaitingPermission = false;
  int _overlayRetries = 0;
  OverlayEntry? _entry;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    if (Platform.isAndroid) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _checkPermission());
    }
  }

  @override
  void dispose() {
    _entry?.remove();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed &&
        _awaitingPermission &&
        Platform.isAndroid) {
      _awaitingPermission = false;
      _onPermissionReturned();
    }
  }

  Future<void> _onPermissionReturned() async {
    try {
      final ctx = await _freyaStoreChannel.invokeMapMethod<String, dynamic>(
        'getPlatformFreyaContext',
      );
      if (ctx?['hasStoragePermission'] == true) {
        await installFreyaPreferencesBackendAsync(registerVenire: true)
            .timeout(const Duration(seconds: 5), onTimeout: () {});
      }
    } catch (error, stackTrace) {
      debugPrint('Freya permission resume check failed: $error\n$stackTrace');
    }
  }

  Future<void> _checkPermission() async {
    if (!mounted || _promptShown || !Platform.isAndroid) return;
    try {
      final ctx = await _freyaStoreChannel.invokeMapMethod<String, dynamic>(
        'getPlatformFreyaContext',
      );
      if (!mounted || ctx == null || ctx['hasStoragePermission'] == true) {
        return;
      }
      final overlay = widget.navigatorKey.currentState?.overlay;
      if (overlay == null) {
        if (_overlayRetries < 30) {
          _overlayRetries++;
          WidgetsBinding.instance.addPostFrameCallback(
            (_) => _checkPermission(),
          );
        }
        return;
      }
      _promptShown = true;
      final freyaRoot =
          (ctx['freyaRoot'] as String?) ?? '/storage/emulated/0/.freya';
      // 直接插到 Navigator 根 Overlay 的最上层（最高 z 序）：启动流程里
      // 后插入的全屏浮层不会再把权限弹窗盖住。
      _entry?.remove();
      final completer = Completer<bool?>();
      late final OverlayEntry entry;
      void close(bool? value) {
        if (entry.mounted) entry.remove();
        if (identical(_entry, entry)) _entry = null;
        if (!completer.isCompleted) completer.complete(value);
      }

      entry = OverlayEntry(
        builder: (_) => Material(
          color: const Color(0x80000000),
          child: Center(
            child: VenireDialogShell(
              title: '需要「所有文件访问权限」',
              icon: Icons.folder_open_rounded,
              actions: [
                TextButton(
                  onPressed: () => close(false),
                  child: const Text('暂不授予'),
                ),
                FilledButton(
                  onPressed: () => close(true),
                  child: const Text('授予权限'),
                ),
              ],
              child: Text(
                'Venire 需要所有文件访问权限以读写 $freyaRoot 共享目录，'
                '从而与独立版 Rossi / Ptilo 互通书架、配置与数据库。',
              ),
            ),
          ),
        ),
      );
      _entry = entry;
      overlay.insert(entry);
      final shouldGrant = await completer.future;
      if (mounted && shouldGrant == true) {
        _awaitingPermission = true;
        await _freyaStoreChannel.invokeMethod<bool>(
          'requestManageExternalStorage',
        );
      }
    } catch (error, stackTrace) {
      debugPrint('Freya permission prompt failed: $error\n$stackTrace');
    }
  }

  @override
  Widget build(BuildContext context) => widget.child;
}
