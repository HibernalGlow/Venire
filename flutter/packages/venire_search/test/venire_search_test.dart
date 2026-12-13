// SPDX-License-Identifier: GPL-3.0-only
import 'package:flutter/material.dart' as m;
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:prism_ui/icons/icons.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_search/venire_search.dart';

void main() {
  testWidgets('explicit keyboard avoidance works with motion disabled', (
    tester,
  ) async {
    addTearDown(tester.view.resetViewInsets);
    const body = ValueKey('resizable');
    await tester.pumpWidget(
      m.MaterialApp(
        home: VenireMotionScope(
          tier: VenireMotionTier.off,
          child: VenireSearchHost(
            child: Scaffold(
              title: 'Search',
              searchState: AppBarSearchState(onSearch: (_) {}),
              resizeToAvoidBottomInset: true,
              body: const SizedBox.expand(key: body),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    final results = find.byKey(body);
    final initial = tester.getSize(results).height;
    for (final height in [80.0, 160.0, 0.0]) {
      tester.view.viewInsets = FakeViewPadding(
        bottom: height * tester.view.devicePixelRatio,
      );
      await tester.pump();
      expect(tester.getSize(results).height, initial - height);
      expect(MediaQuery.disableAnimationsOf(tester.element(results)), isTrue);
    }
  });

  testWidgets('keyboard animation preserves the search viewport and theme', (
    tester,
  ) async {
    addTearDown(tester.view.resetViewInsets);
    const results = ValueKey('results');
    await tester.pumpWidget(
      m.MaterialApp(
        home: VenireMotionScope(
          tier: VenireMotionTier.standard,
          child: VenireSearchHost(
            child: Scaffold(
              title: 'Search',
              searchState: AppBarSearchState(onSearch: (_) {}),
              body: const SizedBox.expand(key: results),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(
      find
          .byWidgetPredicate((w) => w is GlyphIcon && w.glyph == Glyphs.search)
          .first,
    );
    await tester.pumpAndSettle();
    expect(tester.testTextInput.isVisible, isTrue);

    final sizes = {tester.getSize(find.byKey(results))};
    final rebuilt = <Type>[];
    final previous = debugOnRebuildDirtyWidget;
    debugOnRebuildDirtyWidget = (element, builtOnce) {
      previous?.call(element, builtOnce);
      if (element.widget is VenireMotionScope ||
          element.widget is VenirePrismThemeBridge) {
        rebuilt.add(element.widget.runtimeType);
      }
    };
    try {
      for (final height in [60.0, 120.0, 240.0, 120.0, 60.0, 0.0]) {
        tester.view.viewInsets = FakeViewPadding(bottom: height);
        await tester.pump(const Duration(milliseconds: 16));
        sizes.add(tester.getSize(find.byKey(results)));
      }
    } finally {
      debugOnRebuildDirtyWidget = previous;
    }
    expect(rebuilt, isEmpty);
    expect(sizes, hasLength(1));
    expect(tester.testTextInput.isVisible, isTrue);
  });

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
