import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:module_ptilo/i18n/strings.g.dart';
import 'package:module_prisma/module_prisma.dart';
import 'package:module_ptilo/module_ptilo.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

void main() {
  // 按 ADR-0004：独立分发版 Ptilo 按需挂载 Prisma 全 13 站点适配器。
  PrismaSourceRegistrar.registerAll();

  // 初始化 i18n（AGENTS.md §5）：默认英文，跟随系统语言可切换。
  LocaleSettings.useDeviceLocale();

  runApp(
    VenireApp(
      title: 'Ptilo',
      modules: [
        PtiloModule(),
      ],
      locale: LocaleSettings.currentLocale.flutterLocale,
      supportedLocales: AppLocaleUtils.supportedLocales,
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ],
    ),
  );
}