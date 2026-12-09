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
}
