import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  final library = Platform.environment['PTILO_RUST_LIB'];
  final database = Platform.environment['PTILO_RUST_DB_PATH'];
  test(
    'configured .delta path selects incremental validation in generated FRB',
    () async {
      final transport = PtiloRustFrbTransport(libraryPath: library);
      addTearDown(transport.disconnect);
      final client = PtiloCoreClient(transport: transport);
      // Use an isolated, non-routable target. The Rust delta path must reject
      // HTTP before opening a connection, unlike the legacy provider path.
      final saved = await client.saveSyncConfig({
        'provider': 'WEBDAV',
        'webDavUrl': 'http://127.0.0.1:1',
        'webDavRemotePath': '/Ptilo/ptilo-sync.json.delta',
      });
      expect(saved['webDavRemotePath'], '/Ptilo/ptilo-sync.json.delta');
      final connection = await transport.invoke('sync.test');
      expect(connection.backend, 'rust-frb-2.12.0');
      expect(connection.ok, isFalse);
      expect(connection.error?.message, contains('requires an HTTPS URL'));
      final result = await transport.invoke('sync.now');
      expect(result.backend, 'rust-frb-2.12.0');
      expect(result.ok, isFalse);
      expect(result.error?.message, contains('requires an HTTPS URL'));
    },
    skip: library == null || database == null
        ? 'Set PTILO_RUST_LIB and a disposable PTILO_RUST_DB_PATH'
        : false,
  );
}
