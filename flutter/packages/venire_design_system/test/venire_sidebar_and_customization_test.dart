import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:prism_ui/icons/icons.dart' as prism_icons;
import 'package:venire_design_system/venire_design_system.dart';

Widget _host(
  Widget child, {
  Size size = const Size(1280, 800),
  bool disableAnimations = false,
  Locale locale = const Locale('zh', 'CN'),
}) {
  return MediaQuery(
    data: MediaQueryData(size: size, disableAnimations: disableAnimations),
    child: MaterialApp(
      locale: locale,
      theme: VenireTheme.build(
        brightness: Brightness.dark,
        preset: VenirePalettePreset.ptiloSage,
      ),
      home: VenireExpressiveThemeBridge(child: Scaffold(body: child)),
    ),
  );
}

final _sampleSpecs = <VenireNavigationEntrySpec>[
  const VenireNavigationEntrySpec(
    id: 'discover',
    label: '发现',
    icon: Icon(Icons.explore_outlined),
    selectedIcon: Icon(Icons.explore),
    group: '探索',
  ),
  const VenireNavigationEntrySpec(
    id: 'ranking',
    label: '榜单',
    icon: Icon(Icons.leaderboard_outlined),
    selectedIcon: Icon(Icons.leaderboard),
    group: '探索',
  ),
  const VenireNavigationEntrySpec(
    id: 'library',
    label: '收藏',
    icon: Icon(Icons.favorite_border),
    selectedIcon: Icon(Icons.favorite),
    group: '资产',
  ),
  const VenireNavigationEntrySpec(
    id: 'quick_hub',
    label: '快捷中枢',
    icon: Icon(Icons.hub_outlined),
    kind: VenireNavigationEntryKind.action,
  ),
  const VenireNavigationEntrySpec(
    id: 'customize',
    label: '自定义导航',
    icon: Icon(Icons.tune_rounded),
    kind: VenireNavigationEntryKind.action,
  ),
];

Finder _indicatorFinder(ColorScheme scheme) => find.byWidgetPredicate(
  (widget) =>
      widget is DecoratedBox &&
      widget.decoration is ShapeDecoration &&
      (widget.decoration as ShapeDecoration).color == scheme.primary,
);

Finder _rowTooltipFinder(String message) => find.byWidgetPredicate(
  (widget) => widget is Tooltip && widget.message == message,
);

Finder _shownText(String label) => find.descendant(
  of: find.byWidgetPredicate(
    (widget) =>
        widget is Opacity &&
        widget.alwaysIncludeSemantics &&
        widget.opacity == 1,
  ),
  matching: find.text(label),
);

