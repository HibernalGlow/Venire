import 'package:flutter_test/flutter_test.dart';
import 'package:venire_contracts/venire_contracts.dart';

void main() {
  test(
    'OpenMediaRequest exposes an asynchronous per-media header resolver',
    () async {
      final request = OpenMediaRequest(
        sourceId: 'webpage',
        uri: 'webpage://article',
        pageUrls: const ['https://img.example.test/one.jpg'],
        videoUrls: const {'https://video.example.test/stream'},
        mediaHeadersResolver: (url) async => {
          if (url == 'https://img.example.test/one.jpg')
            'Cookie': 'session=one',
        },
      );

      expect(
        await request.mediaHeadersResolver!.call(
          'https://img.example.test/one.jpg',
        ),
        {'Cookie': 'session=one'},
      );
      expect(request.headers, isEmpty);
      expect(request.videoUrls, {'https://video.example.test/stream'});
    },
  );
}
