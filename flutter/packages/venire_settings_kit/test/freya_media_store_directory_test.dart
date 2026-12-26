import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_settings_kit/src/freya_platform_storage_bridge.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('creates the requested Android public download directory', () async {
    const channel = MethodChannel(FreyaPlatformStorageBridge.channelName);
    final calls = <MethodCall>[];
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(channel, (call) async {
          calls.add(call);
          return {'relativePath': 'Download/Freya/ptilo', 'created': true};
        });
    addTearDown(
      () => TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
          .setMockMethodCallHandler(channel, null),
    );

    const bridge = FreyaPlatformStorageBridge(forceAndroidForTest: true);
    expect(
      await bridge.ensureMediaStoreDirectory('Download/Freya/ptilo'),
      'Download/Freya/ptilo',
    );
    expect(calls.single.method, 'ensureMediaStoreDirectory');
    expect(calls.single.arguments, {'relativePath': 'Download/Freya/ptilo'});
  });

  test(
    'only accepts a checked absolute path for the requested public directory',
    () async {
      const channel = MethodChannel(FreyaPlatformStorageBridge.channelName);
      const bridge = FreyaPlatformStorageBridge(forceAndroidForTest: true);
      const target = 'Download/Freya/ptilo';
      const path = '/storage/emulated/0/$target';
      final messenger =
          TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
      addTearDown(() => messenger.setMockMethodCallHandler(channel, null));
      for (final candidate in [
        null,
        target,
        'content://storage/$target',
        '/other',
        path,
      ]) {
        messenger.setMockMethodCallHandler(
          channel,
          (_) async => {'relativePath': target, 'writablePath': candidate},
        );
        final directory = await bridge.prepareMediaStoreDirectory(target);
        expect(directory?.relativePath, target);
        expect(directory?.writablePath, candidate == path ? path : null);
      }
    },
  );
}
