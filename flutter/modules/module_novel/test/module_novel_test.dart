import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_novel/module_novel.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_novel_reader/venire_novel_reader.dart';

void main() {
  test('NovelModule 声明 novelReader 能力', () {
    final m = NovelModule();
    expect(m.descriptor.capabilities, contains(ModuleCapability.novelReader));
  });

  testWidgets('buildNovelReader 返回包内 NovelReaderView（不经 Fushi）', (
    tester,
  ) async {
    final m = NovelModule();
    late Widget? built;
    await tester.pumpWidget(
      MaterialApp(
        home: Builder(
          builder: (context) {
            built = m.buildNovelReader(
              context,
              const OpenNovelRequest(
                sourceId: 'test',
                uri: 'test://1',
                title: 't',
                contentText: '第一段。\n第二段。',
              ),
            );
            return const SizedBox();
          },
        ),
      ),
    );
    expect(built, isA<NovelReaderView>());
    expect((built! as NovelReaderView).preferences, same(m.preferencesForTest));
  });

  test('排版偏好变化通知监听者，行高夹 1.2～3.0', () {
    final p = NovelReaderTypographyPreferences();
    var n = 0;
    p.addListener(() => n++);
    p.setFontSize(22);
    p.setLineHeight(9);
    expect(n, 2);
    expect(p.lineHeight, NovelReaderTypographyPreferences.maxLineHeight);
    expect(p.typography.styleKey, isNot(NovelTypography(fontSize: 18, lineHeight: 1.2).styleKey));
  });
}
