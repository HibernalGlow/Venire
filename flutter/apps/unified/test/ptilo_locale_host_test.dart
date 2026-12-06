// ignore: deprecated_member_use
import 'package:flutter/cupertino.dart';
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_ptilo/i18n/strings.g.dart';
import 'package:module_ptilo/ptilo_locale_host.dart';

void main() {
  testWidgets('Ptilo 跟随设备支持的首选语言', (tester) async {
    final dispatcher = tester.binding.platformDispatcher;
    addTearDown(dispatcher.clearLocalesTestValue);
    addTearDown(() => LocaleSettings.setLocaleSync(AppLocale.zhCn));
    dispatcher.localesTestValue = const [
      Locale('ja', 'JP'),
      Locale('en', 'GB'),
    ];

    await tester.runAsync(PtiloLocaleHost.initialize);
    expect(LocaleSettings.currentLocale, AppLocale.enUs);
  });

  testWidgets('切换 Ptilo 语言会更新宿主和已打开的路由', (tester) async {
    addTearDown(() => LocaleSettings.setLocaleSync(AppLocale.zhCn));
    LocaleSettings.setLocaleSync(AppLocale.zhCn);
    final navigatorKey = GlobalKey<NavigatorState>();

    final page = Builder(
      builder: (context) {
        final localeLabel = context.t.ptilo.interface_language_language;
        return Scaffold(
          body: Text(localeLabel, key: const ValueKey('locale_label')),
        );
      },
    );
    await tester.pumpWidget(
      PtiloLocaleHost(
        builder: (_, locale) => MaterialApp(
          navigatorKey: navigatorKey,
          locale: locale,
          supportedLocales: PtiloLocaleHost.supportedLocales,
          // ignore: deprecated_member_use
          localizationsDelegates: GlobalMaterialLocalizations.delegates,
          home: const Scaffold(),
        ),
      ),
    );
    navigatorKey.currentState!.push<void>(
      MaterialPageRoute(builder: (_) => page),
    );
    await tester.pumpAndSettle();

    final labelFinder = find.byKey(const ValueKey('locale_label'));
    void expectLocale(AppLocale locale) {
      final context = tester.element(labelFinder);
      expect(Localizations.localeOf(context), locale.flutterLocale);
      expect(CupertinoLocalizations.of(context), isNotNull);
      expect(
        tester.widget<Text>(labelFinder).data,
        locale.translations.ptilo.interface_language_language,
      );
      expect(navigatorKey.currentState!.canPop(), isTrue);
    }

    expectLocale(AppLocale.zhCn);
    LocaleSettings.setLocaleSync(AppLocale.enUs);
    await tester.pumpAndSettle();
    expectLocale(AppLocale.enUs);
    LocaleSettings.setLocaleSync(AppLocale.zhCn);
    await tester.pumpAndSettle();
    expectLocale(AppLocale.zhCn);
  });
}
