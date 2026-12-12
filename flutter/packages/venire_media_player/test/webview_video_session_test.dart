import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:venire_media_player/src/service/webview_video_session.dart';

void main() {
  late HttpClient browser;
  setUp(() => browser = HttpClient());
  tearDown(() => browser.close(force: true));

  Future<HttpClientResponse> fetch(
    Uri uri, {
    String? range,
    String method = 'GET',
  }) async {
    final request = await browser.openUrl(method, uri);
    if (range != null) request.headers.set(HttpHeaders.rangeHeader, range);
    return request.close();
  }

  test('plays a private HTML page and relays a gated byte range', () async {
    final upstream = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
    addTearDown(() => upstream.close(force: true));
    final requests = <(Uri, String?, String?, String?)>[];
    upstream.listen((request) async {
      final headers = request.headers;
      requests.add((
        request.uri,
        headers.value(HttpHeaders.rangeHeader),
        headers.value(HttpHeaders.refererHeader),
        headers.value(HttpHeaders.authorizationHeader),
      ));
      request.response
        ..statusCode = HttpStatus.partialContent
        ..headers.contentType = ContentType('video', 'mp4')
        ..headers.set(HttpHeaders.contentRangeHeader, 'bytes 2-4/10')
        ..headers.set(HttpHeaders.acceptRangesHeader, 'bytes')
        ..headers.set(HttpHeaders.setCookieHeader, 'upstream=private')
        ..contentLength = 3
        ..write('234');
      await request.response.close();
    });
    final session = await WebViewVideoSession.start(
      source: 'http://127.0.0.1:${upstream.port}/clip.mp4?secret=token',
      autoplay: false,
      playbackError: 'Error <example>',
      headers: {
        'Referer': 'https://source.example/post/1',
        'Authorization': 'Bearer credential',
      },
    );
    addTearDown(session.close);
    final page = await fetch(session.pageUri);
    expect(page.statusCode, HttpStatus.ok);
    expect(
      page.headers.value('Content-Security-Policy'),
      contains("default-src 'none'"),
    );
    final html = await utf8.decoder.bind(page).join();
    expect(html, contains('<video controls playsinline'));
    expect(html, isNot(contains('autoplay')));
    expect(html, contains('Error &lt;example&gt;'));
    expect(html, isNot(contains('credential')));
    expect(html, isNot(contains('secret=token')));
    expect(requests, isEmpty);

    for (final uri in [
      session.pageUri.resolve('/not-the-session/media'),
      session.pageUri.resolve('media?url=https://unrelated.example/'),
    ]) {
      final response = await fetch(uri);
      expect(response.statusCode, HttpStatus.notFound);
      await response.drain<void>();
    }
    expect(requests, isEmpty);

    final response = await fetch(
      session.pageUri.resolve('media'),
      range: 'bytes=2-4',
    );
    expect(response.statusCode, HttpStatus.partialContent);
    expect(
      response.headers.value(HttpHeaders.contentRangeHeader),
      'bytes 2-4/10',
    );
    expect(response.headers.value(HttpHeaders.acceptRangesHeader), 'bytes');
    expect(response.headers.value(HttpHeaders.setCookieHeader), isNull);
    expect(await utf8.decoder.bind(response).join(), '234');
    expect(requests, [
      (
        Uri.parse('/clip.mp4?secret=token'),
        'bytes=2-4',
        'https://source.example/post/1',
        'Bearer credential',
      ),
    ]);
    await session.close();
    await expectLater(
      Socket.connect(session.pageUri.host, session.pageUri.port),
      throwsA(isA<SocketException>()),
    );
  });

  test('prefers a downloaded file and serves seeks without network', () async {
    final directory = await Directory.systemTemp.createTemp('webview-video');
    addTearDown(() => directory.delete(recursive: true));
    final file = await File(
      '${directory.path}/local.mp4',
    ).writeAsString('0123456789');
    final session = await WebViewVideoSession.start(
      source: 'https://unreachable.invalid/remote.mp4',
      downloadedPath: file.path,
      autoplay: true,
      playbackError: 'Playback error',
    );
    addTearDown(session.close);
    final uri = session.pageUri.resolve('media');
    final head = await fetch(uri, method: 'HEAD');
    expect(head.statusCode, HttpStatus.ok);
    expect(head.contentLength, 10);
    expect(head.headers.contentType?.mimeType, 'video/mp4');
    await head.drain<void>();
    final suffix = await fetch(uri, range: 'bytes=-3');
    expect(suffix.statusCode, HttpStatus.partialContent);
    expect(
      suffix.headers.value(HttpHeaders.contentRangeHeader),
      'bytes 7-9/10',
    );
    expect(await utf8.decoder.bind(suffix).join(), '789');
    final invalid = await fetch(uri, range: 'bytes=10-');
    expect(invalid.statusCode, HttpStatus.requestedRangeNotSatisfiable);
    expect(invalid.headers.value(HttpHeaders.contentRangeHeader), 'bytes */10');
    await invalid.drain<void>();
  });

  test(
    'does not follow a redirect to another origin with site headers',
    () async {
      final redirect = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      final differentOrigin = await HttpServer.bind(
        InternetAddress.loopbackIPv4,
        0,
      );
      addTearDown(() => redirect.close(force: true));
      addTearDown(() => differentOrigin.close(force: true));
      final host = 'http://127.0.0.1:${redirect.port}';
      var crossedOrigins = false;
      var sameOriginRequests = 0;
      differentOrigin.listen((request) async {
        crossedOrigins = true;
        await request.response.close();
      });
      redirect.listen((request) async {
        sameOriginRequests++;
        await request.response.redirect(
          Uri.parse(
            request.uri.path == '/start'
                ? '$host/next'
                : 'http://127.0.0.1:${differentOrigin.port}/video.mp4',
          ),
        );
      });
      final session = await WebViewVideoSession.start(
        source: '$host/start',
        autoplay: true,
        playbackError: 'Playback error',
        headers: {'Cookie': 'session=private'},
      );
      addTearDown(session.close);
      final response = await fetch(session.pageUri.resolve('media'));
      expect(response.statusCode, HttpStatus.badGateway);
      await response.drain<void>();
      expect(sameOriginRequests, 2);
      expect(crossedOrigins, isFalse);
    },
  );

  test(
    'rewrites HLS master/media playlists and injects Referer/UA/Cookie safely',
    () async {
      final origin = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      final cdn = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      addTearDown(() => origin.close(force: true));
      addTearDown(() => cdn.close(force: true));

      final originHeaders = <String, Map<String, String?>>{};
      final cdnHeaders = <String, Map<String, String?>>{};

      origin.listen((request) async {
        originHeaders[request.uri.path] = {
          'referer': request.headers.value(HttpHeaders.refererHeader),
          'ua': request.headers.value(HttpHeaders.userAgentHeader),
          'cookie': request.headers.value(HttpHeaders.cookieHeader),
        };
        if (request.uri.path == '/live/master.m3u8') {
          request.response
            ..headers.contentType = ContentType(
              'application',
              'vnd.apple.mpegurl',
            )
            ..write(
              '#EXTM3U\n'
              '#EXT-X-STREAM-INF:BANDWIDTH=800000\n'
              'index.m3u8\n',
            );
        } else if (request.uri.path == '/live/index.m3u8') {
          request.response
            ..headers.contentType = ContentType(
              'application',
              'vnd.apple.mpegurl',
            )
            ..write(
              '#EXTM3U\n'
              '#EXT-X-TARGETDURATION:4\n'
              '#EXT-X-KEY:METHOD=AES-128,URI="key.key"\n'
              '#EXTINF:4.0,\n'
              'http://127.0.0.1:${cdn.port}/seg0.ts\n'
              '#EXT-X-ENDLIST\n',
            );
        } else if (request.uri.path == '/live/key.key') {
          request.response.add(List<int>.filled(16, 7));
        } else {
          request.response.statusCode = HttpStatus.notFound;
        }
        await request.response.close();
      });

      cdn.listen((request) async {
        cdnHeaders[request.uri.path] = {
          'referer': request.headers.value(HttpHeaders.refererHeader),
          'ua': request.headers.value(HttpHeaders.userAgentHeader),
          'cookie': request.headers.value(HttpHeaders.cookieHeader),
          'auth': request.headers.value(HttpHeaders.authorizationHeader),
        };
        request.response
          ..headers.contentType = ContentType('video', 'mp2t')
          ..write('TS-SEGMENT-BYTES');
        await request.response.close();
      });

      final session = await WebViewVideoSession.start(
        source: 'http://127.0.0.1:${origin.port}/live/master.m3u8',
        autoplay: false,
        useNativeControls: false,
        playbackError: 'Playback failed',
        headers: const {
          'Referer': 'https://img.example/gallery/1',
          'User-Agent': 'VenireTest/1.0',
          'Cookie': 'sid=secret',
          'Authorization': 'Bearer top-secret',
        },
      );
      addTearDown(session.close);

      final pageResp = await fetch(session.pageUri);
      final html = await utf8.decoder.bind(pageResp).join();
      expect(html, contains('preload="auto"'));
      expect(html, contains("video.src = './media.m3u8';"));
      expect(html, contains('window.__venirePlayer'));
      expect(html, isNot(contains('<video controls')));

      final masterResp = await fetch(session.pageUri.resolve('media.m3u8'));
      expect(masterResp.statusCode, HttpStatus.ok);
      final masterText = await utf8.decoder.bind(masterResp).join();
      final mediaPlaylistMatch = RegExp(
        r'(/[^/\s]+/hls/a\d+\.m3u8)',
      ).firstMatch(masterText);
      expect(mediaPlaylistMatch, isNotNull);

      final indexResp = await fetch(
        session.pageUri.resolve(mediaPlaylistMatch!.group(1)!),
      );
      expect(indexResp.statusCode, HttpStatus.ok);
      final indexText = await utf8.decoder.bind(indexResp).join();
      final keyMatch = RegExp(
        r'URI="(/[^/\s]+/hls/a\d+\.key)"',
      ).firstMatch(indexText);
      final segMatch = RegExp(
        r'(/[^/\s]+/hls/a\d+\.ts)',
      ).firstMatch(indexText);
      expect(keyMatch, isNotNull);
      expect(segMatch, isNotNull);

      final keyResp = await fetch(session.pageUri.resolve(keyMatch!.group(1)!));
      expect(keyResp.statusCode, HttpStatus.ok);
      await keyResp.drain<void>();

      final segResp = await fetch(session.pageUri.resolve(segMatch!.group(1)!));
      expect(segResp.statusCode, HttpStatus.ok);
      expect(await utf8.decoder.bind(segResp).join(), 'TS-SEGMENT-BYTES');

      expect(
        originHeaders['/live/master.m3u8']?['referer'],
        'https://img.example/gallery/1',
      );
      expect(originHeaders['/live/master.m3u8']?['ua'], 'VenireTest/1.0');
      expect(originHeaders['/live/master.m3u8']?['cookie'], 'sid=secret');
      expect(originHeaders['/live/key.key']?['cookie'], 'sid=secret');

      expect(
        cdnHeaders['/seg0.ts']?['referer'],
        'https://img.example/gallery/1',
      );
      expect(cdnHeaders['/seg0.ts']?['ua'], 'VenireTest/1.0');
      expect(cdnHeaders['/seg0.ts']?['cookie'], isNull);
      expect(cdnHeaders['/seg0.ts']?['auth'], isNull);
    },
  );

  test(
    'records upstream HTTP 403 errors via callback and lastUpstreamError',
    () async {
      final upstream = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      addTearDown(() => upstream.close(force: true));
      upstream.listen((request) async {
        request.response.statusCode = HttpStatus.forbidden;
        await request.response.close();
      });
      String? reported;
      final session = await WebViewVideoSession.start(
        source: 'http://127.0.0.1:${upstream.port}/gated.mp4',
        autoplay: false,
        playbackError: 'Error',
        onUpstreamError: (err) => reported = err,
      );
      addTearDown(session.close);
      final resp = await fetch(session.pageUri.resolve('media'));
      expect(resp.statusCode, HttpStatus.forbidden);
      await resp.drain<void>();
      expect(session.lastUpstreamError, contains('403'));
      expect(reported, contains('403'));
    },
  );
}
