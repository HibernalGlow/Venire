import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:module_ptilo/i18n/strings.g.dart';
import 'package:module_ptilo/src/ptilo_artist_and_tag_badges.dart';
import 'package:module_ptilo/src/ptilo_detail_illust_modes.dart';
import 'package:module_ptilo/src/ptilo_detail_presentation.dart';
import 'package:module_ptilo/src/ptilo_detail_spatial_engine.dart';
import 'package:module_ptilo/src/ptilo_detail_spherical_cap.dart';
import 'package:module_ptilo/src/ptilo_workspace_controller.dart';
import 'package:venire_design_system/venire_design_system.dart';

const _multiPageArtwork = PtiloArtworkItem(
  id: '201',
  title: '海风多图作品',
  translatedTitle: '海风多图作品',
  artistId: 'artist:maki',
  artistName: '街子まき',
  translatedArtistName: '街子まき',
  width: 1000,
  height: 1480,
  pageCount: 3,
  bookmarkCount: 2400,
  totalViews: 9800,
  tags: ['女の子', '水着', '海边'],
  caption: '多图手势测试作品。',
  topColor: Color(0xFFAAD7D3),
  bottomColor: Color(0xFF7FAEA9),
  artistStatus: ArtistStatusSnapshot(
    state: ArtistRelationshipState.followed,
    isFollowed: true,
  ),
);

Widget _wrapTest(Widget child, {Size size = const Size(420, 820)}) {
  return MediaQuery(
    data: MediaQueryData(size: size),
    child: MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: VenireTheme.build(
        brightness: Brightness.light,
        preset: VenirePalettePreset.ptiloSage,
      ),
      home: Scaffold(body: child),
    ),
  );
}

