import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  test('novel.read preserves the Rust image namespace and tolerates legacy results', () {
    final novel = PtiloNovelRead.fromJson({
      'images': {
        'uploadedimage:1': 'https://example.invalid/upload',
        'pixivimage:1': 'https://example.invalid/art',
        'invalid': 42,
      },
    });
    expect(novel.embeddedImageUrls, {
      'uploadedimage:1': 'https://example.invalid/upload',
      'pixivimage:1': 'https://example.invalid/art',
    });
    expect(PtiloNovelRead.fromJson({}).embeddedImageUrls, isEmpty);
  });
}
