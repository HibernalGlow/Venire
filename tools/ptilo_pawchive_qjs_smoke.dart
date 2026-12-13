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
  final site = registry.bySourceId('pawarchive')!;
  Future<Map<String, Object?>> call(
    String method, [
    Map<String, Object?> input = const {},
  ]) async {
    final result = await registry.invokeSite(
      sourceId: 'pawarchive',
      fnPath: method,
      args: {
        'baseUrl': args.length > 1 ? args[1] : 'https://pawchive.pw',
        ...input,
      },
      taskGroupKey: 'pawchive_smoke',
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
    final search = await call('search', {'page': 1});
    final first = (search['items'] as List).first as Map;
    final id = first['nativeId'] as String;
    final input = {'postId': id};
    for (final fn in [
      'popular',
      'getDetail',
      'getComments',
      'getRelated',
      'creatorPosts',
      'creatorTags',
      'creatorLinks',
      'creatorAnnouncements',
      'creatorProfile',
      'creatorFancards',
      'getRevisions',
      'buildWebLinks',
    ]) {
      try {
        final data = await call(
          fn,
          fn == 'popular' ? {'range': 'week'} : input,
        );
        if (fn == 'popular' && (data['items'] as List).isEmpty)
          throw StateError('Empty popular');
        if (fn == 'getDetail' && data['nativeId'] != id)
          throw StateError('Post mismatch');
      } catch (e) {
        stderr.writeln('$fn failed: $e');
        exitCode = 1;
      }
    }
  } finally {
    await host.dropRuntime(site.runtimeName);
    hosts.unregisterHost(host);
    RustLib.dispose();
  }
}
