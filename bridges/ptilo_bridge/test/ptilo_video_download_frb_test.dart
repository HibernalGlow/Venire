import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  final library = Platform.environment['PTILO_RUST_LIB'];
  final database = Platform.environment['PTILO_RUST_DB_PATH'];
  test(
    'FRB downloads video attachments and reuses their Freya entries',
    () async {
      final root = await Directory.systemTemp.createTemp('ptilo-video-frb');
      addTearDown(() => root.delete(recursive: true));
      const referer = 'https://source.example.invalid/work/1';
      final requests = <String, int>{};
      final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      addTearDown(() => server.close(force: true));
      server.listen((request) async {
        final path = request.uri.path;
        requests.update(path, (value) => value + 1, ifAbsent: () => 1);
        if (request.headers.value(HttpHeaders.refererHeader) != referer) {
          request.response.statusCode = HttpStatus.forbidden;
        } else {
          request.response.write('attachment $path');
        }
        await request.response.close();
      });
      final transport = PtiloBackendRouter(
        kotlinTransport: LoopbackPtiloTransport(),
        rustTransport: PtiloRustFrbTransport(libraryPath: library),
        config: PtiloBackendRoutingConfig.singleRustFirst,
      );
      addTearDown(transport.disconnect);
      final client = PtiloCoreClient(transport: transport);
      final workId = 'video-frb-${DateTime.now().microsecondsSinceEpoch}';
      final origin = 'http://${server.address.address}:${server.port}';
      Future<String> download(String relativePath) async {
        final url = '$origin$relativePath';
        final result = await client.enqueueAndExecuteExternalDownload(
          sourceId: 'pawchive',
          nativeId: workId,
          title: 'Video fixture',
          mediaUrl: url,
          rootDir: root.path,
          videoAttachment: true,
          headers: {'Referer': referer},
        );
        final path = result['destFilePath']! as String;
        expect(await File(path).readAsString(), 'attachment $relativePath');
        expect(
          await client.findDownloadedExternalVideo(
            source: 'pawchive',
            workId: workId,
            mediaUrl: url,
          ),
          path,
        );
        return path;
      }

      final first = await download('/first.mp4');
      final second = await download('/second.webm');
      expect(first, isNot(second));
      expect(await download('/first.mp4'), first);
      expect(requests, {'/first.mp4': 1, '/second.webm': 1});
      final indexed = await transport.invoke('download.list_shared_assets', {
        'source': 'pawchive',
        'workId': workId,
      });
      expect(indexed.backend, 'rust-frb-2.13.0');
    },
    skip: library == null || database == null
        ? 'Set PTILO_RUST_LIB and PTILO_RUST_DB_PATH'
        : false,
  );
}
