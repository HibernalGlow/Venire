import 'dart:io';

import 'package:crypto/crypto.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_media_ai/venire_media_ai.dart';

void main() {
  test('catalog pins the generator weight and excludes SAM', () {
    final model = MangaColorizerCatalog.generator;
    expect(model.id, 'manga-light-colorizer-v6-generator');
    expect(model.revision, 'a7f6e8c30343379c6526c2a1e9340cf28cd6e222');
    expect(model.sizeBytes, 191335312);
    expect(model.sha256, hasLength(64));
    expect(model.downloadUri.toString(), contains(model.revision));
    expect(model.fileName, 'v6_generator.onnx');
    expect(MangaColorizerCatalog.byId(model.id), same(model));
    expect(MangaColorizerCatalog.byId('sam'), isNull);
  });

  test(
    'download is verified before atomic publication and can be removed',
    () async {
      final bytes = [for (var i = 0; i < 64; i++) i];
      final model = _fixtureModel(bytes);
      final server = await _server((request) async {
        request.response
          ..statusCode = HttpStatus.ok
          ..add(bytes);
        await request.response.close();
      });
      addTearDown(() => server.close(force: true));
      final root = await Directory.systemTemp.createTemp('colorizer-store-');
      addTearDown(() => root.delete(recursive: true));
      final store = MangaColorizerStore(modelsDir: root.path);

      final result = await store.install(modelForUri(model, server));
      expect(result.bytesWritten, bytes.length);
      expect(result.sha256, sha256.convert(bytes).toString());
      expect(await store.state(model), MangaColorizerInstallState.installed);
      expect(store.licenseDetails(model)['license'], 'test license');
      expect(store.licenseDetails(model)['usesSamEncoder'], isFalse);

      await store.remove(model);
      expect(await store.state(model), MangaColorizerInstallState.missing);
    },
  );

  test('production model exposes attribution and license details', () {
    final details = MangaColorizerStore(modelsDir: '/tmp/colorizer')
        .licenseDetails(MangaColorizerCatalog.generator);
    expect(details['revision'], MangaColorizerCatalog.generator.revision);
    expect(details['attribution'], contains('sharky172'));
    expect(details['license'], 'CC BY-NC-SA 4.0');
    expect(details['usesSamEncoder'], isFalse);
  });

  test('bad digest leaves no visible model or temporary file', () async {
    final bytes = [1, 2, 3, 4, 5, 6];
    final model = _fixtureModel(bytes, digest: List.filled(64, '0').join());
    final server = await _server((request) async {
      request.response
        ..statusCode = HttpStatus.ok
        ..add(bytes);
      await request.response.close();
    });
    addTearDown(() => server.close(force: true));
    final root = await Directory.systemTemp.createTemp('colorizer-invalid-');
    addTearDown(() => root.delete(recursive: true));
    final store = MangaColorizerStore(modelsDir: root.path);

    await expectLater(
      store.install(modelForUri(model, server)),
      throwsA(isA<StateError>()),
    );
    expect(await store.state(model), MangaColorizerInstallState.missing);
    expect(await File('${store.pathFor(model)}.part').exists(), isFalse);
  });
}

Future<HttpServer> _server(
  Future<void> Function(HttpRequest request) handle,
) async {
  final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
  server.listen((request) => handle(request));
  return server;
}

MangaColorizerModel _fixtureModel(List<int> bytes, {String? digest}) =>
    MangaColorizerModel(
      id: 'fixture-colorizer',
      fileName: 'weights.onnx',
      revision: 'test-revision',
      sha256: digest ?? sha256.convert(bytes).toString(),
      sizeBytes: bytes.length,
      downloadUri: Uri.parse('http://127.0.0.1:1/fixture'),
      attribution: 'test fixture',
      license: 'test license',
      licenseUri: Uri.parse('https://example.test/license'),
    );

MangaColorizerModel modelForUri(MangaColorizerModel model, HttpServer server) =>
    MangaColorizerModel(
      id: model.id,
      fileName: model.fileName,
      revision: model.revision,
      sha256: model.sha256,
      sizeBytes: model.sizeBytes,
      downloadUri: Uri.parse(
        'http://${server.address.address}:${server.port}/fixture',
      ),
      attribution: model.attribution,
      license: model.license,
      licenseUri: model.licenseUri,
    );
