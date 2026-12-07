import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  tearDown(PtiloRustFrbTransport.resetConnectStateForTest);

  test(
    'applies connect failure cooldown instead of repeating prepareImageCache',
    () async {
      var prepareAttempts = 0;
      final transport = PtiloRustFrbTransport(
        prepareImageCache: () async {
          prepareAttempts += 1;
          throw StateError('prepare failed');
        },
      );

      await expectLater(transport.connect(), throwsStateError);
      expect(prepareAttempts, 1);

      // Subsequent invokes during cooldown short-circuit without repeating init.
      final resp = await transport.invoke('settings.get', {'key': 'ui.theme'});
      expect(resp.ok, isFalse);
      expect(prepareAttempts, 1);
    },
  );
}
