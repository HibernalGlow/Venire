import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_notifications/venire_notifications.dart';

void main() {
  group('VenireNotifyGateway & VenireNotifySettings', () {
    const overwrite = VenireNotifyTopic(
      id: 'sync.remoteOverwrite',
      throttle: Duration(minutes: 1),
    );
    const selfManaged = VenireNotifyTopic(
      id: 'reader.switch',
      policy: VenireNotifyPolicy.selfManaged,
    );

    late DateTime now;
    late List<VenireNotifyEvent> shown;
    late VenireNotifySettings settings;
    late VenireNotifyGateway gateway;

    setUp(() {
      now = DateTime(2026, 12, 9);
      shown = [];
      settings = const VenireNotifySettings();
      gateway = VenireNotifyGateway(
        allows: (t) => settings.allowsTopic(t),
        isSessionMuted: () => settings.sessionMuted,
        clock: () => now,
        renderer: shown.add,
      );
    });

    test('ambient topic respects master switch, per-topic override, and DND', () {
      settings = settings.copyWith(enabled: false);
      expect(
        gateway.submit(const VenireNotifyEvent(topic: overwrite, title: 'x')),
        isFalse,
      );

      settings = const VenireNotifySettings().setTopicEnabled(overwrite, false);
      expect(settings.topicOverrides[overwrite.id], isFalse);
      expect(
        gateway.submit(const VenireNotifyEvent(topic: overwrite, title: 'x')),
        isFalse,
      );

      // Restoring default removes override key instead of storing redundant true.
      settings = settings.setTopicEnabled(overwrite, true);
      expect(settings.topicOverrides.containsKey(overwrite.id), isFalse);

      // Session DND mutes ambient topics.
      settings = settings.copyWith(sessionMuted: true);
      expect(
        gateway.submit(const VenireNotifyEvent(topic: overwrite, title: 'x')),
        isFalse,
      );
      expect(shown, isEmpty);
    });

    test('userInitiated, actionFeedback, and selfManaged bypass mute', () {
      settings = settings.copyWith(enabled: false, sessionMuted: true);
      expect(
        gateway.submit(
          const VenireNotifyEvent(
            topic: overwrite,
            title: 'manual',
            userInitiated: true,
          ),
        ),
        isTrue,
      );
      expect(
        gateway.submit(
          const VenireNotifyEvent(
            topic: VenireNotifyTopic.action,
            title: 'saved',
          ),
        ),
        isTrue,
      );
      expect(
        gateway.submit(
          const VenireNotifyEvent(topic: selfManaged, title: 'page 2'),
        ),
        isTrue,
      );
      expect(shown, hasLength(3));
    });

    test('throttle merges identical events and carries merged count', () {
      const e = VenireNotifyEvent(topic: overwrite, title: 't', message: 'm');
      expect(gateway.submit(e), isTrue);
      expect(gateway.submit(e), isFalse);
      expect(gateway.submit(e), isFalse);
      now = now.add(const Duration(minutes: 2));
      expect(gateway.submit(e), isTrue);
      expect(shown.last.merged, 2);
    });

    test('different messages are not merged and blank events are dropped', () {
      expect(
        gateway.submit(const VenireNotifyEvent(topic: overwrite, title: 'a')),
        isTrue,
      );
      expect(
        gateway.submit(const VenireNotifyEvent(topic: overwrite, title: 'b')),
        isTrue,
      );
      expect(
        gateway.submit(const VenireNotifyEvent(topic: overwrite, title: '   ')),
        isFalse,
      );
      expect(shown, hasLength(2));
    });
  });

  group('VenireToastStyleConfig & resolveVenireToastOverlaySpec', () {
    test('clamps out-of-range values and forces close button on permanent', () {
      final spec = resolveVenireToastOverlaySpec(
        const VenireToastStyleConfig(
          position: VenireToastPosition.bottomLeft,
          edgePadding: 999,
          durationMs: 0,
          maxWidth: 100,
          opacityPercent: 10,
          maxVisible: 99,
          animationDurationMs: 5000,
          showProgressBar: true,
          showCloseButton: false,
        ),
      );
      expect(spec.alignment, Alignment.bottomLeft);
      expect(spec.edgePadding, VenireToastStyleLimits.maxEdgePadding);
      expect(spec.permanent, isTrue);
      expect(spec.showsCountdown, isFalse);
      expect(spec.showClose, isTrue);
      expect(spec.maxWidth, VenireToastStyleLimits.minWidth);
      expect(spec.opacity, closeTo(0.30, 0.001));
      expect(spec.maxVisible, VenireToastStyleLimits.maxVisible);
      expect(
        spec.animationDuration,
        const Duration(milliseconds: VenireToastStyleLimits.maxAnimationMs),
      );
    });

    test('parses legacy Ptilo TopNotificationPosition values', () {
      expect(
        VenireToastPosition.fromStorage('TOP_BAR_OVERLAY'),
        VenireToastPosition.topCenter,
      );
      expect(
        VenireToastPosition.fromStorage('TOP_END'),
        VenireToastPosition.topRight,
      );
    });
  });

  group('VenireNotificationCenter & Claim/Release', () {
    test('claiming suppresses standalone overlay until released', () {
      final center = VenireNotificationCenter();
      center.publish(
        const VenireAppNotification(
          id: 'sync_1',
          channel: VenireNotificationChannels.syncStatus,
          title: 'Synced',
          compactLabel: 'Synced',
          detailText: 'Synced 3 items',
        ),
      );
      expect(
        center.shouldShowStandaloneOverlay(
          VenireNotificationChannels.syncStatus,
        ),
        isTrue,
      );

      center.claim('pulse_hub', {VenireNotificationChannels.syncStatus});
      expect(
        center.shouldShowStandaloneOverlay(
          VenireNotificationChannels.syncStatus,
        ),
        isFalse,
      );

      center.release('pulse_hub');
      expect(
        center.shouldShowStandaloneOverlay(
          VenireNotificationChannels.syncStatus,
        ),
        isTrue,
      );

      center.muteForSession();
      expect(center.standaloneOverlayNotifications, isEmpty);
      center.dispose();
    });

    testWidgets(
      'VenireClaimNotificationChannel releases automatically on unmount',
      (tester) async {
        final center = VenireNotificationCenter();
        center.publish(
          const VenireAppNotification(
            id: 'sync_2',
            channel: VenireNotificationChannels.syncStatus,
            title: 'Sync OK',
            compactLabel: 'Sync OK',
            detailText: 'Sync OK',
          ),
        );

        var showHub = true;
        late StateSetter setHostState;
        await tester.pumpWidget(
          MaterialApp(
            home: StatefulBuilder(
              builder: (context, setState) {
                setHostState = setState;
                return Scaffold(
                  body: Stack(
                    children: [
                      VenireFloatingNotificationHost(center: center),
                      if (showHub)
                        VenireClaimNotificationChannel(
                          center: center,
                          hostId: 'hub',
                          channels: const {
                            VenireNotificationChannels.syncStatus,
                          },
                          child: const SizedBox(width: 20, height: 20),
                        ),
                    ],
                  ),
                );
              },
            ),
          ),
        );
        await tester.pump();
        expect(
          find.byKey(const ValueKey('venire_floating_notification_pill')),
          findsNothing,
        );

        setHostState(() => showHub = false);
        await tester.pumpAndSettle();
        expect(
          find.byKey(const ValueKey('venire_floating_notification_pill')),
          findsOneWidget,
        );
        center.dispose();
      },
    );

    testWidgets('VenireToastOverlayController renders and dismisses toast', (
      tester,
    ) async {
      addTearDown(VenireToastOverlayController.instance.resetForTest);
      late BuildContext captured;
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: Builder(
              builder: (context) {
                captured = context;
                return const SizedBox.shrink();
              },
            ),
          ),
        ),
      );
      VenireToastOverlayController.instance.show(
        captured,
        title: 'Hello Toast',
        message: 'Details',
        tone: VenireTone.success,
        spec: resolveVenireToastOverlaySpec(
          const VenireToastStyleConfig(durationMs: 0),
        ),
      );
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));
      expect(find.text('Hello Toast'), findsOneWidget);
      expect(find.text('Details'), findsOneWidget);

      await tester.tap(find.byIcon(Icons.close_rounded));
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.text('Hello Toast'), findsNothing);
    });
  });
}
