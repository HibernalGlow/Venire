import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_gpui_host/flutter_gpui_host.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  final messenger =
      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;

  testWidgets('GpuiHost.isAvailable probes native availability on macOS', (
    tester,
  ) async {
    const channel = MethodChannel(kDefaultGpuiViewType);
    addTearDown(() => messenger.setMockMethodCallHandler(channel, null));

    messenger.setMockMethodCallHandler(channel, (_) async {
      throw MissingPluginException();
    });
    expect(await GpuiHost.isAvailable(), isFalse);

    messenger.setMockMethodCallHandler(channel, (call) async {
      expect(call.method, 'available');
      return true;
    });
    expect(await GpuiHost.isAvailable(), isTrue);
  }, variant: TargetPlatformVariant.only(TargetPlatform.macOS));

  test('GpuiHost.isAvailable returns false on unsupported platforms', () async {
    debugDefaultTargetPlatformOverride = TargetPlatform.linux;
    try {
      expect(await GpuiHost.isAvailable(), isFalse);
    } finally {
      debugDefaultTargetPlatformOverride = null;
    }
  });

  testWidgets('GpuiView mounts texture, routes commands/events, and falls back', (
    tester,
  ) async {
    final created = <Map>[];
    final released = <int>[];
    final commands = <Map>[];
    const codec = StandardMethodCodec();
    messenger.setMockMethodCallHandler(SystemChannels.platform_views, (
      call,
    ) async {
      if (call.method == 'create') {
        final values =
            const StandardMessageCodec().decodeMessage(
                  ByteData.sublistView(call.arguments['params'] as Uint8List),
                )
                as Map;
        created.add(values);
        final token = values['token'] as int;
        messenger.setMockMethodCallHandler(
          MethodChannel('$kDefaultGpuiViewType/$token'),
          (call) async {
            if (call.method == 'release') released.add(token);
            if (call.method == 'command') commands.add(call.arguments as Map);
            return true;
          },
        );
      }
      return null;
    });

    Future<void> emit(Map data) async {
      await messenger.handlePlatformMessage(
        "$kDefaultGpuiViewType/${created.last['token']}",
        codec.encodeMethodCall(MethodCall('event', data)),
        (_) {},
      );
      await tester.pump();
    }

    final controller = GpuiViewController();
    final events = <Map<Object?, Object?>>[];
    var connectedCount = 0;
    var failedCount = 0;

    await tester.pumpWidget(
      Directionality(
        textDirection: TextDirection.ltr,
        child: GpuiView(
          controller: controller,
          creationParams: const {'initial': 'hello'},
          onConnected: () => connectedCount++,
          onEvent: events.add,
          onFailed: () => failedCount++,
        ),
      ),
    );
    await tester.pump();

    expect(created.single['initial'], 'hello');
    await emit({'type': 'surface', 'textureId': 42});
    expect(connectedCount, 1);
    expect(controller.isConnected, isTrue);
    expect(tester.widget<Texture>(find.byType(Texture)).textureId, 42);

    expect(await controller.sendCommand({'cmd': 'ping'}), isTrue);
    expect(commands.single['cmd'], 'ping');

    await emit({'type': 'custom', 'value': 7});
    expect(events.single['value'], 7);

    // Trigger offscreen failure -> automatic direct mode recreation.
    await emit({'type': 'targetFailed'});
    expect(find.byType(Texture), findsNothing);
    expect(created, hasLength(2));
    expect(created.last['direct'], isTrue);
    expect(released, [created.first['token']]);

    await emit({'type': 'failed'});
    expect(failedCount, 1);

    await tester.pumpWidget(const SizedBox.shrink());
    expect(released, created.map((v) => v['token']));
  }, variant: TargetPlatformVariant.only(TargetPlatform.macOS));
}
