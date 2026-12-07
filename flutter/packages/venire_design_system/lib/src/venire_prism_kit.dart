/// FlClash `prism_ui` full animation and interactive capability bridge
/// (zero-copy `path` dependency per amended ADR-0022).
///
/// LiquidGlass remains disabled by default via [VenirePrismThemeBridge]
/// (`LiquidGlassScope(enabled: false)`). Colliding Material controls (`Switch`,
/// `Checkbox`, `Slider`, `showFloatingDialog`, `ElasticPress`, `GooSurface`,
/// `ThemeCrossFade`, `KeyedAnimatedList`, `PressSurface`, `AnimatedGlyph`) are
/// exposed with motion-tier gating through `Venire*` facades.
library;

// ── 按压、弹性物理与表面反馈 ──────────────────────────────────────
export 'package:prism_ui/button.dart'
    show
        MoreActionButton,
        TonalButton,
        TonalButtonGroup,
        TonalButtonSize,
        TonalButtonTheme;
export 'package:prism_ui/card_surface.dart' show CardSurface, PressLook;
export 'package:prism_ui/effect.dart' show commonProxyDecorator;
export 'package:prism_ui/goo.dart' show GooPane, GooSurface;
export 'package:prism_ui/navigation_dock.dart'
    show
        ElasticButton,
        ElasticHover,
        ElasticPress,
        ElasticPressHandle,
        NavigationDock,
        NavigationDockDestination;
export 'package:prism_ui/press_sparkle.dart' show PressSparkles;
export 'package:prism_ui/press_surface.dart' show PressSurface;

// ── 列表与排序 ────────────────────────────────────────────────────
export 'package:prism_ui/keyed_animated_list.dart' show KeyedAnimatedList;
export 'package:prism_ui/list_row.dart' show ListRow, ListRowAlignment;
export 'package:prism_ui/prism_list.dart'
    show
        PrismListView,
        PrismReorderableListView,
        SliverPrismList,
        SliverPrismReorderableList;
export 'package:prism_ui/sortable.dart'
    show
        DetailButton,
        DisclosureIndicator,
        ReorderDragStartListener,
        SortHandle,
        SortModeScope,
        SortableItem,
        SortableItemData,
        SortableTrailing;
export 'package:prism_ui/sliver_list/extent_list.dart'
    show ExtentList, ResizableFloat64List;
export 'package:prism_ui/sliver_list/super_sliver_list.dart'
    show ExtentEstimationProvider, ListController, SuperSliverList;

// ── 图表与进度 ────────────────────────────────────────────────────
export 'package:prism_ui/line_chart.dart' show LineChart;
export 'package:prism_ui/proportion_bar.dart' show ProportionBar;
export 'package:prism_ui/slider.dart' show SliderShape;

// ── 弹层、菜单与表单 ──────────────────────────────────────────────
export 'package:prism_ui/caret_popup.dart' show CaretPopupLayout;
export 'package:prism_ui/context_menu.dart' show ContextMenuRegion;
export 'package:prism_ui/dialog.dart'
    show AlertHostRoute, AlertMotionRouteMixin, showFloatingDialog;
export 'package:prism_ui/form_sheet.dart' show FormSheetRoute;
export 'package:prism_ui/paged_sheet.dart'
    show NestedPagedSheet, PagedSheet, PagedSheetRoute;
export 'package:prism_ui/popup.dart'
    show AnchoredPopupRoute, PopupAnchor, PopupMenuSection, PopupValueText;
export 'package:prism_ui/sheet_header.dart'
    show
        FloatingHeader,
        FloatingHeaderBody,
        SheetDragHandle,
        SheetOverhangLift,
        SheetToolBar;

// ── 路由过渡、拖拽返回与滚动 ──────────────────────────────────────
export 'package:prism_ui/deferred_push.dart'
    show ArrivalHold, DeferredPushRouteMixin;
export 'package:prism_ui/drag_back.dart' show DragBackRouteMixin;
export 'package:prism_ui/route_motion_hold.dart'
    show
        ArrivalCacheExtentBuilder,
        ArrivalCacheExtentMixin,
        NextFrame,
        RouteMotionHoldMixin,
        RouteSettledMixin,
        isRouteMoving;
export 'package:prism_ui/scroll.dart' show FloatingScrollbar, ScrollToEndBox;
export 'package:prism_ui/scroll_behavior.dart'
    show
        FollowEndScrollPhysics,
        NextClampingScrollPhysics,
        ScrubbableScrollPosition;
export 'package:prism_ui/theme_cross_fade.dart' show ThemeCrossFade;

// ── 输入、导航与选择 ──────────────────────────────────────────────
export 'package:prism_ui/bar_item_presence.dart'
    show BarItemGlyph, BarItemPresence;
export 'package:prism_ui/connected_button.dart'
    show ConnectedButton, ConnectedButtonBar, ConnectedButtonGroup;
export 'package:prism_ui/foot_bar.dart' show FloatingFootBar;
export 'package:prism_ui/search_field.dart' show SearchField;
export 'package:prism_ui/segmented_control.dart' show SegmentedControl;
export 'package:prism_ui/selection_mark.dart'
    show SelectionBadge, SelectionCheck;
export 'package:prism_ui/text_loupe.dart' show TextLoupe;

// ── 状态与反馈 ────────────────────────────────────────────────────
export 'package:prism_ui/banner.dart' show BannerHost, BannerLevel;
export 'package:prism_ui/loading.dart' show ActivityPresence, LoadingBar;
export 'package:prism_ui/null_status.dart'
    show EmptyIllustration, NullStatus, NullStatusSwitcher;
export 'package:prism_ui/skeleton.dart' show SkeletonPill, SkeletonText;

// ── 图标 ──────────────────────────────────────────────────────────
export 'package:prism_ui/icons/animated_glyph.dart' show AnimatedGlyph;
export 'package:prism_ui/icons/caption_icon.dart'
    show CaptionGlyph, CaptionIcon;
export 'package:prism_ui/icons/icons.dart' show Glyph, GlyphIcon, Glyphs;

// ── 形状形变（M3 形变动画）────────────────────────────────────────
// prism 的 `shapes/` 与已透出的 `material_new_shapes` 整组撞名
// （`CornerRounding` / `Cubic` / `Feature` / `Point` / `MaterialShapes`），
// 故整组不进 barrel；需要时由调用方直接
// `import 'package:prism_ui/shapes/shapes.dart'` 并加前缀。

// ── 动效补充（VenireMotion 为唯一真源，这里取 prism 补充原语）─────
export 'package:prism_ui/motion.dart'
    show
        SpringCurve,
        dropletSpring,
        fadeTabCurve,
        fadeTabDuration,
        frameIntervalOf,
        riseAndFall;
