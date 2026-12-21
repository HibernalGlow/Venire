import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:nsh_flutter_embed/nsh_flutter_embed.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  final messenger =
      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
  const platform = SystemChannels.platform_views;
  const type = 'dev.venire/nsh';
  const availability = MethodChannel(type);

  late Map args;
  late MethodChannel bridge;
  late List<String> commands;
  late bool hostAvailable;
  late bool focus;

  final entries = [
    const VenireNavigationEntrySpec(
      id: 'home',
      label: 'Home',
      icon: Icon(Icons.home),
    ),
    const VenireNavigationEntrySpec(
      id: 'bookshelf',
      label: 'Bookshelf',
      icon: Icon(Icons.book),
    ),
    const VenireNavigationEntrySpec(
      id: 'search',
      label: 'Search',
      icon: Icon(Icons.search),
      kind: VenireNavigationEntryKind.action,
    ),
  ];

  final initialDesktop = VenireNavigationLayoutDraft(
    main: const ['home', 'bookshelf'],
    actions: const ['search'],
    layeredIcons: false,
  );

  final initialMobile = VenireNavigationLayoutDraft(
    main: const ['home'],
    actions: const ['search'],
    layeredIcons: false,
  );

  setUp(() {
    hostAvailable = true;
    focus = true;
    commands = [];
    messenger.setMockMethodCallHandler(availability, (call) async {
      if (call.method == 'available') return hostAvailable;
      return null;
    });
    messenger.setMockMethodCallHandler(platform, (call) async {
      if (call.method == 'create') {
        args =
            const StandardMessageCodec().decodeMessage(
                  ByteData.sublistView(call.arguments['params']),
                )
                as Map;
        bridge = MethodChannel('$type/${args["token"]}');
        messenger.setMockMethodCallHandler(bridge, (call) async {
          commands.add(call.method);
          return call.method != 'focus' || focus;
        });
      }
      return null;
    });
  });

  tearDown(() {
    VenireExternalPanelHost.opener = null;
    messenger.setMockMethodCallHandler(availability, null);
    messenger.setMockMethodCallHandler(platform, null);
  });

  Future<void> emitEvent(
    WidgetTester tester,
    String kind, {
    String? id,
    int version = 1,
    bool stale = false,
  }) async {
    const codec = StandardMethodCodec();
    final message = codec.encodeMethodCall(
      MethodCall('event', {
        'kind': kind,
        'protocolVersion': version,
        'capabilities': ['ui.panel'],
        if (id != null) 'id': id,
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

  testWidgets(
    'showVenireNavigationCustomizationDialog routes through generic NshComponentHost and commits drafts',
    (tester) async {
      debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
      addTearDown(() => debugDefaultTargetPlatformOverride = null);

      VenireNavigationLayoutDraft? savedDesktop;
      VenireNavigationLayoutDraft? savedMobile;
      var changedCalls = 0;

      VenireExternalPanelHost.opener =
          (
            context, {
            required component,
            required payload,
            required title,
            required cancel,
          }) => NshComponentHost.open(
            context,
            component: component,
            payload: payload,
            title: title,
            cancel: cancel,
            forceEnable: true,
          );

      await tester.pumpWidget(
        MaterialApp(
          home: Builder(
            builder: (context) => TextButton(
              onPressed: () {
                showVenireNavigationCustomizationDialog(
                  context,
                  availableEntries: entries,
                  desktop: initialDesktop,
                  mobile: initialMobile,
                  defaultDesktop: initialDesktop,
                  defaultMobile: initialMobile,
                  onChanged: (_, _) => changedCalls++,
                  onSave: (d, m) async {
                    savedDesktop = d;
                    savedMobile = m;
                    return true;
                  },
                );
              },
              child: const Text('open-nav'),
            ),
          ),
        ),
      );

      await tester.tap(find.text('open-nav'));
      await tester.pumpAndSettle();

      expect(find.byType(NshComponentPanel), findsOneWidget);
      expect(find.byType(VenireNavigationCustomizationDialog), findsNothing);
      expect(args['capabilities'], ['ui.panel']);
      expect(args['component'], 'nav.customize');
      expect((args['payload'] as Map)['entries'], hasLength(3));

      await emitEvent(tester, 'frame');
      expect(commands, contains('focus'));

      final payload = jsonEncode({
        'desktop': {
          'main': ['bookshelf', 'home'],
          'actions': <String>[],
          'layeredIcons': true,
        },
        'mobile': {
          'main': ['home', 'search'],
          'actions': <String>[],
          'layeredIcons': true,
        },
      });
      await emitEvent(tester, 'select', id: payload);

      expect(find.byType(NshComponentPanel), findsNothing);
      expect(find.byType(VenireNavigationCustomizationDialog), findsNothing);
      expect(changedCalls, 1);
      expect(savedDesktop?.main, ['bookshelf', 'home']);
      expect(savedDesktop?.actions, isEmpty);
      expect(savedDesktop?.layeredIcons, isTrue);
      expect(savedMobile?.main, ['home', 'search']);
      expect(commands.where((m) => m == 'release'), hasLength(1));
    },
  );

  testWidgets(
    'falls back to Flutter VenireNavigationCustomizationDialog when NSH fails',
    (tester) async {
      debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
      addTearDown(() => debugDefaultTargetPlatformOverride = null);

      VenireExternalPanelHost.opener =
          (
            context, {
            required component,
            required payload,
            required title,
            required cancel,
          }) => NshComponentHost.open(
            context,
            component: component,
            payload: payload,
            title: title,
            cancel: cancel,
            forceEnable: true,
          );

      await tester.pumpWidget(
        MaterialApp(
          home: Builder(
            builder: (context) => TextButton(
              onPressed: () {
                showVenireNavigationCustomizationDialog(
                  context,
                  availableEntries: entries,
                  desktop: initialDesktop,
                  defaultDesktop: initialDesktop,
                );
              },
              child: const Text('open-nav'),
            ),
          ),
        ),
      );

      await tester.tap(find.text('open-nav'));
      await tester.pumpAndSettle();
      expect(find.byType(NshComponentPanel), findsOneWidget);

      await emitEvent(tester, 'failed');
      await tester.pumpAndSettle();

      expect(find.byType(NshComponentPanel), findsNothing);
      expect(find.byType(VenireNavigationCustomizationDialog), findsOneWidget);
    },
  );

  testWidgets(
    'default build has NshComponentHost disabled and never touches native channel',
    (tester) async {
      debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
      addTearDown(() => debugDefaultTargetPlatformOverride = null);

      var calls = 0;
      messenger.setMockMethodCallHandler(availability, (_) async {
        calls++;
        return true;
      });

      await tester.pumpWidget(const MaterialApp(home: Text('host')));
      expect(NshComponentHost.enabled, isFalse);
      final result = await NshComponentHost.open(
        tester.element(find.text('host')),
        component: 'nav.customize',
        payload: const {},
        title: 'Customize Navigation',
        cancel: 'Cancel',
      );
      expect(result.handled, isFalse);
      expect(calls, 0);
    },
  );
}
