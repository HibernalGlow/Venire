import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/src/notify/venire_notify_gateway.dart';

void main() {
  const overwrite = VenireNotifyTopic(
    id: 'sync.remoteOverwrite',
    throttle: Duration(minutes: 1),
  );

  late DateTime now;
  late List<VenireNotifyEvent> shown;
  late bool ambientOn;
  late VenireNotifyGateway gateway;

  setUp(() {
    now = DateTime(2026, 12, 9);
    shown = [];
    ambientOn = true;
    gateway = VenireNotifyGateway(
      allows: (_) => ambientOn,
      clock: () => now,
      renderer: shown.add,
    );
  });

  test('ambient topic respects host switch', () {
    ambientOn = false;
    expect(
      gateway.submit(const VenireNotifyEvent(topic: overwrite, title: 'x')),
      isFalse,
    );
    expect(shown, isEmpty);
  });

  test('userInitiated bypasses switch', () {
    ambientOn = false;
    gateway.submit(
      const VenireNotifyEvent(topic: overwrite, title: 'x', userInitiated: true),
    );
    expect(shown, hasLength(1));
  });

  test('action feedback is never muted', () {
    ambientOn = false;
    gateway.submit(
      const VenireNotifyEvent(topic: VenireNotifyTopic.action, title: 'saved'),
    );
    expect(shown, hasLength(1));
  });

  test('throttle merges duplicates and reports merged count', () {
    const e = VenireNotifyEvent(topic: overwrite, title: 't', message: 'm');
    expect(gateway.submit(e), isTrue);
    expect(gateway.submit(e), isFalse);
    expect(gateway.submit(e), isFalse);
    now = now.add(const Duration(minutes: 2));
    expect(gateway.submit(e), isTrue);
    expect(shown.last.merged, 2);
  });

  test('different messages are not merged', () {
    gateway.submit(const VenireNotifyEvent(topic: overwrite, title: 'a'));
    gateway.submit(const VenireNotifyEvent(topic: overwrite, title: 'b'));
    expect(shown, hasLength(2));
  });

  test('blank title is dropped', () {
    expect(
      gateway.submit(const VenireNotifyEvent(topic: overwrite, title: '  ')),
      isFalse,
    );
  });
}
