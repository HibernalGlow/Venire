import 'dart:convert';
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:media_kit/media_kit.dart';
import 'package:venire_media_player/venire_media_player.dart';

void main() {
  final binding = TestWidgetsFlutterBinding.ensureInitialized();
  final libmpv = Platform.environment['LIBMPV_LIBRARY_PATH'];

  test(
    'Rossi, Fushi, and WebView play online MP4, HLS (.m3u8), and Referer-gated video + 403 isolation',
    () async {
      final previousOverrides = HttpOverrides.current;
      HttpOverrides.global = null;
      addTearDown(() => HttpOverrides.global = previousOverrides);
      MediaKit.ensureInitialized(libmpv: libmpv);
      NativePlayer.test = true;
      // The test process has no native texture plugin. Stub texture registration
      // and use headless output while libmpv handles HTTP, demux and decode.
      const videoChannel = MethodChannel('com.alexmercerind/media_kit_video');
      final messenger = binding.defaultBinaryMessenger;
      NativePlayer? headlessPlayer;
      messenger.setMockMethodCallHandler(videoChannel, (call) async {
        if (call.method == 'VideoOutputManager.Create') {
          final handle = int.parse(call.arguments['handle'] as String);
          await headlessPlayer?.setProperty(
            'vo',
            'null',
            waitForInitialization: false,
          );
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
      addTearDown(
        () => messenger.setMockMethodCallHandler(videoChannel, null),
      );

      final dir = await Directory.systemTemp.createTemp('venire-media-smoke');
      addTearDown(() => dir.delete(recursive: true));

      // 1. Generate real MP4 with embedded subtitle track.
      final mp4File = File('${dir.path}/sample.mp4');
      final track = File('${dir.path}/sample.srt');
      const subtitle = 'Fushi decodes the original cue';
      await track.writeAsString(
        '1\n00:00:00,000 --> 00:00:03,900\n$subtitle\n',
      );
      final mp4Ffmpeg = await Process.run('ffmpeg', [
        '-loglevel',
        'error',
        '-f',
        'lavfi',
        '-i',
        'testsrc2=size=160x120:rate=25:duration=4',
        '-i',
        track.path,
        '-c:s',
        'mov_text',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        mp4File.path,
      ]);
      expect(mp4Ffmpeg.exitCode, 0, reason: '${mp4Ffmpeg.stderr}');
      final mp4Bytes = await mp4File.readAsBytes();

      // 2. Generate real HLS (.m3u8 + .ts segments).
      final hlsDir = await Directory('${dir.path}/hls').create();
      final hlsPlaylist = File('${hlsDir.path}/stream.m3u8');
      final hlsFfmpeg = await Process.run('ffmpeg', [
        '-loglevel',
        'error',
        '-i',
        mp4File.path,
        '-c:v',
        'copy',
        '-an',
        '-f',
        'hls',
        '-hls_time',
        '2',
        '-hls_list_size',
        '0',
        '-hls_segment_filename',
        '${hlsDir.path}/seg_%03d.ts',
        hlsPlaylist.path,
      ]);
      expect(hlsFfmpeg.exitCode, 0, reason: '${hlsFfmpeg.stderr}');

      // 3. Local HTTP server serving:
      //    - /direct.mp4 (Range/206 supported, no Referer required)
      //    - /hls/stream.m3u8 + /hls/seg_*.ts (HLS)
      //    - /gated.mp4 (requires Referer + User-Agent + Cookie, returns 403 otherwise)
      final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      addTearDown(() => server.close(force: true));
      const referer = 'https://imagehost.example/view/123';
      const userAgent = 'VenirePlayer/1.0';
      const cookie = 'auth=valid-session';
      var directHits = 0;
      var hlsHits = 0;
      var gatedAuthorizedHits = 0;
      var gatedForbiddenHits = 0;

      Future<void> serveBytesWithRange(
        HttpRequest request,
        List<int> bytes,
        ContentType contentType,
      ) async {
        final range = request.headers.value(HttpHeaders.rangeHeader);
        request.response.headers.set(HttpHeaders.acceptRangesHeader, 'bytes');
        request.response.headers.contentType = contentType;
        if (range != null && range.startsWith('bytes=')) {
          final parts = range.substring('bytes='.length).split('-');
          final start = int.tryParse(parts[0]) ?? 0;
          final end = parts.length > 1 && parts[1].isNotEmpty
              ? int.parse(parts[1]).clamp(start, bytes.length - 1)
              : bytes.length - 1;
          request.response.statusCode = HttpStatus.partialContent;
          request.response.headers.set(
            HttpHeaders.contentRangeHeader,
            'bytes $start-$end/${bytes.length}',
          );
          request.response.contentLength = end - start + 1;
          if (request.method == 'GET') {
            request.response.add(bytes.sublist(start, end + 1));
          }
        } else {
          request.response.contentLength = bytes.length;
          if (request.method == 'GET') {
            request.response.add(bytes);
          }
        }
      }

      server.listen((request) async {
        final path = request.uri.path;
        if (path == '/direct.mp4') {
          directHits++;
          await serveBytesWithRange(
            request,
            mp4Bytes,
            ContentType('video', 'mp4'),
          );
        } else if (path == '/gated.mp4') {
          if (request.headers.value('referer') != referer ||
              request.headers.value('user-agent') != userAgent) {
            gatedForbiddenHits++;
            request.response.statusCode = HttpStatus.forbidden;
          } else {
            gatedAuthorizedHits++;
            await serveBytesWithRange(
              request,
              mp4Bytes,
              ContentType('video', 'mp4'),
            );
          }
        } else if (path.startsWith('/hls/')) {
          final name = path.substring('/hls/'.length);
          final target = File('${hlsDir.path}/$name');
          if (await target.exists()) {
            hlsHits++;
            final bytes = await target.readAsBytes();
            final ct = name.endsWith('.m3u8')
                ? ContentType('application', 'vnd.apple.mpegurl')
                : ContentType('video', 'mp2t');
            await serveBytesWithRange(request, bytes, ct);
          } else {
            request.response.statusCode = HttpStatus.notFound;
          }
        } else {
          request.response.statusCode = HttpStatus.notFound;
        }
        await request.response.close();
      });

      final baseUrl = 'http://127.0.0.1:${server.port}';
      final directUrl = '$baseUrl/direct.mp4';
      final hlsUrl = '$baseUrl/hls/stream.m3u8';
      final gatedUrl = '$baseUrl/gated.mp4';
      const gatedHeaders = <String, String>{
        'Referer': referer,
        'User-Agent': userAgent,
        'Cookie': cookie,
      };

      Future<void> verifyNativePlay({
        required MediaPlayerBackendKind kind,
        required String expectedId,
        required String url,
        Map<String, String> headers = const {},
        bool verifySubtitle = false,
      }) async {
        final backend = resolveMediaPlayerBackend(
          kind: kind,
          hardwareDecode: false,
        );
        expect(backend.backendId, expectedId);
        final transport = backend.createTransport();
        headlessPlayer = switch (transport) {
          FushiHostVideoTransport(:final port) =>
            port.readVideoController?.call()?.player.platform as NativePlayer?,
          _ => null,
        };
        try {
          final opening = transport.open(
            url,
            options: VideoOpenOptions(
              autoplay: false,
              hardwareDecode: false,
              headers: headers,
            ),
          );
          binding.handleBeginFrame(Duration.zero);
          binding.handleDrawFrame();
          await opening.timeout(const Duration(seconds: 10));
          for (
            var attempt = 0;
            attempt < 120 && transport.duration == Duration.zero;
            attempt++
          ) {
            await Future<void>.delayed(const Duration(milliseconds: 30));
          }
          expect(
            transport.duration.inMilliseconds,
            greaterThan(3000),
            reason: '$expectedId failed to decode $url',
          );
          if (verifySubtitle && transport is FushiHostVideoTransport) {
            for (var i = 0; i < 80 && transport.subtitleTracks.isEmpty; i++) {
              await Future<void>.delayed(const Duration(milliseconds: 25));
            }
            expect(transport.subtitleTracks, hasLength(1));
            await transport.selectSubtitleTrack(
              transport.subtitleTracks.single.id,
            );
            await transport.seek(const Duration(milliseconds: 300));
            await transport.play();
            for (
              var i = 0;
              i < 80 && transport.port.primarySubtitleText != subtitle;
              i++
            ) {
              await Future<void>.delayed(const Duration(milliseconds: 25));
            }
            expect(transport.port.primarySubtitleText, subtitle);
          }
        } finally {
          await transport.close();
        }
      }

      // --- Rossi (rossi.mpv): MP4, HLS, Referer-gated ---
      await verifyNativePlay(
        kind: MediaPlayerBackendKind.rossi,
        expectedId: 'rossi.mpv',
        url: directUrl,
      );
      await verifyNativePlay(
        kind: MediaPlayerBackendKind.rossi,
        expectedId: 'rossi.mpv',
        url: hlsUrl,
      );
      await verifyNativePlay(
        kind: MediaPlayerBackendKind.rossi,
        expectedId: 'rossi.mpv',
        url: gatedUrl,
        headers: gatedHeaders,
      );

      // --- Fushi (fushi.video_player): MP4, HLS, Referer-gated + subtitle ---
      await verifyNativePlay(
        kind: MediaPlayerBackendKind.fushi,
        expectedId: 'fushi.video_player',
        url: directUrl,
      );
      await verifyNativePlay(
        kind: MediaPlayerBackendKind.fushi,
        expectedId: 'fushi.video_player',
        url: hlsUrl,
      );
      await verifyNativePlay(
        kind: MediaPlayerBackendKind.fushi,
        expectedId: 'fushi.video_player',
        url: gatedUrl,
        headers: gatedHeaders,
        verifySubtitle: true,
      );

      // --- Bidirectional switch back to Rossi (Rossi -> Fushi -> Rossi) ---
      await verifyNativePlay(
        kind: MediaPlayerBackendKind.rossi,
        expectedId: 'rossi.mpv',
        url: directUrl,
      );

      // --- Rossi 403 isolation: missing Referer fails cleanly without throwing ---
      final rossi403Transport = resolveMediaPlayerBackend(
        kind: MediaPlayerBackendKind.rossi,
        hardwareDecode: false,
      ).createTransport();
      final rossiPhases = <VideoEnginePhase>[];
      final phaseSub = rossi403Transport.phaseStream.listen(rossiPhases.add);
      try {
        await rossi403Transport.open(
          gatedUrl,
          options: const VideoOpenOptions(
            autoplay: false,
            hardwareDecode: false,
          ),
        );
        for (
          var i = 0;
          i < 80 && !rossiPhases.contains(VideoEnginePhase.failed);
          i++
        ) {
          await Future<void>.delayed(const Duration(milliseconds: 50));
        }
        expect(rossiPhases, contains(VideoEnginePhase.failed));
        expect(rossi403Transport.failureReason, contains('403'));
      } finally {
        await phaseSub.cancel();
        await rossi403Transport.close();
      }

      // --- WebView (webview.html5): MP4 (Range 206), HLS (m3u8 + ts), Referer-gated ---
      final client = HttpClient();
      addTearDown(() => client.close(force: true));

      Future<void> verifyWebViewSession({
        required String url,
        Map<String, String> headers = const {},
        required bool isHls,
      }) async {
        final backend = resolveMediaPlayerBackend(
          kind: MediaPlayerBackendKind.webview,
        );
        expect(backend.backendId, 'webview.html5');
        final transport = backend.createTransport() as WebViewVideoTransport;
        try {
          await transport.open(
            url,
            options: VideoOpenOptions(autoplay: false, headers: headers),
          );
          final pageUri = transport.pageUriListenable.value!;
          final htmlReq = await client.getUrl(pageUri);
          final htmlResp = await htmlReq.close();
          expect(htmlResp.statusCode, HttpStatus.ok);
          final html = await utf8.decoder.bind(htmlResp).join();
          expect(html, contains('preload="auto"'));

          if (isHls) {
            final m3u8Req = await client.getUrl(pageUri.resolve('media.m3u8'));
            final m3u8Resp = await m3u8Req.close();
            expect(m3u8Resp.statusCode, HttpStatus.ok);
            final playlist = await utf8.decoder.bind(m3u8Resp).join();
            final segMatch = RegExp(
              r'(/[^/\s]+/hls/a\d+\.ts)',
            ).firstMatch(playlist);
            expect(segMatch, isNotNull);
            final segReq = await client.getUrl(
              pageUri.resolve(segMatch!.group(1)!),
            );
            final segResp = await segReq.close();
            expect(segResp.statusCode, HttpStatus.ok);
            final segBytes = await segResp.fold<List<int>>(
              <int>[],
              (acc, chunk) => acc..addAll(chunk),
            );
            expect(segBytes.length, greaterThan(1024));
          } else {
            final mediaReq = await client.getUrl(pageUri.resolve('media'));
            mediaReq.headers.set(HttpHeaders.rangeHeader, 'bytes=0-1023');
            final mediaResp = await mediaReq.close();
            expect(mediaResp.statusCode, HttpStatus.partialContent);
            final chunk = await mediaResp.fold<List<int>>(
              <int>[],
              (acc, c) => acc..addAll(c),
            );
            expect(chunk.length, 1024);
          }
        } finally {
          final closedUri = transport.pageUriListenable.value;
          await transport.close();
          if (closedUri != null) {
            await expectLater(
              Socket.connect(closedUri.host, closedUri.port),
              throwsA(isA<SocketException>()),
            );
          }
        }
      }

      await verifyWebViewSession(url: directUrl, isHls: false);
      await verifyWebViewSession(url: hlsUrl, isHls: true);
      await verifyWebViewSession(
        url: gatedUrl,
        headers: gatedHeaders,
        isHls: false,
      );

      expect(directHits, greaterThanOrEqualTo(4));
      expect(hlsHits, greaterThanOrEqualTo(6));
      expect(gatedAuthorizedHits, greaterThanOrEqualTo(3));
      expect(gatedForbiddenHits, greaterThanOrEqualTo(1));
    },
    skip: libmpv == null ? 'Set LIBMPV_LIBRARY_PATH and install ffmpeg' : false,
  );
}
