import 'package:flutter_test/flutter_test.dart';
import 'package:media_kit/media_kit.dart';
import 'package:venire_media_player/venire_media_player.dart';

class _NativeLifecyclePlatformPlayer extends PlatformPlayer {
  _NativeLifecyclePlatformPlayer()
    : super(configuration: const PlayerConfiguration());

  final List<String> calls = <String>[];

  @override
  Future<void> play() async {}

  @override
  Future<void> stop() async => calls.add('stop');

  @override
  Future<void> dispose() async {
    calls.add('dispose');
    // media_kit's NativePlayer.dispose stops the client before destroying it.
    await stop();
    await super.dispose();
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test(
    'owned mpv client is stopped once when close is requested concurrently',
    () async {
      final platform = _NativeLifecyclePlatformPlayer();
      final player = Player(platformPlayer: platform);
      final transport = MpvVideoTransport(playerFactory: () => player);

      // Force creation of the owned Player without attaching a video texture.
      await transport.play();
      await Future.wait<void>(<Future<void>>[
        transport.close(),
        transport.close(),
        transport.close(),
      ]);

      expect(platform.calls, <String>['dispose', 'stop']);
    },
  );
}
