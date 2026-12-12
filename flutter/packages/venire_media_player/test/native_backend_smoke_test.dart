import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:media_kit/media_kit.dart';
import 'package:venire_media_player/venire_media_player.dart';

void main() {
  final binding = TestWidgetsFlutterBinding.ensureInitialized();
  final libmpv = Platform.environment['LIBMPV_LIBRARY_PATH'];
  test('Rossi and Fushi open an HTTP video with source headers', () async {
    MediaKit.ensureInitialized(libmpv: libmpv);
    NativePlayer.test = true;
    // The test process has no native texture plugin. Stub texture registration
    // only, leaving libmpv open, HTTP, demux and decode on the real transport.
    const videoChannel = MethodChannel('com.alexmercerind/media_kit_video');
    final messenger = binding.defaultBinaryMessenger;
    messenger.setMockMethodCallHandler(videoChannel, (call) async {
      if (call.method == 'VideoOutputManager.Create') {
        final handle = int.parse(call.arguments['handle'] as String);
        await messenger.handlePlatformMessage(
          videoChannel.name,
          const StandardMethodCodec().encodeMethodCall(
            MethodCall('VideoOutput.Resize', {
              'handle': handle,
              'id': 1,
              'rect': {'left': 0, 'top': 0, 'width': 0, 'height': 0},
            }),
          ),
          (_) {},
        );
      }
      return null;
    });
    addTearDown(() => messenger.setMockMethodCallHandler(videoChannel, null));
    final dir = await Directory.systemTemp.createTemp('venire-media-smoke');
    addTearDown(() => dir.delete(recursive: true));
    final file = File('${dir.path}/sample.mp4');
    final ffmpeg = await Process.run('ffmpeg', [
      '-loglevel',
      'error',
      '-f',
      'lavfi',
      '-i',
      'testsrc2=size=160x120:rate=25:duration=4',
      '-c:v',
      'libx264',
      '-movflags',
      '+faststart',
      file.path,
    ]);
    expect(ffmpeg.exitCode, 0, reason: '${ffmpeg.stderr}');
    final sample = await file.readAsBytes();
    final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
    addTearDown(() => server.close(force: true));
    const referer = 'https://source.example/';
    var authorizedRequests = 0;
    server.listen((request) async {
      if (request.headers.value('referer') != referer) {
        request.response.statusCode = HttpStatus.forbidden;
      } else {
        authorizedRequests++;
        request.response.headers.contentType = ContentType('video', 'mp4');
        request.response.contentLength = sample.length;
        request.response.add(sample);
      }
      await request.response.close();
    });
    final url = 'http://127.0.0.1:${server.port}/stream';
    for (final (kind, id) in [
      (MediaPlayerBackendKind.rossi, 'rossi.mpv'),
      (MediaPlayerBackendKind.fushi, 'fushi.video_player'),
      (MediaPlayerBackendKind.rossi, 'rossi.mpv'),
    ]) {
      final backend = resolveMediaPlayerBackend(
        kind: kind,
        hardwareDecode: false,
      );
      expect(backend.backendId, id);
      final transport = backend.createTransport();
      final requestsBeforeOpen = authorizedRequests;
      try {
        final opening = transport.open(
          url,
          options: const VideoOpenOptions(
            autoplay: false,
            hardwareDecode: false,
            headers: {'Referer': referer},
          ),
        );
        binding.handleBeginFrame(Duration.zero);
        binding.handleDrawFrame();
        await opening.timeout(const Duration(seconds: 8));
        for (
          var attempt = 0;
          attempt < 100 && transport.duration == Duration.zero;
          attempt++
        ) {
          await Future<void>.delayed(const Duration(milliseconds: 30));
        }
        expect(
          transport.duration.inMilliseconds,
          greaterThan(3000),
          reason: id,
        );
        expect(authorizedRequests, greaterThan(requestsBeforeOpen), reason: id);
      } finally {
        await transport.close();
      }
    }
  }, skip: libmpv == null ? 'Set LIBMPV_LIBRARY_PATH and install ffmpeg' : false);
}
