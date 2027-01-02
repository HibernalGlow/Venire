import { SystemMaterial } from "../chrome/system_material";
import { computed, Scroll, signal, Text, View, type JSX } from "nsh";
import { Button, Icon, IconButton } from "nsh-m3";
import { ARROW_BACK, PERSON } from "nsh-m3/icons/rounded";
import { tr } from "../../i18n/nsh_i18n";
import { buildVenireTransitionStyle, useVenireMotionRole } from "../expressive/expressive_motion";
import { restingAxes, type DetailAxes, type DetailGestures } from "./detail_gestures";
import { computeMainMediaSafeBounds, SpatialAdaptiveEngine, SpatialBentoTopology } from "./bento_spatial_parity";
import type { PtiloDetailModuleId } from "./detail_customizer_contract";
import { rossiPreviewHeight } from "./rossi_detail_layout";
import { detailColumnModules, foldedMediaHeight, stackedDetailModules } from "./PtiloDetailSpatialMetrics";
import { DetailStageContext } from "./PtiloDetailStageContext";
import { DetailGlyph } from "./DetailGlyph";
import { detailHexAlpha, type VenireDetailScheme } from "./detail_tokens";

export function inspectorGeometry(width: number, height: number, resolution: string, count: number, axes = restingAxes, coverAspectRatio = 1) {
  const [w, h] = resolution.split(/[×x]/).map(Number);
  return SpatialAdaptiveEngine.computeLayout({
    expandX: axes.x, expandY: axes.y, flipProgress: axes.flip,
    canvasWidth: width, canvasHeight: height,
    imageAspectRatio: w > 0 && h > 0 ? w / h : coverAspectRatio,
    isCompactScreen: width < 640, isMultiPage: count > 1,
    thumbnailBarHeight: count > 1 ? 0 : 60,
  });
}

