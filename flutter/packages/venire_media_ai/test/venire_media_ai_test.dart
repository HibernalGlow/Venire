import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:path/path.dart' as p;
import 'package:venire_media_ai/venire_media_ai.dart';

void main() {
  test('catalog byId', () {
    expect(ShaftModelCatalog.byId('realcugan_pro'), ShaftModelCatalog.realCuganPro);
    expect(ShaftModelCatalog.byId('nope'), isNull);
    expect(ShaftModelCatalog.all.map((m) => m.id).toSet().length,
        ShaftModelCatalog.all.length);
  });

  test('unavailable runtime has no executables', () {
    for (final t in ShaftTool.values) {
      expect(ShaftRuntime.unavailable.executableFor(t), isNull);
    }
  });

  test('executableFor builds lib<name>_ncnn.so path', () {
    const rt = ShaftRuntime(
        nativeLibraryDir: '/lib', tools: {ShaftTool.realsr: true});
    expect(rt.executableFor(ShaftTool.realsr), p.join('/lib', 'librealsr_ncnn.so'));
    expect(rt.executableFor(ShaftTool.rife), isNull);
  });

  test('model path and install check', () {
    final dir = Directory.systemTemp.createTempSync('media_ai_');
    addTearDown(() => dir.deleteSync(recursive: true));
    final runner = ShaftRunner(runtime: ShaftRuntime.unavailable, modelsDir: dir.path);
    const m = ShaftModelCatalog.realEsrganAnime;
    expect(runner.modelPath(m), p.join(dir.path, 'ncnn', m.assetDir));
    expect(runner.isModelInstalled(m), isFalse);
    Directory(runner.modelPath(m)).createSync(recursive: true);
    for (final f in m.files) {
      File(p.join(runner.modelPath(m), f)).writeAsStringSync('x');
    }
    expect(runner.isModelInstalled(m), isTrue);
  });

  test('run throws when CLI unavailable', () {
    final runner = ShaftRunner(runtime: ShaftRuntime.unavailable, modelsDir: '/tmp');
    expect(
      () => runner.run(model: ShaftModelCatalog.rifeV46, args: const []),
      throwsA(isA<ShaftUnavailableException>()),
    );
  });
}
