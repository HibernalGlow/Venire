import 'package:test/test.dart';
import 'package:venire_contracts/venire_contracts.dart';

void main() {
  test('handoff matches media identity and can be claimed once', () async {
    var released = 0;
    final payload = Object();
    final handoff = ReaderPlaybackHandoff(
      mediaIdentity: 'https://example.test/video.mp4',
      payload: payload,
      onRelease: (_) => released++,
    );

    expect(handoff.claim('https://example.test/other.mp4'), isNull);
    expect(handoff.isAvailable, isTrue);
    expect(handoff.claim('https://example.test/video.mp4'), same(payload));
    expect(handoff.claim('https://example.test/video.mp4'), isNull);
    await handoff.release();
    expect(released, 0);
  });

  test('release disposes an unclaimed handoff payload once', () async {
    var released = 0;
    final handoff = ReaderPlaybackHandoff(
      mediaIdentity: 'video-key',
      payload: Object(),
      onRelease: (_) => released++,
    );

    await handoff.release();
    await handoff.release();
    expect(handoff.isAvailable, isFalse);
    expect(released, 1);
  });

  test('OpenMediaRequest keeps handoff optional for existing callers', () {
    const request = OpenMediaRequest(sourceId: 'prisma', uri: 'work://1');
    expect(request.playbackHandoff, isNull);
  });
}
