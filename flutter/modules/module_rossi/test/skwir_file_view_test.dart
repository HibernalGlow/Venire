import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:module_rossi/src/skwir_file_view.dart';
import 'package:venire_design_system/venire_design_system.dart';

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

  testWidgets('Skwir retains the view across panels until retry or close', (
    tester,
  ) async {
    final created = <Map>[];
    final released = <int>[];
    final commands = <Map>[];
    const codec = StandardMethodCodec();
    addTearDown(
      () => messenger.setMockMethodCallHandler(
        SystemChannels.platform_views,
        null,
      ),
    );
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
          if (call.method == 'command') commands.add(call.arguments as Map);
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
    (String, String?, String?)? opened;
    (String, String, bool)? favorited;
    (bool?, bool?)? optionsChanged;
    Future<bool> Function(String)? tabOpener;
    Future<void> panel({
      bool updated = true,
      bool? discover,
    }) => tester.pumpWidget(
      MaterialApp(
        home: VenireRetainedPanelSwitcher(
          selectedId: discover == true ? 'discover' : 'files',
          children: {
            if (discover != null) 'discover': const SizedBox.expand(),
            'files': buildSkwirFileView(
              initialPath: '/first',
              locale: updated ? 'en-US' : 'zh-CN',
              penetrationEnabled: true,
              openFolderInNewTab: updated,
              onOptionsChanged: ({penetrationEnabled, openFolderInNewTab}) =>
                  optionsChanged = (penetrationEnabled, openFolderInNewTab),
              onOpenEntry: (source, page, nav) => opened = (source, page, nav),
              onToggleFavorite: (favPath, name, isDir) =>
                  favorited = (favPath, name, isDir),
              onTabOpenerChanged: (opener) => tabOpener = opener,
              onLocationChanged: (value) => path = value,
              onFailed: () => failures++,
              onClose: () => closes++,
            ),
          },
        ),
      ),
    );
    await panel(updated: false);
    await tester.pump();
    expect(created.single['path'], '/first');
    expect(created.single['locale'], 'zh-CN');
    expect(created.single['openFolderInNewTab'], isFalse);

    await event({'type': 'surface', 'textureId': 91});
    expect(tester.widget<Texture>(find.byType(Texture)).textureId, 91);
    expect(commands.single['cmd'], 'setOptions');
    expect(commands.single['locale'], 'zh-CN');
    expect(commands.single['penetrationEnabled'], isTrue);
    expect(commands.single['openFolderInNewTab'], isFalse);
    expect(tabOpener, isNotNull);

    // Cross-card openTab command via tabOpener callback.
    expect(await tabOpener!('/books/vol1.cbz'), isTrue);
    expect(commands.last, {'cmd': 'openTab', 'path': '/books/vol1.cbz'});

    // Updating locale and openFolderInNewTab pushes updated setOptions command.
    await panel();
    await tester.pump();
    expect(commands.last['cmd'], 'setOptions');
    expect(commands.last['locale'], 'en-US');
    expect(commands.last['openFolderInNewTab'], isTrue);

    await event({
      'type': 'optionChanged',
      'penetrationEnabled': false,
      'openFolderInNewTab': true,
      'archiveAction': 'browse_virtual',
    });
    expect(optionsChanged, (false, true));

    const query = 'query:ext:txt in:/docs';
    await event({'type': 'location', 'location': query});
    final before = commands.length;
    await panel(discover: true);
    await tester.pumpAndSettle();
    expect(find.byType(Texture), findsNothing);
    await panel(discover: false);
    await tester.pumpAndSettle();
    expect(path, query);
    expect(created, hasLength(1));
    expect(released, isEmpty);
    expect(commands, hasLength(before));
    expect(tester.widget<Texture>(find.byType(Texture)).textureId, 91);

    await event({'type': 'location', 'location': '/second'});
    expect(path, '/second');

    await event({
      'type': 'open',
      'source': '/book.cbz',
      'initialPageName': '03.png',
      'bookNavigationJson':
          '{"items":["/a.cbz","/book.cbz"],"current_index":1}',
    });
    expect(opened, (
      '/book.cbz',
      '03.png',
      '{"items":["/a.cbz","/book.cbz"],"current_index":1}',
    ));

    await event({
      'type': 'toggleFavorite',
      'path': '/books/fav',
      'name': 'fav',
      'isDirectory': true,
    });
    expect(favorited, ('/books/fav', 'fav', true));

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
    expect(tabOpener, isNull);

    await tester.pumpWidget(const SizedBox.shrink());
    expect(tabOpener, isNull);
    expect(released, created.map((v) => v['token']));
  }, variant: TargetPlatformVariant.only(TargetPlatform.macOS));
}