void main() {
  testWidgets('VenireSidebar 默认使用不透明表面，开启材质时使用半透明主题表面', (tester) async {
    final theme = VenireTheme.build(
      brightness: Brightness.dark,
      preset: VenirePalettePreset.ptiloSage,
    );
    VenireSidebar buildSidebar({
      required bool translucent,
      double opacity = 0.5,
    }) => VenireSidebar(
      destinations: const [
        VenireSidebarDestination(
          id: 'discover',
          label: 'Discover',
          icon: Icon(Icons.explore),
        ),
      ],
      selectedIndex: 0,
      expanded: false,
      materialTranslucent: translucent,
      materialOpacity: opacity,
      onSelected: (_) {},
    );

    await tester.pumpWidget(_host(buildSidebar(translucent: false)));
    final opaqueColor = theme.colorScheme.surfaceContainer;
    expect(
      find.byWidgetPredicate(
        (widget) => widget is ColoredBox && widget.color == opaqueColor,
      ),
      findsOneWidget,
    );

    await tester.pumpWidget(_host(buildSidebar(translucent: true)));
    expect(
      find.byWidgetPredicate(
        (widget) =>
            widget is ColoredBox &&
            widget.color == opaqueColor.withValues(alpha: 0.5),
      ),
      findsOneWidget,
    );

    await tester.pumpWidget(
      _host(buildSidebar(translucent: true, opacity: 0.3)),
    );
    expect(
      find.byWidgetPredicate(
        (widget) =>
            widget is ColoredBox &&
            widget.color == opaqueColor.withValues(alpha: 0.3),
      ),
      findsOneWidget,
    );
  });

  group('VenireNavigationEntries & Layout 纯函数层', () {
    test('resolveVenireMainEntryIds 保留合法顺序、去重并在空或纯动作时退回默认', () {
      expect(
        resolveVenireMainEntryIds(
          stored: const [
            'ranking',
            'unknown',
            'discover',
            'ranking',
            'quick_hub',
          ],
          allowed: _sampleSpecs,
          fallback: const ['discover', 'ranking', 'library'],
        ),
        const ['ranking', 'discover', 'quick_hub'],
      );
      expect(
        resolveVenireMainEntryIds(
          stored: const [],
          allowed: _sampleSpecs,
          fallback: const ['discover', 'library'],
        ),
        const ['discover', 'library'],
      );
      expect(
        resolveVenireMainEntryIds(
          stored: const ['quick_hub', 'customize'],
          allowed: _sampleSpecs,
          fallback: const ['discover', 'library'],
        ),
        const ['discover', 'library'],
      );
    });

    test('resolveVenireActionEntryIds 区分未设置(null)与全隐藏([])，且仅收动作', () {
      expect(
        resolveVenireActionEntryIds(
          stored: null,
          allowed: _sampleSpecs,
          fallback: const ['quick_hub', 'discover', 'customize'],
        ),
        const ['quick_hub', 'customize'],
      );
      expect(
        resolveVenireActionEntryIds(
          stored: const [],
          allowed: _sampleSpecs,
          fallback: const ['quick_hub', 'customize'],
        ),
        isEmpty,
      );
      expect(
        resolveVenireActionEntryIds(
          stored: const ['customize', 'discover', 'customize'],
          allowed: _sampleSpecs,
          fallback: const ['quick_hub'],
        ),
        const ['customize'],
      );
    });

    test('草稿互斥、增删下限、重排、跨段搬运与窄屏布局判定', () {
      final deduped = dedupeVenireNavigationDraft(
        main: const ['discover', 'quick_hub'],
        actions: const ['quick_hub', 'customize'],
      );
      expect(deduped.main, const ['discover', 'quick_hub']);
      expect(deduped.actions, const ['customize']);

      final byId = {for (final spec in _sampleSpecs) spec.id: spec};
      expect(
        canRemoveVenireMainEntry(
          current: const ['discover', 'quick_hub'],
          id: 'discover',
          entriesById: byId,
          minPages: 1,
        ),
        isFalse,
      );
      expect(
        toggleVenireMainEntry(
          current: const ['discover', 'quick_hub'],
          id: 'discover',
          entriesById: byId,
          minPages: 1,
        ),
        isNull,
      );
      expect(
        toggleVenireMainEntry(
          current: const ['discover', 'quick_hub'],
          id: 'quick_hub',
          entriesById: byId,
          minPages: 1,
        ),
        const ['discover'],
      );
      expect(
        toggleVenireActionEntry(const ['quick_hub'], 'quick_hub'),
        isEmpty,
      );
      expect(reorderVenireEntries(const ['a', 'b', 'c'], 0, 2), const [
        'b',
        'c',
        'a',
      ]);

      final movedDown = moveVenireActionBetweenSections(
        draft: deduped,
        id: 'quick_hub',
        fromMain: true,
      );
      expect(movedDown.main, const ['discover']);
      expect(movedDown.actions, const ['customize', 'quick_hub']);

      final movedUp = moveVenireActionBetweenSections(
        draft: movedDown,
        id: 'quick_hub',
        fromMain: false,
      );
      expect(movedUp.main, const ['discover', 'quick_hub']);
      expect(movedUp.actions, const ['customize']);

      expect(clampNarrowNavigationWidth(200), kMinNarrowNavigationWidth);
      expect(clampNarrowNavigationWidth(2000), kMaxNarrowNavigationWidth);
      expect(
        resolveVenireNavigationLayout(
          sidebarCapable: false,
          width: 1400,
          autoSwitchOnNarrow: true,
          narrowWidth: 600,
        ),
        VenireNavigationLayout.mobile,
      );
      expect(
        resolveVenireNavigationLayout(
          sidebarCapable: true,
          width: 500,
          autoSwitchOnNarrow: true,
          narrowWidth: 600,
        ),
        VenireNavigationLayout.mobile,
      );
      expect(
        resolveVenireNavigationLayout(
          sidebarCapable: true,
          width: 500,
          autoSwitchOnNarrow: false,
          narrowWidth: 600,
        ),
        VenireNavigationLayout.sidebar,
      );
    });
  });

  group('VenireSidebar (Rossi + FlClash 融合侧栏)', () {
    const glyphDestinations = [
      VenireSidebarDestination(
        id: 'dashboard',
        label: 'Dashboard',
        glyph: prism_icons.Glyphs.pin,
        group: 'Explore',
      ),
      VenireSidebarDestination(
        id: 'proxies',
        label: 'Proxies',
        glyph: prism_icons.Glyphs.search,
        group: 'Explore',
      ),
      VenireSidebarDestination(
        id: 'profiles',
        label: 'Profiles',
        glyph: prism_icons.Glyphs.sort,
        group: 'Library',
      ),
    ];

    testWidgets('选中指示条跨分组居中对齐，切换时先拉伸再落定', (tester) async {
      Widget buildSidebar(int selected) => _host(
        Row(
          children: [
            VenireSidebar(
              destinations: glyphDestinations,
              selectedIndex: selected,
              expanded: true,
              onSelected: (_) {},
              onToggle: () {},
            ),
            const Expanded(child: SizedBox.expand()),
          ],
        ),
      );

      await tester.pumpWidget(buildSidebar(0));
      final scheme = Theme.of(tester.element(find.byType(VenireSidebar)))
          .colorScheme;
      final start = tester.getRect(_indicatorFinder(scheme));
      expect(start.width, 3);
      expect(start.height, 16);
      expect(
        start.center.dy,
        moreOrLessEquals(
          tester.getCenter(find.text('Dashboard')).dy,
          epsilon: 1.5,
        ),
      );

      await tester.pumpWidget(buildSidebar(2));
      await tester.pump(const Duration(milliseconds: 160));
      final middle = tester.getRect(_indicatorFinder(scheme));
      expect(middle.top, greaterThanOrEqualTo(start.top));
      expect(middle.height, greaterThan(16));

      await tester.pumpAndSettle();
      final end = tester.getRect(_indicatorFinder(scheme));
      expect(end.height, 16);
      expect(
        end.center.dy,
        moreOrLessEquals(
          tester.getCenter(find.text('Profiles')).dy,
          epsilon: 1.5,
        ),
      );
      expect(
        tester.getSemantics(find.text('Profiles')),
        isSemantics(isSelected: true, isButton: true),
      );
    });

    testWidgets('展开/收起连续宽度动画零溢出、图标变形与智能 tooltip', (tester) async {
      const longLabel = '超级无敌长到一行绝对放不下的侧栏导航目的地测试文本';
      final destinations = [
        ...glyphDestinations,
        const VenireSidebarDestination(
          id: 'long',
          label: longLabel,
          glyph: prism_icons.Glyphs.copy,
        ),
      ];
      var expanded = false;
      var toggled = 0;
      late StateSetter hostSetState;

      await tester.pumpWidget(
        _host(
          StatefulBuilder(
            builder: (context, setState) {
              hostSetState = setState;
              return Row(
                children: [
                  VenireSidebar(
                    destinations: destinations,
                    selectedIndex: 0,
                    expanded: expanded,
                    toggleKey: const ValueKey('sb_toggle'),
                    toggleCollapseLabel: '收起',
                    toggleExpandLabel: '展开',
                    showToggleLabelWhenExpanded: true,
                    onSelected: (_) {},
                    onToggle: () {
                      toggled++;
                      setState(() => expanded = !expanded);
                    },
                  ),
                  const Expanded(child: SizedBox.expand()),
                ],
              );
            },
          ),
        ),
      );

      expect(tester.getSize(find.byType(VenireSidebar)).width, 48);
      expect(_rowTooltipFinder('Proxies'), findsOneWidget);

      List<Rect> toggleGlyphBounds() => [
        for (final shape
            in tester
                .widget<prism_icons.GlyphIcon>(
                  find.descendant(
                    of: find.byKey(const ValueKey('sb_toggle')),
                    matching: find.byType(prism_icons.GlyphIcon),
                  ),
                )
                .glyph
                .shapes)
          shape.path.getBounds(),
      ];

      final collapsedBounds = toggleGlyphBounds();
      await tester.tap(find.byKey(const ValueKey('sb_toggle')));
      await tester.pump();
      expect(toggled, 1);

      await tester.pump(const Duration(milliseconds: 120));
      final midwayWidth = tester.getSize(find.byType(VenireSidebar)).width;
      expect(midwayWidth, allOf(greaterThan(48), lessThan(220)));
      expect(toggleGlyphBounds(), isNot(collapsedBounds));
      expect(tester.takeException(), isNull);

      await tester.pumpAndSettle();
      expect(tester.getSize(find.byType(VenireSidebar)).width, 220);
      expect(find.text('收起'), findsOneWidget);
      expect(_rowTooltipFinder('Proxies'), findsNothing);
      expect(_rowTooltipFinder(longLabel), findsOneWidget);

      hostSetState(() => expanded = false);
      await tester.pumpAndSettle();
      expect(tester.getSize(find.byType(VenireSidebar)).width, 48);
    });

    testWidgets('窄栏浮层模式(onToggle == null)打开/选择/点外/ESC/变宽自动收起', (tester) async {
      int? selected;
      VoidCallback? toggleCb;
      late StateSetter hostSetState;

      await tester.pumpWidget(
        _host(
          StatefulBuilder(
            builder: (context, setState) {
              hostSetState = setState;
              return Row(
                children: [
                  VenireSidebar(
                    destinations: glyphDestinations,
                    selectedIndex: selected ?? 0,
                    expanded: false,
                    materialTranslucent: true,
                    toggleKey: const ValueKey('sb_toggle'),
                    onSelected: (index) => setState(() => selected = index),
                    onToggle: toggleCb,
                  ),
                  const Expanded(
                    child: SizedBox.expand(key: ValueKey('content')),
                  ),
                ],
              );
            },
          ),
        ),
      );

      final contentWidth = tester
          .getSize(find.byKey(const ValueKey('content')))
          .width;

      // 打开浮层
      await tester.tap(find.byKey(const ValueKey('sb_toggle')));
      await tester.pumpAndSettle();
      expect(find.text('Proxies'), findsNWidgets(2));
      expect(
        find.byWidgetPredicate(
          (widget) =>
              widget is ColoredBox &&
              widget.color ==
                  Theme.of(tester.element(find.byType(VenireSidebar)))
                      .colorScheme
                      .surfaceContainer
                      .withValues(alpha: 0.5),
        ),
        findsOneWidget,
      );
      expect(find.byKey(const ValueKey('sb_toggle')), findsOneWidget);
      expect(
        tester.getSize(find.byKey(const ValueKey('content'))).width,
        contentWidth,
      );

      // 浮层内选行后触发回调并收起
      await tester.tap(_shownText('Profiles'));
      await tester.pumpAndSettle();
      expect(selected, 2);
      expect(find.text('Profiles'), findsOneWidget);

      // 点空白关闭
      await tester.tap(find.byKey(const ValueKey('sb_toggle')));
      await tester.pumpAndSettle();
      expect(find.text('Proxies'), findsNWidgets(2));
      await tester.tapAt(const Offset(600, 300));
      await tester.pumpAndSettle();
      expect(find.text('Proxies'), findsOneWidget);

      // ESC 关闭
      await tester.tap(find.byKey(const ValueKey('sb_toggle')));
      await tester.pumpAndSettle();
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(find.text('Proxies'), findsOneWidget);

      // 窗口变宽恢复 in-place toggle 时自动关闭浮层
      await tester.tap(find.byKey(const ValueKey('sb_toggle')));
      await tester.pumpAndSettle();
      expect(find.text('Proxies'), findsNWidgets(2));
      hostSetState(() => toggleCb = () {});
      await tester.pump();
      expect(find.text('Proxies'), findsOneWidget);
    });

    testWidgets('windowControls 避让、主区动作、底部 VenireActionGroup 与自定义入口', (
      tester,
    ) async {
      var actionTapped = false;
      var customTapped = false;
      var longPressed = false;
      var secondaryTapped = false;
      int? lastSelected;

      await tester.pumpWidget(
        _host(
          StatefulBuilder(
            builder: (context, setState) => Row(
              children: [
                VenireSidebar(
                  expanded: false,
                  selectedIndex: 0,
                  windowControls: const Size(78, 32),
                  toggleKey: const ValueKey('sb_toggle'),
                  onSelected: (index) => setState(() => lastSelected = index),
                  onToggle: () {},
                  onLongPressToggle: () => longPressed = true,
                  onSecondaryTapToggle: () => secondaryTapped = true,
                  onCustomize: () => customTapped = true,
                  customizeLabel: '定制',
                  destinations: const [
                    ...glyphDestinations,
                    VenireSidebarDestination(
                      id: 'quick_hub',
                      label: 'Quick Hub',
                      icon: Icon(Icons.hub_outlined),
                      isAction: true,
                    ),
                  ],
                  actions: [
                    VenireSidebarAction(
                      id: 'hub',
                      label: '中枢动作',
                      icon: const Icon(Icons.hub_outlined),
                      onTap: () => actionTapped = true,
                    ),
                  ],
                ),
                const Expanded(child: SizedBox.expand()),
              ],
            ),
          ),
        ),
      );

      final sidebarRect = tester.getRect(find.byType(VenireSidebar));
      expect(sidebarRect.width, 78);
      expect(
        tester.getTopLeft(find.byKey(const ValueKey('sb_toggle'))).dy,
        greaterThanOrEqualTo(sidebarRect.top + 32),
      );

      await tester.tap(
        find.byKey(const ValueKey('venire_sidebar_item_quick_hub')),
      );
      expect(lastSelected, 3);

      await tester.tap(find.byKey(const ValueKey('venire_sidebar_action_hub')));
      expect(actionTapped, isTrue);

      await tester.tap(find.byTooltip('定制'));
      expect(customTapped, isTrue);

      await tester.longPress(find.byKey(const ValueKey('sb_toggle')));
      expect(longPressed, isTrue);

      await tester.tap(
        find.byKey(const ValueKey('sb_toggle')),
        buttons: kSecondaryMouseButton,
      );
      expect(secondaryTapped, isTrue);
    });

    testWidgets('visible: false 隐藏侧栏且 reduceMotion: true 瞬时切换', (tester) async {
      await tester.pumpWidget(
        _host(
          Row(
            children: [
              VenireSidebar(
                destinations: glyphDestinations,
                selectedIndex: 0,
                expanded: true,
                visible: false,
                reduceMotion: true,
                onSelected: (_) {},
                onToggle: () {},
              ),
              const Expanded(child: SizedBox.expand()),
            ],
          ),
        ),
      );
      expect(find.text('Dashboard'), findsNothing);
    });
  });

  group('VenireNavigationCustomizationDialog (双平台双分段定制)', () {
    testWidgets('支持双页签切换无 GlobalKey 冲突、主区下限、全隐藏动作与跨段搬运', (tester) async {
      VenireNavigationLayoutDraft? lastChangedDesktop;
      VenireNavigationLayoutDraft? lastChangedMobile;

      await tester.pumpWidget(
        _host(
          Builder(
            builder: (context) => Center(
              child: FilledButton(
                onPressed: () => showVenireNavigationCustomizationDialog(
                  context,
                  dialogKey: const ValueKey('custom_nav_dlg'),
                  availableEntries: _sampleSpecs,
                  desktop: const VenireNavigationLayoutDraft(
                    main: ['discover', 'quick_hub'],
                    actions: ['customize'],
                  ),
                  mobile: const VenireNavigationLayoutDraft(
                    main: ['discover', 'ranking'],
                    actions: [],
                  ),
                  defaultDesktop: const VenireNavigationLayoutDraft(
                    main: ['discover', 'ranking', 'library'],
                    actions: ['quick_hub', 'customize'],
                  ),
                  defaultMobile: const VenireNavigationLayoutDraft(
                    main: ['discover', 'ranking'],
                    actions: [],
                  ),
                  minMainPages: 1,
                  onChanged: (d, m) {
                    lastChangedDesktop = d;
                    lastChangedMobile = m;
                  },
                ),
                child: const Text('打开定制'),
              ),
            ),
          ),
        ),
      );

      await tester.tap(find.text('打开定制'));
      await tester.pumpAndSettle();
      expect(find.byKey(const ValueKey('custom_nav_dlg')), findsOneWidget);

      final labels = VenireNavigationCustomizationLabels.defaults(
        tester.element(find.byType(VenireNavigationCustomizationDialog)),
      );

      // 切换页签不触发 duplicate GlobalKey
      await tester.tap(find.text(labels.mobileTab));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      await tester.tap(find.text(labels.desktopTab));
      await tester.pumpAndSettle();

      // 将主区里的 quick_hub 移到底部快捷区
      await tester.tap(find.byTooltip(labels.moveToActions).first);
      await tester.pumpAndSettle();
      expect(lastChangedDesktop!.main, const ['discover']);
      expect(lastChangedDesktop!.actions, const ['customize', 'quick_hub']);

      // 主区只剩 1 页时隐藏按钮禁用
      final mainHideButtons = find.byTooltip(labels.hide);
      await tester.tap(mainHideButtons.first);
      await tester.pumpAndSettle();
      expect(lastChangedDesktop!.main, const ['discover']);

      // 动作区允许全部隐藏
      await tester.tap(find.byTooltip(labels.hide).at(1));
      await tester.pumpAndSettle();
      await tester.tap(find.byTooltip(labels.hide).at(1));
      await tester.pumpAndSettle();
      expect(lastChangedDesktop!.actions, isEmpty);

      // 从待添加胶囊回添：页面回主区，动作回快捷区
      await tester.tap(find.widgetWithText(ActionChip, '榜单'));
      await tester.pumpAndSettle();
      await tester.tap(find.widgetWithText(ActionChip, '快捷中枢'));
      await tester.pumpAndSettle();
      expect(lastChangedDesktop!.main, const ['discover', 'ranking']);
      expect(lastChangedDesktop!.actions, const ['quick_hub']);

      // 动作也可从快捷区移回主区
      await tester.tap(find.byTooltip(labels.moveToMain).first);
      await tester.pumpAndSettle();
      expect(lastChangedDesktop!.main, const [
        'discover',
        'ranking',
        'quick_hub',
      ]);
      expect(lastChangedDesktop!.actions, isEmpty);

      // 重置默认并完成关闭
      await tester.tap(find.text(labels.reset));
      await tester.pumpAndSettle();
      expect(lastChangedDesktop!.main, const [
        'discover',
        'ranking',
        'library',
      ]);
      expect(lastChangedMobile!.main, const ['discover', 'ranking']);

      await tester.tap(find.text(labels.done));
      await tester.pumpAndSettle();
      expect(find.byKey(const ValueKey('custom_nav_dlg')), findsNothing);
    });

    testWidgets('onSave 模式点击保存才持久化，点击取消不调用回调', (tester) async {
      var saveCount = 0;
      VenireNavigationLayoutDraft? savedDesktop;

      await tester.pumpWidget(
        _host(
          Builder(
            builder: (context) => Center(
              child: FilledButton(
                onPressed: () => showVenireNavigationCustomizationDialog(
                  context,
                  availableEntries: _sampleSpecs,
                  desktop: const VenireNavigationLayoutDraft(
                    main: ['discover', 'ranking'],
                    actions: ['quick_hub'],
                  ),
                  defaultDesktop: const VenireNavigationLayoutDraft(
                    main: ['discover', 'ranking', 'library'],
                    actions: ['quick_hub', 'customize'],
                  ),
                  onSave: (d, _) async {
                    saveCount++;
                    savedDesktop = d;
                    return true;
                  },
                ),
                child: const Text('打开保存弹窗'),
              ),
            ),
          ),
        ),
      );

      await tester.tap(find.text('打开保存弹窗'));
      await tester.pumpAndSettle();
      final labels = VenireNavigationCustomizationLabels.defaults(
        tester.element(find.byType(VenireNavigationCustomizationDialog)),
      );
      await tester.tap(find.text(labels.reset));
      await tester.pumpAndSettle();
      await tester.tap(find.text(labels.cancel));
      await tester.pumpAndSettle();
      expect(saveCount, 0);

      await tester.tap(find.text('打开保存弹窗'));
      await tester.pumpAndSettle();
      await tester.tap(find.text(labels.reset));
      await tester.pumpAndSettle();
      await tester.tap(find.text(labels.save));
      await tester.pumpAndSettle();
      expect(saveCount, 1);
      expect(savedDesktop!.main, const ['discover', 'ranking', 'library']);
    });
  });
}