void main() {
  setUpAll(() => LocaleSettings.setLocale(AppLocale.zhCn));

  group('详情页四向手势引擎单元测试（SpatialAdaptiveEngine 1:1 对齐）', () {
    test('画布下拉锁定 FLIP_FOLD、底栏左滑锁定 OPEN_VIEWER、底栏右滑锁定 HORIZONTAL_X、图片横滑让位给轮播', () {
      expect(
        PtiloSpatialAdaptiveEngine.resolveDirectionLock(
          startRegion: PtiloResidualRegion.imageCore,
          dx: 0,
          dy: 32,
          expandX: 0,
          expandY: 0,
          flipProgress: 0,
          startedAboveBottomPanel: true,
        ),
        PtiloSpatialAxisLock.flipFold,
      );
      expect(
        PtiloSpatialAdaptiveEngine.resolveDirectionLock(
          startRegion: PtiloResidualRegion.imageCore,
          dx: -40,
          dy: 2,
          expandX: 0,
          expandY: 0,
          flipProgress: 0,
          startedAboveBottomPanel: true,
        ),
        PtiloSpatialAxisLock.none,
      );
      expect(
        PtiloSpatialAdaptiveEngine.resolveDirectionLock(
          startRegion: PtiloResidualRegion.verticalResidual,
          dx: -40,
          dy: 0,
          expandX: 0,
          expandY: 0,
          flipProgress: 0,
          startedAboveBottomPanel: false,
        ),
        PtiloSpatialAxisLock.openViewer,
      );
      expect(
        PtiloSpatialAdaptiveEngine.resolveDirectionLock(
          startRegion: PtiloResidualRegion.verticalResidual,
          dx: 40,
          dy: 0,
          expandX: 0,
          expandY: 0,
          flipProgress: 0,
          startedAboveBottomPanel: false,
        ),
        PtiloSpatialAxisLock.horizontalX,
      );
      expect(
        PtiloSpatialAdaptiveEngine.resolveDirectionLock(
          startRegion: PtiloResidualRegion.verticalResidual,
          dx: 0,
          dy: -36,
          expandX: 0,
          expandY: 0,
          flipProgress: 0,
          startedAboveBottomPanel: false,
        ),
        PtiloSpatialAxisLock.verticalY,
      );
    });
  });

  group('详情页四向手势与多图/侧栏/球冠交互 Widget 验证', () {
    testWidgets('上滑展开详情、下拉3D翻折、底栏右滑作者侧栏、底栏左滑进阅读器、多图横滑翻页不冲突', (
      tester,
    ) async {
      tester.view.physicalSize = const Size(420, 820);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);
      final controller = PtiloWorkspaceController();
      addTearDown(controller.dispose);
      int? openedReaderPage;

      await tester.pumpWidget(
        _wrapTest(
          PtiloIllustInspectorPane(
            artwork: _multiPageArtwork,
            controller: controller,
            presentationStyle: PtiloDetailPresentationStyle.floatingCenter,
            sidebarSide: PtiloDetailSidebarSide.right,
            sidebarPinned: false,
            isPhone: true,
            onChangeStyle: (_, _) {},
            onTogglePinned: () {},
            onClose: () {},
            onOpenArtwork: (_) {},
            onOpenArtist: () {},
            onOpenTagSearch: (_) {},
            onOpenReader: (page) => openedReaderPage = page,
          ),
        ),
      );
      await tester.pumpAndSettle();

      // 1. 多图横滑翻页（图片区左滑切换至第 2 页，不触发作者侧栏）
      expect(find.text('1/3'), findsOneWidget);
      await tester.drag(
        find.byKey(const ValueKey('ptilo_detail_media_pager')),
        const Offset(-280, 0),
      );
      await tester.pumpAndSettle();
      expect(find.text('2/3'), findsOneWidget);
      expect(
        find.byKey(const ValueKey('ptilo_detail_x_axis_artist_drawer')),
        findsNothing,
      );

      // 2. 画布下拉触发 3D 翻折（FLIP_FOLD），出现底部「展开主图」胶囊并可一键复位
      await tester.drag(
        find.byKey(const ValueKey('ptilo_detail_canvas_gesture_zone')),
        const Offset(0, 140),
      );
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('ptilo_detail_unified_collapse_pill')),
        findsOneWidget,
      );
      expect(find.text('展开主图'), findsOneWidget);
      await tester.tap(
        find.byKey(const ValueKey('ptilo_detail_unified_collapse_pill')),
      );
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('ptilo_detail_unified_collapse_pill')),
        findsNothing,
      );

      // 3. 快捷条上滑展开详情（VERTICAL_Y），出现「收起」胶囊并可复位
      await tester.drag(
        find.byKey(const ValueKey('ptilo_detail_quick_strip_gesture')),
        const Offset(0, -140),
      );
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('ptilo_detail_unified_collapse_pill')),
        findsOneWidget,
      );
      await tester.tap(
        find.byKey(const ValueKey('ptilo_detail_unified_collapse_pill')),
      );
      await tester.pumpAndSettle();

      // 4. 快捷条右滑拉出 X 轴「作者·推荐」侧栏（HORIZONTAL_X），点击收起复位
      await tester.drag(
        find.byKey(const ValueKey('ptilo_detail_quick_strip_gesture')),
        const Offset(160, 0),
      );
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('ptilo_detail_x_axis_artist_drawer')),
        findsOneWidget,
      );
      await tester.tap(
        find.byKey(const ValueKey('ptilo_detail_unified_collapse_pill')),
      );
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('ptilo_detail_x_axis_artist_drawer')),
        findsNothing,
      );

      // 5. 快捷条左滑直进阅读器（OPEN_VIEWER），回调当前页索引 1
      await tester.drag(
        find.byKey(const ValueKey('ptilo_detail_quick_strip_gesture')),
        const Offset(-160, 0),
      );
      await tester.pumpAndSettle();
      expect(openedReaderPage, 1);
    });

    testWidgets('固定侧栏（46a）边缘拖拽调宽与轻点握把收起', (tester) async {
      double width = 420;
      bool collapsed = false;
      await tester.pumpWidget(
        _wrapTest(
          StatefulBuilder(
            builder: (context, setState) => PtiloDetailOverlayHost(
              placement: PtiloDetailPlacement.dockedRight,
              isPhone: false,
              sidebarWidth: width,
              onResizeSidebarDelta: (d) =>
                  setState(() => width = (width + d).clamp(280, 820)),
              onClose: () => setState(() => collapsed = true),
              background: const ColoredBox(color: Colors.grey),
              detail: const ColoredBox(color: Colors.white),
            ),
          ),
          size: const Size(1280, 820),
        ),
      );
      await tester.pumpAndSettle();

      // 向左拖动右侧栏左缘手柄 → 侧栏加宽
      await tester.drag(
        find.byKey(const ValueKey('ptilo_sidebar_resize_handle')),
        const Offset(-80, 0),
      );
      await tester.pumpAndSettle();
      expect(width, greaterThan(450));

      // 轻点握把 → 收起侧栏
      await tester.tap(
        find.byKey(const ValueKey('ptilo_sidebar_resize_handle')),
      );
      await tester.pumpAndSettle();
      expect(collapsed, isTrue);
    });

    testWidgets('球冠空间（47e）拖拽偏转、双击回正与右下角自定义浮层', (tester) async {
      tester.view.physicalSize = const Size(1280, 820);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);
      final controller = PtiloWorkspaceController();
      addTearDown(controller.dispose);

      await tester.pumpWidget(
        _wrapTest(
          PtiloSphericalCapInspector(
            artwork: _multiPageArtwork,
            controller: controller,
            isPhone: false,
            activePage: 0,
            totalPages: 3,
            comments: const [],
            related: PtiloWorkspaceController.catalog
                .take(4)
                .toList(growable: false),
            presentationStyle: PtiloDetailPresentationStyle.floatingCenter,
            sidebarSide: PtiloDetailSidebarSide.right,
            onChangeStyle: (_, _) {},
            onSwitchToClassic: () {},
            onSelectArtwork: (_) {},
            onTapTag: (_) {},
            onOpenArtist: () {},
            onOpenReader: () {},
            onClose: () {},
          ),
          size: const Size(1280, 820),
        ),
      );
      await tester.pumpAndSettle();

      // 1. 初始居中为返回图标，拖拽球面后变为回正刷新图标
      expect(find.byIcon(Icons.arrow_back_rounded), findsOneWidget);
      await tester.drag(
        find.byKey(const ValueKey('ptilo_spherical_pan_stage')),
        const Offset(140, 80),
      );
      await tester.pumpAndSettle();
      expect(find.byIcon(Icons.refresh_rounded), findsOneWidget);

      // 2. 点击回正按钮复位居中
      await tester.tap(
        find.byKey(const ValueKey('ptilo_spherical_back_or_recenter')),
      );
      await tester.pumpAndSettle();
      expect(find.byIcon(Icons.arrow_back_rounded), findsOneWidget);

      // 3. 点击右下角「⋯」展开球冠空间自定义浮层并切换灵敏度预设
      await tester.tap(
        find.byKey(const ValueKey('ptilo_spherical_more_customize')),
      );
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('ptilo_spherical_customize_sheet')),
        findsOneWidget,
      );
      await tester.tap(find.text('灵敏'));
      await tester.pumpAndSettle();
      expect(find.text('145%'), findsOneWidget);
    });
  });
}
