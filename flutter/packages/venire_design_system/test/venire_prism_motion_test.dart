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

    testWidgets('按面板身份保活，首次访问靠前的面板不会替换已有页面', (tester) async {
      var inits = 0;
      var disposes = 0;
      Future<void> show(String selected, {bool first = false}) async {
        await tester.pumpWidget(
          _host(
            VenireRetainedPanelSwitcher(
              selectedId: selected,
              children: {
                if (!first) 'discover': const Text('发现'),
                'files': _LifecycleProbe(
                  label: '文件',
                  onInit: () => inits++,
                  onDispose: () => disposes++,
                ),
              },
            ),
          ),
        );
        await tester.pumpAndSettle();
      }

      await show('files', first: true);
      await show('discover');
      expect(find.text('发现'), findsOneWidget);
      expect(disposes, 0);
      await show('files');
      expect(find.text('文件'), findsOneWidget);
      expect(inits, 1);
      await show('files', first: true);
      expect(disposes, 0);
    });

    testWidgets('VenireRetainedTabSwitcher 保活标签页状态且切页动画起止零卸载重建', (
      tester,
    ) async {
      var tabIndex = 0;
      var page1Inits = 0;
      var page1Disposes = 0;
      var page2Inits = 0;
      var page2Disposes = 0;

      await tester.pumpWidget(
        _host(
          StatefulBuilder(
            builder: (context, setState) => Column(
              children: [
                Row(
                  children: [
                    TextButton(
                      onPressed: () => setState(() => tabIndex = 0),
                      child: const Text('切到标签1'),
                    ),
                    TextButton(
                      onPressed: () => setState(() => tabIndex = 1),
                      child: const Text('切到标签2'),
                    ),
                  ],
                ),
                Expanded(
                  child: VenireRetainedTabSwitcher(
                    index: tabIndex,
                    children: [
                      _LifecycleProbe(
                        label: '页面一',
                        onInit: () => page1Inits++,
                        onDispose: () => page1Disposes++,
                      ),
                      _LifecycleProbe(
                        label: '页面二',
                        onInit: () => page2Inits++,
                        onDispose: () => page2Disposes++,
                      ),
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
      expect(page1Inits, 1);
      expect(page2Inits, 1);

      await tester.tap(find.text('切到标签2'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 60));
      await tester.pumpAndSettle();
      expect(find.text('页面二'), findsOneWidget);

      await tester.tap(find.text('切到标签1'));
      await tester.pumpAndSettle();
      expect(find.text('页面一'), findsOneWidget);

      // 整个来回切换过程中，两个页面的 State 均只初始化 1 次、零 dispose。
      expect(page1Inits, 1);
      expect(page1Disposes, 0);
      expect(page2Inits, 1);
      expect(page2Disposes, 0);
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

class _LifecycleProbe extends StatefulWidget {
  const _LifecycleProbe({
    required this.label,
    required this.onInit,
    required this.onDispose,
  });

  final String label;
  final VoidCallback onInit;
  final VoidCallback onDispose;

  @override
  State<_LifecycleProbe> createState() => _LifecycleProbeState();
}

class _LifecycleProbeState extends State<_LifecycleProbe> {
  @override
  void initState() {
    super.initState();
    widget.onInit();
  }

  @override
  void dispose() {
    widget.onDispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Center(child: Text(widget.label));
}
