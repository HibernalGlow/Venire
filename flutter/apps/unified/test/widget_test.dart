import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_ptilo/module_ptilo.dart';
import 'package:module_rossi/module_rossi.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

void main() {
  testWidgets(
    'Venire unified：无外层嵌套侧栏、经子模块设置入口与 macOS 菜单切换 Rossi ↔ Ptilo 并保持跨模块移交',
    (tester) async {
      const viewport = Size(1440, 900);
      tester.view.physicalSize = viewport;
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);

      await tester.pumpWidget(
        VenireApp(
          title: 'Venire',
          preferredEntryModuleId: 'rossi',
          modules: [RossiModule(embeddedFullRossi: false), PtiloModule()],
        ),
      );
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
      expect(find.text('热度标签'), findsOneWidget);
      expect(find.text('当前最热'), findsOneWidget);

      // 3. 在 Ptilo 中点开作品进入便当详情；离线桩目录无原图 URL，
      // 移交被当场拦下（不开空白阅读器），切回 Rossi 后首页仍为测试桩就绪态。
      await tester.tap(find.text('抚云间 · 晨雾中的白面鸮').first);
      await tester.pumpAndSettle();
      await tester.tap(find.text('移交 Rossi 阅读器全屏无损看图').first);
      await tester.pumpAndSettle();
      expect(
        find.textContaining('尚未取到原图地址'),
        findsOneWidget,
        reason: '离线目录无原图 URL 时移交必须被拦下',
      );

      // 关闭详情页，从 Ptilo 顶栏设置入口进入设置并切回 Rossi
      await tester.tap(find.byIcon(Icons.arrow_back_rounded).first);
      await tester.pumpAndSettle();
      await tester.tap(
        find.byKey(const ValueKey('ptilo_desktop_settings_button')),
      );
      await tester.pumpAndSettle();
      final bento = find.byKey(const ValueKey('ptilo_settings_bento_home'));
      final about = find.byKey(const ValueKey('bento_tile_about'));
      await tester.scrollUntilVisible(
        about,
        300,
        scrollable: find.descendant(
          of: bento,
          matching: find.byType(Scrollable),
        ),
      );
      await tester.tap(about);
      await tester.pumpAndSettle();
      expect(find.text('Venire 工作区切换'), findsOneWidget);

      final rossiTile = find.byKey(
        const ValueKey('ptilo_settings_switch_rossi'),
      );
      await tester.tap(
        find.descendant(
          of: rossiTile,
          matching: find.widgetWithText(FilledButton, '切换'),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Rossi 测试桩就绪'), findsOneWidget);
      expect(find.text('设置与工作区'), findsOneWidget);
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
