import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/ui.dart';

void main() {
  Widget wrapApp(Widget child) {
    return MaterialApp(
      localizationsDelegates: const [
        VenirePrismUiLocalizationsDelegate(),
      ],
      theme: VenireTheme.build(
        preset: VenirePalettePreset.values.first,
        brightness: Brightness.light,
      ),
      home: VenireExpressiveThemeBridge(
        child: Scaffold(body: child),
      ),
    );
  }

  testWidgets('VenireSurfaceCard, VenireSectionHeader, and VenireCollapsibleCard toggle', (
    tester,
  ) async {
    var tapped = false;
    var expandedState = false;
    await tester.pumpWidget(
      wrapApp(
        ListView(
          padding: const EdgeInsets.all(16),
          children: [
            const VenireSectionHeader(
              title: '分组标题',
              subtitle: '高密度副标题',
              badge: VenireBadge(label: 'NEW', compact: true),
            ),
            VenireSurfaceCard(
              variant: VenireSurfaceVariant.elevated,
              onTap: () => tapped = true,
              child: const Text('可点击卡片'),
            ),
            const SizedBox(height: 12),
            VenireCollapsibleCard(
              title: '高级选项',
              subtitle: '点击展开详情',
              onExpansionChanged: (v) => expandedState = v,
              child: const Text('隐藏配置内容'),
            ),
          ],
        ),
      ),
    );

    expect(find.text('分组标题'), findsOneWidget);
    expect(find.text('NEW'), findsOneWidget);

    await tester.tap(find.text('可点击卡片'));
    await tester.pumpAndSettle();
    expect(tapped, isTrue);

    await tester.tap(find.text('高级选项'));
    await tester.pumpAndSettle();
    expect(expandedState, isTrue);
    expect(find.text('隐藏配置内容'), findsOneWidget);
  });

  testWidgets('VenireSegmentedTabs switches active tab', (tester) async {
    var selected = 'all';
    await tester.pumpWidget(
      wrapApp(
        StatefulBuilder(
          builder: (context, setState) => Center(
            child: VenireSegmentedTabs<String>(
              selected: selected,
              onSelected: (v) => setState(() => selected = v),
              items: const [
                VenireSegmentItem(value: 'all', label: '全部'),
                VenireSegmentItem(value: 'manga', label: '漫画', badgeText: '12'),
              ],
            ),
          ),
        ),
      ),
    );

    expect(selected, 'all');
    await tester.tap(find.text('漫画'));
    await tester.pumpAndSettle();
    expect(selected, 'manga');
  });

  testWidgets('VenireStatusBanner, VenireEmptyState, VenireErrorState, and VenireSkeletonBox render cleanly', (
    tester,
  ) async {
    var dismissed = false;
    var retried = false;
    await tester.pumpWidget(
      wrapApp(
        MediaQuery(
          data: const MediaQueryData(disableAnimations: true),
          child: SingleChildScrollView(
            child: Column(
              children: [
                VenireStatusBanner(
                  title: '直连已启用',
                  subtitle: '当前处于增强模式',
                  tone: VenireTone.success,
                  onDismiss: () => dismissed = true,
                ),
                const VenireEmptyState(
                  icon: Icons.inbox_rounded,
                  title: '暂无内容',
                  subtitle: '试着换个关键词',
                  compact: true,
                ),
                VenireErrorState(
                  title: '加载失败',
                  message: '网络超时',
                  retryLabel: '重试',
                  onRetry: () => retried = true,
                ),
                const VenireSkeletonBox(width: 120, height: 18),
              ],
            ),
          ),
        ),
      ),
    );

    expect(find.text('直连已启用'), findsOneWidget);
    expect(find.text('暂无内容'), findsOneWidget);
    expect(find.text('加载失败'), findsOneWidget);

    await tester.tap(find.byIcon(Icons.close_rounded));
    expect(dismissed, isTrue);

    await tester.tap(find.text('重试'));
    expect(retried, isTrue);
  });

  testWidgets('VenireToast.show displays and dismisses cleanly', (tester) async {
    await tester.pumpWidget(
      wrapApp(
        Builder(
          builder: (context) => Center(
            child: ElevatedButton(
              onPressed: () => VenireToast.show(
                context,
                '已复制到剪贴板',
                tone: VenireTone.primary,
                duration: const Duration(milliseconds: 500),
              ),
              child: const Text('触发提示'),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.text('触发提示'));
    await tester.pump();
    expect(find.byKey(const ValueKey('venire_toast_surface')), findsOneWidget);
    expect(find.text('已复制到剪贴板'), findsOneWidget);

    await tester.pump(const Duration(milliseconds: 600));
    expect(find.byKey(const ValueKey('venire_toast_surface')), findsNothing);
  });

  testWidgets('showVenireDialog renders M3E dialog shell with actions', (
    tester,
  ) async {
    String? result;
    await tester.pumpWidget(
      wrapApp(
        Builder(
          builder: (context) => Center(
            child: ElevatedButton(
              onPressed: () async {
                result = await showVenireDialog<String>(
                  context: context,
                  title: '确认操作',
                  subtitle: '统一 M3E 对话框',
                  icon: Icons.tune_rounded,
                  builder: (_) => const Text('对话框正文'),
                  actionsBuilder: (ctx) => [
                    FilledButton(
                      onPressed: () => Navigator.of(ctx).pop('ok'),
                      child: const Text('确定'),
                    ),
                  ],
                );
              },
              child: const Text('打开弹窗'),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.text('打开弹窗'));
    await tester.pumpAndSettle();
    expect(find.text('确认操作'), findsOneWidget);
    expect(find.text('对话框正文'), findsOneWidget);

    await tester.tap(find.text('确定'));
    await tester.pumpAndSettle();
    expect(result, 'ok');
  });
}