// Flutter _buildSideFirstLayout and _buildStackedSpatialLayout partition the
// same ordered cards. Measure the inspector itself, including after a dock drag.
export function PtiloDetailSpatialLayout(props: {
  resolution: string;
  coverAspectRatio?: number;
  count: number;
  scheme: () => VenireDetailScheme;
  order: () => readonly PtiloDetailModuleId[];
  moduleFrame?: () => number;
  comic?: boolean;
  renderCard: (id: PtiloDetailModuleId, showHeader?: () => boolean) => JSX.Element;
  gestures: DetailGestures;
  onDetailScroll?: import("./detail_gestures").DetailScrollListener;
  projection: () => { axes: DetailAxes; settle: boolean };
  restore: () => JSX.Element;
  collapsedDock?: () => JSX.Element | null;
  belowImageTabs?: () => JSX.Element | null;
  renderMedia: (height: () => number) => JSX.Element;
  toolbar: JSX.Element;
  header: () => JSX.Element;
  footer?: JSX.Element;
  previewPercent?: () => number | undefined;
  onOpenArtist?: () => void;
  compactSheet: () => boolean;
  immersive: () => boolean;
  swap: () => boolean;
}) {
  const size = signal({width: 390, height: 800});
  const motion = useVenireMotionRole("overlaySheet");
  const material = SystemMaterial();
  const transition = (properties: string) => props.projection().settle
    ? buildVenireTransitionStyle(motion(), properties) : {};
  const axes = () => props.projection().axes;
  const layout = (pose?: DetailAxes) => inspectorGeometry(
    size().width, size().height, props.resolution, props.count, pose, props.coverAspectRatio,
  );
  const base = computed(() => layout());
  const side = computed(() => base().isSideFirstLayout);
  const geometry = computed(() => layout(axes()));
  const panelWidth = computed(() => geometry().sidePanelRect.width);
  const wings = computed(() => base().bentoTopology === SpatialBentoTopology.flankingThreeColumn &&
    geometry().leftWingPanelRect.width >= 208);
  const split = computed(() => side()
    ? base().bentoTopology === SpatialBentoTopology.leftHeroDualBento && panelWidth() >= 460
    : !props.compactSheet() && geometry().bottomPanelRect.width >= 680);
  const foldComments = computed(() => axes().fold_comments);
  const tabsHeight = signal(0);
  const stripHeight = () => props.count > 1 ? 66 : 0;
  const frameHeight = computed(() => {
    const { width, height } = size();
    const available = height - stripHeight();
    if (side()) return Math.max(96, available - 16 - (props.belowImageTabs ? tabsHeight() : 0));
    const percent = props.previewPercent?.();
    if (percent !== undefined) return rossiPreviewHeight(height, stripHeight(), percent);
    // The summary ratio can be missing or belong to another page. Supply
    // a ceiling here and let the focused photo determine its own height.
    const target = props.immersive() ? available - 84
      : props.compactSheet() ? height * 0.28
      : props.count > 1 ? computeMainMediaSafeBounds({
          availableWidthDp: width, availableHeightDp: height,
          imageAspectRatio: base().mediaRect.width / base().mediaRect.height,
        }).maxHeightDp
      : base().mediaRect.height;
    return Math.max(96, Math.min(available - (props.immersive() ? 84 : 145), target));
  });
  // Keep the pager mounted, including when the last few pixels fold away.
  // Dragging back can then resume from the same page and decoded image.
  // The ceiling can be far taller than a landscape page. Start from
  // the measured resting frame so the first wheel tick already moves it.
  const restingHeight = signal(0);
  const expansion = computed(() => Math.max(axes().y, axes().flip));
  const dockAlpha = computed(() => (side() ? 0 : axes().dock_alpha));
  const mediaAlpha = computed(() => (side() ? 1 : axes().media_alpha));
  const viewport = computed(() => {
    const ceiling = frameHeight() + stripHeight();
    if (side() || !expansion()) return ceiling;
    return foldedMediaHeight(Math.min(ceiling, restingHeight() || ceiling), expansion(), mediaAlpha());
  });
  const mediaHeight = computed(() => side() || dockAlpha() > 0
    ? frameHeight() : Math.max(60, viewport() - stripHeight()));
  const ample = computed(() => geometry().bottomPanelRect.height >= 340 || geometry().stage === "thumbnail");
  const stage = {
    commentLimit: () => wings() ? 260 : side() ? 220 : 200,
    moduleFrame: () => props.moduleFrame?.() ?? 100,
    side,
    expanded: computed(() => !side() && axes().show_restore),
    artistOpen: computed(() => !side() && axes().x >= 0.1),
    compactComments: computed(() => !side() && !ample() && !foldComments()),
    mediaVisible: computed(() => viewport() > 0),
  };
  const drawerWidth = computed(() => side() ? 0 : geometry().sidePanelRect.width);
  const drawerVisible = computed(() => drawerWidth() > 0);
  // _buildTopThumbnailDockBar is a single-artwork cover. Multi-page works
  // keep the existing restore pill and resume the current page, never page 1.
  const useDock = computed(() => props.count === 1 && !!props.collapsedDock && dockAlpha() > 0.02);
  const showRestore = computed(() => !side() && (axes().show_restore || geometry().showUnifiedCollapsePill) &&
    (!useDock() || dockAlpha() < 0.85));
  const framelessBottom = computed(() => !side() && split());
  const showSideExpandPill = computed(() => side() && (axes().x > 0.5 || panelWidth() < 208));
  const showHeader = computed(() => side() || props.comic === true || props.count > 1 ||
    geometry().stage !== "thumbnail" || !useDock());
  const shelvesVisible = computed(() => axes().x < 0.25);
  const ordered = computed(() => side() || props.comic === true ? props.order()
    : stackedDetailModules(props.order(), shelvesVisible() ? 0 : 1, split(), ample()));
  const column = (group: "all" | "first" | "last") => {
    const cards = computed(() => detailColumnModules(ordered(), group, side(), foldComments()));
    let offset = 0;
    const content = props.gestures.bindings("content", () => offset <= 0);
    return (
      <Scroll testID={`detail-column-${group}`} class="flex-1" style={{minWidth: 0, flexGrow: side() && split() ? group === "first" ? 48 : 52 : 1}}
        {...content} onScroll={e => {
          const previous = offset;
          offset = e.offset.y;
          const extent = Math.max(0, e.contentSize.height - e.size.height);
          if (offset !== previous) {
            props.gestures.contentScroll(offset, extent);
            props.onDetailScroll?.(previous, offset, extent, false);
          }
        }}>
        <View style={{gap:10,paddingHorizontal:10,paddingTop:8,paddingBottom:side() ? 16 : 64,minWidth:0}}>
          {group !== "last" ? props.header() : null}
          <Each of={cards()}>{id => props.renderCard(id(), showHeader)}</Each>
          {group !== "first" && !showRestore() && props.footer ? props.footer : null}
        </View>
      </Scroll>
    );
  };
  const inspector = () => material.splitDetail() ? material.paint("inspector", props.scheme().surfaceContainerLow) : undefined;
  const moving = () => axes().shift !== 0 || geometry().flipTiltDegrees > 0;
  const canvas = props.gestures.bindings("canvas");
  const strip = props.gestures.bindings("strip");
  const drawer = props.gestures.bindings("drawer");
  return (
    <DetailStageContext.Provider value={stage}>
    <View class="flex-1 relative overflow-hidden" testID="detail-spatial-layout"
      onLayout={e => {
        const {width, height} = e.bounds.size;
        if (width > 0 && height > 0) {
          if (width !== size().width || height !== size().height) size.set({width, height});
          props.gestures.layout(width, height, side());
        }
      }}
      style={{
        flexDirection: side() ? props.swap() ? "row-reverse" : "row" : "column",
        // Once the canvas folds away, its transparency must not show through
        // the rounded corners of an opaque inspector.
        backgroundColor: !stage.mediaVisible() && material.splitDetail() && material.opacity("inspector") >= 100
          ? props.scheme().surface : undefined,
      }}>
      {wings() ? <View style={{width: geometry().leftWingPanelRect.width, backgroundColor: inspector()}}>{column("first")}</View> : null}
      {useDock() && !geometry().thumbnailMergedIntoSidePanel ? (
        <View
          testID="detail-collapsed-dock-bar"
          class="shrink-0 px-[12px] pt-[6px] pb-[4px] overflow-hidden"
          {...strip}
          style={{
            backgroundColor: inspector(),
            height: 64 * dockAlpha(),
            opacity: dockAlpha(),
            ...transition("height, opacity"),
          }}
        >
          {props.collapsedDock?.()}
        </View>
      ) : null}
      <View testID="detail-spatial-media" class="justify-center overflow-hidden" {...canvas}
        accessibilityElementsHidden={!stage.mediaVisible()}
        onLayout={e => {
          if (!side() && !expansion() && e.bounds.size.height > 0) restingHeight.set(e.bounds.size.height);
        }}
        style={{
          ...(side() ? {flex: 1, minWidth: 0, padding: 8} : {
            flexShrink: 0, minHeight: 0, maxHeight: viewport(),
            height: expansion() > 0 ? viewport() : undefined,
            marginLeft: size().width < 640 ? 0 : drawerWidth(),
          }),
          pointerEvents: stage.mediaVisible() ? "auto" : "none",
          backgroundColor: material.splitDetail() ? material.paint("canvas", props.scheme().surface) : undefined,
          opacity: mediaAlpha(),
          transformOrigin: "50% 8%",
          transform: motion().enableSpatialTransform && moving() ? [
            { perspective: 667 }, { rotateX: -geometry().flipTiltDegrees }, { translateX: axes().shift },
          ] : [],
          ...transition("transform, height, max-height, opacity"),
        }}>
        {props.renderMedia(mediaHeight)}
        {side() && props.belowImageTabs ? (
          <View testID="detail-below-image-tabs" class="shrink-0" {...strip}
            onLayout={e => tabsHeight.set(e.bounds.size.height)}>{props.belowImageTabs()}</View>
        ) : null}
      </View>
      <View testID="detail-spatial-panel" class="overflow-hidden"
        style={{
          ...(side() ? {width: panelWidth() >= 208 ? panelWidth() : 0, flexShrink: 0}
            : {flex: 1, minHeight: 0, marginLeft: size().width < 640 ? 0 : drawerWidth()}),
          ...transition("width, margin-left"),
          backgroundColor: inspector() ?? (framelessBottom() ? "transparent" : props.scheme().surfaceContainerLow),
          borderTopLeftRadius: side() || framelessBottom() ? 0 : dockAlpha() > 0.85 ? 24 : 26,
          borderTopRightRadius: side() || framelessBottom() ? 0 : dockAlpha() > 0.85 ? 24 : 26,
          borderTopWidth: !side() && !framelessBottom() ? 1 : 0,
          borderColor: detailHexAlpha(props.scheme().outlineVariant, 0.22),
        }}>
        {!side() && props.belowImageTabs ? (
          <View testID="detail-below-image-tabs" class="shrink-0" style={{backgroundColor: inspector()}} {...strip}>{props.belowImageTabs()}</View>
        ) : null}
        <View testID="detail-gesture-strip" class="shrink-0" {...strip}>{props.toolbar}</View>
        <View class="flex-1 flex-row">
          {split() ? column("first") : null}
          {column(split() || wings() ? "last" : "all")}
        </View>
      </View>
      {drawerVisible() ? (
        <View class="absolute left-0 overflow-hidden" testID="detail-artist-drawer"
          {...drawer} style={{ width: drawerWidth(), top: 0, bottom: 0,
            backgroundColor: inspector() ?? detailHexAlpha(props.scheme().surfaceContainerLow, 0.96),
            borderTopRightRadius: drawerWidth() < size().width ? 26 : 0,
            borderBottomRightRadius: drawerWidth() < size().width ? 26 : 0,
            borderRightWidth: drawerWidth() < size().width ? 1 : 0,
            borderColor: detailHexAlpha(props.scheme().outlineVariant, 0.24),
            ...transition("width") }}>
          <Scroll class="flex-1" style={{minWidth: Math.min(280, size().width)}}>
            <View style={{ paddingLeft: 12, paddingRight: 12, paddingTop: 14, paddingBottom: 68, gap: 10 }}>
              <View testID="detail-artist-drawer-header" class="flex-row items-center gap-[6px]">
                <Icon source={PERSON} size={16} color={props.scheme().primary} />
                <Text
                  class="flex-1 text-[14px] leading-[20px] font-extrabold"
                  style={{ color: props.scheme().onSurface, minWidth: 0, textOverflow: "ellipsis" }}
                >
                  {tr("detail.artist_and_attrs")}
                </Text>
                {props.onOpenArtist ? (
                  <Button
                    testID="detail-artist-drawer-homepage"
                    variant="text"
                    size="small"
                    label={tr("detail.artist_homepage")}
                    onPress={props.onOpenArtist}
                  />
                ) : null}
                <IconButton
                  testID="detail-artist-drawer-close"
                  variant="tonal"
                  size="small"
                  accessibilityLabel={tr("detail.sidebar_collapse")}
                  onPress={props.gestures.closeArtist}
                >
                  <Icon source={ARROW_BACK} size={16} color={props.scheme().onSecondaryContainer} />
                </IconButton>
              </View>
              {useDock() && geometry().thumbnailMergedIntoSidePanel && dockAlpha() > 0.05 ? props.collapsedDock?.() : null}
              <Each of={props.order().filter(id => id === "identity" || id === "artistMore" || id === "related" || id === "stats")}>
                {id => props.renderCard(id())}
              </Each>
            </View>
          </Scroll>
        </View>
      ) : null}
      {showSideExpandPill() ? (
        <View
          testID="ptilo_detail_expand_side_pill"
          accessibilityLabel={tr("detail.sidebar_expand_detail")}
          onPress={props.gestures.collapse}
          role="button" focusable
          class="absolute rounded-full flex-row items-center gap-[6px] px-[14px] py-[10px]"
          style={{
            cursor: "pointer",
            top: "46%",
            ...(props.swap() ? {left: 12} : {right: 12}),
            backgroundColor: detailHexAlpha(props.scheme().primaryContainer, 0.94),
            borderWidth: 1,
            borderColor: detailHexAlpha(props.scheme().primary, 0.24),
          }}
        >
          <DetailGlyph name={props.swap() ? "chevronRight" : "back"} size={16} color={() => props.scheme().onPrimaryContainer} />
          <Text class="text-[13px] leading-[18px] font-bold" style={{ color: props.scheme().onPrimaryContainer }}>
            {tr("detail.sidebar_expand_detail")}
          </Text>
        </View>
      ) : null}
      {axes().cue > 0.04 ? (
        <View
          testID="detail-reader-cue"
          class="absolute right-0 rounded-l-[24px] flex-row items-center gap-[6px]"
          style={{
            pointerEvents: "none",
            top: "48%",
            paddingLeft: 12,
            paddingTop: 10,
            paddingRight: 16,
            paddingBottom: 10,
            backgroundColor: axes().cue >= 0.42
              ? props.scheme().primaryContainer
              : detailHexAlpha(props.scheme().surfaceContainerHighest, 0.94),
            borderWidth: 1,
            borderRightWidth: 0,
            borderColor: axes().cue >= 0.42
              ? detailHexAlpha(props.scheme().primary, 0.35)
              : detailHexAlpha(props.scheme().outlineVariant, 0.28),
            transform: [{ translateX: 24 * (1 - axes().cue) }],
          }}
        >
          <DetailGlyph
            name="back"
            size={16}
            color={() => axes().cue >= 0.42 ? props.scheme().onPrimaryContainer : props.scheme().onSurface}
          />
          <DetailGlyph
            name="openBook"
            size={15}
            color={() => axes().cue >= 0.42 ? props.scheme().onPrimaryContainer : props.scheme().onSurface}
          />
          <Text
            class="text-[13px] leading-[18px] font-bold"
            style={{ color: axes().cue >= 0.42 ? props.scheme().onPrimaryContainer : props.scheme().onSurface }}
          >
            {axes().cue >= 0.42 ? tr("detail.release_reader") : tr("detail.swipe_reader")}
          </Text>
        </View>
      ) : null}
      {showRestore() ? (
        <View testID="detail-restore-image" class="absolute bottom-[12px]" style={{left: 0, right: 0, alignItems: "center", pointerEvents: "box-none"}}>
          {props.restore()}
        </View>
      ) : null}
    </View>
    </DetailStageContext.Provider>
  );
}
