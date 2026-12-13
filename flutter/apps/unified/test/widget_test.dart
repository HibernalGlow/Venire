import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_ptilo/module_ptilo.dart';
import 'package:module_ptilo/ptilo_locale_host.dart';
import 'package:module_rossi/module_rossi.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

void main() {
  testWidgets(
    'Venire unified：无外层嵌套侧栏、经子模块设置入口与 macOS 菜单切换 Rossi ↔ Ptilo 并保持跨模块移交',
    (tester) async {
      const viewport = Size(1440, 900);
      tester.view.physicalSize = viewport;
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.reset);
      await _pumpUnified(tester);
      await tester.pumpAndSettle();

      // 1. 无外层嵌套侧栏/底栏，当前模块独占全屏
      expect(find.byType(NavigationRail), findsNothing);
      expect(find.byType(NavigationBar), findsNothing);
      expect(find.text('Rossi 漫画阅读与泳道工作区'), findsOneWidget);

      if (defaultTargetPlatform == TargetPlatform.macOS) {
        final menuBar = tester.widget<PlatformMenuBar>(
          find.byType(PlatformMenuBar),
        );
        final workspaceMenu = menuBar.menus
            .whereType<PlatformMenu>()
            .firstWhere((m) => m.label == '工作区');
        expect(workspaceMenu.menus, isNotEmpty);
      }

      // 2. 从 Rossi 设置与工作区入口推入设置页并切换到 Ptilo
      await tester.tap(find.byKey(const ValueKey('rossi_open_settings')));
      await tester.pumpAndSettle();
      expect(find.text('Venire 工作区'), findsOneWidget);

      await tester.tap(find.text('Ptilo'));
      await tester.pumpAndSettle();
      tester
          .widget<PtiloNavigationShell>(find.byType(PtiloNavigationShell))
          .onTabSelect(PtiloTab.discover);
      await tester.pumpAndSettle();
      expect(find.text('热度标签'), findsOneWidget);
      expect(find.text('当前最热'), findsOneWidget);

      // 3. 在 Ptilo 中点开作品进入便当详情；离线桩目录无原图 URL，
      // 移交被当场拦下（不开空白阅读器），切回 Rossi 后首页仍为测试桩就绪态。
      await tester.tap(find.text('抚云间 · 晨雾中的白面鸮').first);
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const ValueKey('ptilo_detail_more_menu')).first);
      await tester.pumpAndSettle();
      await tester.tap(find.text('移交 Rossi 阅读器全屏无损看图').first);
      await tester.pumpAndSettle();
      expect(
        find.textContaining('尚未取到原图地址'),
        findsOneWidget,
        reason: '离线目录无原图 URL 时移交必须被拦下',
      );

      // 关闭详情页，从 Ptilo 侧栏设置入口进入设置并切回 Rossi
      await tester.binding.handlePopRoute();
      await tester.pumpAndSettle();
      await _switchBackToRossi(tester);
    },
  );

  testWidgets(
    'Venire settings switch from Ptilo back to Rossi via the preview strip',
    (tester) async {
      tester.view.physicalSize = const Size(1440, 900);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      await _pumpUnified(tester);
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const ValueKey('rossi_open_settings')));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Ptilo'));
      await tester.pumpAndSettle();
      await _switchBackToRossi(tester, viaPreview: true);
    },
  );

  testWidgets('VenireWindowService.android：通过原生通道拉起独立模块窗口并固定桌面快捷方式', (
    tester,
  ) async {
    final calls = <String>[];
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(
          const MethodChannel(VenireWindowService.androidChannelName),
          (call) async {
            calls.add('${call.method}:${call.arguments}');
            return true;
          },
        );
    addTearDown(() {
      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
          .setMockMethodCallHandler(
            const MethodChannel(VenireWindowService.androidChannelName),
            null,
          );
    });

    final service = VenireWindowService.android(currentModuleId: 'rossi');
    expect(service.supportsIndependentWindows, isTrue);
    expect(service.supportsPinnedShortcuts, isTrue);

    await service.openModuleWindow('ptilo');
    final pinned = await service.pinModuleShortcut('ptilo');

    expect(pinned, isTrue);
    expect(calls, contains('openModuleTask:{moduleId: ptilo}'));
    expect(calls, contains('requestPinShortcut:{moduleId: ptilo}'));
    service.dispose();
  });
}

Future<void> _pumpUnified(WidgetTester tester) async {
  final previous = ErrorWidget.builder;
  addTearDown(() => ErrorWidget.builder = previous);
  await tester.pumpWidget(
    PtiloLocaleHost(
      builder: (_, locale) => VenireApp(
        title: 'Venire',
        preferredEntryModuleId: 'rossi',
        modules: [
          RossiModule(embeddedFullRossi: false),
          PtiloModule(transport: LoopbackPtiloTransport()),
        ],
      ),
    ),
  );
}

Future<void> _switchBackToRossi(
  WidgetTester tester, {
  bool viaPreview = false,
}) async {
  final settings = find.byKey(const ValueKey('venire_sidebar_item_settings'));
  await tester.ensureVisible(settings);
  await tester.pumpAndSettle();
  await tester.tap(settings);
  await tester.pumpAndSettle();
  final bento = find.byKey(const ValueKey('ptilo_settings_bento_home'));
  final navigation = find.byKey(const ValueKey('bento_tile_navigation'));
  await tester.scrollUntilVisible(
    navigation,
    300,
    scrollable: find
        .descendant(of: bento, matching: find.byType(Scrollable))
        .first,
  );
  await tester.tap(navigation);
  await tester.pumpAndSettle();
  if (!viaPreview) {
    final switcher = find.byKey(const ValueKey('ptilo_navigation_venire'));
    await tester.ensureVisible(switcher);
    await tester.pumpAndSettle();
    await tester.tap(switcher);
    await tester.pumpAndSettle();
  }
  final rossi = viaPreview
      ? find.descendant(
          of: find.byKey(const ValueKey('navigation_live_stage')),
          matching: find.byKey(const ValueKey('venire_ws_widget_pill_rossi')),
        )
      : find.byKey(const ValueKey('ptilo_settings_switch_rossi'));
  await tester.ensureVisible(rossi);
  await tester.pumpAndSettle();
  await tester.tap(rossi);
  await tester.pumpAndSettle();
  expect(find.text('Rossi 测试桩就绪'), findsOneWidget);
  expect(find.text('设置与工作区'), findsOneWidget);
}
