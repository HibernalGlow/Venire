import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:media_kit/media_kit.dart';
import 'package:venire_media_player/venire_media_player.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  final libmpv = Platform.environment['LIBMPV_LIBRARY_PATH'];

  test(
    'concurrent transport close safely tears down multiple libmpv clients',
    () async {
      MediaKit.ensureInitialized(libmpv: libmpv);
      NativePlayer.test = true;

      final directory = await Directory.systemTemp.createTemp(
        'venire-mpv-shutdown',
      );
      addTearDown(() => directory.delete(recursive: true));
      final video = File('${directory.path}/shutdown.mp4');
      final generated = await Process.run('ffmpeg', <String>[
        '-loglevel',
        'error',
        '-f',
        'lavfi',
        '-i',
        'testsrc2=size=160x120:rate=25:duration=2',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        video.path,
      ]);
      expect(generated.exitCode, 0, reason: '${generated.stderr}');

      final transports = List<MpvVideoTransport>.generate(
        3,
        (_) => MpvVideoTransport(hardwareDecode: false),
      );
      for (final transport in transports) {
        await transport.open(
          Uri.file(video.path).toString(),
          options: const VideoOpenOptions(autoplay: false),
        );
        await transport.durationStream
            .firstWhere((duration) => duration > Duration.zero)
            .timeout(const Duration(seconds: 10));
      }

      // NativePlayer defers mpv_terminate_destroy for five seconds after
      // dispose. Closing all clients together exercises the shutdown path seen
      // in macOS crash reports, including duplicate close requests.
      await Future.wait<void>(
        transports.expand(
          (transport) => <Future<void>>[transport.close(), transport.close()],
        ),
      );
      await Future<void>.delayed(const Duration(seconds: 6));
    },
    skip: libmpv == null
        ? 'Set LIBMPV_LIBRARY_PATH to the bundled Mpv.framework binary'
        : false,
    timeout: const Timeout(Duration(seconds: 45)),
  );
}
