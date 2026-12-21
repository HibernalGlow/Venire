import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:nsh_flutter_embed/nsh_flutter_embed.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  final messenger =
      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
  const platform = SystemChannels.platform_views;
  const type = 'dev.venire/nsh';
  late Map args;
  late MethodChannel bridge;
  late List<String> commands;
  late bool focus;
  late List<Object?> permissions;
  int delayedFrames = 0;
  late int? selection;
  late bool returned;

  setUp(() {
    focus = true;
    delayedFrames = 0;
    returned = false;
    selection = null;
    commands = [];
    permissions = [];
    messenger.setMockMethodCallHandler(platform, (call) async {
      if (call.method == 'create') {
        args = const StandardMessageCodec().decodeMessage(
          ByteData.sublistView(call.arguments['params']),
        ) as Map;
        bridge = MethodChannel('$type/${args["token"]}');
        messenger.setMockMethodCallHandler(bridge, (call) async {
          commands.add(call.method);
          if (call.method == 'permission') permissions.add(call.arguments);
          if (call.method == 'focus' && delayedFrames > 0) {
            delayedFrames--;
            return false;
          }
          return call.method != 'focus' || focus;
        });
      }
      return null;
    });
  });

  tearDown(() {
    messenger.setMockMethodCallHandler(platform, null);
  });

  Future<void> mount(
    WidgetTester tester, {
    Future<bool> Function(int)? checkAccess,
  }) async {
    debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
    addTearDown(() => debugDefaultTargetPlatformOverride = null);
    await tester.pumpWidget(
      MaterialApp(
        home: Builder(
          builder: (context) {
            return TextButton(
              onPressed: () async {
                selection = await Navigator.of(context).push<int>(
                  RawDialogRoute<int>(
                    transitionDuration: Duration.zero,
                    pageBuilder: (_, _, _) => ImagePanel(
                      checkAccess: checkAccess,
                      images: {3: '03.png'},
                      revision: 'tab/1',
                      title: 'Images',
                      cancel: 'Cancel',
                    ),
                  ),
                );
                returned = true;
              },
              child: const Text('card'),
            );
          },
        ),
      ),
    );
    await tester.tap(find.text('card'));
    await tester.pumpAndSettle();
    expect(find.byType(AppKitView), findsOneWidget);
    expect(args['images'], [
      {'id': '3', 'name': '03.png'},
    ]);
    expect(args['capabilities'], ['image.single']);
    expect(args['theme']['title'], 'Images');
    expect(args['checkAccess'], checkAccess == null ? isNull : isTrue);
    expect(args.containsKey('probe'), isFalse);
  }

  Future<void> event(
    WidgetTester tester,
    String kind, {
    bool stale = false,
    int version = 1,
    String id = '3',
  }) async {
    const codec = StandardMethodCodec();
    final message = codec.encodeMethodCall(
      MethodCall('event', {
        'kind': kind,
        'protocolVersion': version,
        'capabilities': ['image.single'],
        'id': id,
        'ticket': {...args['ticket'] as Map, if (stale) 'generation': -1},
      }),
    );
    final dispatched = messenger.handlePlatformMessage(
      bridge.name,
      message,
      null,
    );
    await tester.pump();
    await tester.pumpAndSettle();
    await dispatched;
  }

  Future<void> requestAccess(
    WidgetTester tester,
    int request, {
    bool retry = false,
    bool stale = false,
    String id = '3',
  }) async {
    const codec = StandardMethodCodec();
    final call = MethodCall('event', {
      'control': 'access',
      'protocolVersion': 1,
      'ticket': {...args['ticket'] as Map, if (stale) 'generation': -1},
      'id': id,
      'request': request,
      'retry': retry,
    });
    final dispatched = messenger.handlePlatformMessage(
      bridge.name,
      codec.encodeMethodCall(call),
      null,
    );
    await dispatched;
  }

  void restored(int? expected) {
    expect(returned, isTrue);
    expect(selection, expected);
    expect(find.byType(ImagePanel), findsNothing);
    expect(find.text('card'), findsOneWidget);
    expect(commands.where((method) => method == 'release'), hasLength(1));
  }

  testWidgets(
    'stale message ignored, frame and focus required before selection',
    (tester) async {
      await mount(tester);
      await event(tester, 'select', stale: true);
      expect(returned, isFalse);
      await event(tester, 'frame');
      expect(commands, contains('focus'));
      await event(tester, 'select');
      restored(3);
    },
  );

  testWidgets('denied access requires retry then a new approved selection', (
    tester,
  ) async {
    final checked = <int>[];
    await mount(
      tester,
      checkAccess: (id) async {
        checked.add(id);
        return checked.length > 1;
      },
    );
    await event(tester, 'frame');
    await requestAccess(tester, 1, stale: true);
    expect(checked, isEmpty);
    await requestAccess(tester, 1);
    await requestAccess(tester, 2, retry: true);
    expect(returned, isFalse);
    await requestAccess(tester, 3);
    await event(tester, 'select');
    expect(checked, [3, 3, 3]);
    expect(permissions, [
      {'request': 1, 'denied': true},
      {'request': 2, 'denied': false},
      {'request': 3, 'denied': false},
    ]);
    restored(3);
  });

  testWidgets('native read error cannot authorize a forged select', (
    tester,
  ) async {
    await mount(
      tester,
      checkAccess: (_) async => throw PlatformException(code: 'denied'),
    );
    await event(tester, 'frame');
    await requestAccess(tester, 1);
    expect(permissions.single, {'request': 1, 'denied': true});
    await event(tester, 'select');
    restored(null);
  });

  testWidgets('late read completion is ignored after the panel is gone', (
    tester,
  ) async {
    final reply = Completer<bool>();
    await mount(tester, checkAccess: (_) => reply.future);
    await event(tester, 'frame');
    final pending = requestAccess(tester, 1);
    await tester.pump();
    await event(tester, 'back');
    reply.complete(true);
    await tester.pumpAndSettle();
    await pending;
    expect(permissions, isEmpty);
    restored(null);
  });

  testWidgets('AppKit attaches its window after the first focus request', (
    tester,
  ) async {
    delayedFrames = 1;
    await mount(tester);
    await event(tester, 'frame');
    expect(commands.where((name) => name == 'focus'), hasLength(2));
    expect(returned, isFalse);
    await event(tester, 'select');
    restored(3);
  });

  testWidgets('default build never calls the native host', (tester) async {
    debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
    addTearDown(() => debugDefaultTargetPlatformOverride = null);
    const availability = MethodChannel(type);
    var calls = 0;
    messenger.setMockMethodCallHandler(availability, (_) async {
      calls++;
      return false;
    });
    addTearDown(() => messenger.setMockMethodCallHandler(availability, null));
    await tester.pumpWidget(const MaterialApp(home: Text('card')));
    expect(NshImagePicker.enabled, isFalse);
    final result = await NshImagePicker.open(
      tester.element(find.text('card')),
      images: {0: '01.png'},
      revision: 'tab/1',
      title: 'Images',
      cancel: 'Cancel',
    );
    expect(result, isNull);
    expect(calls, 0);
    expect(find.byType(ImagePanel), findsNothing);
  });

  for (final failure in [
    'focus',
    'version',
    'timeout',
    'systemBack',
    'hidden',
    'unknown',
    'early',
    'back',
  ]) {
    testWidgets('restore the original card once on $failure', (tester) async {
      await mount(tester);
      switch (failure) {
        case 'focus':
          focus = false;
          await event(tester, 'frame');
          expect(commands.where((name) => name == 'focus'), hasLength(4));
        case 'version':
          await event(tester, 'frame', version: 99);
        case 'timeout':
          await tester.pump(const Duration(seconds: 7));
        case 'systemBack':
          await tester.binding.handlePopRoute();
        case 'hidden':
          await event(tester, 'frame');
          tester.binding.handleAppLifecycleStateChanged(
            AppLifecycleState.hidden,
          );
          tester.binding.handleAppLifecycleStateChanged(
            AppLifecycleState.resumed,
          );
        case 'unknown':
          await event(tester, 'frame');
          await event(tester, 'select', id: '4');
        case 'early':
          await event(tester, 'select');
        case 'back':
          await event(tester, 'back');
      }
      await tester.pumpAndSettle();
      restored(null);
    });
  }
}
