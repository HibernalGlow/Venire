import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_ui_parity/venire_ui_parity.dart';

void main() {
  testWidgets('auditSquishedText detects squished narrow-column text in Row', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(
              children: [
                const Expanded(
                  child: Text(
                    '编辑模式：点击小组件或「外观」可自定义无边框、透明与异形容器（常态右键也可直达）',
                  ),
                ),
                FilledButton(onPressed: () {}, child: const Text('随机换形')),
                TextButton(onPressed: () {}, child: const Text('重置默认')),
                FilledButton(onPressed: () {}, child: const Text('完成')),
              ],
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final violations = auditSquishedText(tester);
    expect(violations, isNotEmpty);
    expect(
      violations.any(
        (v) =>
            v.reason == 'SQUISHED_NARROW_COLUMN' ||
            v.reason == 'ROW_VERTICAL_INFLATION',
      ),
      isTrue,
    );
  });

  testWidgets('auditSquishedText passes when Column + Wrap is used on narrow', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              mainAxisSize: MainAxisSize.min,
              children: [
                const Text(
                  '编辑模式：点击小组件或「外观」可自定义无边框、透明与异形容器（常态右键也可直达）',
                ),
                const SizedBox(height: 8),
                Wrap(
                  alignment: WrapAlignment.end,
                  spacing: 6,
                  children: [
                    FilledButton(onPressed: () {}, child: const Text('随机换形')),
                    TextButton(onPressed: () {}, child: const Text('重置默认')),
                    FilledButton(onPressed: () {}, child: const Text('完成')),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expectNoSquishedText(tester, contextLabel: '390x844');
  });

  testWidgets(
    'auditToolbarLayout detects unnecessary row split, cross-row drift, and duplicate overflow menus',
    (tester) async {
      tester.view.physicalSize = const Size(620, 400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      // 复现 Pawchive 截图中的三种问题：
      // 1) 外层 Row 居中包裹双行 Column（标题与尾部按钮垂直悬空错位）
      // 2) 双行 Column 内两行按钮总宽远小于容器宽度却强行拆两行（浪费空间）
      // 3) 两个「更多操作」按钮并排相邻（重复溢出菜单）
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: Padding(
              padding: const EdgeInsets.all(12),
              child: SizedBox(
                width: 580,
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: [
                    const Text('Pawchive'),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              for (var i = 0; i < 4; i++)
                                Container(
                                  width: 38,
                                  height: 38,
                                  margin: const EdgeInsets.only(right: 2),
                                  color: Colors.grey,
                                ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Align(
                            alignment: Alignment.centerRight,
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Container(
                                  width: 38,
                                  height: 38,
                                  color: Colors.grey,
                                ),
                                const SizedBox(width: 2),
                                Tooltip(
                                  message: '更多操作',
                                  child: Container(
                                    width: 38,
                                    height: 38,
                                    color: Colors.grey,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 6),
                    Tooltip(
                      message: '更多操作',
                      child: Container(
                        width: 38,
                        height: 38,
                        color: Colors.grey,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      final violations = auditToolbarLayout(tester);
      final reasons = violations.map((v) => v.reason).toSet();
      expect(reasons, contains('UNNECESSARY_ROW_SPLIT'));
      expect(reasons, contains('CROSS_ROW_VERTICAL_DRIFT'));
      expect(reasons, contains('DUPLICATE_OVERFLOW_MENU'));
    },
  );

  testWidgets('expectNoToolbarLayoutIssues passes for merged single-row bar', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(620, 400);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Padding(
            padding: const EdgeInsets.all(12),
            child: Row(
              children: [
                const Text('Pawchive'),
                const SizedBox(width: 12),
                for (var i = 0; i < 4; i++)
                  Container(
                    width: 38,
                    height: 38,
                    margin: const EdgeInsets.only(right: 2),
                    color: Colors.grey,
                  ),
                const Spacer(),
                Container(width: 38, height: 38, color: Colors.grey),
                const SizedBox(width: 2),
                Tooltip(
                  message: '更多操作',
                  child: Container(width: 38, height: 38, color: Colors.grey),
                ),
              ],
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expectHealthyLayout(tester, contextLabel: '620x400 single-row');
  });
}
