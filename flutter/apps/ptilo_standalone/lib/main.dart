import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:module_prisma/module_prisma.dart';
import 'package:module_ptilo/module_ptilo.dart';
import 'package:module_ptilo/ptilo_locale_host.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  PrismaSourceRegistrar.registerAll();
  await PtiloLocaleHost.initialize();

  final modules = [PtiloModule()];
  runApp(
    PtiloLocaleHost(
      builder: (_, locale) => VenireApp(
        title: 'Ptilo',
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
