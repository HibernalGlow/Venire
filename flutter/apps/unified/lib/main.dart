import 'dart:async';

// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:module_fushi/module_fushi.dart';
import 'package:module_prisma/module_prisma.dart';
import 'package:module_ptilo/module_ptilo.dart';
import 'package:module_ptilo/ptilo_locale_host.dart';
import 'package:module_rossi/module_rossi.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

/// 支持通过 `--dart-define=VENIRE_ENTRY=rossi|ptilo` 动态指定默认主入口。
/// 按 ADR-0007 与收口约定，Fushi 与 Prisma 均不设独立顶级 UI 入口：
/// Prisma 全 13 个站点适配器在启动时直接注册进共享协议中心，由 Ptilo 原生承接全部能力。
const String _defaultEntry = String.fromEnvironment(
  'VENIRE_ENTRY',
  defaultValue: 'rossi',
);

Future<void> main(List<String> args) async {
  WidgetsFlutterBinding.ensureInitialized();
  try {
    // Rossi 惰性初始化晚于视频播放器等宿主侧 prefs 访问，后端须在此最先安装；
    // 跨进程 ContentProvider 超时/异常时快速退回本机存储，不能卡死在启动阶段。
    try {
      await installFreyaPreferencesBackendAsync(registerVenire: true).timeout(
        const Duration(seconds: 5),
        onTimeout: () {},
      );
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

    final ptiloModule = PtiloModule();
    PtiloSavedAppearance savedAppearance = defaultPtiloAppearance;
    try {
      savedAppearance = await loadSavedPtiloAppearance(
        client: ptiloModule.client,
      ).timeout(const Duration(seconds: 4), onTimeout: () => defaultPtiloAppearance);
    } catch (error, stackTrace) {
      debugPrint('Ptilo appearance load fallback: $error\n$stackTrace');
    }
    runApp(
      buildUnifiedApp(
        ptiloModule: ptiloModule,
        savedAppearance: savedAppearance,
        entrypointArguments: args,
      ),
    );
  } catch (error, stackTrace) {
    runApp(_VenireBootFailureApp(error: error, stackTrace: stackTrace));
  }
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
  String preferredEntryModuleId = _defaultEntry,
  List<String> entrypointArguments = const [],
}) {
  final modules = [rossiModule ?? RossiModule(), ptiloModule];
  final embeddedModules = [FushiModule()];
  // Android shortcut Activities select their workspace independently of the
  // Navigator's initial route and the launcher's build-time default.
  final taskModuleId = switch (entrypointArguments.firstOrNull) {
    'rossi' => 'rossi',
    'ptilo' => 'ptilo',
    _ => null,
  };
  return PtiloLocaleHost(
    builder: (_, locale) => VenireApp(
      title: 'Venire',
      preferredEntryModuleId: taskModuleId ?? preferredEntryModuleId,
      androidTaskModuleId: taskModuleId,
      modules: modules,
      embeddedModules: embeddedModules,
      initialPreset: savedAppearance.preset,
      initialThemeMode: savedAppearance.themeMode,
      amoledBlack: savedAppearance.amoledBlack,
      initialMotionTier: savedAppearance.motionTier,
      onPresetChanged: ptiloModule.settingsStore.persistShellPreset,
      onThemeModeChanged: ptiloModule.settingsStore.persistShellThemeMode,
      onAmoledBlackChanged: ptiloModule.settingsStore.persistShellAmoledBlack,
      onMotionTierChanged: ptiloModule.settingsStore.persistShellMotionTier,
      locale: locale,
      supportedLocales: PtiloLocaleHost.supportedLocales,
      // 保留 SDK 委托，兼容现有 Flutter 分发工具链。
      // ignore: deprecated_member_use
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
    ),
  );
}
