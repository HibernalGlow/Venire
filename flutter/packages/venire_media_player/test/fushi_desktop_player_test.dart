import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:fushi_cli/fushi_cli.dart';
import 'package:venire_media_player/venire_media_player.dart';

void main() {
  const videoKey = 'video:test';
  late Directory stateDir;
  late _FushiCtlFixture handler;
  late FushiDesktopPlayer player;

  setUp(() async {
    stateDir = await Directory.systemTemp.createTemp('fushi-desktop-player');
    handler = _FushiCtlFixture();
    final server = CtlServer(handler: handler, stateDir: stateDir.path);
    await server.start();
    addTearDown(() async {
      await server.stop();
      await stateDir.delete(recursive: true);
    });
    player = FushiDesktopPlayer(environment: {kCtlDirEnv: stateDir.path});
  });

  test('opens the imported HTTP video at the shared player position', () async {
    await player.open(
      source: 'https://example.invalid/clip.mp4?token=abc',
      position: const Duration(seconds: 12, milliseconds: 345),
      headers: const {
        'REFERER': 'https://example.invalid/post',
        'User-Agent': 'Example Player',
      },
    );
    expect(handler.imported, {
      'url': 'https://example.invalid/clip.mp4?token=abc',
      'referer': 'https://example.invalid/post',
      'userAgent': 'Example Player',
    });
    expect(handler.openedKey, videoKey);
    expect(handler.openedPosition, '12.345');
  });

  test(
    'passes the local file path to Fushi and uses its own resume point',
    () async {
      final file = await File('${stateDir.path}/clip 1.mp4').create();
      await player.open(source: file.uri.toString(), position: null);
      expect(handler.paths, [file.path]);
      expect(handler.openedKey, videoKey);
      expect(handler.openedPosition, isNull);
    },
  );

  test('rejects unsupported headers before importing a video', () async {
    await expectLater(
      player.open(
        source: 'https://example.invalid/clip.mp4',
        position: null,
        headers: const {'Cookie': 'session=test'},
      ),
      throwsA(
        isA<FushiDesktopOpenException>().having(
          (error) => error.unsupportedHeaders,
          'unsupportedHeaders',
          true,
        ),
      ),
    );
    expect(handler.imported, isNull);
    expect(handler.openedKey, isNull);
  });

  test('propagates rejection by the installed desktop player', () async {
    handler.acceptOpen = false;
    await expectLater(
      player.open(source: 'https://example.invalid/clip.mp4', position: null),
      throwsA(isA<FushiDesktopOpenException>()),
    );
  });
}

class _FushiCtlFixture implements CtlDesktopHandler {
  Map<String, Object?>? imported;
  List<String>? paths;
  String? openedKey;
  String? openedPosition;
  bool acceptOpen = true;

  @override
  List<CtlRoute> get routes => [
    CtlRoute.post(UrlImportOps.root, (call) async {
      imported = {
        for (final name in ['url', 'referer', 'userAgent'])
          name: ?call.optString(name),
      };
      return {'key': 'video:test'};
    }),
    CtlRoute.post('/api/admin/library/import', (call) async {
      paths = call.stringList('paths');
      return {
        'results': [
          {
            'keys': ['video:test'],
          },
        ],
      };
    }),
    CtlRoute.post('/api/admin/library/items/:key/open', (call) async {
      openedKey = call.params['key'];
      openedPosition = call.optString('at');
      return {'opened': acceptOpen, 'key': openedKey};
    }),
  ];

  @override
  CtlAppStatus status() => CtlAppStatus(
    pid: pid,
    platform: Platform.operatingSystem,
    initialised: true,
  );

  @override
  Future<void> lookup(String word) async {}

  @override
  Future<CtlOpenResult> open(String target) async => throw UnimplementedError();

  @override
  Future<void> quit() async {}
}
