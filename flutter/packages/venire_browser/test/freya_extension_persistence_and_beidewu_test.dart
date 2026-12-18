import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:otoban_browser/otoban_browser.dart';
import 'package:venire_browser/venire_browser.dart';

void main() {
  group('Freya path resolution & persistent extension storage', () {
    test('resolves canonical ADR-0023 paths with overrides and env', () {
      final overrideDir = resolveFreyaBrowserExtensionStorageDir(
        freyaRootOverride: Directory('/tmp/custom-freya-root'),
      );
      expect(
        overrideDir.path.replaceAll(r'\', '/'),
        '/tmp/custom-freya-root/.freya/$kFreyaBrowserExtensionStorageSubpath',
      );

      final alreadyDotFreya = resolveFreyaBrowserExtensionStorageDir(
        environment: const {'FREYA_ROOT': '/tmp/already/.freya'},
      );
      expect(
        alreadyDotFreya.path.replaceAll(r'\', '/'),
        '/tmp/already/.freya/$kFreyaBrowserExtensionStorageSubpath',
      );

      final extDir = resolveFreyaBrowserExtensionsDir(
        environment: const {'FREYA_ROOT': '/tmp/already/.freya'},
      );
      expect(
        extDir.path.replaceAll(r'\', '/'),
        '/tmp/already/.freya/$kFreyaBrowserExtensionsSubpath',
      );
    });

    test('persists across storage restarts, isolates namespaces, and cleans empty', () async {
      final tempDir = await Directory.systemTemp.createTemp('venire_freya_stg_');
      addTearDown(() => tempDir.delete(recursive: true));

      final backend1 = FreyaVenireExtensionStorageBackend(storageDir: tempDir);
      final storage1 = VenireBrowserExtensionStorage(backend: backend1);
      expect(
        await storage1.set(kBeidewuExtensionId, {
          'cleanLayout': false,
          'lastOpenedPath': '/Beidewu/6s8i9xo.html',
        }),
        isTrue,
      );
      expect(await storage1.set('site.other', {'mode': 'grid'}), isTrue);
      storage1.dispose();

      // Re-open with a fresh storage instance backed by the same directory.
      final backend2 = FreyaVenireExtensionStorageBackend(storageDir: tempDir);
      final storage2 = VenireBrowserExtensionStorage(backend: backend2);
      addTearDown(storage2.dispose);
      expect(await storage2.get(kBeidewuExtensionId), {
        'cleanLayout': false,
        'lastOpenedPath': '/Beidewu/6s8i9xo.html',
      });
      expect(await storage2.get('site.other'), {'mode': 'grid'});

      // Removing all keys cleans up the JSON file on disk.
      await storage2.remove('site.other', ['mode']);
      final otherFile = File('${tempDir.path}/site.other.json');
      expect(otherFile.existsSync(), isFalse);
    });

    test('degrades corrupted JSON, oversized files, traversal IDs, and symlinks safely', () async {
      final tempDir = await Directory.systemTemp.createTemp('venire_freya_sec_');
      addTearDown(() => tempDir.delete(recursive: true));

      final backend = FreyaVenireExtensionStorageBackend(
        storageDir: tempDir,
        maxReadBytes: 64,
      );

      // Corrupted JSON
      await File('${tempDir.path}/corrupt.ext.json').writeAsString('{not json');
      expect(await backend.loadNamespace('corrupt.ext'), isEmpty);

      // Oversized file
      await File('${tempDir.path}/huge.ext.json')
          .writeAsString(jsonEncode({'big': 'x' * 200}));
      expect(await backend.loadNamespace('huge.ext'), isEmpty);

      // Traversal ID rejected
      await backend.saveNamespace('../escape', {'a': 1});
      expect(await backend.loadNamespace('../escape'), isEmpty);

      // Symlink target ignored
      final realFile = File('${tempDir.path}/real.json')
        ..writeAsStringSync('{"secret":1}');
      final link = Link('${tempDir.path}/linked.ext.json');
      link.createSync(realFile.path);
      expect(await backend.loadNamespace('linked.ext'), isEmpty);
    });
  });

  group('Freya MV3 extension loader & Beidewu site adapter', () {
    test('loads valid MV3 extension bundle and rejects path traversal assets', () async {
      final tempDir = await Directory.systemTemp.createTemp('venire_freya_ext_');
      addTearDown(() => tempDir.delete(recursive: true));

      final beidewuDir = Directory('${tempDir.path}/$kBeidewuExtensionId')
        ..createSync(recursive: true);
      File('${beidewuDir.path}/manifest.json').writeAsStringSync(
        jsonEncode({
          'manifest_version': 3,
          'name': 'Beidewu Adapter',
          'version': '1.0.0',
          'content_scripts': [
            {
              'matches': ['https://album.example.test/Beidewu/*'],
              'js': ['content.js', '../escape.js'],
              'css': ['style.css'],
              'run_at': 'document_idle',
            },
          ],
        }),
      );
      File('${beidewuDir.path}/content.js').writeAsStringSync(kBeidewuAdapterJs);
      File('${beidewuDir.path}/style.css').writeAsStringSync(kBeidewuCleanupCss);
      File('${tempDir.path}/escape.js').writeAsStringSync('SHOULD_NOT_LOAD();');

      final loaded = loadFreyaBrowserExtensionsSync(extensionsDir: tempDir);
      expect(loaded, hasLength(1));
      final ext = loaded.single;
      expect(ext.id, kBeidewuExtensionId);
      expect(ext.js, hasLength(1));
      expect(ext.js.single, contains('article.note-body'));
      expect(ext.js.single, isNot(contains('SHOULD_NOT_LOAD')));
      expect(ext.css, contains('venire-beidewu-bar'));
    });

    test('buildBeidewuSiteExtension matches album pages and compiles cleanly into bundle', () {
      final ext = buildBeidewuSiteExtension(
        matches: const ['https://album.example.test/Beidewu/*'],
      );
      expect(
        venireExtensionMatchesUri(
          ext.matches,
          Uri.parse('https://album.example.test/Beidewu/6s8i9xo.html'),
        ),
        isTrue,
      );
      expect(
        venireExtensionMatchesUri(
          ext.matches,
          Uri.parse('https://other.example.test/6s8i9xo.html'),
        ),
        isFalse,
      );
      final bundle = buildVenireExtensionBundle([ext], secret: 'beidewu-sec');
      expect(bundle, contains(kBeidewuExtensionId));
      expect(bundle, contains('.img-container img[src]'));
      expect(bundle, contains('venireExt.media.sendToReader'));
    });

    testWidgets(
      'VenireBrowser auto-loads Freya extension dir and persists preferences to Freya storage',
      (tester) async {
        tester.view.physicalSize = const Size(1400, 900);
        tester.view.devicePixelRatio = 1;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);

        final tempRoot = Directory.systemTemp.createTempSync('venire_bw_e2e_');
        addTearDown(() => tempRoot.deleteSync(recursive: true));

        final extRoot = Directory('${tempRoot.path}/extensions');
        final stgRoot = Directory('${tempRoot.path}/storage');
        final bwDir = Directory('${extRoot.path}/$kBeidewuExtensionId')
          ..createSync(recursive: true);
        File('${bwDir.path}/manifest.json').writeAsStringSync(
          jsonEncode({
            'manifest_version': 3,
            'name': 'Beidewu Adapter',
            'version': '1.0.0',
            'content_scripts': [
              {
                'matches': ['https://album.example.test/Beidewu/*'],
                'js': ['content.js'],
                'css': ['style.css'],
                'run_at': 'document_idle',
              },
            ],
          }),
        );
        File('${bwDir.path}/content.js').writeAsStringSync(kBeidewuAdapterJs);
        File('${bwDir.path}/style.css').writeAsStringSync(kBeidewuCleanupCss);

        final storage = VenireBrowserExtensionStorage(
          backend: FreyaVenireExtensionStorageBackend(storageDir: stgRoot),
        );
        addTearDown(storage.dispose);

        final sent = <OtobanMediaCollection>[];
        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: VenireBrowser(
                initialUrl: Uri.parse(
                  'https://album.example.test/Beidewu/6s8i9xo.html',
                ),
                freyaExtensionsDir: extRoot,
                extensionStorage: storage,
                cookieLookup: (uri) async => 'session=${uri.path}',
                onSendToReader: sent.add,
                webViewBuilder: (_, tab, _) => Text('tab:${tab.url}'),
              ),
            ),
          ),
        );
        await tester.pump();

        final browser = tester.widget<OtobanBrowser>(
          find.byType(OtobanBrowser),
        );
        final host = browser.controller!.features
            .whereType<VenireBrowserExtensionHostFeature>()
            .single;
        final tab = browser.controller!.activeTab!;

        // Persist cleanLayout via extension bridge -> Freya storage on disk
        final saved = await tester.runAsync(
          () => host.handleCall(tab, {
            'secret': host.secret,
            'extensionId': kBeidewuExtensionId,
            'op': 'storageSet',
            'items': {'cleanLayout': false},
          }),
        );
        expect(saved, isTrue);
        expect(
          File('${stgRoot.path}/$kBeidewuExtensionId.json').existsSync(),
          isTrue,
        );

        // Simulate Beidewu script reporting ordered images + HLS video
        expect(
          await host.handleCall(tab, {
            'secret': host.secret,
            'extensionId': kBeidewuExtensionId,
            'op': 'sendMedia',
            'payload': {
              'pageUrl': 'https://album.example.test/Beidewu/6s8i9xo.html',
              'pageTitle': 'sayako - 三月裸足 [110P]',
              'items': [
                {
                  'url': 'https://cdn.example.test/1.jpg',
                  'type': 'image',
                  'headers': {'Cookie': 'forged=1'},
                },
                {
                  'url': 'https://album.example.test/v/clip.m3u8',
                  'type': 'video',
                  'mimeType': 'application/vnd.apple.mpegurl',
                },
              ],
            },
          }),
          isTrue,
        );
        await tester.pumpAndSettle();

        expect(sent, hasLength(1));
        expect(sent.single.items, hasLength(2));
        expect(sent.single.items.first.type, OtobanMediaType.image);
        expect(sent.single.items.first.headers['Cookie'], 'session=/1.jpg');
        expect(sent.single.items.last.type, OtobanMediaType.video);
        expect(
          sent.single.items.last.mimeType,
          'application/vnd.apple.mpegurl',
        );
        sent.single.release();

        await tester.pumpWidget(const SizedBox.shrink());
        await tester.pumpAndSettle();
      },
    );
  });
}
