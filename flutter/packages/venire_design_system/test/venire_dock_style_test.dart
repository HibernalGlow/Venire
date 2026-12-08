import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:prism_ui/icons/glyph.dart' show Glyph, GlyphShape;
import 'package:prism_ui/navigation_dock.dart' show NavigationDock;
import 'package:venire_design_system/venire_design_system.dart';

const _widgetDestinations = [
  VenireFloatingDestination(
    label: 'Recommend',
    icon: Icon(Icons.explore_outlined),
    selectedIcon: Icon(Icons.explore),
  ),
  VenireFloatingDestination(
    label: 'Discover',
    icon: Icon(Icons.grid_view_outlined),
    selectedIcon: Icon(Icons.grid_view),
  ),
  VenireFloatingDestination(
    label: 'Following',
    icon: Icon(Icons.dynamic_feed_outlined),
    selectedIcon: Icon(Icons.dynamic_feed),
  ),
  VenireFloatingDestination(
    label: 'Me',
    icon: Icon(Icons.person_outline),
    selectedIcon: Icon(Icons.person),
  ),
];

Future<void> _mount(
  WidgetTester tester, {
  required ValueNotifier<int?> selectedIndex,
  required List<int> taps,
  required VenireDockStyle style,
  VenireDockLabelMode labelMode = VenireDockLabelMode.selectedOnly,
  double width = 390,
  bool disableAnimations = false,
  List<VenireFloatingDestination> destinations = _widgetDestinations,
}) async {
  tester.view.physicalSize = Size(width, 780);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.resetPhysicalSize);
  addTearDown(tester.view.resetDevicePixelRatio);

  await tester.pumpWidget(
    MaterialApp(
      theme: VenireTheme.build(
        brightness: Brightness.light,
        preset: VenirePalettePreset.ptiloSage,
      ),
      builder: (context, child) => MediaQuery(
        data: MediaQuery.of(context).copyWith(
          padding: const EdgeInsets.only(bottom: 24),
          disableAnimations: disableAnimations,
        ),
        child: child!,
      ),
      home: Scaffold(
        body: Align(
          alignment: Alignment.bottomCenter,
          child: ValueListenableBuilder<int?>(
            valueListenable: selectedIndex,
            builder: (context, index, _) => VenireFloatingNavigation(
              destinations: destinations,
              selectedIndex: index,
              style: style,
              labelMode: labelMode,
              onDestinationSelected: (next) {
                taps.add(next);
                selectedIndex.value = next;
              },
            ),
          ),
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  group('VenireDockStyle.expressiveFloating（Ptilo 原版悬浮胶囊）', () {
    testWidgets('默认风格：选中项展开文字、其余仅图标', (tester) async {
      final selected = ValueNotifier<int?>(0);
      addTearDown(selected.dispose);
      final taps = <int>[];
      await _mount(
        tester,
        selectedIndex: selected,
        taps: taps,
        style: VenireDockStyle.expressiveFloating,
      );

      expect(find.byType(VenireFloatingNavigation), findsOneWidget);
      expect(find.text('Recommend'), findsOneWidget);
      expect(find.text('Discover'), findsNothing);

      await tester.tap(find.bySemanticsLabel('Discover'));
      await tester.pumpAndSettle();
      expect(taps, [1]);
      expect(find.text('Discover'), findsOneWidget);
      expect(find.text('Recommend'), findsNothing);
      expect(tester.takeException(), isNull);
    });

    testWidgets('按住拖动：胶囊跟手，松手吸附到最近项并切换', (tester) async {
      final selected = ValueNotifier<int?>(0);
      addTearDown(selected.dispose);
      final taps = <int>[];
      await _mount(
        tester,
        selectedIndex: selected,
        taps: taps,
        style: VenireDockStyle.expressiveFloating,
      );

      final start = tester.getCenter(find.bySemanticsLabel('Recommend'));
      final end = tester.getCenter(find.bySemanticsLabel('Following'));
      final gesture = await tester.startGesture(start);
      for (var i = 1; i <= 8; i++) {
        await gesture.moveTo(Offset.lerp(start, end, i / 8)!);
        await tester.pump(const Duration(milliseconds: 16));
      }
      // 停住让速度归零，再松手 → 应吸附到手指下的那一项。
      await tester.pump(const Duration(milliseconds: 300));
      await gesture.moveTo(end);
      await tester.pump(const Duration(milliseconds: 300));
      await gesture.up();
      await tester.pumpAndSettle();

      expect(taps, [2]);
      expect(selected.value, 2);
      expect(find.text('Following'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('轻甩：带速度松手会多带一格', (tester) async {
      final selected = ValueNotifier<int?>(0);
      addTearDown(selected.dispose);
      final taps = <int>[];
      await _mount(
        tester,
        selectedIndex: selected,
        taps: taps,
        style: VenireDockStyle.expressiveFloating,
      );

      final start = tester.getCenter(find.bySemanticsLabel('Recommend'));
      final end = tester.getCenter(find.bySemanticsLabel('Discover'));
      await tester.flingFrom(start, end - start, 1500);
      await tester.pumpAndSettle();

      expect(selected.value, greaterThan(1));
      expect(tester.takeException(), isNull);
    });

    testWidgets('拖过末端有阻尼，松手停在最后一项', (tester) async {
      final selected = ValueNotifier<int?>(0);
      addTearDown(selected.dispose);
      final taps = <int>[];
      await _mount(
        tester,
        selectedIndex: selected,
        taps: taps,
        style: VenireDockStyle.expressiveFloating,
      );

      final start = tester.getCenter(find.bySemanticsLabel('Recommend'));
      await tester.timedDragFrom(
        start,
        const Offset(600, 0),
        const Duration(milliseconds: 500),
      );
      await tester.pumpAndSettle();

      expect(selected.value, 3);
      expect(tester.takeException(), isNull);
    });

    testWidgets('labelMode: always 在宽屏全部显示文字', (tester) async {
      final selected = ValueNotifier<int?>(0);
      addTearDown(selected.dispose);
      await _mount(
        tester,
        selectedIndex: selected,
        taps: [],
        style: VenireDockStyle.expressiveFloating,
        labelMode: VenireDockLabelMode.always,
        width: 900,
      );

      for (final destination in _widgetDestinations) {
        expect(find.text(destination.label), findsOneWidget);
      }
    });

    testWidgets('labelMode: always 在窄屏自动降级为仅选中展开', (tester) async {
      final selected = ValueNotifier<int?>(0);
      addTearDown(selected.dispose);
      await _mount(
        tester,
        selectedIndex: selected,
        taps: [],
        style: VenireDockStyle.expressiveFloating,
        labelMode: VenireDockLabelMode.always,
        width: 390,
      );

      expect(find.text('Recommend'), findsOneWidget);
      expect(find.text('Discover'), findsNothing);
      expect(tester.takeException(), isNull);
    });

    testWidgets('labelMode: iconOnly 不显示任何文字', (tester) async {
      final selected = ValueNotifier<int?>(0);
      addTearDown(selected.dispose);
      await _mount(
        tester,
        selectedIndex: selected,
        taps: [],
        style: VenireDockStyle.expressiveFloating,
        labelMode: VenireDockLabelMode.iconOnly,
      );

      for (final destination in _widgetDestinations) {
        expect(find.text(destination.label), findsNothing);
      }
      // 语义标签仍保留，屏幕阅读器可用。
      expect(find.bySemanticsLabel('Recommend'), findsOneWidget);
    });

    testWidgets('null / 越界 selectedIndex 全部不选中且仍可点', (tester) async {
      final selected = ValueNotifier<int?>(null);
      addTearDown(selected.dispose);
      final taps = <int>[];
      await _mount(
        tester,
        selectedIndex: selected,
        taps: taps,
        style: VenireDockStyle.expressiveFloating,
      );

      for (final destination in _widgetDestinations) {
        expect(find.text(destination.label), findsNothing);
      }

      await tester.tap(find.bySemanticsLabel('Following'));
      await tester.pumpAndSettle();
      expect(taps, [2]);

      selected.value = 99;
      await tester.pumpAndSettle();
      for (final destination in _widgetDestinations) {
        expect(find.text(destination.label), findsNothing);
      }
      expect(tester.takeException(), isNull);
    });

    testWidgets('disableAnimations 下零帧切换且无异常', (tester) async {
      final selected = ValueNotifier<int?>(0);
      addTearDown(selected.dispose);
      final taps = <int>[];
      await _mount(
        tester,
        selectedIndex: selected,
        taps: taps,
        style: VenireDockStyle.expressiveFloating,
        disableAnimations: true,
      );

      await tester.tap(find.bySemanticsLabel('Me'));
      await tester.pump();
      expect(taps, [3]);
      expect(find.text('Me'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('tab 切换中段（45ms）平滑交接宽度、圆角形变且支持中途反切', (
      tester,
    ) async {
      final selected = ValueNotifier<int?>(0);
      addTearDown(selected.dispose);
      final taps = <int>[];
      await _mount(
        tester,
        selectedIndex: selected,
        taps: taps,
        style: VenireDockStyle.expressiveFloating,
      );

      final dock = find.byType(VenireFloatingNavigation);
      Finder item(int index) =>
          find.descendant(of: dock, matching: find.byType(InkWell)).at(index);
      Material itemMaterial(int index) => tester.widget<Material>(
        find
            .ancestor(of: item(index), matching: find.byType(Material))
            .first,
      );

      final initialWidths = [
        for (var i = 0; i < 4; i++) tester.getSize(item(i)).width,
      ];
      expect(initialWidths[0], greaterThan(initialWidths[1]));
      expect(initialWidths[1], greaterThanOrEqualTo(48));

      final selectedShape =
          itemMaterial(0).shape! as RoundedSuperellipseBorder;
      final unselectedShape =
          itemMaterial(1).shape! as RoundedSuperellipseBorder;
      expect(
        selectedShape.borderRadius.resolve(TextDirection.ltr).topLeft.x,
        closeTo(24.0, 0.1),
      );
      expect(
        unselectedShape.borderRadius.resolve(TextDirection.ltr).topLeft.x,
        closeTo(24.0, 0.1),
      );

      await tester.tap(item(1));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 45));

      final closingWidth = tester.getSize(item(0)).width;
      final openingWidth = tester.getSize(item(1)).width;
      expect(
        closingWidth,
        inExclusiveRange(initialWidths[1], initialWidths[0]),
      );
      expect(
        openingWidth,
        inExclusiveRange(initialWidths[1], initialWidths[0]),
      );

      // 切换中段保持全圆角药丸（不再退化为 8dp/12dp 圆角矩形）。
      final midRadius = (itemMaterial(1).shape! as RoundedSuperellipseBorder)
          .borderRadius
          .resolve(TextDirection.ltr)
          .topLeft
          .x;
      expect(midRadius, closeTo(24.0, 0.1));

      // 中途反切回第 0 项，无点击锁且平滑回弹收敛。
      await tester.tap(item(0));
      await tester.pumpAndSettle();
      expect(taps, [1, 0]);
      expect(tester.getSize(item(0)).width, closeTo(initialWidths[0], 0.5));
      expect(tester.getSize(item(1)).width, closeTo(initialWidths[1], 0.5));
      expect(find.text('Recommend'), findsOneWidget);
      expect(find.text('Discover'), findsNothing);
      expect(tester.takeException(), isNull);
    });
  });

  group('VenireDockStyle.expressiveDocked（Ptilo 原版 DOCKED_BOTTOM）', () {
    testWidgets('通栏渲染并可选中', (tester) async {
      final selected = ValueNotifier<int?>(1);
      addTearDown(selected.dispose);
      final taps = <int>[];
      await _mount(
        tester,
        selectedIndex: selected,
        taps: taps,
        style: VenireDockStyle.expressiveDocked,
        labelMode: VenireDockLabelMode.always,
      );

      for (final destination in _widgetDestinations) {
        expect(find.text(destination.label), findsOneWidget);
      }

      await tester.tap(find.bySemanticsLabel('Recommend'));
      await tester.pumpAndSettle();
      expect(taps, [0]);
      expect(tester.takeException(), isNull);
    });
  });

  group('VenireDockStyle.calmBottom（Rossi 底座）', () {
    testWidgets('IconData 目标经 renderCalmBottom 可渲染并可选中', (
      tester,
    ) async {
      final selected = ValueNotifier<int?>(0);
      addTearDown(selected.dispose);
      final taps = <int>[];

      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(brightness: Brightness.light),
          home: Scaffold(
            body: Align(
              alignment: Alignment.bottomCenter,
              child: Builder(
                builder: (context) => renderCalmBottom(
                  context: context,
                  destinations: const [
                    VenireDockDestination(
                      label: 'Recommend',
                      icon: VenireIconDataIcon(Icons.explore_outlined),
                      selectedIcon: VenireIconDataIcon(Icons.explore),
                    ),
                    VenireDockDestination(
                      label: 'Discover',
                      icon: VenireIconDataIcon(Icons.grid_view_outlined),
                      selectedIcon: VenireIconDataIcon(Icons.grid_view),
                    ),
                  ],
                  selectedIndex: selected.value,
                  reduceMotion: false,
                  onSelected: (next) {
                    taps.add(next);
                    selected.value = next;
                  },
                ),
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.byType(CalmBottomNavBar), findsOneWidget);
      await tester.tap(find.text('Discover'));
      await tester.pumpAndSettle();
      expect(taps, [1]);
      expect(tester.takeException(), isNull);
    });

    testWidgets('renderCalmBottom 收到非 IconData 图标时抛 ArgumentError', (
      tester,
    ) async {
      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(brightness: Brightness.light),
          home: Scaffold(
            body: Builder(
              builder: (context) => renderCalmBottom(
                context: context,
                destinations: const [
                  VenireDockDestination(
                    label: 'Home',
                    icon: VenireWidgetIcon(Icon(Icons.home)),
                  ),
                ],
                selectedIndex: 0,
                reduceMotion: false,
                onSelected: (_) {},
              ),
            ),
          ),
        ),
      );
      expect(tester.takeException(), isArgumentError);
    });

    testWidgets('经 VenireFloatingNavigation 时自动降级到 expressive', (
      tester,
    ) async {
      final selected = ValueNotifier<int?>(0);
      addTearDown(selected.dispose);
      final taps = <int>[];
      await _mount(
        tester,
        selectedIndex: selected,
        taps: taps,
        style: VenireDockStyle.calmBottom,
      );

      // Widget 图标无法喂给 calm，自动降级为 expressiveFloating。
      expect(find.byType(CalmBottomNavBar), findsNothing);
      await tester.tap(find.bySemanticsLabel('Discover'));
      await tester.pumpAndSettle();
      expect(taps, [1]);
      expect(tester.takeException(), isNull);
    });
  });

  group('VenireDockStyle.prismDock（FlClash 补充）', () {
    testWidgets('renderPrismDock 收到非 Glyph 图标时抛 ArgumentError', (
      tester,
    ) async {
      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(brightness: Brightness.light),
          home: Scaffold(
            body: Builder(
              builder: (context) => renderPrismDock(
                context: context,
                destinations: const [
                  VenireDockDestination(
                    label: 'Home',
                    icon: VenireIconDataIcon(Icons.home),
                  ),
                ],
                selectedIndex: 0,
                reduceMotion: false,
                onSelected: (_) {},
              ),
            ),
          ),
        ),
      );
      expect(tester.takeException(), isArgumentError);
    });

    testWidgets('经 VenireFloatingNavigation 时自动降级到 expressive', (
      tester,
    ) async {
      final selected = ValueNotifier<int?>(0);
      addTearDown(selected.dispose);
      final taps = <int>[];
      await _mount(
        tester,
        selectedIndex: selected,
        taps: taps,
        style: VenireDockStyle.prismDock,
      );

      expect(find.byType(NavigationDock), findsNothing);
      await tester.tap(find.bySemanticsLabel('Me'));
      await tester.pumpAndSettle();
      expect(taps, [3]);
      expect(tester.takeException(), isNull);
    });

    testWidgets('VenireGlyphIcon 目标可渲染 prism 底栏', (tester) async {
      final selected = ValueNotifier<int?>(0);
      addTearDown(selected.dispose);
      final taps = <int>[];

      await tester.pumpWidget(
        MaterialApp(
          theme: VenireTheme.build(brightness: Brightness.light),
          home: Scaffold(
            body: Align(
              alignment: Alignment.bottomCenter,
              child: Builder(
                builder: (context) => renderPrismDock(
                  context: context,
                  destinations: const [
                    VenireDockDestination(
                      label: 'Home',
                      icon: VenireGlyphIcon(Glyph(<GlyphShape>[])),
                    ),
                    VenireDockDestination(
                      label: 'Search',
                      icon: VenireGlyphIcon(Glyph(<GlyphShape>[])),
                    ),
                  ],
                  selectedIndex: selected.value,
                  reduceMotion: false,
                  onSelected: (next) {
                    taps.add(next);
                    selected.value = next;
                  },
                ),
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      expect(find.byType(NavigationDock), findsOneWidget);
    });
  });

  group('图标形态解析', () {
    test('supportsPrismDock 仅 Glyph 形态为真', () {
      const glyph = VenireGlyphIcon(Glyph(<GlyphShape>[]));
      const iconData = VenireIconDataIcon(Icons.home);
      const widget = VenireWidgetIcon(Icon(Icons.home));

      expect(glyph.supportsPrismDock, isTrue);
      expect(iconData.supportsPrismDock, isFalse);
      expect(widget.supportsPrismDock, isFalse);
    });

    test('effectiveSelectedIcon 未给 selectedIcon 时回落 icon', () {
      const destination = VenireDockDestination(
        label: 'Home',
        icon: VenireIconDataIcon(Icons.home),
      );
      expect(destination.effectiveSelectedIcon, same(destination.icon));
    });
  });

  group('底栏图标颜色跟随语义前景色（回归）', () {
    // 自定义图标读 IconTheme.of(context).color；若 resolve() 不透传 color，
    // 会回落到 onSurface，在深色 primaryContainer 上渲染成浅色。
    for (final brightness in [Brightness.light, Brightness.dark]) {
      testWidgets('${brightness.name} 下选中/未选中图标取 onPrimary/onPrimaryContainer', (
        tester,
      ) async {
        final theme = VenireTheme.build(
          brightness: brightness,
          preset: VenirePalettePreset.ptiloSage,
        );
        final seen = <Color>[];

        await tester.pumpWidget(
          MaterialApp(
            theme: theme,
            home: Scaffold(
              body: Align(
                alignment: Alignment.bottomCenter,
                child: VenireFloatingNavigation(
                  destinations: [
                    for (var i = 0; i < 2; i++)
                      VenireFloatingDestination(
                        label: 'T$i',
                        icon: _ColorProbeIcon(onColor: seen.add),
                      ),
                  ],
                  selectedIndex: 0,
                  style: VenireDockStyle.expressiveFloating,
                  labelMode: VenireDockLabelMode.iconOnly,
                  onDestinationSelected: (_) {},
                ),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();

        final scheme = theme.colorScheme;
        expect(seen, contains(scheme.onPrimary));
        expect(seen, contains(scheme.onPrimaryContainer));
        expect(tester.takeException(), isNull);
      });
    }
  });
}

/// 记录 `IconTheme.of(context).color` 的探针图标。
class _ColorProbeIcon extends StatelessWidget {
  const _ColorProbeIcon({required this.onColor});

  final ValueChanged<Color> onColor;

  @override
  Widget build(BuildContext context) {
    final color =
        IconTheme.of(context).color ?? Theme.of(context).colorScheme.onSurface;
    onColor(color);
    return const SizedBox(width: 24, height: 24);
  }
}
