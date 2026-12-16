import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';

void main() {
  final library = Platform.environment['PTILO_RUST_LIB'];
  final database = Platform.environment['PTILO_RUST_DB_PATH'];
  test(
    'desktop image fast path follows stored proxy switches over FRB',
    () async {
      final transport = PtiloRustFrbTransport(libraryPath: library);
      addTearDown(transport.disconnect);
      final client = PtiloCoreClient(transport: transport);
      final dir = await Directory.systemTemp.createTemp('ptilo-direct-');
      addTearDown(() => dir.delete(recursive: true));
      Future<int> listen(String reply) async {
        final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
        addTearDown(() => server.close(force: true));
        server.listen((request) {
          request.response.write(reply);
          request.response.close();
        });
        return server.port;
      }

      final port = await listen('origin');
      final proxy = await listen('proxy');
      await client.setSetting('network.desktopProxyType', 'HTTP');
      await client.setSetting('network.desktopProxyHost', '127.0.0.1');
      await client.setSetting('network.desktopProxyPort', proxy.toString());
      await client.setSetting('network.directConnect', 'true');
      var index = 0;
      for (final bypass in [false, true, false]) {
        await client.setSetting('network.bypassSystemProxy', bypass.toString());
        final result = await transport.invoke('media.fetch_image', {
          'url': 'http://127.0.0.1:$port/${index++}.jpg',
          'cacheDir': dir.path,
        });
        expect(result.ok, isTrue, reason: result.error?.message);
        expect(result.backend, 'rust-frb-2.13.0:direct');
        final data = result.result as Map;
        expect(data['cached'], false);
        final file = File(data['path'] as String);
        expect(await file.readAsString(), bypass ? 'origin' : 'proxy');
      }
    },
    skip: library == null || database == null
        ? 'Set PTILO_RUST_LIB and a disposable PTILO_RUST_DB_PATH'
        : false,
  );
}
