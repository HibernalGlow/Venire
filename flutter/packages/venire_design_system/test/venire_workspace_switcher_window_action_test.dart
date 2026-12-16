import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

List<VenireSidebarWorkspaceItem> _workspaces({
  required ValueChanged<String> onOpen,
}) => [
  VenireSidebarWorkspaceItem(
    id: 'pixiv',
    name: 'Pixiv',
    iconText: 'PX',
    subtitle: '插画站点',
    onOpenInNewWindow: () => onOpen('pixiv'),
    openInNewWindowTooltip: '在新窗口打开 Pixiv',
  ),
  VenireSidebarWorkspaceItem(
    id: 'booru',
    name: 'Booru',
    iconText: 'BR',
    subtitle: '图片站点',
    onOpenInNewWindow: () => onOpen('booru'),
    openInNewWindowTooltip: '在新窗口打开 Booru',
  ),
];

Future<void> _launchDesktopSwitcher(
  WidgetTester tester, {
  required Size size,
  required ValueChanged<String> onOpen,
}) async {
  tester.view.physicalSize = size;
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  final items = _workspaces(onOpen: onOpen);
  await tester.pumpWidget(
    MaterialApp(
      theme: VenireTheme.build(
        brightness: Brightness.light,
        preset: VenirePalettePreset.ptiloSage,
      ),
      home: Builder(
        builder: (context) => Scaffold(
          body: Center(
            child: TextButton(
              key: const ValueKey('show_workspace_switcher'),
              onPressed: () => showVenireWorkspaceSwitcher(
                context,
                workspaces: items,
                activeWorkspaceId: 'pixiv',
              ),
              child: const Text('切换站点'),
            ),
          ),
        ),
      ),
    ),
  );
  await tester.tap(find.byKey(const ValueKey('show_workspace_switcher')));
  await tester.pumpAndSettle();
}

bool _isWithin(Element candidate, Element ancestor) {
  if (identical(candidate, ancestor)) return true;
  var found = false;
  candidate.visitAncestorElements((element) {
    if (identical(element, ancestor)) {
      found = true;
      return false;
    }
    return true;
  });
  return found;
}

void main() {
  testWidgets(
    'workspace window action responds to mouse without selecting row',
    (tester) async {
      final opened = <String>[];
      await _launchDesktopSwitcher(
        tester,
        size: const Size(1280, 800),
        onOpen: opened.add,
      );

      final action = find.byKey(
        const ValueKey('venire_sidebar_ws_open_window_booru'),
      );
      expect(action, findsOneWidget);
      await tester.tap(action);
      await tester.pump();

      expect(opened, ['booru']);
      expect(find.text('切换工作空间'), findsOneWidget);
    },
  );

  testWidgets('workspace window action is keyboard focusable and activatable', (
    tester,
  ) async {
    final opened = <String>[];
    await _launchDesktopSwitcher(
      tester,
      size: const Size(1280, 800),
      onOpen: opened.add,
    );

    final action = find.byKey(
      const ValueKey('venire_sidebar_ws_open_window_booru'),
    );
    final actionElement = tester.element(action);
    var focused = false;
    for (var attempt = 0; attempt < 16; attempt++) {
      final primaryContext = FocusManager.instance.primaryFocus?.context;
      if (primaryContext is Element &&
          _isWithin(primaryContext, actionElement)) {
        focused = true;
        break;
      }
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.pump();
    }
    expect(focused, isTrue);

    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pump();
    expect(opened, ['booru']);
  });

  testWidgets(
    'workspace window action remains reachable in a narrow mobile sheet',
    (tester) async {
      tester.view.physicalSize = const Size(320, 640);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final opened = <String>[];
      final items = _workspaces(onOpen: opened.add);

      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(
            brightness: Brightness.light,
            preset: VenirePalettePreset.ptiloSage,
          ),
          home: Builder(
            builder: (context) => Scaffold(
              body: Center(
                child: TextButton(
                  key: const ValueKey('show_mobile_workspace_sheet'),
                  onPressed: () => showVenireMobileWorkspaceSheet(
                    context,
                    workspaces: items,
                    activeWorkspaceId: 'pixiv',
                  ),
                  child: const Text('站点'),
                ),
              ),
            ),
          ),
        ),
      );
      await tester.tap(
        find.byKey(const ValueKey('show_mobile_workspace_sheet')),
      );
      await tester.pumpAndSettle();

      final action = find.byKey(
        const ValueKey('venire_mobile_ws_open_window_booru'),
      );
      expect(action, findsOneWidget);
      await tester.ensureVisible(action);
      await tester.tap(action);
      await tester.pump();

      expect(opened, ['booru']);
    },
  );
}
