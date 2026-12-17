import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_media_player/venire_media_player.dart';

void main() {
  group('WebMedia scoped Cookie & Reader header boundaries', () {
    test('cookieDomainMatchesHost enforces RFC 6265 domain & IP bounds', () {
      expect(cookieDomainMatchesHost('cdn.example.com', 'cdn.example.com'), isTrue);
      expect(cookieDomainMatchesHost('.example.com', 'cdn.example.com'), isTrue);
      expect(cookieDomainMatchesHost('example.com', 'cdn.example.com'), isTrue);
      expect(
        cookieDomainMatchesHost('example.com', 'cdn.example.com', hostOnly: true),
        isFalse,
      );
      expect(
        cookieDomainMatchesHost('.example.com', 'cdn.example.com', hostOnly: true),
        isTrue,
      );
      expect(cookieDomainMatchesHost('other.com', 'cdn.example.com'), isFalse);
      expect(cookieDomainMatchesHost('example.com', 'evil-example.com'), isFalse);
      expect(cookieDomainMatchesHost('com', 'example.com'), isFalse);
      expect(cookieDomainMatchesHost('127.0.0.1', '127.0.0.1'), isTrue);
      expect(cookieDomainMatchesHost('0.0.1', '127.0.0.1'), isFalse);
    });

    test('buildScopedReaderSessionHeaders keeps only UA/Referer/Cookie for matching domain', () {
      final uri = Uri.parse('https://media.site.example/live/clip.mp4');
      Uri? queriedUri;
      final scoped = buildScopedReaderSessionHeaders(
        mediaUri: uri,
        userAgent: 'Fushi/2.0',
        referer: 'https://user:secret@site.example/post/1#player',
        readInMemoryCookieForUri: (target) {
          queriedUri = target;
          return 'sid=mem-only';
        },
        sourceHeaders: const {
          'Cookie': 'stale=ignored',
          'X-Tracking-Id': 'drop-me',
          'Authorization': 'drop-in-reader-session-mode',
        },
      );
      expect(queriedUri, uri);
      expect(scoped, <String, String>{
        'User-Agent': 'Fushi/2.0',
        'Referer': 'https://site.example/post/1',
        'Cookie': 'sid=mem-only',
      });

      final mismatch = buildScopedReaderSessionHeaders(
        mediaUri: Uri.parse('https://thirdparty.cdn/clip.mp4'),
        userAgent: 'Fushi/2.0',
        referer: 'https://site.example/post/1',
        sourceHeaders: const {'Cookie': 'sid=site-secret'},
        cookieDomain: 'site.example',
      );
      expect(mismatch, <String, String>{
        'User-Agent': 'Fushi/2.0',
        'Referer': 'https://site.example/post/1',
      });

      expect(
        buildScopedReaderSessionHeaders(
          mediaUri: Uri.parse('blob:https://site.example/123'),
          userAgent: 'Fushi/2.0',
          sourceHeaders: const {'Cookie': 'sid=secret'},
        ),
        isEmpty,
      );
    });
  });

  group('WebViewVideoSession HTTP boundaries', () {
    test('rejects DRM HLS playlists and relays WebM/MIME HLS', () async {
      final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      addTearDown(() => server.close(force: true));
      server.listen((request) async {
        if (request.uri.path == '/drm.m3u8') {
          request.response
            ..headers.contentType = ContentType(
              'application',
              'vnd.apple.mpegurl',
            )
            ..write(
              '#EXTM3U\n'
              '#EXT-X-KEY:METHOD=SAMPLE-AES,URI="skd://key"\n'
              'seg.ts\n',
            );
        } else if (request.uri.path == '/clip.webm') {
          request.response
            ..headers.contentType = ContentType('application', 'octet-stream')
            ..write('WEBM-DATA');
        } else if (request.uri.path == '/stream') {
          request.response
            ..headers.contentType = ContentType(
              'application',
              'vnd.apple.mpegurl',
            )
            ..write('#EXTM3U\n#EXTINF:2.0,\nseg0.ts\n#EXT-X-ENDLIST\n');
        } else if (request.uri.path == '/seg0.ts') {
          request.response
            ..headers.contentType = ContentType('video', 'mp2t')
            ..write('TS-DATA');
        } else {
          request.response.statusCode = HttpStatus.notFound;
        }
        await request.response.close();
      });

      final browser = HttpClient();
      addTearDown(() => browser.close(force: true));

      await expectLater(
        WebViewVideoSession.start(
          source: 'blob:https://example.test/123',
          autoplay: false,
          playbackError: 'err',
        ),
        throwsA(isA<FormatException>()),
      );

      String? drmError;
      final drmSession = await WebViewVideoSession.start(
        source: 'http://127.0.0.1:${server.port}/drm.m3u8',
        autoplay: false,
        playbackError: 'err',
        onUpstreamError: (e) => drmError = e,
      );
      addTearDown(drmSession.close);
      final drmResp = await (await browser.getUrl(
        drmSession.pageUri.resolve('media.m3u8'),
      )).close();
      expect(drmResp.statusCode, HttpStatus.unprocessableEntity);
      await drmResp.drain<void>();
      expect(drmError, contains('DRM'));

      final webmSession = await WebViewVideoSession.start(
        source: 'http://127.0.0.1:${server.port}/clip.webm',
        autoplay: false,
        playbackError: 'err',
      );
      addTearDown(webmSession.close);
      final webmResp = await (await browser.getUrl(
        webmSession.pageUri.resolve('media'),
      )).close();
      expect(webmResp.statusCode, HttpStatus.ok);
      expect(webmResp.headers.contentType?.mimeType, 'video/webm');
      expect(await utf8.decoder.bind(webmResp).join(), 'WEBM-DATA');

      final mimeHlsSession = await WebViewVideoSession.start(
        source: 'http://127.0.0.1:${server.port}/stream?id=7',
        mimeType: 'application/vnd.apple.mpegurl',
        autoplay: false,
        playbackError: 'err',
      );
      addTearDown(mimeHlsSession.close);
      final htmlResp = await (await browser.getUrl(
        mimeHlsSession.pageUri,
      )).close();
      expect(
        await utf8.decoder.bind(htmlResp).join(),
        contains("video.src = './media.m3u8';"),
      );
      final playlistResp = await (await browser.getUrl(
        mimeHlsSession.pageUri.resolve('media.m3u8'),
      )).close();
      final playlistText = await utf8.decoder.bind(playlistResp).join();
      expect(playlistText, contains('/hls/a0.ts'));
    });

    test(
      'follows non-downgrading cross-origin CDN redirect only when headers are empty',
      () async {
        final origin = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
        final cdn = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
        addTearDown(() => origin.close(force: true));
        addTearDown(() => cdn.close(force: true));

        origin.listen((request) async {
          await request.response.redirect(
            Uri.parse('http://127.0.0.1:${cdn.port}/video.webm'),
          );
        });
        cdn.listen((request) async {
          request.response
            ..headers.contentType = ContentType('video', 'webm')
            ..write('CDN-WEBM');
          await request.response.close();
        });

        final session = await WebViewVideoSession.start(
          source: 'http://127.0.0.1:${origin.port}/redirect',
          autoplay: false,
          playbackError: 'err',
        );
        addTearDown(session.close);

        final client = HttpClient();
        addTearDown(() => client.close(force: true));
        final resp = await (await client.getUrl(
          session.pageUri.resolve('media'),
        )).close();
        expect(resp.statusCode, HttpStatus.ok);
        expect(resp.headers.contentType?.mimeType, 'video/webm');
        expect(await utf8.decoder.bind(resp).join(), 'CDN-WEBM');

        // With Cookie/Referer/User-Agent headers present, cross-origin redirect
        // MUST be blocked rather than leaking headers across origins.
        final gatedSession = await WebViewVideoSession.start(
          source: 'http://127.0.0.1:${origin.port}/redirect',
          headers: const {
            'Cookie': 'sid=secret',
            'Referer': 'https://site.example/',
            'User-Agent': 'FushiBrowser/1.0',
          },
          autoplay: false,
          playbackError: 'err',
        );
        addTearDown(gatedSession.close);
        final blockedResp = await (await client.getUrl(
          gatedSession.pageUri.resolve('media'),
        )).close();
        expect(blockedResp.statusCode, HttpStatus.badGateway);
        await blockedResp.drain<void>();
      },
    );

    test(
      'strips Cookie on cross-origin HLS segment requests and keeps headers out of HTML/Set-Cookie',
      () async {
        final origin = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
        final cdn = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
        addTearDown(() => origin.close(force: true));
        addTearDown(() => cdn.close(force: true));

        String? playlistCookie;
        String? segmentCookie;
        String? segmentReferer;
        String? segmentUa;

        origin.listen((request) async {
          playlistCookie = request.headers.value(HttpHeaders.cookieHeader);
          request.response
            ..headers.contentType = ContentType(
              'application',
              'vnd.apple.mpegurl',
            )
            ..headers.set(HttpHeaders.setCookieHeader, 'session=secret-dont-leak')
            ..write(
              '#EXTM3U\n#EXTINF:2.0,\nhttp://127.0.0.1:${cdn.port}/seg0.ts\n#EXT-X-ENDLIST\n',
            );
          await request.response.close();
        });
        cdn.listen((request) async {
          segmentCookie = request.headers.value(HttpHeaders.cookieHeader);
          segmentReferer = request.headers.value(HttpHeaders.refererHeader);
          segmentUa = request.headers.value(HttpHeaders.userAgentHeader);
          request.response
            ..headers.contentType = ContentType('video', 'mp2t')
            ..write('SEG-BYTES');
          await request.response.close();
        });

        final session = await WebViewVideoSession.start(
          source: 'http://127.0.0.1:${origin.port}/master.m3u8',
          headers: const {
            'Cookie': 'auth=origin-cookie',
            'Referer': 'https://site.example/post/1',
            'User-Agent': 'FushiBrowser/2.0',
          },
          autoplay: false,
          playbackError: 'err',
        );
        addTearDown(session.close);

        final client = HttpClient();
        addTearDown(() => client.close(force: true));
        final m3u8Resp = await (await client.getUrl(
          session.pageUri.resolve('media.m3u8'),
        )).close();
        expect(m3u8Resp.statusCode, HttpStatus.ok);
        expect(m3u8Resp.headers.value(HttpHeaders.setCookieHeader), isNull);
        final rewritten = await utf8.decoder.bind(m3u8Resp).join();
        expect(playlistCookie, 'auth=origin-cookie');
        expect(rewritten, contains('/hls/a0.ts'));

        final segResp = await (await client.getUrl(
          session.pageUri.resolve('hls/a0.ts'),
        )).close();
        expect(segResp.statusCode, HttpStatus.ok);
        await segResp.drain<void>();
        expect(segmentCookie, isNull);
        expect(segmentReferer, 'https://site.example/post/1');
        expect(segmentUa, 'FushiBrowser/2.0');

        await session.close();
        expect(session.isClosed, isTrue);
      },
    );

    test(
      'WebViewVideoTransport preserves live state across bridge remount handoff and releases on close',
      () async {
        final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
        addTearDown(() => server.close(force: true));
        server.listen((req) async {
          req.response
            ..headers.contentType = ContentType('video', 'mp4')
            ..write('0123456789');
          await req.response.close();
        });

        final transport = WebViewVideoTransport();
        addTearDown(transport.close);
        final firstScripts = <String>[];
        final secondScripts = <String>[];
        Future<void> firstBridge(String s) async => firstScripts.add(s);
        Future<void> secondBridge(String s) async => secondScripts.add(s);

        await transport.open(
          'http://127.0.0.1:${server.port}/clip.mp4',
          options: const VideoOpenOptions(
            autoplay: true,
            volume: 65,
            rate: 1.5,
            headers: {
              'Cookie': 'sid=in-memory',
              'Referer': 'https://site.example/',
              'User-Agent': 'FushiBrowser/2.0',
            },
          ),
        );
        transport.attachBridge(firstBridge);
        transport.handleJsEvent({
          'type': 'loadedmetadata',
          'playing': true,
          'currentTime': 0.0,
          'duration': 90.0,
        });
        await pumpEventQueue();
        transport.handleJsEvent({
          'type': 'timeupdate',
          'playing': true,
          'currentTime': 34.5,
          'duration': 90.0,
        });
        await pumpEventQueue();
        expect(transport.position, const Duration(milliseconds: 34500));

        // Reader surface mounts a new WebView bridge on the same live transport.
        transport.attachBridge(secondBridge);
        transport.detachBridge(firstBridge);
        transport.handleJsEvent({
          'type': 'timeupdate',
          'playing': false,
          'currentTime': 0.0,
          'duration': 90.0,
        });
        expect(transport.position, const Duration(milliseconds: 34500));
        expect(transport.isPlaying, isTrue);

        transport.handleJsEvent({
          'type': 'loadedmetadata',
          'playing': false,
          'currentTime': 0.0,
          'duration': 90.0,
        });
        await pumpEventQueue();

        expect(secondScripts.any((s) => s.contains('setVolume(0.650)')), isTrue);
        expect(secondScripts.any((s) => s.contains('setRate(1.500)')), isTrue);
        expect(secondScripts.any((s) => s.contains('seek(34.500)')), isTrue);
        expect(secondScripts.any((s) => s.contains('play()')), isTrue);

        final session = transport.session!;
        await transport.close();
        expect(transport.session, isNull);
        expect(session.isClosed, isTrue);
      },
    );
  });

  group('WebMediaSessionCredentials & ReaderSessionDelegate lifecycle', () {
    test('stores per-URL credentials in memory, drops mismatched Cookie, and releases on onReaderClosed', () async {
      final creds = WebMediaSessionCredentials();
      const urlA = 'https://media.site-a.example/v1.mp4#frag';
      const urlB = 'https://cdn.site-b.example/v2.mp4';

      creds.setForUrl(
        urlA,
        userAgent: 'Fushi/3.0',
        referer: 'https://user:pass@site-a.example/post/1#player',
        cookie: 'sid=a-secret',
        cookieDomain: 'site-a.example',
        headers: const {'X-Custom': 'ignored'},
      );
      creds.setForUrl(
        urlB,
        userAgent: 'Fushi/3.0',
        referer: 'https://page.example/gallery',
        cookie: 'sid=wrong-domain',
        cookieDomain: 'site-a.example',
      );
      creds.setForUrl(
        'blob:https://site-a.example/123',
        userAgent: 'Fushi/3.0',
        cookie: 'sid=blob',
      );

      expect(creds.length, 2);
      expect(creds.resolveForUrl('https://media.site-a.example/v1.mp4'), {
        'User-Agent': 'Fushi/3.0',
        'Referer': 'https://site-a.example/post/1',
        'Cookie': 'sid=a-secret',
      });
      // Mismatched domain cookie is stripped; UA & Referer stay intact.
      expect(creds.resolveForUrl(urlB), {
        'User-Agent': 'Fushi/3.0',
        'Referer': 'https://page.example/gallery',
      });
      expect(creds.resolveForUrl('blob:https://site-a.example/123'), isEmpty);

      // resolveResourceMediaHeaders strips collection Cookie when resource override or allowCollectionCookies=false.
      expect(
        resolveResourceMediaHeaders(
          mediaUrl: urlB,
          collectionHeaders: const {
            'Referer': 'https://page.example/gallery',
            'Cookie': 'collection=leak',
          },
          resourceHeaders: creds.resolveForUrl(urlB),
        ),
        {
          'Referer': 'https://page.example/gallery',
          'User-Agent': 'Fushi/3.0',
        },
      );
      expect(
        resolveResourceMediaHeaders(
          mediaUrl: urlB,
          collectionHeaders: const {
            'Referer': 'https://page.example/gallery',
            'Cookie': 'collection=leak',
          },
          allowCollectionCookies: false,
        ),
        {'Referer': 'https://page.example/gallery'},
      );

      var downstreamClosed = false;
      final delegate = ReaderSessionDelegate(
        onReaderClosed: creds.bindToReaderClose(() async {
          downstreamClosed = true;
        }),
      );
      await delegate.onReaderClosed?.call();
      expect(downstreamClosed, isTrue);
      expect(creds.isEmpty, isTrue);
      expect(creds.resolveForUrl('https://media.site-a.example/v1.mp4'), isEmpty);
    });
  });
}
