import 'dart:convert';
import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  final library = Platform.environment['PTILO_RUST_LIB'];
  final database = Platform.environment['PTILO_RUST_DB_PATH'];
  test(
    'Venire performance preference round-trips through generated FRB',
    () async {
      final transport = PtiloRustFrbTransport(libraryPath: library);
      addTearDown(transport.disconnect);
      const key = 'ptiloExtensions.venirePerformanceFps';
      for (final hz in [60, 120]) {
        final write = await transport.invoke('settings.set', {
          'key': key,
          'value': '$hz',
        });
        expect(write.ok, isTrue, reason: write.error?.message);
        expect(write.backend, 'rust-frb-2.12.0');
        final reopenedClient = PtiloCoreClient(transport: transport);
        final snapshot =
            jsonDecode(await reopenedClient.exportSettingsJson()) as Map;
        expect(
          snapshot['ptiloExtensions']['venirePerformanceFps'].toString(),
          '$hz',
        );
        expect(await reopenedClient.getSetting(key), '$hz');
      }
    },
    skip: library == null || database == null
        ? 'Set PTILO_RUST_LIB and an isolated PTILO_RUST_DB_PATH'
        : false,
  );
}
