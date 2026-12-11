import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

final class _RecordingTransport implements PtiloCoreTransport {
  final calls = <(String, Map<String, Object?>)>[];
  PtiloBridgeResponse? response;

  @override
  String get transportName => 'artist-selection-fixture';
  @override
  bool isConnected = false;
  @override
  Future<void> connect() async => isConnected = true;
  @override
  Future<void> disconnect() async => isConnected = false;
  @override
  Future<PtiloBridgeResponse> invoke(
    String method, [
    Map<String, Object?> params = const {},
  ]) async {
    calls.add((method, params));
    return response ??
        const PtiloBridgeResponse(
          id: 'fixture',
          ok: true,
          result: {
            'ok': true,
            'data': {'kept': true, 'outputPath': '/downloads/201.txt'},
          },
        );
  }
}

void main() {
  test('mixed artist actions preserve image and novel RPC contracts', () async {
    final rust = _RecordingTransport();
    final fallback = _RecordingTransport();
    final router = PtiloBackendRouter(
      kotlinTransport: fallback,
      rustTransport: rust,
      config: PtiloBackendRoutingConfig.singleRustFirst,
    );
    addTearDown(router.disconnect);
    final client = PtiloCoreClient(transport: router);
    await client.addBookmark(201, restrict: 'private');
    await client.removeBookmark(201);
    await client.addNovelBookmark(201, restrict: 'private');
    await client.removeNovelBookmark(201);
    await client.toggleKeep(201, accountId: 7, nativeId: 'novel:201');
    final downloaded = await client.downloadNovel(
      201,
      outputDir: ' /downloads ',
      relativePath: ' stories ',
      destPath: ' /downloads/stories/201.txt ',
      title: 'A story',
      authorName: 'Author',
      tags: ['StoryTag'],
    );
    expect(downloaded['outputPath'], '/downloads/201.txt');
    expect(rust.calls.map((call) => {'method': call.$1, 'params': call.$2}), [
      {
        'method': 'bookmark.add',
        'params': {'illustId': 201, 'restrict': 'private'},
      },
      {
        'method': 'bookmark.remove',
        'params': {'illustId': 201},
      },
      {
        'method': 'novel.bookmarks.add',
        'params': {'novelId': 201, 'restrict': 'private'},
      },
      {
        'method': 'novel.bookmarks.remove',
        'params': {'novelId': 201},
      },
      {
        'method': 'keep.toggle',
        'params': {
          'accountId': 7,
          'sourceId': 'pixiv',
          'nativeId': 'novel:201',
          'artworkId': 201,
        },
      },
      {
        'method': 'download.novel',
        'params': {
          'novelId': 201,
          'outputDir': '/downloads',
          'relativePath': 'stories',
          'destPath': '/downloads/stories/201.txt',
          'title': 'A story',
          'authorName': 'Author',
          'tags': ['StoryTag'],
        },
      },
    ]);
    expect(fallback.calls, isEmpty);
  });

  test('novel actions surface transport and core envelope failures', () async {
    final transport = _RecordingTransport();
    final client = PtiloCoreClient(transport: transport);
    for (final response in [
      const PtiloBridgeResponse(
        id: 'transport-error',
        ok: false,
        error: PtiloBridgeError(code: 'NETWORK_ERROR', message: 'offline'),
      ),
      const PtiloBridgeResponse(
        id: 'core-error',
        ok: true,
        result: {
          'ok': false,
          'error': {'code': 'PERMISSION_DENIED', 'message': 'denied'},
        },
      ),
    ]) {
      transport.response = response;
      await expectLater(
        client.addNovelBookmark(201),
        throwsA(isA<PtiloBridgeError>()),
      );
      await expectLater(
        client.removeNovelBookmark(201),
        throwsA(isA<PtiloBridgeError>()),
      );
      await expectLater(
        client.downloadNovel(201),
        throwsA(isA<PtiloBridgeError>()),
      );
    }
  });

  final library = Platform.environment['PTILO_RUST_LIB'];
  final database = Platform.environment['PTILO_RUST_DB_PATH'];
  test(
    'novel actions reach generated FRB and preserve independent Keep keys',
    () async {
      final fallback = _RecordingTransport();
      final transport = PtiloBackendRouter(
        kotlinTransport: fallback,
        rustTransport: PtiloRustFrbTransport(libraryPath: library),
        config: PtiloBackendRoutingConfig.singleRustFirst,
      );
      addTearDown(transport.disconnect);
      for (final method in [
        'novel.bookmarks.add',
        'novel.bookmarks.remove',
        'download.novel',
      ]) {
        final result = await transport.invoke(method);
        expect(result.backend, 'rust-frb-2.12.0');
        expect(result.ok, isFalse);
        expect(result.error?.message, contains('novelId'));
      }
      final client = PtiloCoreClient(transport: transport);
      expect((await client.toggleKeep(201)).kept, isTrue);
      expect(
        (await client.toggleKeep(201, nativeId: 'novel:201')).kept,
        isTrue,
      );
      expect(
        await client.listKeptKeys(),
        containsAll(['pixiv:201', 'pixiv:novel:201']),
      );
      expect((await client.toggleKeep(201)).kept, isFalse);
      expect(await client.listKeptKeys(), contains('pixiv:novel:201'));
      expect(await client.listKeptKeys(), isNot(contains('pixiv:201')));
      expect(
        (await client.toggleKeep(201, nativeId: 'novel:201')).kept,
        isFalse,
      );

      final directory = await Directory.systemTemp.createTemp(
        'ptilo-novel-export-',
      );
      addTearDown(() => directory.delete(recursive: true));
      final path = '${directory.path}/201.txt';
      final result = await client.exportNovelTxtRust(
        destPath: path,
        text: '完整正文 🌸\n第二行',
        title: 'A story',
        authorName: 'Author',
        novelId: 201,
        tags: ['StoryTag'],
      );
      expect(result['destPath'], path);
      final text = await File(path).readAsString();
      expect(text, contains('完整正文 🌸\n第二行'));
      expect(text, contains('StoryTag'));
      expect(fallback.calls, isEmpty);
    },
    skip: library == null || database == null
        ? 'Set PTILO_RUST_LIB and an isolated PTILO_RUST_DB_PATH'
        : false,
  );
}
