import 'dart:io' show Directory, File;

// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

List<VenireReactionSlotItem> _items(List<String> ids, {Set<String> selected = const {}}) {
  const glyphs = {
    'heart': ('❤️', 'Like'),
    'fire': ('🔥', 'Fire'),
    'style': ('🎨', 'Style'),
    'comp': ('✨', 'Comp'),
    'pin': ('📌', 'Pin'),
    'later': ('⏳', 'Later'),
    'color': ('🌸', 'Color'),
    'dark': ('🖤', 'Dark'),
    'laugh': ('😂', 'Laugh'),
    'touch': ('😢', 'Touch'),
    'world': ('🧠', 'World'),
    'story': ('📖', 'Story'),
  };
  return [
    for (final id in ids)
      VenireReactionSlotItem(
        id: id,
        glyph: glyphs[id]?.$1 ?? '⭐',
        label: glyphs[id]?.$2 ?? id,
        selected: selected.contains(id),
      ),
  ];
}

void main() {
  test('layout stays fixed-angle in open area and adapts to inward fan near edges', () {
    const viewport = Size(400, 800);
    final openLayout = computeVenireReactionWheelLayout(
      anchorCenter: const Offset(200, 400),
      viewportSize: viewport,
      innerCount: 6,
      outerCount: 6,
      innerRadius: 78,
      outerRadius: 132,
      slotSize: 44,
    );
    expect(openLayout.isInwardFan, isFalse);
    expect(openLayout.innerSlots.first.center.dy, lessThan(400));

    final edgeLayout = computeVenireReactionWheelLayout(
      anchorCenter: const Offset(24, 24),
      viewportSize: viewport,
      innerCount: 6,
      outerCount: 6,
      innerRadius: 78,
      outerRadius: 132,
      slotSize: 44,
    );
    expect(edgeLayout.isInwardFan, isTrue);
    for (final slot in [...edgeLayout.innerSlots, ...edgeLayout.outerSlots]) {
      expect(slot.center.dx, greaterThanOrEqualTo(34));
      expect(slot.center.dy, greaterThanOrEqualTo(34));
      expect(slot.center.dx, lessThanOrEqualTo(366));
      expect(slot.center.dy, lessThanOrEqualTo(766));
    }
  });

  test('hitTest respects deadzone and second-ring threshold', () {
    final layout = computeVenireReactionWheelLayout(
      anchorCenter: const Offset(300, 300),
      viewportSize: const Size(600, 600),
      innerCount: 6,
      outerCount: 6,
      innerRadius: 78,
      outerRadius: 132,
      slotSize: 44,
    );
    expect(
      hitTestVenireReactionWheel(
        pointerOffsetFromCenter: const Offset(10, 10),
        layout: layout,
        deadzoneRadius: 26,
        outerThresholdRadius: 102,
        secondRingEnabled: true,
      ),
      isNull,
    );

    final innerHit = hitTestVenireReactionWheel(
      pointerOffsetFromCenter: const Offset(0, -78),
      layout: layout,
      deadzoneRadius: 26,
      outerThresholdRadius: 102,
      secondRingEnabled: true,
    );
    expect(innerHit, const VenireReactionWheelHit(ring: 0, index: 0));

    final outerWhenOff = hitTestVenireReactionWheel(
      pointerOffsetFromCenter: const Offset(0, -132),
      layout: layout,
      deadzoneRadius: 26,
      outerThresholdRadius: 102,
      secondRingEnabled: false,
    );
    expect(outerWhenOff, const VenireReactionWheelHit(ring: 0, index: 0));

    final outerWhenOn = hitTestVenireReactionWheel(
      pointerOffsetFromCenter: const Offset(0, -132),
      layout: layout,
      deadzoneRadius: 26,
      outerThresholdRadius: 102,
      secondRingEnabled: true,
    );
    expect(outerWhenOn, const VenireReactionWheelHit(ring: 1, index: 0));
  });

  testWidgets('hybrid wheel: tap opens sticky multi-select, drag-release toggles and closes, more button fires', (tester) async {
    final toggled = <String>[];
    var moreOpened = 0;

    await tester.pumpWidget(
      MaterialApp(
        theme: const ExpressiveThemePack().buildTheme(brightness: Brightness.light),
        home: Scaffold(
          body: Center(
            child: VenireReactionWheelTrigger(
              innerItems: _items(VenireReactionWheelConfig.defaultInnerSlotIds),
              outerItems: _items(VenireReactionWheelConfig.defaultOuterSlotIds),
              config: const VenireReactionWheelConfig(secondRingEnabled: true),
              onToggleSlot: toggled.add,
              onOpenMore: () => moreOpened++,
              child: const SizedBox(
                key: ValueKey('trigger_box'),
                width: 44,
                height: 44,
                child: Icon(Icons.add),
              ),
            ),
          ),
        ),
      ),
    );

    // 1. Tap opens sticky multi-select; selecting 2 items keeps wheel open.
    await tester.tap(find.byKey(const ValueKey('trigger_box')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('venire_reaction_slot_0_heart')));
    await tester.pump();
    await tester.tap(find.byKey(const ValueKey('venire_reaction_slot_1_dark')));
    await tester.pump();
    expect(toggled, ['heart', 'dark']);
    expect(find.byKey(const ValueKey('venire_reaction_wheel_more_btn')), findsOneWidget);

    // Tap center more button closes wheel and triggers onOpenMore.
    await tester.tap(find.byKey(const ValueKey('venire_reaction_wheel_more_btn')));
    await tester.pumpAndSettle();
    expect(moreOpened, 1);
    expect(find.byKey(const ValueKey('venire_reaction_wheel_more_btn')), findsNothing);

    // 2. Press-hold-drag straight up into ring 1 and release toggles once and closes.
    toggled.clear();
    final center = tester.getCenter(find.byKey(const ValueKey('trigger_box')));
    final gesture = await tester.startGesture(center);
    await tester.pump(const Duration(milliseconds: 220));
    await gesture.moveTo(center + const Offset(0, -132));
    await tester.pump();
    await gesture.up();
    await tester.pumpAndSettle();
    expect(toggled, ['color']);
    expect(find.byKey(const ValueKey('venire_reaction_wheel_more_btn')), findsNothing);
  });

  testWidgets('pill strip supports empty, plain keep, 3+overflow, narrow collapse, EnergyUI, reduced motion, and a11y', (tester) async {
    String? tapped;
    var overflowTapped = 0;

    await tester.pumpWidget(
      MaterialApp(
        theme: const EnergyThemePack().buildTheme(brightness: Brightness.dark),
        home: MediaQuery(
          data: const MediaQueryData(
            size: Size(400, 800),
            accessibleNavigation: true,
            disableAnimations: true,
          ),
          child: Scaffold(
            body: Column(
              children: [
                const VenireReactionPillStrip(
                  items: [],
                  showPlainKeepWhenEmpty: false,
                ),
                const VenireReactionPillStrip(
                  items: [],
                  showPlainKeepWhenEmpty: true,
                  plainKeepBadge: Icon(Icons.inventory_2_rounded, key: ValueKey('plain_keep_icon')),
                ),
                VenireReactionPillStrip(
                  items: _items(const ['heart', 'fire', 'style', 'comp']),
                  onTapItem: (id) => tapped = id,
                  onTapOverflow: () => overflowTapped++,
                ),
                SizedBox(
                  width: 56,
                  child: VenireReactionPillStrip(
                    items: _items(const ['heart', 'fire', 'style']),
                    onTapOverflow: () => overflowTapped++,
                  ),
                ),
                VenireReactionWheelTrigger(
                  innerItems: _items(const ['heart', 'fire', 'style', 'comp']),
                  onToggleSlot: (id) => tapped = id,
                  onOpenMore: () => overflowTapped++,
                  child: const SizedBox(
                    key: ValueKey('a11y_trigger'),
                    width: 44,
                    height: 44,
                    child: Icon(Icons.add),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );

    expect(find.byKey(const ValueKey('plain_keep_icon')), findsOneWidget);
    expect(find.byKey(const ValueKey('venire_reaction_pill_heart')), findsOneWidget);
    expect(find.text('+1'), findsOneWidget);
    expect(find.text('+2'), findsOneWidget);

    await tester.tap(find.byKey(const ValueKey('venire_reaction_pill_heart')).first);
    expect(tapped, 'heart');
    await tester.tap(find.text('+1'));
    expect(overflowTapped, 1);

    // Accessible navigation opens list menu instead of radial overlay.
    await tester.tap(find.byKey(const ValueKey('a11y_trigger')));
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('reaction_a11y_item_heart')), findsOneWidget);
    await tester.tap(find.byKey(const ValueKey('reaction_a11y_item_heart')));
    await tester.pumpAndSettle();
    expect(tapped, 'heart');
  });

  testWidgets('wheel shows slot meaning labels below icons by default and respects showSlotLabels toggle', (tester) async {
    expect(VenireReactionWheelConfig.defaults.showSlotLabels, isTrue);
    expect(VenireReactionWheelConfig.defaults.useTwitterEmojiFont, isTrue);

    final serialized = VenireReactionWheelConfig.defaults.toJson();
    final roundTripped = VenireReactionWheelConfig.fromJson(serialized);
    expect(roundTripped.showSlotLabels, isTrue);
    expect(roundTripped.useTwitterEmojiFont, isTrue);

    const disabledConfig = VenireReactionWheelConfig(
      showSlotLabels: false,
      useTwitterEmojiFont: false,
    );
    expect(
      VenireReactionWheelConfig.fromJson(disabledConfig.toJson()).showSlotLabels,
      isFalse,
    );
    expect(
      VenireReactionWheelConfig.fromJson(disabledConfig.toJson()).useTwitterEmojiFont,
      isFalse,
    );

    final resolvedPath = VenireEmojiFont.resolveSharedFontPath(
      freyaRootOverride: '/tmp/test_freya',
    );
    expect(resolvedPath, '/tmp/test_freya/shared/resources/fonts/Twemoji.Mozilla.ttf');

    // 1. Default config shows label pills under slots.
    await tester.pumpWidget(
      MaterialApp(
        theme: const ExpressiveThemePack().buildTheme(brightness: Brightness.light),
        home: Scaffold(
          body: Center(
            child: VenireReactionWheelTrigger(
              innerItems: _items(VenireReactionWheelConfig.defaultInnerSlotIds),
              config: VenireReactionWheelConfig.defaults,
              onToggleSlot: (_) {},
              child: const SizedBox(
                key: ValueKey('label_trigger_on'),
                width: 44,
                height: 44,
                child: Icon(Icons.add),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.byKey(const ValueKey('label_trigger_on')));
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('venire_reaction_slot_label_0_heart')), findsOneWidget);
    expect(find.text('Like'), findsOneWidget);
    await tester.tapAt(const Offset(5, 5));
    await tester.pumpAndSettle();

    // 2. Disabling showSlotLabels hides label pills.
    await tester.pumpWidget(
      MaterialApp(
        theme: const ExpressiveThemePack().buildTheme(brightness: Brightness.light),
        home: Scaffold(
          body: Center(
            child: VenireReactionWheelTrigger(
              innerItems: _items(VenireReactionWheelConfig.defaultInnerSlotIds),
              config: disabledConfig,
              onToggleSlot: (_) {},
              child: const SizedBox(
                key: ValueKey('label_trigger_off'),
                width: 44,
                height: 44,
                child: Icon(Icons.add),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.byKey(const ValueKey('label_trigger_off')));
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('venire_reaction_slot_label_0_heart')), findsNothing);
    expect(find.text('Like'), findsNothing);
  });

  test('VenireEmojiFont fetches on demand with CDN fallback, validates PNG, and caches in Freya shared dir', () async {
    final tempRoot = await Directory.systemTemp.createTemp('venire_twemoji_test_');
    addTearDown(() async {
      VenireEmojiFont.resetForTest();
      if (await tempRoot.exists()) {
        await tempRoot.delete(recursive: true);
      }
    });

    VenireEmojiFont.resetForTest();
    VenireEmojiFont.debugFreyaRootOverride = tempRoot.path;

    // 1. Verify URI resolution for both root-assets and direct-72x72 bases.
    expect(
      VenireEmojiFont.resolveCdnPngUri(
        VenireEmojiFont.defaultCdnBaseUrls.first,
        '2764',
      )?.path,
      endsWith('/assets/72x72/2764.png'),
    );
    expect(
      VenireEmojiFont.resolveCdnPngUri(
        VenireEmojiFont.defaultCdnBaseUrls[1],
        '2764',
      )?.path,
      endsWith('/72x72/2764.png'),
    );

    // 2. Primary CDN returns invalid non-PNG bytes; fallback CDN returns valid PNG.
    const validPng = <int>[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x01];
    final requestedHosts = <String>[];
    VenireEmojiFont.debugHttpFetcher = (uri) async {
      requestedHosts.add(uri.host);
      if (uri.host.contains('jsdelivr')) {
        return const <int>[0x3C, 0x68, 0x74, 0x6D, 0x6C, 0x3E]; // <html> rejected
      }
      return validPng;
    };

    final beforeRev = VenireEmojiFont.revisionListenable.value;
    final savedPath = await VenireEmojiFont.ensureGlyphCached('❤️');
    expect(savedPath, isNotNull);
    expect(File(savedPath!).existsSync(), isTrue);
    expect(savedPath, contains('/shared/resources/fonts/twemoji/2764.png'));
    expect(requestedHosts.any((h) => h.contains('jsdelivr')), isTrue);
    expect(requestedHosts.any((h) => h.contains('cdnjs')), isTrue);
    expect(VenireEmojiFont.revisionListenable.value, greaterThan(beforeRev));

    // 3. Subsequent resolve hits memory/disk cache without any network call.
    final callsBefore = requestedHosts.length;
    expect(VenireEmojiFont.resolveGlyphPngPath('❤️'), savedPath);
    expect(await VenireEmojiFont.ensureGlyphCached('❤️'), savedPath);
    expect(requestedHosts.length, callsBefore);
  });
}
