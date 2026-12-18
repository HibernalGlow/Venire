import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:otoban_browser/otoban_browser.dart';
import 'package:venire_browser/venire_browser.dart';

void main() {
  final fileSchemeUri = Uri(scheme: 'file', path: '/sample/path').toString();
  final fileWildcard = '${Uri(scheme: 'file', path: '/')}*';
  final userInfoPattern =
      '${Uri(scheme: 'https', userInfo: 'a:b', host: 'site.test', path: '/')}*';
  final userInfoUri = Uri(
    scheme: 'https',
    userInfo: 'u:p',
    host: 'cdn.site.test',
    path: '/bad.jpg',
  );

  group('extension match patterns and MV3 manifest parsing', () {
    test('matches web schemes, wildcards, and rejects non-web schemes', () {
      expect(venireExtensionMatchHost('*://*.site.test/*'), '*.site.test');
      expect(venireExtensionMatchHost(fileSchemeUri), isNull);
      expect(venireExtensionMatchHost('javascript:alert(1)'), isNull);
      expect(venireExtensionMatchHost(userInfoPattern), isNull);

      final patterns = ['*://*.site.test/gallery/*', 'https://only.test/*'];
      expect(
        venireExtensionMatchesUri(
          patterns,
          Uri.parse('https://sub.site.test/gallery/42'),
        ),
        isTrue,
      );
      expect(
        venireExtensionMatchesUri(
          patterns,
          Uri.parse('https://site.test/gallery/42'),
        ),
        isTrue,
      );
      expect(
        venireExtensionMatchesUri(
          patterns,
          Uri.parse('https://site.test/other/42'),
        ),
        isFalse,
      );
      expect(
        venireExtensionMatchesUri(patterns, Uri.parse('http://only.test/a')),
        isFalse,
      );
      expect(
        venireExtensionMatchesUri(
          patterns,
          Uri(
            scheme: 'https',
            userInfo: 'u:p',
            host: 'site.test',
            path: '/gallery/1',
          ),
        ),
        isFalse,
      );
    });

    test('parses MV3 manifest content_scripts with JS, CSS, and run_at', () {
      final manifest = <String, dynamic>{
        'manifest_version': 3,
        'name': 'Gallery Extractor',
        'version': '2.1.0',
        'content_scripts': [
          {
            'matches': ['*://*.gallery.test/*', fileWildcard],
            'js': ['extract.js', 'missing.js'],
            'css': ['clean.css'],
            'run_at': 'document_start',
          },
        ],
      };
      final parsed = VenireBrowserExtension.fromManifestJson(
        manifest,
        id: 'gallery-extractor',
        files: const {
          'extract.js': 'console.log("hi");',
          'clean.css': '.ads { display: none; }',
        },
      );
      expect(parsed, hasLength(1));
      final ext = parsed.single;
      expect(ext.id, 'gallery-extractor');
      expect(ext.name, 'Gallery Extractor');
      expect(ext.version, '2.1.0');
      expect(ext.matches, ['*://*.gallery.test/*']);
      expect(ext.js, ['console.log("hi");']);
      expect(ext.css, '.ads { display: none; }');
      expect(ext.runAt, VenireExtensionRunAt.documentStart);
    });
  });

  group('bundle builder', () {
    test(
      'generates top-frame http(s) guarded IIFE and omits disabled extensions',
      () {
        final bundle = buildVenireExtensionBundle([
          VenireBrowserExtension(
            id: 'active.site',
            name: 'Active',
            matches: const ['*://*.site.test/*'],
            js: const ['venireExt.media.sendToReader({items:[]});'],
            css: 'body { color: red; }',
            runAt: VenireExtensionRunAt.documentStart,
          ),
          VenireBrowserExtension(
            id: 'disabled.site',
            name: 'Disabled',
            matches: const ['*://*.disabled.test/*'],
            js: const ['SHOULD_NOT_APPEAR();'],
            enabled: false,
          ),
        ], secret: 'test-secret-123');

        expect(bundle, contains('window.top !== window.self'));
        expect(bundle, contains(kVenireExtensionInstalledFlag));
        expect(bundle, contains('"test-secret-123"'));
        expect(bundle, contains('active.site'));
        expect(bundle, contains('__injectCss'));
        expect(bundle, isNot(contains('SHOULD_NOT_APPEAR')));
      },
    );
  });

  group('storage isolation and quotas', () {
    test('isolates namespaces, enforces quotas, and emits changes', () async {
      final storage = VenireBrowserExtensionStorage(
        maxKeysPerExtension: 2,
        maxSerializedBytesPerExtension: 64,
      );
      addTearDown(storage.dispose);

      final events = <VenireExtensionStorageEvent>[];
      final sub = storage.changes.listen(events.add);
      addTearDown(sub.cancel);

      expect(await storage.set('ext.a', {'k1': 'v1'}), isTrue);
      expect(await storage.set('ext.b', {'k1': 'other'}), isTrue);
      expect(await storage.get('ext.a', ['k1']), {'k1': 'v1'});
      expect(await storage.get('ext.b', ['k1']), {'k1': 'other'});

      // Exceeds key quota (max 2 keys)
      expect(await storage.set('ext.a', {'k2': 'v2'}), isTrue);
      expect(await storage.set('ext.a', {'k3': 'v3'}), isFalse);
      // Exceeds byte quota
      expect(await storage.set('ext.a', {'k1': 'x' * 100}), isFalse);

      await storage.remove('ext.a', ['k1']);
      expect(await storage.get('ext.a'), {'k2': 'v2'});
      await Future<void>.delayed(Duration.zero);
      expect(events.where((e) => e.extensionId == 'ext.a'), hasLength(3));
    });
  });

  group('VenireBrowserExtensionHostFeature security & media routing', () {
    OtobanBrowserTab makeTab({bool incognito = false}) => OtobanBrowserTab(
      id: incognito ? 'tab-incognito' : 'tab-normal',
      url: Uri.parse('https://site.test/post/1'),
      title: 'Post 1',
      incognito: incognito,
    );

    test(
      'validates secret/extId, blocks incognito writes, strips forged Cookie, and filters non-web media',
      () async {
        final reported = <OtobanMediaCollection>[];
        final messages = <String>[];
        final host = VenireBrowserExtensionHostFeature(
          extensions: [
            VenireBrowserExtension(
              id: 'site.adapter',
              name: 'Site Adapter',
              matches: const ['*://*.site.test/*'],
              js: const ['// noop'],
            ),
          ],
          secret: 'sec-1',
          onMediaReported: reported.add,
          onMessage: (tab, extId, msg) {
            messages.add('$extId:${msg['cmd']}');
            return {'ok': true};
          },
        );
        addTearDown(host.dispose);

        final tab = makeTab();
        final incognitoTab = makeTab(incognito: true);

        // Wrong secret or unregistered extensionId rejected
        expect(
          await host.handleCall(tab, {
            'secret': 'wrong',
            'extensionId': 'site.adapter',
            'op': 'storageSet',
            'items': {'a': 1},
          }),
          isNull,
        );
        expect(
          await host.handleCall(tab, {
            'secret': 'sec-1',
            'extensionId': 'unknown.ext',
            'op': 'storageSet',
            'items': {'a': 1},
          }),
          isNull,
        );

        // Normal write succeeds; incognito write is rejected
        expect(
          await host.handleCall(tab, {
            'secret': 'sec-1',
            'extensionId': 'site.adapter',
            'op': 'storageSet',
            'items': {'hd': true},
          }),
          isTrue,
        );
        expect(
          await host.handleCall(incognitoTab, {
            'secret': 'sec-1',
            'extensionId': 'site.adapter',
            'op': 'storageSet',
            'items': {'hd': false},
          }),
          isFalse,
        );
        expect(
          await host.handleCall(tab, {
            'secret': 'sec-1',
            'extensionId': 'site.adapter',
            'op': 'storageGet',
            'keys': ['hd'],
          }),
          {'hd': true},
        );

        // Message routing works
        expect(
          await host.handleCall(tab, {
            'secret': 'sec-1',
            'extensionId': 'site.adapter',
            'op': 'message',
            'message': {'cmd': 'ping'},
          }),
          {'ok': true},
        );
        expect(messages, ['site.adapter:ping']);

        // sendMedia strips forged Cookie and rejects blob:/file:/userInfo URLs
        final sent = await host.handleCall(tab, {
          'secret': 'sec-1',
          'extensionId': 'site.adapter',
          'op': 'sendMedia',
          'payload': {
            'pageUrl': 'https://site.test/post/1',
            'pageTitle': 'Post 1',
            'items': [
              {
                'url': 'https://cdn.site.test/full.jpg',
                'type': 'image',
                'headers': {'Cookie': 'forged=1', 'X-Custom': 'ok'},
              },
              {'url': 'blob:https://site.test/abc', 'type': 'video'},
              {'url': fileSchemeUri, 'type': 'image'},
              {'url': userInfoUri.toString(), 'type': 'image'},
            ],
          },
        });
        expect(sent, isTrue);
        expect(reported, hasLength(1));
        final col = reported.single;
        expect(col.items, hasLength(1));
        expect(
          col.items.single.uri,
          Uri.parse('https://cdn.site.test/full.jpg'),
        );
        expect(col.items.single.headers.containsKey('Cookie'), isFalse);
        expect(col.items.single.headers['X-Custom'], 'ok');
        col.release();
      },
    );
  });

  testWidgets(
    'two VenireBrowser instances mount isolated extension hosts and route media through session cookie lookup',
    (tester) async {
      tester.view.physicalSize = const Size(1600, 900);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      final ext = VenireBrowserExtension(
        id: 'site.extractor',
        name: 'Extractor',
        matches: const ['*://*.example.test/*'],
        js: const ['// extractor'],
      );
      final sent = <String, OtobanMediaCollection>{};

      Widget buildPanel(String id) => Expanded(
        key: ValueKey(id),
        child: VenireBrowser(
          initialUrl: Uri.parse('https://example.test/$id'),
          extensions: [ext],
          loadFreyaExtensions: false,
          extensionStorage: VenireBrowserExtensionStorage(),
          cookieLookup: (uri) async => '$id-cookie=${uri.path}',
          onSendToReader: (c) => sent[id] = c,
          webViewBuilder: (_, tab, _) => Text('$id:${tab.url}'),
        ),
      );

      Widget app({bool left = true}) => MaterialApp(
        home: Scaffold(
          body: Row(
            children: [if (left) buildPanel('left'), buildPanel('right')],
          ),
        ),
      );

      await tester.pumpWidget(app());
      await tester.pump();

      final browsers = tester
          .widgetList<OtobanBrowser>(find.byType(OtobanBrowser))
          .toList();
      expect(browsers, hasLength(2));

      final leftHost = browsers.first.controller!.features
          .whereType<VenireBrowserExtensionHostFeature>()
          .single;
      final rightHost = browsers.last.controller!.features
          .whereType<VenireBrowserExtensionHostFeature>()
          .single;
      expect(leftHost, isNot(same(rightHost)));
      expect(leftHost.secret, isNot(rightHost.secret));
      expect(leftHost.userScripts(), hasLength(1));

      // Dispose left instance; late extension call on left is ignored, right still works
      final leftTab = browsers.first.controller!.activeTab!;
      final rightTab = browsers.last.controller!.activeTab!;
      await tester.pumpWidget(app(left: false));
      await tester.pump();

      expect(
        await leftHost.handleCall(leftTab, {
          'secret': leftHost.secret,
          'extensionId': 'site.extractor',
          'op': 'sendMedia',
          'payload': {
            'items': [
              {'url': 'https://cdn.example.test/left.jpg', 'type': 'image'},
            ],
          },
        }),
        isNull,
      );
      expect(sent.containsKey('left'), isFalse);

      expect(
        await rightHost.handleCall(rightTab, {
          'secret': rightHost.secret,
          'extensionId': 'site.extractor',
          'op': 'sendMedia',
          'payload': {
            'items': [
              {
                'url': 'https://cdn.example.test/right.jpg',
                'type': 'image',
                'headers': {'Cookie': 'forged'},
              },
            ],
          },
        }),
        isTrue,
      );
      await tester.pumpAndSettle();

      expect(sent.keys, ['right']);
      expect(
        sent['right']!.items.single.headers['Cookie'],
        'right-cookie=/right.jpg',
      );
      sent['right']!.release();
      await tester.pumpWidget(const SizedBox.shrink());
      await tester.pumpAndSettle();
    },
  );
}
