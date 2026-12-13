import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

const _pair = VenireNavigationLayers(M3EShapeKind.square, M3EShapeKind.circle);
const _second = VenireNavigationLayers(M3EShapeKind.arch, M3EShapeKind.flower);
const _entries = [
  VenireNavigationEntrySpec(
    id: 'home', label: 'Home', icon: Icon(Icons.home), defaultLayers: _pair,
  ),
  VenireNavigationEntrySpec(
    id: 'feed', label: 'Feed', icon: Icon(Icons.feed), defaultLayers: _second,
  ),
];

void _narrow(WidgetTester tester) {
  tester.view.devicePixelRatio = 1;
  tester.view.physicalSize = const Size(360, 800);
  addTearDown(tester.view.resetDevicePixelRatio);
  addTearDown(tester.view.resetPhysicalSize);
}

void main() {
  test('stable pairs survive layout edits and skip invalid stored shapes', () {
    final pair = VenireNavigationLayers.forId('feed');
    expect(pair.back, isNot(pair.front));
    expect(VenireNavigationLayers.forId('feed'), pair);
    expect(VenireNavigationLayers.forId('feed', seed: 3), isNot(pair));
    final layers = VenireNavigationLayers.decode({
      'feed': pair.toJson(),
      'unknown': {'back': 'lost', 'front': 'circle'},
      'partial': {'front': 'flower'},
      'broken': 3,
    });
    expect(layers, {'feed': pair});
    final draft = VenireNavigationLayoutDraft(
      main: const ['home', 'feed'], actions: const [], layers: layers,
    );
    final reordered = draft.copyWith(main: reorderVenireEntries(draft.main, 1, 0));
    expect(reordered.main.first, 'feed');
    expect(reordered.layers['feed'], pair);
    expect(draft, isNot(draft.copyWith(layers: const {})));
  });

  for (final preset in [VenirePalettePreset.energy, VenirePalettePreset.ptiloSage]) {
    for (final style in [VenireDockStyle.expressiveFloating, VenireDockStyle.expressiveDocked]) {
      testWidgets('$preset $style handles reversals, semantics and reduced motion', (tester) async {
        _narrow(tester);
        final index = ValueNotifier(0);
        addTearDown(index.dispose);
        Future<void> mount({bool reduce = false}) => tester.pumpWidget(
          MaterialApp(
            theme: VenireTheme.build(brightness: Brightness.light, preset: preset),
            home: Scaffold(
              bottomNavigationBar: ValueListenableBuilder<int>(
                valueListenable: index,
                builder: (_, selected, _) => VenireFloatingNavigation(
                  destinations: [
                    for (final entry in _entries) VenireFloatingDestination(
                      label: entry.label, icon: entry.icon, layers: entry.defaultLayers, layeredIcon: true,
                    ),
                  ],
                  selectedIndex: selected,
                  reduceMotion: reduce,
                  style: style,
                  labelMode: VenireDockLabelMode.iconOnly,
                  onDestinationSelected: (i) => index.value = i,
                ),
              ),
            ),
          ),
        );
        await mount();
        await tester.pumpAndSettle();
        final marks = find.byType(VenireNavigationMark);
        VenireNavigationMark mark(int i) => tester.widget(marks.at(i));
        expect(marks, findsNWidgets(2));
        expect(mark(0).layers, _pair);
        expect(mark(1).layers, _second);
        await tester.tap(marks.at(1));
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 45));
        expect(mark(1).progress, inExclusiveRange(0, 1));
        await tester.tap(marks.first);
        await tester.pumpAndSettle();
        expect(mark(0).progress, 1);
        expect(mark(1).progress, 0);
        expect(tester.getSemantics(find.bySemanticsLabel('Home')).getSemanticsData()
            .flagsCollection.isSelected.toBoolOrNull(), true);
        if (style == VenireDockStyle.expressiveFloating) {
          final start = tester.getCenter(marks.first);
          final end = tester.getCenter(marks.last);
          final touch = await tester.startGesture(start);
          await touch.moveTo(Offset.lerp(start, end, 0.62)!);
          await tester.pump();
          expect(index.value, 0);
          expect(mark(1).progress, inExclusiveRange(0, 1));
          expect(mark(0).progress! + mark(1).progress!, closeTo(1, .01));
          await touch.moveTo(end);
          await touch.up();
          await tester.pumpAndSettle();
          expect(index.value, 1);
        }
        await mount(reduce: true);
        index.value = 1 - index.value;
        await tester.pump();
        expect(mark(index.value).progress, 1);
        expect(mark(1 - index.value).progress, 0);
        expect(tester.takeException(), isNull);
      });
    }

    testWidgets('$preset edits two layers, cancels, shares and resets at 360dp', (tester) async {
      _narrow(tester);
      const draft = VenireNavigationLayoutDraft(main: ['home', 'feed'], actions: []);
      VenireNavigationLayoutDraft? desktop;
      VenireNavigationLayoutDraft? mobile;
      await tester.pumpWidget(MaterialApp(
        theme: VenireTheme.build(brightness: Brightness.light, preset: preset),
        home: VenireExpressiveThemeBridge(
          child: Scaffold(
            body: VenireNavigationCustomizationDialog(
              availableEntries: _entries, desktop: draft, mobile: draft,
              defaultDesktop: draft, defaultMobile: draft,
              onChanged: (d, m) { desktop = d; mobile = m; },
            ),
          ),
        ),
      ));
      await tester.pumpAndSettle();
      Future<void> tap(String key) async {
        await tester.tap(find.byKey(ValueKey(key)));
        await tester.pumpAndSettle();
        expect(tester.takeException(), isNull);
      }
      VenireNavigationLayers preview() => tester.widget<VenireFloatingNavigation>(
        find.byKey(const ValueKey('layers/preview')),
      ).destinations.single.layers!;
      expect(find.byType(VenireNavigationMark), findsNothing);
      await tap('desktop/layers/home');
      expect(preview(), _pair);
      expect(preview().overlap, isFalse);
      expect(find.byKey(const ValueKey('layers/front')), findsNothing);
      await tap('layers/shuffle');
      expect(preview(), isNot(_pair));
      expect(preview().overlap, isFalse);
      expect(preview().front, _pair.front);
      await tap('layers/cancel');
      expect(desktop, isNull);
      await tap('navigation/layeredIcons');
      expect(desktop!.layeredIcons, isTrue);
      expect(mobile!.layeredIcons, isTrue);
      expect(find.byType(VenireNavigationMark), findsWidgets);
      await tap('desktop/layers/home');
      await tap('layers/shape/arch');
      expect(preview(), const VenireNavigationLayers(M3EShapeKind.arch, M3EShapeKind.circle));
      await tap('layers/double');
      await tap('layers/front');
      await tap('layers/shape/oval');
      final changed = preview();
      expect(changed, const VenireNavigationLayers(M3EShapeKind.arch, M3EShapeKind.oval, overlap: true));
      await tap('layers/single');
      expect(preview().overlap, isFalse);
      await tap('layers/double');
      expect(preview(), changed);
      await tap('layers/done');
      expect(desktop!.layers, {'home': changed});
      expect(mobile!.layers, desktop!.layers);
      await tester.tap(find.text('Mobile Dock'));
      await tester.pumpAndSettle();
      await tap('mobile/layers/home');
      expect(preview(), changed);
      await tap('layers/reset');
      expect(preview(), _pair);
      await tap('layers/done');
      expect(desktop!.layers, isEmpty);
      expect(mobile!.layers, isEmpty);
    });
  }
}
