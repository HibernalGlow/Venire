import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ptilo_search_demo/main.dart';

void main() {
  testWidgets('搜索栏单行渲染并可切换站点', (tester) async {
    tester.view.physicalSize = const Size(1200, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(const DemoApp());
    expect(find.text('Pixiv · 智能'), findsOneWidget);
    expect(find.text('画师'), findsOneWidget);

    await tester.tap(find.text('Pixiv · 智能'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Danbooru'));
    await tester.pumpAndSettle();

    // Danbooru 只支持作品模式与标签/ID 输入
    expect(find.text('Danbooru · 标签'), findsOneWidget);
    expect(find.text('画师'), findsNothing);
    expect(find.textContaining('最多同时 2 个标签'), findsOneWidget);
  });
}
