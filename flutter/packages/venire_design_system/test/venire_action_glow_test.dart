import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

const _playing = VenireTransportPulseKey(
  songId: 'a',
  isPlaying: true,
  queueIndex: 0,
);
const _paused = VenireTransportPulseKey(
  songId: 'a',
  isPlaying: false,
  queueIndex: 0,
);

Widget _host({
  required VenireActionGlowSignal signal,
  required VenireMotionTier tier,
  VenireTransportPulseKey? pulseKey,
  bool systemDisableAnimations = false,
  Widget child = const SizedBox.expand(),
  Brightness brightness = Brightness.dark,
}) {
  return MaterialApp(
    theme: VenireTheme.build(
      brightness: brightness,
      preset: VenirePalettePreset.fuyunjian,
    ),
    home: MediaQuery(
      data: MediaQueryData(disableAnimations: systemDisableAnimations),
      child: VenireMotionScope(
        tier: tier,
        child: Scaffold(
          body: VenireActionGlowLayer(
            signal: signal,
            pulseKey: pulseKey,
            isPlaying: pulseKey?.isPlaying ?? false,
            child: child,
          ),
        ),
      ),
    ),
  );
}

void main() {
  group('VenireActionGlowKind & models', () {
    test('defines all 19 Yoin action glow kinds with exact durations', () {
      expect(VenireActionGlowKind.values, hasLength(19));
      expect(VenireActionGlowKind.favoriteOn.durationMs, 1400);
      expect(VenireActionGlowKind.favoriteOff.durationMs, 700);
      expect(VenireActionGlowKind.gatherInto.durationMs, 1300);
      expect(VenireActionGlowKind.ratingCommit.durationFor(8), 1300);
      expect(VenireActionGlowKind.ratingCommit.durationFor(9.5), 1700);
      expect(VenireActionGlowKind.ratingCommit.durationFor(10), 1700);
      expect(VenireActionGlowKind.ratingClear.durationMs, 800);
      expect(VenireActionGlowKind.shuffleOn.durationMs, 800);
      expect(VenireActionGlowKind.shuffleOff.durationMs, 550);
      expect(VenireActionGlowKind.repeatAll.durationMs, 800);
      expect(VenireActionGlowKind.repeatOne.durationMs, 800);
      expect(VenireActionGlowKind.repeatOff.durationMs, 550);
      expect(VenireActionGlowKind.seekRelease.durationMs, 650);
      expect(VenireActionGlowKind.noteSave.durationMs, 1700);
      expect(VenireActionGlowKind.noteDelete.durationMs, 700);
      expect(VenireActionGlowKind.lyricsReveal.durationMs, 1300);
      expect(VenireActionGlowKind.translationWave.durationMs, 1900);
      expect(VenireActionGlowKind.deviceHandoff.durationMs, 2100);
      expect(VenireActionGlowKind.roomLift.durationMs, 900);
      expect(VenireActionGlowKind.coverHold.durationMs, 700);
      expect(VenireActionGlowKind.lineGlow.durationMs, 1400);
    });

    test(
      'retires active play-mode and translation-wave lights on handover',
      () {
        const key = Rect.fromLTWH(0, 0, 48, 48);
        final glows = <VenireActionGlow>[
          const VenireActionGlow(
            kind: VenireActionGlowKind.shuffleOn,
            anchorRoot: key,
            bornUptimeMs: 1000,
          ),
          const VenireActionGlow(
            kind: VenireActionGlowKind.favoriteOn,
            anchorRoot: key,
            bornUptimeMs: 1000,
          ),
          const VenireActionGlow(
            kind: VenireActionGlowKind.translationWave,
            anchorRoot: key,
            bornUptimeMs: 1000,
            value: 1,
          ),
        ];
        addVenireActionGlowHandingOver(
          glows,
          const VenireActionGlow(
            kind: VenireActionGlowKind.repeatOne,
            anchorRoot: key,
            bornUptimeMs: 1300,
          ),
        );
        expect(glows[0].retiredUptimeMs, 1300);
        expect(
          glows[0].isDone(1300 + VenireActionGlowMetrics.handOverMs),
          isFalse,
        );
        expect(
          glows[0].isDone(1301 + VenireActionGlowMetrics.handOverMs),
          isTrue,
        );
        expect(glows[1].retired, isFalse);
        expect(glows[2].retired, isFalse);

        addVenireActionGlowHandingOver(
          glows,
          const VenireActionGlow(
            kind: VenireActionGlowKind.translationWave,
            anchorRoot: key,
            bornUptimeMs: 1500,
            value: 0,
          ),
        );
        expect(glows[2].retiredUptimeMs, 1500);
        expect(glows[4].retired, isFalse);
      },
    );

    test('caps pending queue at maxPendingGlows (6)', () {
      final signal = VenireActionGlowSignal(clock: () => 100);
      addTearDown(signal.dispose);
      for (var i = 0; i < 9; i++) {
        signal.fireGlow(
          VenireActionGlowKind.seekRelease,
          Rect.fromLTWH(i.toDouble(), 0, 10, 10),
        );
      }
      expect(signal.pendingGlows, hasLength(6));
      expect(signal.pendingGlows.first.anchorRoot.left, 3);
    });

    test('paints every kind across start, mid, and end without error', () {
      final pal = VenireGlowPalette(
        Colors.deepPurple,
        Colors.teal,
        Colors.pink,
        dark: true,
      );
      for (final kind in VenireActionGlowKind.values) {
        final glow = VenireActionGlow(
          kind: kind,
          anchorRoot: const Rect.fromLTWH(300, 400, 48, 160),
          bornUptimeMs: 0,
          value: 10,
          targetY: 500,
          areaRoot: const Rect.fromLTWH(0, 300, 400, 300),
        );
        for (final t in [
          0.0,
          glow.durationMs / 2,
          glow.durationMs.toDouble(),
        ]) {
          final recorder = ui.PictureRecorder();
          paintVenireActionGlow(
            Canvas(recorder),
            const Size(400, 800),
            glow,
            t,
            Offset.zero,
            pal,
            BlendMode.screen,
          );
          recorder.endRecording().dispose();
        }
      }
    });
  });

  group('resolveVenireTransportPulse', () {
    test('absorbs buffering dip/resume after skip and handles play tap', () {
      const songB = VenireTransportPulseKey(
        songId: 'b',
        isPlaying: false,
        queueIndex: 1,
      );
      const songBPlaying = VenireTransportPulseKey(
        songId: 'b',
        isPlaying: true,
        queueIndex: 1,
      );
      final skipDecision = resolveVenireTransportPulse(
        previous: _playing,
        current: songB,
        tap: const VenireTransportTap(
          centerRoot: Offset(300, 600),
          uptimeMs: 1000,
          kind: VenireTransportTapKind.skipNext,
        ),
        nowUptimeMs: 1200,
        lyricsPrimary: false,
        handover: null,
      );
      expect(skipDecision.pulse, const VenirePulseSideFlow(fromEnd: true));
      expect(skipDecision.tapUsed, isTrue);
      expect(skipDecision.settle, isNotNull);

      final resumeDecision = resolveVenireTransportPulse(
        previous: songB,
        current: songBPlaying,
        tap: null,
        nowUptimeMs: 1800,
        lyricsPrimary: false,
        handover: null,
        settle: skipDecision.settle,
      );
      expect(resumeDecision.pulse, const VenirePulseNone());

      final expiredDecision = resolveVenireTransportPulse(
        previous: _playing,
        current: _paused,
        tap: const VenireTransportTap(
          centerRoot: Offset(100, 600),
          uptimeMs: 1000,
          kind: VenireTransportTapKind.playPause,
        ),
        nowUptimeMs: 5000,
        lyricsPrimary: false,
        handover: null,
      );
      expect(
        expiredDecision.pulse,
        const VenirePulseBurst(isPlay: false, focalRoot: null),
      );
      expect(expiredDecision.tapUsed, isFalse);
    });

    test('supports lyrics handover and restart-in-place detection', () {
      const songB = VenireTransportPulseKey(
        songId: 'b',
        isPlaying: true,
        queueIndex: 1,
      );
      final handoverDecision = resolveVenireTransportPulse(
        previous: _playing,
        current: songB,
        tap: null,
        nowUptimeMs: 1000,
        lyricsPrimary: true,
        handover: const VenireLyricsHandover(fromSongId: 'a', toSongId: 'b'),
      );
      expect(handoverDecision.pulse, const VenirePulseNone());

      final prevTap = const VenireTransportTap(
        centerRoot: Offset(60, 600),
        uptimeMs: 1000,
        kind: VenireTransportTapKind.skipPrevious,
        songId: 'a',
        positionMs: 8000,
      );
      expect(prevTap.restartedInPlace('a', 200), isTrue);
      expect(prevTap.restartedInPlace('a', 7500), isFalse);
      expect(prevTap.restartedInPlace('b', 200), isFalse);
    });
  });

  group('VenireMotionTier zero-mount & zero-idle-ticker discipline', () {
    test('capability getters match the 4-tier contract', () {
      expect(VenireMotionTier.off.enableActionGlow, isFalse);
      expect(VenireMotionTier.off.enableActionGlowParticles, isFalse);
      expect(VenireMotionTier.off.enableActionGlowAmbient, isFalse);

      expect(VenireMotionTier.reduced.enableActionGlow, isFalse);
      expect(VenireMotionTier.reduced.enableActionGlowParticles, isFalse);
      expect(VenireMotionTier.reduced.enableActionGlowAmbient, isFalse);

      expect(VenireMotionTier.standard.enableActionGlow, isTrue);
      expect(VenireMotionTier.standard.enableActionGlowParticles, isFalse);
      expect(VenireMotionTier.standard.enableActionGlowAmbient, isFalse);

      expect(VenireMotionTier.rich.enableActionGlow, isTrue);
      expect(VenireMotionTier.rich.enableActionGlowParticles, isTrue);
      expect(VenireMotionTier.rich.enableActionGlowAmbient, isTrue);
    });

    for (final tier in [VenireMotionTier.off, VenireMotionTier.reduced]) {
      testWidgets(
        '$tier mounts zero glow CustomPaint and schedules no frames',
        (tester) async {
          final signal = VenireActionGlowSignal();
          addTearDown(signal.dispose);
          await tester.pumpWidget(
            _host(signal: signal, tier: tier, pulseKey: _playing),
          );
          final glowPaint = find.descendant(
            of: find.byType(VenireActionGlowLayer),
            matching: find.byType(CustomPaint),
          );
          expect(glowPaint, findsNothing);
          signal
            ..fireGlow(
              VenireActionGlowKind.favoriteOn,
              const Rect.fromLTWH(200, 400, 48, 48),
            )
            ..recordTapDots(const Rect.fromLTWH(100, 500, 120, 56), lean: 0)
            ..firePlayPauseBurst(isPlay: true);
          await tester.pump();
          await tester.pump(const Duration(milliseconds: 16));
          expect(tester.binding.hasScheduledFrame, isFalse);
        },
      );
    }

    testWidgets(
      'system disableAnimations forces zero-mount even in rich tier',
      (tester) async {
        final signal = VenireActionGlowSignal();
        addTearDown(signal.dispose);
        await tester.pumpWidget(
          _host(
            signal: signal,
            tier: VenireMotionTier.rich,
            pulseKey: _playing,
            systemDisableAnimations: true,
          ),
        );
        final glowPaint = find.descendant(
          of: find.byType(VenireActionGlowLayer),
          matching: find.byType(CustomPaint),
        );
        expect(glowPaint, findsNothing);
        signal.fireGlow(
          VenireActionGlowKind.favoriteOn,
          const Rect.fromLTWH(200, 400, 48, 48),
        );
        await tester.pump();
        expect(tester.binding.hasScheduledFrame, isFalse);
      },
    );

    testWidgets('rich tier stays idle at rest, animates on glow, and stops', (
      tester,
    ) async {
      final signal = VenireActionGlowSignal();
      addTearDown(signal.dispose);
      await tester.pumpWidget(
        _host(signal: signal, tier: VenireMotionTier.rich, pulseKey: _playing),
      );
      final glowPaint = find.descendant(
        of: find.byType(VenireActionGlowLayer),
        matching: find.byType(CustomPaint),
      );
      expect(glowPaint, findsOneWidget);
      await tester.pump();
      expect(tester.binding.hasScheduledFrame, isFalse);

      signal.fireGlow(
        VenireActionGlowKind.favoriteOn,
        const Rect.fromLTWH(300, 500, 48, 48),
      );
      await tester.pump();
      expect(signal.pendingGlows, isEmpty);
      await tester.pump(const Duration(milliseconds: 400));
      expect(tester.binding.hasScheduledFrame, isTrue);
      await tester.pump(const Duration(milliseconds: 1200));
      await tester.pump(const Duration(milliseconds: 16));
      expect(tester.binding.hasScheduledFrame, isFalse);
    });

    testWidgets('standard tier animates soft burst and stops cleanly', (
      tester,
    ) async {
      var now = 1000;
      final signal = VenireActionGlowSignal(clock: () => now);
      addTearDown(signal.dispose);
      await tester.pumpWidget(
        _host(
          signal: signal,
          tier: VenireMotionTier.standard,
          pulseKey: _playing,
        ),
      );
      signal
        ..recordTap(const Offset(180, 600), VenireTransportTapKind.playPause)
        ..recordTapDots(const Rect.fromLTWH(120, 572, 120, 56), lean: 0);
      now += 200;
      await tester.pumpWidget(
        _host(
          signal: signal,
          tier: VenireMotionTier.standard,
          pulseKey: _paused,
        ),
      );
      expect(signal.lastTap, isNull);
      await tester.pump(const Duration(milliseconds: 300));
      expect(tester.binding.hasScheduledFrame, isTrue);
      await tester.pump(
        const Duration(milliseconds: VenireActionGlowMetrics.pauseBurstMs + 50),
      );
      await tester.pump(const Duration(milliseconds: 16));
      expect(tester.binding.hasScheduledFrame, isFalse);
    });

    testWidgets('standard ignores holds, dots, waits and directional sweeps', (
      tester,
    ) async {
      final signal = VenireActionGlowSignal();
      addTearDown(signal.dispose);
      await tester.pumpWidget(
        _host(signal: signal, tier: VenireMotionTier.standard),
      );
      await tester.pumpAndSettle();
      signal.playHeld.value = true;
      signal.glowHold.value = const VenireGlowHold(
        kind: VenireGlowHoldKind.scrub,
        pointRoot: Offset(40, 40),
        barRoot: Rect.fromLTWH(0, 30, 300, 20),
      );
      signal.waiting.value = true;
      signal
        ..recordTapDots(const Rect.fromLTWH(40, 40, 40, 40), lean: 1)
        ..fireFlowLight(forward: true)
        ..fireSideFlow(fromEnd: false);
      expect(tester.binding.hasScheduledFrame, isFalse);
    });

    testWidgets('stationary press settles and cancelled taps never commit', (
      tester,
    ) async {
      final signal = VenireActionGlowSignal();
      addTearDown(signal.dispose);
      Widget host(bool enabled) => _host(
        signal: signal,
        tier: VenireMotionTier.rich,
        child: Center(
          child: VenireActionGlowTrigger(
            enabled: enabled,
            isPlayHoldKey: true,
            transportTapKind: VenireTransportTapKind.playPause,
            tapDotsLean: 0,
            child: const SizedBox.square(dimension: 48),
          ),
        ),
      );
      await tester.pumpWidget(host(true));
      final key = find.byType(VenireActionGlowTrigger);
      final press = await tester.startGesture(tester.getCenter(key));
      expect(signal.playHeld.value, isTrue);
      await tester.pumpAndSettle();
      expect(tester.binding.hasScheduledFrame, isFalse);
      await press.cancel();
      expect(signal.playHeld.value, isFalse);
      expect(tester.binding.hasScheduledFrame, isTrue);
      await tester.pumpAndSettle();
      final drag = await tester.startGesture(tester.getCenter(key));
      await drag.moveBy(const Offset(60, 0));
      expect(signal.playHeld.value, isFalse);
      await drag.moveBy(const Offset(-60, 0));
      await drag.up();
      await tester.pumpWidget(host(false));
      await tester.tap(key);
      await tester.pumpAndSettle();
      expect(signal.lastTap, isNull);
      expect(signal.tapDots.value, isNull);
    });

    testWidgets('tier changes retain the child and discard stale events', (
      tester,
    ) async {
      final signal = VenireActionGlowSignal();
      addTearDown(signal.dispose);
      final child = StatefulBuilder(builder: (_, _) => const SizedBox.expand());
      Future<void> show(VenireMotionTier tier) => tester.pumpWidget(
        Directionality(
          textDirection: TextDirection.ltr,
          child: VenireMotionScope(
            tier: tier,
            child: VenireActionGlowLayer(signal: signal, child: child),
          ),
        ),
      );
      await show(VenireMotionTier.rich);
      final content = find.byWidget(child);
      final state = tester.state(content);
      await show(VenireMotionTier.reduced);
      expect(tester.state(content), same(state));
      expect(tester.element(content).venireActionGlow, isNull);
      signal
        ..recordTap(const Offset(24, 24), VenireTransportTapKind.playPause)
        ..fireGlow(
          VenireActionGlowKind.favoriteOn,
          const Rect.fromLTWH(0, 0, 48, 48),
        );
      await show(VenireMotionTier.rich);
      await tester.pump();
      expect(tester.state(content), same(state));
      expect(signal.lastTap, isNull);
      expect(signal.pendingGlows, isEmpty);
      expect(tester.binding.hasScheduledFrame, isFalse);
    });

    test('tap dots produce non-zero hex-lattice dots mid-flight', () {
      final dots = VenireDotLayers(1);
      final recorder = ui.PictureRecorder();
      paintVenireTapDots(
        Canvas(recorder),
        dots,
        const Rect.fromLTWH(100, 100, 120, 56),
        1,
        0.3,
        Colors.deepPurple,
      );
      recorder.endRecording().dispose();
      expect(dots.count, greaterThan(0));
    });
  });
}
