import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:otoban_browser/otoban_browser.dart';
import 'package:venire_browser/venire_browser.dart';

void main() {
  group('compareVenireExtensionVersions', () {
    test('compares semver strings with optional v prefix and prerelease', () {
      expect(compareVenireExtensionVersions('1.2.0', 'v1.10.0'), lessThan(0));
      expect(compareVenireExtensionVersions('v2.0.0', '1.9.9'), greaterThan(0));
      expect(compareVenireExtensionVersions('1.0.0', 'v1.0.0'), 0);
      expect(
        compareVenireExtensionVersions('1.0.0-beta.1', '1.0.0'),
        lessThan(0),
      );
      expect(
        compareVenireExtensionVersions('1.0.0', '1.0.0-rc.1'),
        greaterThan(0),
      );
    });
  });

  group('VenireBrowserExtensionManager', () {
    late Directory tempRoot;
    late Directory extDir;
    late Directory storageDir;

    setUp(() {
      tempRoot = Directory.systemTemp.createTempSync('venire_ext_mgr_');
      extDir = Directory('${tempRoot.path}/extensions');
      storageDir = Directory('${tempRoot.path}/storage');
    });

    tearDown(() {
      if (tempRoot.existsSync()) {
        tempRoot.deleteSync(recursive: true);
      }
    });

    test('installs manual extension, toggles enabled, clears storage, uninstalls', () async {
      final VenireBrowserExtensionManager manager =
          VenireBrowserExtensionManager(
            extensionsDir: extDir,
            storageDir: storageDir,
          );
      addTearDown(manager.dispose);

      await manager.installManual(
        id: 'site.demo',
        name: 'Demo Adapter',
        matches: const <String>['*://*.example.test/*'],
        js: 'console.log("demo");',
        css: 'body { color: inherit; }',
        description: 'Demo site adapter',
      );

      expect(manager.installed.length, 1);
      expect(manager.installed.first.id, 'site.demo');
      expect(manager.installed.first.enabled, isTrue);

      // Write persisted storage and verify clearStorage removes it.
      final FreyaVenireExtensionStorageBackend backend =
          FreyaVenireExtensionStorageBackend(storageDir: storageDir);
      await backend.saveNamespace('site.demo', <String, Object?>{'k': 'v'});
      expect(await backend.loadNamespace('site.demo'), <String, Object?>{'k': 'v'});

      await manager.clearStorage('site.demo');
      expect(await backend.loadNamespace('site.demo'), isEmpty);

      // Disable and verify persistence on disk.
      expect(await manager.setEnabled('site.demo', false), isTrue);
      expect(manager.installed.first.enabled, isFalse);

      // Uninstall removes directory.
      expect(await manager.uninstall('site.demo'), isTrue);
      expect(manager.installed, isEmpty);
      expect(Directory('${extDir.path}/site.demo').existsSync(), isFalse);
    });

    test('installs from manifest URL, checks updates, and preserves disabled state', () async {
      String remoteVersion = '1.0.0';
      String remoteJs = 'window.__v = 1;';

      Future<String> fakeFetcher(Uri uri) async {
        final String path = uri.path;
        if (path.endsWith('/manifest.json')) {
          return jsonEncode(<String, Object?>{
            'manifest_version': 3,
            'id': 'site.remote',
            'name': 'Remote Adapter',
            'version': remoteVersion,
            'description': 'Fetched from remote URL',
            'content_scripts': <Object?>[
              <String, Object?>{
                'matches': <String>['*://*.example.test/*'],
                'js': <String>['content.js'],
                'css': <String>['style.css'],
              },
            ],
          });
        }
        if (path.endsWith('/content.js')) return remoteJs;
        if (path.endsWith('/style.css')) return '.x { display: block; }';
        throw StateError('Unexpected fetch: $uri');
      }

      final VenireBrowserExtensionManager manager =
          VenireBrowserExtensionManager(
            extensionsDir: extDir,
            storageDir: storageDir,
            httpFetcher: fakeFetcher,
          );
      addTearDown(manager.dispose);

      final Uri manifestUrl = Uri.parse(
        'https://plugins.example.test/site.remote/manifest.json',
      );
      final String id = await manager.installFromManifestUrl(manifestUrl);
      expect(id, 'site.remote');
      expect(manager.installed.single.version, '1.0.0');
      expect(manager.installed.single.updateUrl, manifestUrl.toString());

      // Disable extension before updating.
      await manager.setEnabled('site.remote', false);
      expect(manager.installed.single.enabled, isFalse);

      // Bump remote version and check updates.
      remoteVersion = '1.2.0';
      remoteJs = 'window.__v = 2;';
      final int available = await manager.checkAllUpdates();
      expect(available, 1);
      expect(manager.installed.single.hasUpdate, isTrue);
      expect(manager.installed.single.availableUpdateVersion, '1.2.0');

      // Apply update and confirm disabled state is preserved.
      expect(await manager.updateExtension('site.remote'), isTrue);
      expect(manager.installed.single.version, '1.2.0');
      expect(manager.installed.single.hasUpdate, isFalse);
      expect(manager.installed.single.enabled, isFalse);
      final String installedJs = File(
        '${extDir.path}/site.remote/content.js',
      ).readAsStringSync();
      expect(installedJs, 'window.__v = 2;');
    });

    test('rejects unsafe URLs and path traversal in remote manifests', () async {
      final VenireBrowserExtensionManager manager =
          VenireBrowserExtensionManager(
            extensionsDir: extDir,
            storageDir: storageDir,
            httpFetcher: (Uri uri) async => jsonEncode(<String, Object?>{
              'manifest_version': 3,
              'id': 'site.bad',
              'name': 'Bad Ext',
              'version': '1.0.0',
              'content_scripts': <Object?>[
                <String, Object?>{
                  'matches': <String>['*://*.example.test/*'],
                  'js': <String>['../escape.js'],
                },
              ],
            }),
          );
      addTearDown(manager.dispose);

      await expectLater(
        () => manager.installFromManifestUrl(Uri.parse('ftp://example.test/m.json')),
        throwsA(isA<FormatException>()),
      );
      await expectLater(
        () => manager.installFromManifestUrl(
          Uri.parse('https://plugins.example.test/bad/manifest.json'),
        ),
        throwsA(isA<FormatException>()),
      );
    });
  });

  group('VenireBrowserExtensionsPage & VenireBrowser toolbar', () {
    late Directory tempRoot;
    late Directory extDir;
    late Directory storageDir;

    setUp(() {
      tempRoot = Directory.systemTemp.createTempSync('venire_ext_ui_');
      extDir = Directory('${tempRoot.path}/extensions');
      storageDir = Directory('${tempRoot.path}/storage');
    });

    tearDown(() {
      if (tempRoot.existsSync()) {
        tempRoot.deleteSync(recursive: true);
      }
    });

    testWidgets('renders cards, filters search, updates, toggles, and uninstalls', (
      WidgetTester tester,
    ) async {
      String remoteVersion = '1.0.0';
      Future<String> fakeFetcher(Uri uri) async {
        if (uri.path.endsWith('/manifest.json')) {
          return jsonEncode(<String, Object?>{
            'manifest_version': 3,
            'id': 'site.alpha',
            'name': 'Alpha Reader',
            'version': remoteVersion,
            'description': 'Alpha site adapter',
            'content_scripts': <Object?>[
              <String, Object?>{
                'matches': <String>['*://alpha.example.test/*'],
                'js': <String>['content.js'],
              },
            ],
          });
        }
        return 'console.log("$remoteVersion");';
      }

      final VenireBrowserExtensionManager manager =
          VenireBrowserExtensionManager(
            extensionsDir: extDir,
            storageDir: storageDir,
            httpFetcher: fakeFetcher,
          );
      addTearDown(manager.dispose);

      await tester.runAsync(() async {
        await manager.installFromManifestUrl(
          Uri.parse('https://plugins.example.test/alpha/manifest.json'),
        );
      });
      remoteVersion = '1.1.0';

      int changedCount = 0;
      await tester.pumpWidget(
        MaterialApp(
          // ignore: deprecated_member_use
          builder: (_, child) => MaterialUiCompatibilityBridge(child: child!),
          home: VenireBrowserExtensionsPage(
            manager: manager,
            onChanged: () => changedCount++,
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Alpha Reader'), findsOneWidget);
      expect(find.text('Enabled'), findsOneWidget);

      // Check updates -> displays Update badge and Update Now button.
      await tester.runAsync(() async {
        await manager.checkAllUpdates();
      });
      await tester.pumpAndSettle();
      expect(find.text('Update'), findsOneWidget);
      expect(find.text('Update Now'), findsOneWidget);

      Future<void> settleAsync(bool Function() done) async {
        for (int i = 0; i < 40 && !done(); i++) {
          await tester.runAsync(
            () => Future<void>.delayed(const Duration(milliseconds: 15)),
          );
          await tester.pump();
        }
        await tester.pumpAndSettle();
      }

      // Apply update.
      await tester.tap(find.text('Update Now'));
      await settleAsync(
        () => !manager.busy && manager.installed.single.version == '1.1.0',
      );
      expect(manager.installed.single.version, '1.1.0');
      expect(changedCount, greaterThanOrEqualTo(1));

      // Toggle switch disables extension.
      await tester.tap(find.byType(Switch));
      await settleAsync(() => !manager.installed.single.enabled);
      expect(manager.installed.single.enabled, isFalse);
      expect(find.text('Disabled'), findsOneWidget);

      // Search filters out non-matching item.
      await tester.enterText(find.byType(EditableText).first, 'nonexistent');
      await tester.pumpAndSettle();
      expect(find.text('No matching extensions'), findsOneWidget);

      await tester.enterText(find.byType(EditableText).first, '');
      await tester.pumpAndSettle();

      // Uninstall via confirmation dialog.
      await tester.tap(find.text('Uninstall'));
      await tester.pumpAndSettle();
      expect(find.text('Uninstall Extension'), findsOneWidget);
      await tester.tap(find.widgetWithText(FilledButton, 'Uninstall'));
      await settleAsync(() => manager.installed.isEmpty);
      expect(manager.installed, isEmpty);
      expect(find.text('No browser extensions installed'), findsOneWidget);
    });

    testWidgets('VenireBrowser toolbar puzzle button opens manager and hot-reloads host', (
      WidgetTester tester,
    ) async {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = const Size(800, 720);
      addTearDown(tester.view.resetDevicePixelRatio);
      addTearDown(tester.view.resetPhysicalSize);

      // Pre-install one extension in Freya test directory.
      final VenireBrowserExtensionManager seed = VenireBrowserExtensionManager(
        extensionsDir: extDir,
        storageDir: storageDir,
      );
      await tester.runAsync(() async {
        await seed.installManual(
          id: 'site.live',
          name: 'Live Toggle',
          matches: const <String>['*://live.example.test/*'],
          js: 'window.__live = true;',
        );
      });
      seed.dispose();

      await tester.pumpWidget(
        MaterialApp(
          // ignore: deprecated_member_use
          builder: (_, child) => MaterialUiCompatibilityBridge(child: child!),
          home: VenireBrowser(
            initialUrl: Uri.parse('https://live.example.test/'),
            onSendToReader: (collection) => collection.release(),
            freyaExtensionsDir: extDir,
            extensionStorage: VenireBrowserExtensionStorage(
              backend: FreyaVenireExtensionStorageBackend(
                storageDir: storageDir,
              ),
            ),
            webViewBuilder: (_, OtobanBrowserTab tab, _) =>
                Text(tab.url.toString()),
          ),
        ),
      );
      await tester.pumpAndSettle();

      final Finder btn = find.byKey(
        const Key('venire_browser_extensions_button'),
      );
      expect(btn, findsOneWidget);

      await tester.tap(btn);
      await tester.pumpAndSettle();

      expect(find.byType(VenireBrowserExtensionsPage), findsOneWidget);
      expect(find.text('Live Toggle'), findsOneWidget);

      // Toggle off; Freya manifest on disk and host should reflect enabled == false.
      await tester.tap(find.byType(Switch));
      for (int i = 0; i < 40; i++) {
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 15)),
        );
        await tester.pump();
        final List<VenireBrowserExtension> current =
            loadFreyaBrowserExtensionsSync(extensionsDir: extDir);
        if (current.isNotEmpty && !current.single.enabled) break;
      }
      await tester.pumpAndSettle();

      final List<VenireBrowserExtension> reloaded =
          loadFreyaBrowserExtensionsSync(extensionsDir: extDir);
      expect(reloaded.single.enabled, isFalse);
    });
  });
}
