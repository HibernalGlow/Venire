import 'package:flutter_test/flutter_test.dart';
import 'package:module_rossi/src/reader_profile_origin.dart';
import 'package:venire_contracts/venire_contracts.dart';

void main() {
  test('Ptilo request origin is independent of artwork source', () {
    for (final source in ['pixiv', 'third-party']) {
      expect(
        usesPtiloReaderProfile(
          OpenMediaRequest(sourceId: source, uri: 'ptilo://illust/123'),
        ),
        isTrue,
      );
      expect(
        usesPtiloReaderProfile(
          OpenMediaRequest(
            sourceId: source,
            uri: 'https://example.test/illust/123',
          ),
        ),
        isFalse,
      );
    }
  });
}
