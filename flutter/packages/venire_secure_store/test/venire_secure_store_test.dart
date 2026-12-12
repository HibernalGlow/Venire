import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_secure_store/venire_secure_store.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('memory store read/write/delete', () async {
    final s = MemoryVenireSecureStore();
    expect(await s.read('k'), isNull);
    await s.write('k', 'v');
    expect(await s.read('k'), 'v');
    await s.delete('k');
    expect(await s.read('k'), isNull);
  });

  test(
    'macOS fallback keeps existing sessions and handles missing entitlement',
    () async {
      debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
      addTearDown(() => debugDefaultTargetPlatformOverride = null);
      const channel = MethodChannel(
        'plugins.it_nomads.com/flutter_secure_storage',
      );
      final messenger =
          TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
      addTearDown(() => messenger.setMockMethodCallHandler(channel, null));
      final protected = {'k': 'existing'};
      final loginKeychain = <String, String>{};
      messenger.setMockMethodCallHandler(channel, (call) async {
        final key = call.arguments['key'] as String;
        final usesProtection =
            call.arguments['options']['usesDataProtectionKeychain'] == 'true';
        final entries = usesProtection ? protected : loginKeychain;
        switch (call.method) {
          case 'read':
            return entries[key];
          case 'write':
            if (usesProtection) {
              throw PlatformException(
                code: 'Unexpected security result code',
                details: -34018,
              );
            }
            entries[key] = call.arguments['value'] as String;
          case 'delete':
            entries.remove(key);
        }
        return null;
      });
      final store = FlutterVenireSecureStore.withMacOsLoginKeychainFallback();

      expect(await store.read('k'), 'existing');
      await store.delete('k');
      await store.write('k', 'fallback');
      expect(await store.read('k'), 'fallback');
      expect(loginKeychain['k'], 'fallback');
      await store.delete('k');
      expect(await store.read('k'), isNull);
    },
  );
}
