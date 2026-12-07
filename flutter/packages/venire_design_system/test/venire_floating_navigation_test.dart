import 'dart:ui' show SemanticsAction;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:salomon_bottom_bar/salomon_bottom_bar.dart';
import 'package:venire_design_system/venire_design_system.dart';

const _destinations = [
  VenireFloatingDestination(
    label: '推荐',
    icon: Icon(Icons.explore_outlined),
    selectedIcon: Icon(Icons.explore),
  ),
  VenireFloatingDestination(
    label: '发现',
    icon: Icon(Icons.grid_view_outlined),
    selectedIcon: Icon(Icons.grid_view),
  ),
  VenireFloatingDestination(
    label: '动态',
    icon: Icon(Icons.dynamic_feed_outlined),
    selectedIcon: Icon(Icons.dynamic_feed),
  ),
  VenireFloatingDestination(
    label: '我的',
    icon: Icon(Icons.person_outline),
    selectedIcon: Icon(Icons.person),
  ),
];

Finder _label(String text) => find.descendant(
  of: find.byType(VenireFloatingNavigation),
  matching: find.text(text),
);

/// legacy salomon 风格的外胶囊 Material（`StadiumBorder` + 非默认色）。
Material _islandMaterial(WidgetTester tester) {
  final materials = find.descendant(
    of: find.byType(VenireFloatingNavigation),
    matching: find.byType(Material),
  );
  return tester
      .widgetList<Material>(materials)
      .firstWhere((m) => m.shape is StadiumBorder && m.color != null);
}

