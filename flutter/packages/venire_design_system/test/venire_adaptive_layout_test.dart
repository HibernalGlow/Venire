import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  testWidgets(
    'VenireAdaptiveActionBanner switches between Row and Column+Wrap without squishing',
    (tester) async {
      for (final size in const [
        Size(390, 844),
        Size(600, 800),
        Size(1280, 800),
      ]) {
        tester.view.physicalSize = size;
        tester.view.devicePixelRatio = 1.0;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);

        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: Padding(
                padding: const EdgeInsets.all(14),
                child: VenireAdaptiveActionBanner(
                  leading: const Icon(Icons.dashboard_customize_rounded),
                  message:
                      '编辑模式：点击小组件或「外观」可自定义无边框、透明与异形容器（常态右键也可直达）',
                  actions: [
                    FilledButton.tonal(
                      onPressed: () {},
                      child: const Text('随机换形'),
                    ),
                    TextButton(onPressed: () {}, child: const Text('重置默认')),
                    FilledButton.tonal(
                      onPressed: () {},
                      child: const Text('完成'),
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();

        final textFinder = find.textContaining('编辑模式：点击小组件');
        final textBox = tester.renderObject<RenderParagraph>(textFinder);
        expect(
          textBox.size.width,
          greaterThan(220),
          reason: 'Viewport $size 下文本宽度不应被按钮挤压',
        );
        if (size.width < 680) {
          expect(find.byType(Wrap), findsOneWidget);
        }
      }
    },
  );

  testWidgets(
    'VenireAdaptiveLabeledControlRow stacks vertically on narrow widths',
    (tester) async {
      for (final size in const [
        Size(360, 800),
        Size(600, 800),
        Size(1280, 800),
      ]) {
        tester.view.physicalSize = size;
        tester.view.devicePixelRatio = 1.0;
        addTearDown(tester.view.resetPhysicalSize);
        addTearDown(tester.view.resetDevicePixelRatio);

        await tester.pumpWidget(
          MaterialApp(
            home: Scaffold(
              body: Padding(
                padding: const EdgeInsets.all(16),
                child: VenireAdaptiveLabeledControlRow(
                  label: const Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('工作区气泡摆位'),
                      Text('选择「嵌入顶栏」时将占用气泡虚位'),
                    ],
                  ),
                  control: ConnectedButtonGroup.singleSelect<int>(
                    selected: 0,
                    options: const [
                      ConnectedButtonOption(value: 0, label: Text('嵌入顶栏')),
                      ConnectedButtonOption(value: 1, label: Text('嵌入底栏')),
                      ConnectedButtonOption(value: 2, label: Text('悬浮上方')),
                    ],
                    onChanged: (_) {},
                  ),
                ),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();

        final labelBox = tester.renderObject<RenderParagraph>(
          find.text('选择「嵌入顶栏」时将占用气泡虚位'),
        );
        expect(
          labelBox.size.width,
          greaterThan(200),
          reason: 'Viewport $size 下说明文字不应被分段按钮组挤压',
        );
      }
    },
  );
}
