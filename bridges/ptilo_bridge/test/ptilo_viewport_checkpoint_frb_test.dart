import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  final library = Platform.environment['PTILO_RUST_LIB'];
  final database = Platform.environment['PTILO_RUST_DB_PATH'];
  test(
    'viewport checkpoints round-trip through generated FRB in isolation',
    () async {
      final transport = PtiloRustFrbTransport(libraryPath: library);
      addTearDown(transport.disconnect);
      final client = PtiloCoreClient(transport: transport);
      const key = 'flutter.viewport.v1:root:ptilo:424242:discover.shelf';
      const otherAccount =
          'flutter.viewport.v1:root:ptilo:424243:discover.shelf';
      const otherWorkspace =
          'flutter.viewport.v1:root:example:424242:discover.shelf';
      final response = await transport.invoke('workspace.session.save', {
        'workspaceId': key,
        'snapshot': {'pixels': 358.5},
      });
      expect(response.ok, isTrue, reason: response.error?.message);
      expect(response.backend, 'rust-frb-2.12.0');
      await transport.disconnect();
      expect(await client.getWorkspaceSession(key), {'pixels': 358.5});
      expect(
        await client.getWorkspaceSession(otherAccount),
        isNot(contains('pixels')),
      );
      expect(
        await client.getWorkspaceSession(otherWorkspace),
        isNot(contains('pixels')),
      );
      await client.saveWorkspaceSession(
        workspaceId: key,
        snapshot: {'pixels': 0},
      );
      expect(await client.getWorkspaceSession(key), {'pixels': 0});
    },
    skip: library == null || database == null
        ? 'Set PTILO_RUST_LIB and a disposable PTILO_RUST_DB_PATH'
        : false,
  );
}
