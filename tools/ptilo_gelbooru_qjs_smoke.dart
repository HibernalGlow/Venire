// Integration probe using the workspace package config and a built windcore.
import 'dart:io';

import 'package:flutter_rust_bridge/flutter_rust_bridge_for_generated.dart';
import 'package:module_rossi/src/rossi_qjs_plugin_host.dart';
import 'package:ptilo_flutter/workspace/ptilo_qjs_site_plugins.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';
import 'package:zephyr/src/rust/frb_generated.dart';

Future<void> main(List<String> args) async {
  if (args.isEmpty) throw ArgumentError('Expected path to windcore');
  await RustLib.init(externalLibrary: ExternalLibrary.open(args.first));
  final host = RossiQjsPluginHost();
  final hosts = VenireQjsPluginHostRegistry()..registerHost(host);
  final registry = VenireQjsSitePluginRegistry(hostRegistry: hosts);
  registerPtiloBuiltInQjsSitePlugins(registry);
  final site = registry.bySourceId('gelbooru')!;
  Future<Map<String, Object?>> call(
    String method, [
    Map<String, Object?> input = const {},
  ]) async {
    final result = await registry.invokeSite(
      sourceId: 'gelbooru',
      fnPath: method,
      args: {
        'baseUrl': args.length > 1 ? args[1] : 'https://gelbooru.com',
        ...input,
      },
      taskGroupKey: 'gelbooru_smoke',
    );
    if (result == null) throw StateError('Host unavailable');
    final items = result['items'];
    stdout.writeln(
      '$method OK ${items is List ? items.length : result.keys.length}',
    );
    return result;
  }

  try {
    final info = await call('getInfo');
    if (info['version'] != site.version) throw StateError('Version mismatch');
    await call('getNavigation');
    final page = await call('search', {
      'query': 'landscape',
      'sort': 'date_desc',
      'ratings': ['safe'],
      'page': 2,
    });
    if ((page['items'] as List).isEmpty || page['hasNext'] != true) {
      throw StateError('Unexpected search page');
    }
    final sorted = await call('search', {
      'query': 'si_(arknights)',
      'sort': 'score_desc',
      'ratings': ['general'],
      'page': 1,
    });
    const target = '14817026';
    final hits = (sorted['items'] as List).whereType<Map>();
    if (hits.isEmpty || hits.any((item) => item['rating'] != 'general')) {
      throw StateError('Unexpected general search results');
    }
    final post = await call('getDetail', {'postId': target});
    if (post['id'] != target ||
        post['nativeId'] != target ||
        (post['originalUrl'] as String).isEmpty ||
        (post['width'] as num) <= 0 ||
        (post['height'] as num) <= 0) {
      throw StateError('Invalid Gelbooru detail');
    }
    stdout.writeln(
      '#$target onPage=${hits.any((item) => item['nativeId'] == target)} '
      'artist=${post['authorName']} ${post['width']}x${post['height']} '
      'previewIsOriginal=${post['previewUrl'] == post['originalUrl']}',
    );
    final tags = await call('autocomplete', {'query': 'landsc'});
    if ((tags['items'] as List).isEmpty) throw StateError('No suggestions');
    const input = {'postId': '948517'};
    final detail = await call('getDetail', input);
    if (detail['nativeId'] != input['postId']) throw StateError('ID mismatch');
    final groups = detail['tagGroups'] as Map;
    if (detail['authorName'] != 'mugon' ||
        detail['authorNativeId'] != 'mugon' ||
        detail['uploaderName'] != 'danbooru' ||
        !(groups['artist'] as List).contains('mugon') ||
        !(groups['meta'] as List).contains('highres') ||
        !(detail['originalUrl'] as String).contains('/images/') ||
        (detail['originUrl'] as String).isEmpty) {
      throw StateError('Artist, source or original mismatch');
    }
    await call('getComments', input);
    final video = await call('getDetail', {'postId': '15412531'});
    if (video['primaryFileType'] != 'video' ||
        !(video['previewUrl'] as String).endsWith('.jpg') ||
        video['previewUrl'] == video['originalUrl']) {
      throw StateError('Video poster mismatch');
    }
    await call('buildWebLinks', input);
  } finally {
    await host.dropRuntime(site.runtimeName);
    hosts.unregisterHost(host);
    RustLib.dispose();
  }
}
