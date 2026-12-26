import 'dart:ui' show Tristate;

import 'package:flutter/gestures.dart' show kSecondaryMouseButton;
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

Widget _wrap({
  required Widget child,
  VenireMotionTier tier = VenireMotionTier.rich,
  TextDirection textDirection = TextDirection.ltr,
  VenireActionGlowSignal? signal,
}) {
  Widget body = Center(child: child);
  if (signal != null) {
    body = VenireActionGlowLayer(
      signal: signal,
      placement: VenireActionGlowPlacement.foreground,
      child: body,
    );
  }
  return MaterialApp(
    home: Directionality(
      textDirection: textDirection,
      child: VenireMotionScope(
        tier: tier,
        child: Scaffold(body: body),
      ),
    ),
  );
}

void main() {
  group('VenireSwipeToggleCapsule interactions', () {
    testWidgets('primary tap opens popover without toggling', (tester) async {
      var taps = 0;
      final toggles = <bool>[];
      await tester.pumpWidget(
        _wrap(
          child: VenireSwipeToggleCapsule(
            active: false,
            onTap: () => taps++,
            onToggle: toggles.add,
            child: const Text('未超分'),
          ),
        ),
      );

      await tester.tap(find.byType(VenireSwipeToggleCapsule));
      await tester.pumpAndSettle();

      expect(taps, 1);
      expect(toggles, isEmpty);
    });

    testWidgets('desktop right-click toggles without opening popover', (
      tester,
    ) async {
      var taps = 0;
      final toggles = <bool>[];
      var active = false;
      await tester.pumpWidget(
        StatefulBuilder(
          builder: (context, setState) => _wrap(
            child: VenireSwipeToggleCapsule(
              active: active,
              onTap: () => taps++,
              onToggle: (next) {
                toggles.add(next);
                setState(() => active = next);
              },
              child: const Text('超分'),
            ),
          ),
        ),
      );

      await tester.tap(
        find.byType(VenireSwipeToggleCapsule),
        buttons: kSecondaryMouseButton,
      );
      await tester.pumpAndSettle();
      expect(taps, 0);
      expect(toggles, [true]);

      await tester.tap(
        find.byType(VenireSwipeToggleCapsule),
        buttons: kSecondaryMouseButton,
      );
      await tester.pumpAndSettle();
      expect(taps, 0);
      expect(toggles, [true, false]);
    });

    testWidgets('horizontal swipe respects direction, threshold, and RTL', (
      tester,
    ) async {
      final toggles = <bool>[];
      var active = false;
      await tester.pumpWidget(
        StatefulBuilder(
          builder: (context, setState) => _wrap(
            child: VenireSwipeToggleCapsule(
              active: active,
              swipeAxis: Axis.horizontal,
              onTap: () {},
              onToggle: (next) {
                toggles.add(next);
                setState(() => active = next);
              },
              child: const Text('超分状态'),
            ),
          ),
        ),
      );

      final capsule = find.byType(VenireSwipeToggleCapsule);
      // Off: short right swipe and left swipe do not commit.
      await tester.drag(capsule, const Offset(10, 0));
      await tester.pumpAndSettle();
      await tester.drag(capsule, const Offset(-40, 0));
      await tester.pumpAndSettle();
      expect(toggles, isEmpty);

      // Off: right swipe past threshold turns on.
      await tester.drag(capsule, const Offset(48, 0));
      await tester.pumpAndSettle();
      expect(toggles, [true]);

      // On: right swipe does not turn off.
      await tester.drag(capsule, const Offset(48, 0));
      await tester.pumpAndSettle();
      expect(toggles, [true]);

      // On: left swipe past threshold turns off.
      await tester.drag(capsule, const Offset(-48, 0));
      await tester.pumpAndSettle();
      expect(toggles, [true, false]);

      // RTL: swipe left turns on, swipe right turns off.
      toggles.clear();
      await tester.pumpWidget(
        StatefulBuilder(
          builder: (context, setState) => _wrap(
            textDirection: TextDirection.rtl,
            child: VenireSwipeToggleCapsule(
              active: active,
              swipeAxis: Axis.horizontal,
              onTap: () {},
              onToggle: (next) {
                toggles.add(next);
                setState(() => active = next);
              },
              child: const Text('超分状态'),
            ),
          ),
        ),
      );
      await tester.drag(capsule, const Offset(48, 0));
      await tester.pumpAndSettle();
      expect(toggles, isEmpty);
      await tester.drag(capsule, const Offset(-48, 0));
      await tester.pumpAndSettle();
      expect(toggles, [true]);
      await tester.drag(capsule, const Offset(48, 0));
      await tester.pumpAndSettle();
      expect(toggles, [true, false]);
    });

    testWidgets(
      'vertical swipe inside horizontal scroll view avoids gesture clash',
      (tester) async {
        final controller = ScrollController();
        addTearDown(controller.dispose);
        final toggles = <bool>[];
        var active = false;

        await tester.pumpWidget(
          StatefulBuilder(
            builder: (context, setState) => _wrap(
              child: SizedBox(
                width: 240,
                child: SingleChildScrollView(
                  controller: controller,
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      const SizedBox(width: 40),
                      VenireSwipeToggleCapsule(
                        active: active,
                        swipeAxis: Axis.vertical,
                        onTap: () {},
                        onToggle: (next) {
                          toggles.add(next);
                          setState(() => active = next);
                        },
                        child: const Text('超分'),
                      ),
                      const SizedBox(width: 360),
                    ],
                  ),
                ),
              ),
            ),
          ),
        );

        final capsule = find.byType(VenireSwipeToggleCapsule);
        // Horizontal drag scrolls parent without toggling the capsule,
        // keeping the capsule visible inside the 240dp viewport.
        await tester.drag(capsule, const Offset(-40, 0));
        await tester.pumpAndSettle();
        expect(controller.offset, greaterThan(0));
        expect(toggles, isEmpty);

        // Vertical swipe up turns on, down turns off.
        await tester.drag(capsule, const Offset(0, -40));
        await tester.pumpAndSettle();
        expect(toggles, [true]);

        await tester.drag(capsule, const Offset(0, 40));
        await tester.pumpAndSettle();
        expect(toggles, [true, false]);
      },
    );

    testWidgets('long press fires start/end without tap or toggle', (
      tester,
    ) async {
      var taps = 0;
      var toggles = 0;
      var starts = 0;
      var ends = 0;
      await tester.pumpWidget(
        _wrap(
          child: VenireSwipeToggleCapsule(
            active: false,
            onTap: () => taps++,
            onToggle: (_) => toggles++,
            onLongPressStart: () => starts++,
            onLongPressEnd: () => ends++,
            child: const Text('原图'),
          ),
        ),
      );

      final gesture = await tester.startGesture(
        tester.getCenter(find.byType(VenireSwipeToggleCapsule)),
      );
      await tester.pump(const Duration(milliseconds: 650));
      expect(starts, 1);
      expect(ends, 0);
      await gesture.up();
      await tester.pumpAndSettle();
      expect(ends, 1);
      expect(taps, 0);
      expect(toggles, 0);
    });

    testWidgets('rebounds cleanly when async onToggle does not flip active', (
      tester,
    ) async {
      final toggles = <bool>[];
      await tester.pumpWidget(
        _wrap(
          child: VenireSwipeToggleCapsule(
            active: false,
            semanticLabel: '超分开关',
            onTap: () {},
            onToggle: toggles.add,
            child: const Text('未超分'),
          ),
        ),
      );

      await tester.drag(
        find.byType(VenireSwipeToggleCapsule),
        const Offset(64, 0),
      );
      await tester.pumpAndSettle();
      expect(toggles, [true]);
      // Confirm no lingering timer or exception and semantics remain off.
      final handle = tester.ensureSemantics();
      try {
        final semantics = tester.getSemantics(
          find.bySemanticsLabel(RegExp('超分开关')),
        );
        expect(semantics.flagsCollection.isToggled, Tristate.isFalse);
      } finally {
        handle.dispose();
      }
    });
  });

  group('VenireSwipeToggleCapsule motion tier and action glow', () {
    testWidgets('off tier mounts zero CustomPaint and keeps all interactions', (
      tester,
    ) async {
      var taps = 0;
      final toggles = <bool>[];
      var active = false;
      await tester.pumpWidget(
        StatefulBuilder(
          builder: (context, setState) => _wrap(
            tier: VenireMotionTier.off,
            child: VenireSwipeToggleCapsule(
              active: active,
              onTap: () => taps++,
              onToggle: (next) {
                toggles.add(next);
                setState(() => active = next);
              },
              child: const Text('未超分'),
            ),
          ),
        ),
      );

      final capsule = find.byType(VenireSwipeToggleCapsule);
      expect(
        find.descendant(of: capsule, matching: find.byType(CustomPaint)),
        findsNothing,
      );

      await tester.tap(capsule);
      await tester.pump();
      expect(taps, 1);

      await tester.tap(capsule, buttons: kSecondaryMouseButton);
      await tester.pump();
      expect(toggles, [true]);

      await tester.drag(capsule, const Offset(-48, 0));
      await tester.pump();
      expect(toggles, [true, false]);
    });

    testWidgets('emits shuffleOn/shuffleOff and tapDots in rich tier only', (
      tester,
    ) async {
      final richSignal = VenireActionGlowSignal();
      addTearDown(richSignal.dispose);
      final emittedKinds = <VenireActionGlowKind>[];
      final leans = <int>[];
      richSignal.glowFires.addListener(() {
        emittedKinds.addAll(richSignal.pendingGlows.map((g) => g.kind));
      });
      richSignal.tapDots.addListener(() {
        final dots = richSignal.tapDots.value;
        if (dots != null) leans.add(dots.lean);
      });

      var active = false;
      late StateSetter update;
      await tester.pumpWidget(
        StatefulBuilder(
          builder: (context, setState) {
            update = setState;
            return _wrap(
              tier: VenireMotionTier.rich,
              signal: richSignal,
              child: VenireSwipeToggleCapsule(
                active: active,
                onTap: () {},
                onToggle: (next) => setState(() => active = next),
                child: const Text('超分'),
              ),
            );
          },
        ),
      );
      await tester.pumpAndSettle();

      update(() => active = true);
      await tester.pumpAndSettle();
      update(() => active = false);
      await tester.pumpAndSettle();

      expect(emittedKinds, [
        VenireActionGlowKind.shuffleOn,
        VenireActionGlowKind.shuffleOff,
      ]);
      expect(leans, [1, -1]);

      // Off tier emits nothing.
      final offSignal = VenireActionGlowSignal();
      addTearDown(offSignal.dispose);
      final offKinds = <VenireActionGlowKind>[];
      offSignal.glowFires.addListener(() {
        offKinds.addAll(offSignal.pendingGlows.map((g) => g.kind));
      });

      var offActive = false;
      late StateSetter updateOff;
      await tester.pumpWidget(
        StatefulBuilder(
          builder: (context, setState) {
            updateOff = setState;
            return _wrap(
              tier: VenireMotionTier.off,
              signal: offSignal,
              child: VenireSwipeToggleCapsule(
                active: offActive,
                onTap: () {},
                onToggle: (next) => setState(() => offActive = next),
                child: const Text('超分'),
              ),
            );
          },
        ),
      );
      updateOff(() => offActive = true);
      await tester.pump();
      expect(offKinds, isEmpty);
    });
  });
}
