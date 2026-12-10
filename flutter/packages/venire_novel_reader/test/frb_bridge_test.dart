import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:venire_novel_reader/venire_novel_reader.dart';

/// 等宽假测量器：每行 floor(width / font) 码元。
NovelMeasurer mono(double font, Map<int, int> lens) => (req) {
  final len = lens[req['block_index']] ?? 1;
  final cpl = ((req['width'] as num) / font).floor().clamp(1, 1 << 20);
  final breaks = [for (var d = 0; d < (len < 1 ? 1 : len); d += cpl) d];
  return {
    'lineBreaks': breaks,
    'lineHeights': [for (final _ in breaks) font * 1.5],
    'height': font * 1.5 * breaks.length,
  };
};

void main() {
  setUp(() => SharedPreferences.setMockInitialValues({}));
  setUpAll(() async {
    expect(await ensureVenireNovelRustInitialized(), isTrue);
  });

  test('调用命中 FRB 生成绑定，分页覆盖全文且改字号锚点零误差', () async {
    expect(isVenireNovelRustAvailable, isTrue);
    final source = '[chapter:第一章]\n${'春江潮水连海平。' * 40}\n[newpage]\n续篇正文';
    final c = await NovelReaderController.open(source);
    addTearDown(c.dispose);

    final info = await c.info();
    expect(info['length'], source.length);

    final anchor = await c.anchorAt(57);
    for (final font in [14.0, 20.0, 32.0]) {
      final pages = await c.paginate(
        width: 360,
        height: 640,
        styleKey: font.toInt(),
        measure: mono(font, const {}),
      );
      expect(pages.first['start'], 0);
      expect(pages.last['end'], source.length);
      for (var i = 1; i < pages.length; i++) {
        expect(pages[i]['start'], pages[i - 1]['end']);
      }
      expect(await c.resolveAnchor(anchor), 57);
    }

    final hits = await c.search('潮水');
    expect((hits['hits'] as List).length, 40);
  });

  test('dispose 后 handle 失效', () async {
    final c = await NovelReaderController.open('正文');
    c.dispose();
    expect(c.isDisposed, isTrue);
    expect(() => c.info(), throwsStateError);
  });
}
