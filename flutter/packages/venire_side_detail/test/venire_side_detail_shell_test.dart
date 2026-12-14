import 'package:flutter/gestures.dart'
    show PointerDeviceKind, kMiddleMouseButton, kSecondaryMouseButton;
// ignore: deprecated_member_use
import 'package:flutter/material.dart' as flutter_material;
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:venire_side_detail/venire_side_detail.dart';

Widget _wrap(Widget child, {ThemeData? theme}) => MaterialApp(
  theme: theme ?? ThemeData(),
  // 共享菜单组件按 Flutter 原生 MaterialLocalizations 取文案。
  localizationsDelegates: const [
    flutter_material.DefaultMaterialLocalizations.delegate,
    flutter_material.DefaultWidgetsLocalizations.delegate,
  ],
  home: Scaffold(body: child),
);

void main() {
  testWidgets('同页数切换 mediaKey 时按 initialPage 重置当前页', (tester) async {
    Widget buildFor(String mediaKey, int initialPage) => _wrap(
      Center(
        child: SizedBox(
          width: 400,
          height: 480,
          child: VenireDetailMediaView(
            key: const ValueKey('reused_pager'),
            mediaKey: mediaKey,
            initialPage: initialPage,
            config: const VenireSideDetailConfig(tabsMinWidth: 640),
            pageCount: 3,
            pageLabel: (i) => 'P${i + 1}',
            pageBuilder: (_, i, _) => ColoredBox(
              key: ValueKey('page_$i'),
              color: const Color(0xFF808080),
            ),
          ),
        ),
      ),
    );

    await tester.pumpWidget(buildFor('work_A', 0));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('venire_side_detail_thumb_2')));
    await tester.pumpAndSettle();
    expect(find.text('3/3'), findsOneWidget);

    await tester.pumpWidget(buildFor('work_B', 0));
    await tester.pumpAndSettle();
    expect(find.text('1/3'), findsOneWidget);
  });

  testWidgets('VenireSideDetailShell 单标签隐藏标签条、多标签内嵌显示并支持切换与关闭', (tester) async {
    String? selected;
    String? closed;

    await tester.pumpWidget(
      _wrap(
        VenireSideDetailShell(
          tabs: const [VenireSideDetailTab(id: 'a', label: '作品 A')],
          activeTabId: 'a',
          onSelectTab: (id) => selected = id,
          body: const Text('BODY'),
        ),
      ),
    );
    expect(
      find.byKey(const ValueKey('venire_side_detail_embedded_tab_strip')),
      findsNothing,
    );
    expect(find.text('BODY'), findsOneWidget);

    await tester.pumpWidget(
      _wrap(
        VenireSideDetailShell(
          tabs: const [
            VenireSideDetailTab(id: 'a', label: '作品 A', closable: true),
            VenireSideDetailTab(
              id: 'b',
              label: '作品 B',
              closable: true,
              leading: VenireSideDetailTabCover(
                fallbackIcon: Icons.image_rounded,
              ),
            ),
          ],
          activeTabId: 'a',
          onSelectTab: (id) => selected = id,
          onCloseTab: (id) => closed = id,
          body: const Text('BODY'),
        ),
      ),
    );
    expect(
      find.byKey(const ValueKey('venire_side_detail_embedded_tab_strip')),
      findsOneWidget,
    );
    await tester.tap(find.byKey(const ValueKey('venire_side_detail_tab_b')));
    expect(selected, 'b');
    await tester.tap(
      find.byKey(const ValueKey('venire_side_detail_tab_close_a')),
    );
    expect(closed, 'a');
  });

  testWidgets('桌面悬停才显示关闭按钮，中键可直接关闭标签', (tester) async {
    String? closed;
    await tester.pumpWidget(
      _wrap(
        VenireSideDetailShell(
          tabs: const [
            VenireSideDetailTab(id: 'a', label: '作品 A', closable: true),
            VenireSideDetailTab(
              id: 'b',
              label: '作品 B',
              closable: true,
              leading: VenireSideDetailTabCover(
                fallbackIcon: Icons.image_rounded,
              ),
            ),
          ],
          activeTabId: 'a',
          onSelectTab: (_) {},
          onCloseTab: (id) => closed = id,
          body: const Text('BODY'),
        ),
        theme: ThemeData(platform: TargetPlatform.macOS),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.byType(VenireSideDetailTabCover), findsOneWidget);

    IgnorePointer closeIgnoring(String id) => tester.widget<IgnorePointer>(
      find
          .ancestor(
            of: find.byKey(ValueKey('venire_side_detail_tab_close_$id')),
            matching: find.byType(IgnorePointer),
          )
          .first,
    );

    // 选中标签常显关闭；未选中标签默认隐藏。
    expect(closeIgnoring('a').ignoring, isFalse);
    expect(closeIgnoring('b').ignoring, isTrue);

    final hover = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await hover.addPointer(location: Offset.zero);
    addTearDown(hover.removePointer);
    await hover.moveTo(
      tester.getCenter(find.byKey(const ValueKey('venire_side_detail_tab_b'))),
    );
    await tester.pumpAndSettle();
    expect(closeIgnoring('b').ignoring, isFalse);

    await tester.tap(
      find.byKey(const ValueKey('venire_side_detail_tab_b')),
      buttons: kMiddleMouseButton,
    );
    await tester.pumpAndSettle();
    expect(closed, 'b');
  });

  testWidgets('右键标签弹出浏览器式菜单并触发宿主动作', (tester) async {
    String? invokedFor;
    await tester.pumpWidget(
      _wrap(
        VenireSideDetailShell(
          tabs: const [
            VenireSideDetailTab(id: 'a', label: '作品 A', closable: true),
            VenireSideDetailTab(id: 'b', label: '作品 B', closable: true),
            VenireSideDetailTab(id: 'c', label: '作品 C', closable: true),
          ],
          activeTabId: 'a',
          onSelectTab: (_) {},
          onCloseTab: (_) {},
          tabMenuActionsOf: (tab, index) => [
            VenireSideDetailTabMenuAction(
              id: 'close_others',
              label: '关闭其他标签页',
              onInvoke: () => invokedFor = tab.id,
            ),
          ],
          body: const Text('BODY'),
        ),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(
      find.byKey(const ValueKey('venire_side_detail_tab_b')),
      buttons: kSecondaryMouseButton,
    );
    await tester.pumpAndSettle();
    expect(find.text('关闭其他标签页'), findsOneWidget);

    await tester.tap(find.text('关闭其他标签页'));
    await tester.pumpAndSettle();
    expect(invokedFor, 'b');
  });

  testWidgets('标签外观切换：仅封面隐藏标题、仅标题隐藏封面、紧凑高度更小', (tester) async {
    const cover = VenireSideDetailTabCover(fallbackIcon: Icons.image_rounded);
    Widget build(VenireSideDetailTabStyle style) => _wrap(
      VenireSideDetailShell(
        tabs: const [
          VenireSideDetailTab(
            id: 'a',
            label: '作品 A',
            closable: true,
            leading: cover,
          ),
        ],
        activeTabId: 'a',
        onSelectTab: (_) {},
        onCloseTab: (_) {},
        showTabsWhenSingle: true,
        tabStyle: style,
        body: const Text('BODY'),
      ),
    );

    await tester.pumpWidget(build(VenireSideDetailTabStyle.coverOnly));
    expect(find.text('作品 A'), findsNothing);
    expect(find.byType(VenireSideDetailTabCover), findsOneWidget);

    await tester.pumpWidget(build(VenireSideDetailTabStyle.labelOnly));
    expect(find.text('作品 A'), findsOneWidget);
    expect(find.byType(VenireSideDetailTabCover), findsNothing);

    await tester.pumpWidget(build(VenireSideDetailTabStyle.compact));
    final compactSize = tester.getSize(
      find.byKey(const ValueKey('venire_side_detail_tab_a')),
    );
    expect(tester.getSize(find.byType(VenireSideDetailTabCover)).height, 24);

    await tester.pumpWidget(build(VenireSideDetailTabStyle.standard));
    final standardSize = tester.getSize(
      find.byKey(const ValueKey('venire_side_detail_tab_a')),
    );
    expect(compactSize.height, lessThan(standardSize.height));
    expect(tester.getSize(find.byType(VenireSideDetailTabCover)).height, 32);
  });

  testWidgets('悬停入口只有单个标签时不显示数量徽标', (tester) async {
    Widget build(int count) => _wrap(
      VenireHoverDetailTabs(
        strip: const SizedBox(height: 48, child: Text('STRIP')),
        showLabel: '展开多标签',
        hideLabel: '收起多标签',
        count: count,
      ),
    );

    await tester.pumpWidget(build(1));
    expect(find.byType(Badge), findsNothing);

    await tester.pumpWidget(build(2));
    await tester.pumpAndSettle();
    expect(find.byType(Badge), findsOneWidget);
  });

  testWidgets('标签文字按 maxLabelWidth 截断', (tester) async {
    await tester.pumpWidget(
      _wrap(
        VenireSideDetailShell(
          tabs: const [
            VenireSideDetailTab(id: 'a', label: '一个非常非常长的作品标题用于验证截断'),
          ],
          activeTabId: 'a',
          onSelectTab: (_) {},
          showTabsWhenSingle: true,
          maxTabWidth: 220,
          maxLabelWidth: 64,
          body: const Text('BODY'),
        ),
      ),
    );
    expect(
      tester.getSize(find.text('一个非常非常长的作品标题用于验证截断')).width,
      lessThanOrEqualTo(64.5),
    );
  });

  testWidgets('桌面拖拽标签调序，回调收到源与目标索引', (tester) async {
    (int, int)? reorder;
    await tester.pumpWidget(
      _wrap(
        VenireSideDetailShell(
          tabs: const [
            VenireSideDetailTab(id: 'a', label: '作品 A', closable: true),
            VenireSideDetailTab(id: 'b', label: '作品 B', closable: true),
            VenireSideDetailTab(id: 'c', label: '作品 C', closable: true),
          ],
          activeTabId: 'a',
          onSelectTab: (_) {},
          onCloseTab: (_) {},
          onReorderTabs: (oldIndex, newIndex) => reorder = (oldIndex, newIndex),
          body: const Text('BODY'),
        ),
        theme: ThemeData(platform: TargetPlatform.macOS),
      ),
    );
    await tester.pumpAndSettle();

    final tabA = find.byKey(const ValueKey('venire_side_detail_tab_a'));
    final tabC = find.byKey(const ValueKey('venire_side_detail_tab_c'));
    await tester.dragFrom(
      tester.getCenter(tabA),
      tester.getCenter(tabC) - tester.getCenter(tabA),
    );
    await tester.pumpAndSettle();

    expect(reorder, (0, 2));
  });
}