Future<void> _mount(
  WidgetTester tester, {
  required double width,
  required ValueNotifier<int?> selectedIndex,
  required List<int> taps,
  List<VenireFloatingDestination> destinations = _destinations,
  bool disableAnimations = false,
  bool reduceMotion = false,
  double textScale = 1.0,
  ThemeData? theme,
  // ignore: deprecated_member_use
  VenireDockStyle style = VenireDockStyle.legacySalomon,
  VenireDockLabelMode labelMode = VenireDockLabelMode.selectedOnly,
}) async {
  tester.view.physicalSize = Size(width, 780);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.resetPhysicalSize);
  addTearDown(tester.view.resetDevicePixelRatio);

  await tester.pumpWidget(
    MaterialApp(
      theme:
          theme ??
          VenireTheme.build(
            brightness: Brightness.light,
            preset: VenirePalettePreset.ptiloSage,
          ),
      builder: (context, child) => MediaQuery(
        data: MediaQuery.of(context).copyWith(
          padding: const EdgeInsets.only(bottom: 24),
          disableAnimations: disableAnimations,
          textScaler: TextScaler.linear(textScale),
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
              reduceMotion: reduceMotion,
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
  for (final width in [360.0, 390.0]) {
    testWidgets(
      'expands active label and reverses mid-flight without tap lock at ${width.toInt()}dp',
      (tester) async {
        final selected = ValueNotifier<int?>(0);
        addTearDown(selected.dispose);
        final taps = <int>[];
        await _mount(tester, width: width, selectedIndex: selected, taps: taps);

        expect(find.byType(SalomonBottomBar), findsOneWidget);
        final dock = find.byType(VenireFloatingNavigation);
        Finder item(int index) =>
            find.descendant(of: dock, matching: find.byType(InkWell)).at(index);

        final initialWidths = [
          for (var i = 0; i < 4; i++) tester.getSize(item(i)).width,
        ];
        expect(initialWidths[0], greaterThan(initialWidths[1]));
        expect(initialWidths[1], greaterThanOrEqualTo(48));
        for (var i = 0; i < 4; i++) {
          final node = tester
              .getSemantics(find.bySemanticsLabel(_destinations[i].label))
              .getSemanticsData();
          expect(node.flagsCollection.isSelected.toBoolOrNull(), i == 0);
          expect(node.hasAction(SemanticsAction.tap), isTrue);
        }

        await tester.tap(item(1));
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 45));

        final closing = tester.getSize(item(0)).width;
        final opening = tester.getSize(item(1)).width;
        expect(closing, inExclusiveRange(initialWidths[1], initialWidths[0]));
        expect(opening, inExclusiveRange(initialWidths[1], initialWidths[0]));

        await tester.tap(item(0));
        await tester.pumpAndSettle();
        expect(taps, [1, 0]);
        expect(tester.getSize(item(0)).width, initialWidths[0]);
        expect(_label('推荐').hitTestable(), findsOneWidget);
        expect(_label('发现').hitTestable(), findsNothing);
        expect(tester.takeException(), isNull);
      },
    );
  }

  testWidgets('four-letter English labels fit inside SalomonBottomBar at 390dp', (
    tester,
  ) async {
    final selected = ValueNotifier<int?>(0);
    addTearDown(selected.dispose);
    await _mount(
      tester,
      width: 390,
      selectedIndex: selected,
      taps: [],
      destinations: const [
        VenireFloatingDestination(label: 'Home', icon: Icon(Icons.explore)),
        VenireFloatingDestination(label: 'Feed', icon: Icon(Icons.grid_view)),
        VenireFloatingDestination(label: 'Saved', icon: Icon(Icons.bookmark)),
        VenireFloatingDestination(label: 'Me', icon: Icon(Icons.person)),
      ],
    );
    expect(find.byType(SalomonBottomBar), findsOneWidget);
    expect(find.byType(NavigationBar), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('null or out-of-range selectedIndex leaves all items collapsed', (
    tester,
  ) async {
    final selected = ValueNotifier<int?>(0);
    addTearDown(selected.dispose);
    final taps = <int>[];
    await _mount(tester, width: 390, selectedIndex: selected, taps: taps);

    final dock = find.byType(VenireFloatingNavigation);
    Finder item(int index) =>
        find.descendant(of: dock, matching: find.byType(InkWell)).at(index);
    final collapsedWidth = tester.getSize(item(1)).width;

    selected.value = null;
    await tester.pumpAndSettle();
    for (var i = 0; i < 4; i++) {
      expect(tester.getSize(item(i)).width, collapsedWidth);
      final node = tester
          .getSemantics(find.bySemanticsLabel(_destinations[i].label))
          .getSemanticsData();
      expect(node.flagsCollection.isSelected.toBoolOrNull(), isFalse);
      expect(node.hasAction(SemanticsAction.tap), isTrue);
    }

    await tester.tap(item(2));
    await tester.pumpAndSettle();
    expect(taps, [2]);

    selected.value = 99;
    await tester.pumpAndSettle();
    for (var i = 0; i < 4; i++) {
      expect(tester.getSize(item(i)).width, collapsedWidth);
    }
    expect(tester.takeException(), isNull);
  });

  testWidgets('narrow screen falls back to NavigationBar and OverflowBar', (
    tester,
  ) async {
    final selected = ValueNotifier<int?>(1);
    addTearDown(selected.dispose);
    final taps = <int>[];
    await _mount(tester, width: 240, selectedIndex: selected, taps: taps);

    expect(find.byType(SalomonBottomBar), findsNothing);
    expect(find.byType(NavigationBar), findsOneWidget);
    final selectedNode = tester
        .getSemantics(find.byType(NavigationDestination).at(1))
        .getSemanticsData();
    expect(selectedNode.label, contains(_destinations[1].label));
    expect(selectedNode.flagsCollection.isSelected.toBoolOrNull(), isTrue);
    expect(selectedNode.hasAction(SemanticsAction.tap), isTrue);
    await tester.tap(find.byType(NavigationDestination).last);
    await tester.pumpAndSettle();
    expect(taps, [3]);

    selected.value = null;
    await tester.pumpAndSettle();
    expect(find.byType(OverflowBar), findsOneWidget);
    expect(find.byType(IconButton), findsNWidgets(4));
    for (final dest in _destinations) {
      final node = tester
          .getSemantics(find.bySemanticsLabel(dest.label))
          .getSemanticsData();
      expect(node.flagsCollection.isSelected.toBoolOrNull(), isFalse);
      expect(node.hasAction(SemanticsAction.tap), isTrue);
    }
    await tester.tap(find.byType(IconButton).first);
    await tester.pumpAndSettle();
    expect(taps, [3, 0]);
    expect(tester.takeException(), isNull);
  });

  testWidgets('large text scale falls back cleanly without clipping or overflow', (
    tester,
  ) async {
    final selected = ValueNotifier<int?>(2);
    addTearDown(selected.dispose);
    final taps = <int>[];
    await _mount(
      tester,
      width: 360,
      selectedIndex: selected,
      taps: taps,
      textScale: 2.0,
    );

    expect(find.byType(NavigationBar), findsOneWidget);
    await tester.tap(find.byType(NavigationDestination).first);
    await tester.pumpAndSettle();
    expect(taps, [0]);

    selected.value = null;
    await tester.pumpAndSettle();
    expect(find.byType(OverflowBar), findsOneWidget);
    await tester.tap(find.byType(IconButton).at(1));
    await tester.pumpAndSettle();
    expect(taps, [0, 1]);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'respects MediaQuery.disableAnimationsOf and keyboard activation',
    (tester) async {
      final selected = ValueNotifier<int?>(0);
      addTearDown(selected.dispose);
      final taps = <int>[];
      await _mount(
        tester,
        width: 360,
        selectedIndex: selected,
        taps: taps,
        disableAnimations: true,
      );

      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pump();
      expect(taps, [1]);
      expect(_label('发现').hitTestable(), findsOneWidget);
      expect(_label('推荐').hitTestable(), findsNothing);

      // Also verify disableAnimations propagates to NavigationBar fallback.
      await _mount(
        tester,
        width: 240,
        selectedIndex: selected,
        taps: taps,
        disableAnimations: true,
      );
      final navBar = tester.widget<NavigationBar>(find.byType(NavigationBar));
      expect(navBar.animationDuration, Duration.zero);
    },
  );

  testWidgets('consumes host ThemeData colorScheme updates', (tester) async {
    final selected = ValueNotifier<int?>(0);
    addTearDown(selected.dispose);
    final lightTheme = VenireTheme.build(
      brightness: Brightness.light,
      customSeedColor: Colors.deepOrange,
    );
    await _mount(
      tester,
      width: 390,
      selectedIndex: selected,
      taps: [],
      theme: lightTheme,
    );
    expect(_islandMaterial(tester).color, lightTheme.colorScheme.primaryContainer);

    final darkTheme = VenireTheme.build(
      brightness: Brightness.dark,
      customSeedColor: Colors.indigo,
    );
    await _mount(
      tester,
      width: 390,
      selectedIndex: selected,
      taps: [],
      theme: darkTheme,
    );
    expect(_islandMaterial(tester).color, darkTheme.colorScheme.primaryContainer);
  });
}
