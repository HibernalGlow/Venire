import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:module_rossi/src/skwir_file_view.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  final messenger =
      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
  const type = 'dev.venire/skwir';

  testWidgets('missing or failing macOS host keeps the Flutter fallback', (
    tester,
  ) async {
    const channel = MethodChannel(type);
    addTearDown(() => messenger.setMockMethodCallHandler(channel, null));
    messenger.setMockMethodCallHandler(channel, (_) async {
      throw MissingPluginException();
    });
    expect(await probeSkwir(), isFalse);
    messenger.setMockMethodCallHandler(channel, (_) async {
      throw PlatformException(code: 'unavailable');
    });
    expect(await probeSkwir(), isFalse);
    messenger.setMockMethodCallHandler(channel, (call) async {
      expect(call.method, 'available');
      return true;
    });
    expect(await probeSkwir(), isTrue);
  }, variant: TargetPlatformVariant.only(TargetPlatform.macOS));

  test(
    'no Windows host is advertised before D3D and input are installed',
    () async {
      debugDefaultTargetPlatformOverride = TargetPlatform.windows;
      try {
        expect(await probeSkwir(), isFalse);
      } finally {
        debugDefaultTargetPlatformOverride = null;
      }
    },
  );

  testWidgets('texture, reader hints, direct retry, close and release', (
    tester,
  ) async {
    final created = <Map>[];
    final released = <int>[];
    final options = <Map>[];
    const codec = StandardMethodCodec();
    messenger.setMockMethodCallHandler(SystemChannels.platform_views, (
      call,
    ) async {
      if (call.method == 'create') {
        final values = const StandardMessageCodec().decodeMessage(
          ByteData.sublistView(call.arguments['params'] as Uint8List),
        ) as Map;
        created.add(values);
        final token = values['token'] as int;
        messenger.setMockMethodCallHandler(MethodChannel('$type/$token'), (
          call,
        ) async {
          if (call.method == 'release') released.add(token);
          if (call.method == 'command') options.add(call.arguments as Map);
          return true;
        });
      }
      return null;
    });
    Future<void> event(Map data) async {
      await messenger.handlePlatformMessage(
        "$type/${created.last['token']}",
        codec.encodeMethodCall(MethodCall('event', data)),
        (_) {},
      );
      await tester.pump();
    }

    var failures = 0;
    var closes = 0;
    String? path;
    (String, String?)? opened;
    await tester.pumpWidget(
      MaterialApp(
        home: buildSkwirFileView(
          initialPath: '/first',
          penetrationEnabled: true,
          onOpenEntry: (source, page) => opened = (source, page),
          onLocationChanged: (value) => path = value,
          onFailed: () => failures++,
          onClose: () => closes++,
        ),
      ),
    );
    await tester.pump();
    expect(created.single['path'], '/first');
    await event({'type': 'surface', 'textureId': 91});
    expect(tester.widget<Texture>(find.byType(Texture)).textureId, 91);
    expect(options.single['penetrationEnabled'], isTrue);
    await event({'type': 'location', 'location': '/second'});
    expect(path, '/second');
    await event({
      'type': 'open',
      'source': '/book.cbz',
      'initialPageName': '03.png',
    });
    expect(opened, ('/book.cbz', '03.png'));
    await event({'type': 'targetFailed'});
    expect(find.byType(Texture), findsNothing);
    expect(created, hasLength(2));
    expect(created.last['direct'], isTrue);
    expect(created.last['path'], '/second');
    expect(released, [created.first['token']]);
    await event({'type': 'surface', 'textureId': -1});
    await event({'type': 'close'});
    expect(closes, 1);
    await event({'type': 'failed'});
    expect(failures, 1);
    await tester.pumpWidget(const SizedBox.shrink());
    expect(released, created.map((v) => v['token']));
  }, variant: TargetPlatformVariant.only(TargetPlatform.macOS));
}
