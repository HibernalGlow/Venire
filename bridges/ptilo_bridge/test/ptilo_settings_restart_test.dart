import 'dart:convert';
import 'dart:io';
import 'dart:isolate';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  final library = PtiloDaemonLocator.locateRustLibrary();
  Future<Object?> launch(String path, List<String> args) async {
    final package = await Isolate.resolvePackageUri(
      Uri.parse('package:ptilo_bridge/ptilo_bridge.dart'),
    );
    final fixture = package!.resolve(
      '../test/fixtures/settings_restart_process.dart',
    );
    final result = await Process.run(
      Platform.resolvedExecutable,
      [fixture.toFilePath(), library!, ...args],
      environment: {'HOME': File(path).parent.path, 'PTILO_RUST_DB_PATH': path},
    );
    expect(result.exitCode, 0, reason: '${result.stdout}\n${result.stderr}');
    return jsonDecode(result.stdout as String);
  }

  Future<String> databasePath() async {
    final temp = await Directory.systemTemp.createTemp(
      'ptilo-settings-restart-',
    );
    addTearDown(() => temp.delete(recursive: true));
    return '${temp.path}/settings.sqlite';
  }

  test(
    'appearance survives separate FRB processes using the same SQLite file',
    timeout: const Timeout(Duration(minutes: 2)),
    skip: library == null ? 'Build the Ptilo Rust library first' : false,
    () async {
      final path = await databasePath();
      expect(await launch(path, ['read']), [null, null, null, null]);
      const midnight = ['midnight', 'dark', 'dark', 'true'];
      expect(await launch(path, ['write', ...midnight]), midnight);
      expect(await launch(path, ['read']), midnight);
      const system = ['system', 'auto', 'auto', 'false'];
      expect(await launch(path, ['write', ...system]), system);
      expect(await launch(path, ['read']), system);
      expect(await File(path).length(), greaterThan(0));
    },
  );

  test(
    'navigation export preserves typed layout arrays after an FRB process restart',
    timeout: const Timeout(Duration(minutes: 2)),
    skip: library == null ? 'Build the Ptilo Rust library first' : false,
    () async {
      final path = await databasePath();
      const layout = {
        'dockTabOrder': ['me', 'action_quick_hub', 'recommend'],
        'dockHiddenTabs': ['ranking', 'discover'],
        'desktopActionIds': <String>[],
        'mobileDockTabOrder': ['following', 'me'],
        'mobileDockHiddenTabs': ['discover'],
        'mobileActionIds': ['action_switch_sidebar_style'],
        'layeredIcons': true,
        'tabLayers': {
          'discover': {
            'back': 'clover4Leaf',
            'front': 'cookie6Sided',
            'overlap': true,
            'randomOnSelect': true,
          },
        },
        'siteDockLayouts': {
          'sample': {
            'tabLayers': {
              'discover': {
                'back': 'square',
                'front': 'circle',
                'overlap': false,
              },
            },
          },
        },
        'topBarCustomization': {
          'version': 1,
          'default': {'showSearchBox': false},
          'pages': {
            'discover': {
              'showSearchBox': true,
              'pageActions': [
                {'id': 'search', 'placement': 'hidden'},
                {'id': 'feed', 'placement': 'visible'},
              ],
            },
            'following': {'mergeHeaderRows': false},
          },
        },
        'mobileBubblePlacement': 'IN_TOP_BAR',
        'sidebarExpanded': false,
      };
      expect(
        await launch(path, ['write-navigation', jsonEncode(layout)]),
        containsPair('dockTabOrder', layout['dockTabOrder']),
      );
      final restarted = await launch(path, ['read-navigation']);
      for (final entry in layout.entries) {
        expect(restarted, containsPair(entry.key, entry.value));
      }
    },
  );
}
