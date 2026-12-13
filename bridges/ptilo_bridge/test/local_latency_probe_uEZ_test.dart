import 'dart:io';
import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:test/test.dart';
void main() {
  test('cold image latency', () async {
    final transport = PtiloRustFrbTransport(libraryPath: Platform.environment['PTILO_RUST_LIB']!);
    addTearDown(transport.disconnect);
    final client = PtiloCoreClient(transport: transport);
    final dir = await Directory.systemTemp.createTemp('ptilo-img-');
    addTearDown(() => dir.delete(recursive: true));
    await client.setSetting('network.directConnect','true');
    await client.setSetting('network.bypassSystemProxy','true');
    final urls = [
    'https://i.pximg.net/img-original/img/2026/04/19/23/29/36/143759915_p0.png',
    'https://i.pximg.net/c/600x1200_90/img-master/img/2026/04/12/23/41/22/143483204_p0_master1200.jpg',
    'https://i.pximg.net/c/600x1200_90/img-master/img/2026/06/29/03/28/58/144088858_p0_master1200.jpg',
    'https://i.pximg.net/img-original/img/2026/01/08/18/50/04/139679047_p1.png',
    'https://i.pximg.net/img-original/img/2022/01/31/21/00/04/95908217_p1.png',
    'https://i.pximg.net/c/600x1200_90/img-master/img/2026/09/30/22/55/39/150299041_p0_master1200.jpg',
    'https://i.pximg.net/img-original/img/2026/10/04/23/22/47/150463482_p1.png'];
    for (int run=0;run<2;run++) {
      final time=Stopwatch()..start();
      final successes=await Future.wait(urls.asMap().entries.map((entry) async {
        final result = await transport.invoke('media.fetch_image', {'url':entry.value,'cacheDir':dir.path});
        final data = result.result as Map?;
        final bytes = data?['path']!=null ? await File(data!['path']).length() : 0;
        print('run=$run #${entry.key+1} ${time.elapsedMilliseconds}ms ${result.backend} ${result.error?.message ?? ""} bytes=$bytes cache=${data?['cached']} via=${data?['transport']}');
        return result.ok && bytes>0;
      }));
      expect(successes.every((s)=>s),true);
    }
  }, timeout: Timeout(Duration(minutes:3)));
}
