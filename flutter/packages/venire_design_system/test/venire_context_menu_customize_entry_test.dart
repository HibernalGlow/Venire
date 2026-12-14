import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

const _definition = VenireContextMenuDefinition(
  scope: 'tmp_scope',
  entries: [
    VenireContextMenuEntry(id: 'a', group: 0),
    VenireContextMenuEntry(
      id: 'b',
      group: 1,
      defaultPin: VenireContextMenuPin.bottom,
    ),
  ],
);

VenireContextMenuEntryView _viewOf(VenireContextMenuEntry e) =>
    VenireContextMenuEntryView(label: e.id, icon: Icons.check);

void main() {
  test('customize entry is injected once and defaults to the bottom rows', () {
    final augmented = withVenireContextMenuCustomizeEntry(_definition);
    expect(
      withVenireContextMenuCustomizeEntry(augmented).entries.length,
      augmented.entries.length,
    );
    expect(
      resolveVenireContextMenu(
        augmented,
        null,
      ).bottomRows.map((e) => e.entry.id),
      ['b', kVenireContextMenuCustomizeEntryId],
    );
  });

  test('customize entry can be top-pinned, icon-only, middle or hidden', () {
    final augmented = withVenireContextMenuCustomizeEntry(_definition);

    var layout = setVenireContextMenuPin(
      augmented,
      null,
      kVenireContextMenuCustomizeEntryId,
      VenireContextMenuPin.top,
    );
    layout = setVenireContextMenuIconOnly(
      augmented,
      layout,
      kVenireContextMenuCustomizeEntryId,
      true,
    );
    expect(
      resolveVenireContextMenu(
        augmented,
        layout,
      ).topStrip.map((e) => e.entry.id),
      [kVenireContextMenuCustomizeEntryId],
    );

    final middle = setVenireContextMenuPin(
      augmented,
      null,
      kVenireContextMenuCustomizeEntryId,
      VenireContextMenuPin.none,
    );
    expect(
      resolveVenireContextMenu(augmented, middle).list.map((e) => e.entry.id),
      ['a', kVenireContextMenuCustomizeEntryId],
    );

    // 唯一入口不允许被隐藏。
    final hidden = setVenireContextMenuVisibility(
      augmented,
      null,
      kVenireContextMenuCustomizeEntryId,
      VenireContextMenuVisibility.hidden,
    );
    expect(
      resolveVenireContextMenu(augmented, hidden).hidden,
      isNot(contains(kVenireContextMenuCustomizeEntryId)),
    );
  });

  testWidgets('editor pins the customize row into the icon strip', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(900, 800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);

    VenireContextMenuLayout? saved;

    await tester.pumpWidget(
      MaterialApp(
        theme: VenireTheme.build(
          brightness: Brightness.dark,
          preset: VenirePalettePreset.ptiloSage,
        ),
        home: Scaffold(
          body: Center(
            child: Builder(
              builder: (ctx) => VenireContextMenuButton(
                key: const ValueKey('tmp_more'),
                definitionBuilder: (_) => _definition,
                viewOfBuilder: (_) => _viewOf,
                layoutBuilder: (_) => saved,
                customizeLabel: '自定义此菜单…',
                onCustomize: () => showVenireContextMenuCustomizeSheet(
                  context: ctx,
                  definition: _definition,
                  initialLayout: saved,
                  viewOf: _viewOf,
                  customizeLabel: '自定义此菜单…',
                  onChanged: (next) => saved = next,
                ),
              ),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.byKey(const ValueKey('tmp_more')));
    await tester.pumpAndSettle();
    expect(find.text('自定义此菜单…'), findsOneWidget);

    await tester.tap(find.byKey(const ValueKey('venire_ctx_customize')));
    await tester.pumpAndSettle();
    expect(
      find.byKey(const ValueKey('venire_context_menu_customize_sheet')),
      findsOneWidget,
    );

    final pinGroup = find.byKey(
      const ValueKey('venire_ctx_pin_venire_ctx.customize'),
    );
    await tester.scrollUntilVisible(pinGroup, 200);
    await tester.pumpAndSettle();
    await tester.tap(find.descendant(of: pinGroup, matching: find.text('置顶')));
    await tester.pumpAndSettle();
    await tester.tap(
      find.byKey(const ValueKey('venire_ctx_icon_only_venire_ctx.customize')),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byTooltip('完成'));
    await tester.pumpAndSettle();

    final override = saved?.overrides[kVenireContextMenuCustomizeEntryId];
    expect(override?.pin, VenireContextMenuPin.top);
    expect(override?.iconOnly, isTrue);

    await tester.tap(find.byKey(const ValueKey('tmp_more')));
    await tester.pumpAndSettle();
    expect(
      tester.widget(find.byKey(const ValueKey('venire_ctx_customize'))),
      isA<IconButton>(),
    );
  });
}
