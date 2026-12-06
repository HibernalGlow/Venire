import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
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

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  // 启动即注册全部 13 个 Prisma 站点适配器至共享协议中心，直接融入 Ptilo 工作区。
  PrismaSourceRegistrar.registerAll();
  await PtiloLocaleHost.initialize();

  final modules = [RossiModule(), PtiloModule()];
  runApp(
    PtiloLocaleHost(
      builder: (_, locale) => VenireApp(
        title: 'Venire',
        preferredEntryModuleId: _defaultEntry,
        modules: modules,
        locale: locale,
        supportedLocales: PtiloLocaleHost.supportedLocales,
        // 保留 SDK 委托，兼容现有 Flutter 分发工具链。
        // ignore: deprecated_member_use
        localizationsDelegates: GlobalMaterialLocalizations.delegates,
      ),
    ),
  );
}
