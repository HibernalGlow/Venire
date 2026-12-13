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
  final site = registry.bySourceId('danbooru')!;
  Future<Map<String, Object?>> call(
    String method, [
    Map<String, Object?> input = const {},
  ]) async {
    final result = await registry.invokeSite(
      sourceId: 'danbooru',
      fnPath: method,
      args: {
        'baseUrl': args.length > 1 ? args[1] : 'https://danbooru.donmai.us',
        ...input,
      },
      taskGroupKey: 'danbooru_smoke',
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
    final limit = await call('search', {
      'query': 'landscape sky',
      'sort': 'score_desc',
    });
    if (limit['errorCode'] != 'tag_limit')
      throw StateError('Expected tag limit');
    final page = await call('search', {
      'query': 'landscape',
      'sort': 'score_desc',
      'ratings': ['safe'],
    });
    final rows = (page['items'] as List).cast<Map>();
    if (rows.isEmpty) throw StateError('No results');
    for (var i = 1; i < rows.length; i++) {
      if (rows[i]['score'] > rows[i - 1]['score'])
        throw StateError('Unexpected order');
    }
    final id = rows.first['nativeId'];
    final detail = await call('getDetail', {'postId': id});
    final uploader = (detail['uploaderName'] as String?)?.trim() ?? '';
    if (uploader.isEmpty) throw StateError('Missing uploader');
    final uploads = await call('search', {
      'query': 'user:$uploader',
      'ratings': ['general'],
    });
    final first = (uploads['items'] as List).first as Map;
    final sample = await call('getDetail', {'postId': first['nativeId']});
    if (sample['uploaderName'] != uploader) {
      throw StateError('Uploader search mismatch');
    }
    stdout.writeln(
      'artist=${detail["authorName"]?.toString().isNotEmpty} uploader=${detail["uploaderName"]?.toString().isNotEmpty}',
    );
    if (detail['nativeId'] != id ||
        detail['tagGroups'] is! Map ||
        (detail['originalUrl'] as String).isEmpty)
      throw StateError('Incomplete detail');
    await call('autocomplete', {'query': 'landsc'});
    await call('popular', {'range': 'day'});
    await call('buildWebLinks', {'postId': id});
  } finally {
    await host.dropRuntime(site.runtimeName);
    hosts.unregisterHost(host);
    RustLib.dispose();
  }
}
