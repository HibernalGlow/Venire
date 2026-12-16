import 'dart:convert';
import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  final library = Platform.environment['PTILO_RUST_LIB'];
  final database = Platform.environment['PTILO_RUST_DB_PATH'];
  test(
    'generated FRB preserves mixed Pawchive detail attachments and headers',
    () async {
      final requests = <String>[];
      final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      addTearDown(() => server.close(force: true));
      server.listen((request) async {
        requests.add(request.uri.path);
        request.response.headers.contentType = ContentType.json;
        request.response.write(
          jsonEncode({
            'id': '12',
            'user': '34',
            'service': 'patreon',
            'title': 'Mixed attachment work',
            'file': {
              'path': '/ab/cover.png',
              'server': 'https://images.example.invalid',
            },
            'attachments': [
              {
                'path': '/cd/clip.mp4',
                'server': 'https://video.example.invalid',
              },
            ],
          }),
        );
        await request.response.close();
      });
      final origin = 'http://${server.address.address}:${server.port}';
      final transport = PtiloRustFrbTransport(libraryPath: library);
      addTearDown(transport.disconnect);
      final response = await transport.invoke('booru.post_detail', {
        'engine': 'pawchive',
        'sourceId': 'pawchive',
        'baseUrl': origin,
        'postId': 'patreon:34:12',
      });
      expect(response.backend, 'rust-frb-2.13.0');
      expect(response.ok, isTrue, reason: response.error?.message);
      final detail = (response.result as Map)['data'] as Map;
      expect(detail['nativeId'], 'patreon:34:12');
      expect(detail['pageUrls'], [
        'https://images.example.invalid/data/ab/cover.png',
      ]);
      expect(detail['attachments'], [
        containsPair('kind', 'photo'),
        allOf(
          containsPair('kind', 'video'),
          containsPair('url', 'https://video.example.invalid/data/cd/clip.mp4'),
          containsPair('previewOnly', false),
        ),
      ]);
      expect(detail['mediaHeaders'], containsPair('Referer', '$origin/'));
      expect(requests, ['/api/v1/patreon/user/34/post/12']);
    },
    skip: library == null || database == null
        ? 'Set PTILO_RUST_LIB and PTILO_RUST_DB_PATH to exercise native FRB.'
        : false,
  );
}
