import 'dart:io';

import 'package:flutter_rust_bridge/flutter_rust_bridge_for_generated.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_rossi/src/rossi_qjs_plugin_host.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';
import 'package:zephyr/src/rust/frb_generated.dart';

void main() {
  final lib = Platform.environment['VENIRE_TEST_WINDCORE'];
  test(
    'offline X fixture accepts only a session reference in extern',
    () async {
      await RustLib.init(externalLibrary: ExternalLibrary.open(lib!));
      const name = 'venire_x_contract_test';
      final VenireQjsPluginHost host = RossiQjsPluginHost();
      await host.ensureBundle(
        runtimeName: name,
        bundleName: 'offline',
        bundleJs: r'''
      module.exports = {
        page: (input) => {
          const {extern, cursor} = input;
          if (!extern.sessionRef) return {error:"X_AUTHENTICATION_REQUIRED"};
          if (Object.keys(extern).join() !== "sessionRef") throw Error("unexpected credentials");
          return {items:[{id:cursor ? "2" : "1"}], next_cursor:cursor ? null : "after"};
        }
      };
    ''',
      );
      addTearDown(() => host.dropRuntime(name));
      Future<Map<String, Object?>> page({String? ref, String? cursor}) =>
          host.callJson(
            runtimeName: name,
            sourceId: 'offline-x',
            fnPath: 'page',
            taskGroupKey: 'x-read',
            args: {'cursor': cursor},
            extern: {'sessionRef': ?ref},
          );
      expect((await page())['error'], 'X_AUTHENTICATION_REQUIRED');
      final first = await page(ref: 'opaque');
      expect(first['next_cursor'], 'after');
      final last = await page(
        ref: 'opaque',
        cursor: first['next_cursor'] as String,
      );
      expect(last['next_cursor'], isNull);
      await host.cancelTaskGroup(runtimeName: name, taskGroupKey: 'x-read');
    },
    skip: lib == null
        ? 'Set VENIRE_TEST_WINDCORE to exercise the real QuickJS host'
        : false,
  );
}
