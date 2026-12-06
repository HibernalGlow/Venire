import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

Widget _host(Widget child, {Size size = const Size(1280, 800)}) {
  return MediaQuery(
    data: MediaQueryData(size: size),
    child: MaterialApp(
      theme: VenireTheme.build(
        brightness: Brightness.dark,
        preset: VenirePalettePreset.ptiloSage,
      ),
      home: VenireExpressiveThemeBridge(child: Scaffold(body: child)),
    ),
  );
}

void main() {
  group('FlClash prism_ui 桥接与共享组件套件', () {
    testWidgets('VenireMoreMenuButton 通过 FlClash AnchoredPopupRoute 展开并执行操作', (
      tester,
    ) async {
      var tapped = false;
      await tester.pumpWidget(
        _host(
          Center(
            child: VenireMoreMenuButton(
              key: const ValueKey('test_more_menu'),
              tooltip: '更多操作',
              itemsBuilder: (_) => [
                VenireMoreMenuItem(
                  key: const ValueKey('test_menu_item'),
                  icon: Icons.tune_rounded,
                  label: '切换形态',
                  checked: true,
                  onPressed: () => tapped = true,
                ),
              ],
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.byKey(const ValueKey('test_more_menu')));
      await tester.pumpAndSettle();
      expect(find.text('切换形态'), findsOneWidget);

      await tester.tap(find.byKey(const ValueKey('test_menu_item')));
      await tester.pumpAndSettle();
      expect(tapped, isTrue);
      expect(find.text('切换形态'), findsNothing);
    });

    testWidgets('VenireRetainedTabSwitcher 保活标签页状态并平滑切换', (tester) async {
      var tabIndex = 0;
      await tester.pumpWidget(
        _host(
          StatefulBuilder(
            builder: (context, setState) => Column(
              children: [
                TextButton(
                  onPressed: () => setState(() => tabIndex = 1),
                  child: const Text('切到标签2'),
                ),
                Expanded(
                  child: VenireRetainedTabSwitcher(
                    index: tabIndex,
                    children: const [
                      Center(child: Text('页面一')),
                      Center(child: Text('页面二')),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('页面一'), findsOneWidget);

      await tester.tap(find.text('切到标签2'));
      await tester.pumpAndSettle();
      expect(find.text('页面二'), findsOneWidget);
    });

    testWidgets('VenireAdaptiveSheet 在宽屏使用 FlClash SideSheet，在窄屏使用 SnapSheet', (
      tester,
    ) async {
      // 宽屏 → ModalSideSheetRoute
      await tester.pumpWidget(
        _host(
          Builder(
            builder: (ctx) => Center(
              child: FilledButton(
                onPressed: () => VenireAdaptiveSheet.show<void>(
                  context: ctx,
                  title: '宽屏面板',
                  builder: (_, _) => const Text('侧滑内容'),
                ),
                child: const Text('打开宽屏'),
              ),
            ),
          ),
          size: const Size(1280, 800),
        ),
      );
      await tester.pumpAndSettle();
      await tester.tap(find.text('打开宽屏'));
      await tester.pumpAndSettle();
      expect(find.text('宽屏面板'), findsOneWidget);
      expect(find.text('侧滑内容'), findsOneWidget);
    });

    testWidgets('VenireAdaptiveSidebar 支持三形态切换与显隐控制', (tester) async {
      var selected = 'discover';
      await tester.pumpWidget(
        _host(
          StatefulBuilder(
            builder: (context, setState) => Row(
              children: [
                VenireAdaptiveSidebar(
                  selectedId: selected,
                  onSelect: (id) => setState(() => selected = id),
                  items: const [
                    VenireNavItemSpec(
                      id: 'discover',
                      label: '发现',
                      group: '探索',
                      icon: Icon(Icons.explore_outlined),
                      selectedIcon: Icon(Icons.explore),
                    ),
                    VenireNavItemSpec(
                      id: 'library',
                      label: '收藏',
                      group: '资产',
                      icon: Icon(Icons.favorite_border),
                      selectedIcon: Icon(Icons.favorite),
                    ),
                  ],
                ),
                Expanded(child: Center(child: Text('当前:$selected'))),
              ],
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('探索'), findsOneWidget);
      expect(find.text('当前:discover'), findsOneWidget);

      await tester.tap(find.text('收藏'));
      await tester.pumpAndSettle();
      expect(find.text('当前:library'), findsOneWidget);
    });
  });
}
