// SPDX-License-Identifier: GPL-3.0-only
import 'package:flutter/material.dart' as m;
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:prism_ui/icons/icons.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_search/venire_search.dart';

void main() {
  testWidgets('搜索默认为按钮，点击后展开输入框并回传查询', (tester) async {
    final queries = <String>[];
    await tester.pumpWidget(
      m.MaterialApp(
        theme: VenireTheme.build(brightness: Brightness.light),
        home: VenireSearchHost(
          child: Scaffold(
            title: '测试页',
            searchState: AppBarSearchState(onSearch: queries.add),
            body: const SizedBox.expand(),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.byType(EditableText), findsNothing);

    final button = find.byWidgetPredicate(
      (w) => w is GlyphIcon && w.glyph == Glyphs.search,
    );
    expect(button, findsWidgets);
    await tester.tap(button.first);
    await tester.pumpAndSettle();
    expect(find.byType(EditableText), findsOneWidget);

    await tester.enterText(find.byType(EditableText), '白面鸮');
    await tester.pump();
    expect(queries.last, '白面鸮');
  });
}
