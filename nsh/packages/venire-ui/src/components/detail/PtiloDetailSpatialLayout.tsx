import { computed, Scroll, signal, Text, View, type JSX } from "nsh";
import { Button, Icon, IconButton } from "nsh-m3";
import { ARROW_BACK, PERSON } from "nsh-m3/icons/rounded";
import { tr } from "../../i18n/nsh_i18n";
import { buildVenireTransitionStyle, useVenireMotionRole } from "../expressive/expressive_motion";
import { restingAxes, type DetailAxes, type DetailGestures } from "./detail_gestures";
import { computeMainMediaSafeBounds, SpatialAdaptiveEngine, SpatialBentoTopology } from "./bento_spatial_parity";
import type { PtiloDetailModuleId } from "./detail_customizer_contract";
import { rossiPreviewHeight } from "./rossi_detail_layout";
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
  renderCard: (id: PtiloDetailModuleId) => JSX.Element;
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
  const transition = (properties: string) => props.projection().settle
    ? buildVenireTransitionStyle(motion(), properties) : {};
  const axes = () => props.projection().axes;
  const layout = (pose?: DetailAxes) => inspectorGeometry(
    size().width, size().height, props.resolution, props.count, pose, props.coverAspectRatio,
  );
  const base = computed(() => layout());
  const side = computed(() => base().isSideFirstLayout);
  const wings = computed(() => base().bentoTopology === SpatialBentoTopology.flankingThreeColumn);
  const split = computed(() => side()
    ? base().bentoTopology === SpatialBentoTopology.leftHeroDualBento
    : size().width >= 680);
  const geometry = computed(() => layout(axes()));
  const foldComments = computed(() => axes().fold_comments || axes().flip > 0.35);
  const ordered = computed(() => {
    const ids = props.order();
    return foldComments() && ids.includes("comments")
      ? ["comments" as const, ...ids.filter(id => id !== "comments")] : ids;
  });
  const stripHeight = props.count > 1 ? 66 : 0;
  const frameHeight = computed(() => {
    const { width, height } = size();
    const available = height - stripHeight;
    if (side()) return Math.max(96, available - 12);
    const percent = props.previewPercent?.();
    if (percent !== undefined) return rossiPreviewHeight(height, stripHeight, percent);
    // The summary ratio can be missing or belong to another page. Supply
    // a ceiling here and let the focused photo determine its own height.
    const target = props.immersive() ? available - 84
      : props.compactSheet() ? height * 0.28
      : props.count > 1 ? computeMainMediaSafeBounds({
          availableWidthDp: width, availableHeightDp: height,
          imageAspectRatio: base().mediaRect.width / base().mediaRect.height,
        }).maxHeightDp
      : base().mediaRect.height;
    return Math.max(96, Math.min(available - 145, target));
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
    const ceiling = frameHeight() + stripHeight;
    if (!expansion()) return ceiling;
    const full = Math.min(ceiling, restingHeight() || ceiling);
    const dock = props.collapsedDock || props.count > 1 ? 0 : Math.min(60, full);
    return Math.max(0, full + (dock - full) * expansion());
  });
  const mediaHeight = computed(() => side() ? frameHeight() : Math.max(60, viewport() - stripHeight));
  const drawerWidth = computed(() => side() ? 0 : geometry().sidePanelRect.width);
  const drawerVisible = computed(() => drawerWidth() > 0);
  const showRestore = computed(() => !side() && (axes().show_restore || geometry().showUnifiedCollapsePill) && dockAlpha() < 0.85);
  const framelessBottom = computed(() => !side() && split());
  const showSideExpandPill = computed(() => side() && (axes().x > 0.5 || base().sidePanelRect.width < 208));
  const leading = (id: PtiloDetailModuleId) =>
    id === "identity" || id === "stats" || id === "artistMore" || id === "tabs" || (side() && id === "tags");
  const column = (group: "all" | "first" | "last") => {
    let offset = 0;
    const content = props.gestures.bindings("content", () => offset <= 0);
    return (
      <Scroll testID={`detail-column-${group}`} class="flex-1" style={{minWidth: 0}}
        {...content} onScroll={e => {
          const previous = offset;
          offset = e.offset.y;
          const extent = Math.max(0, e.contentSize.height - e.size.height);
          if (offset !== previous) {
            props.gestures.contentScroll(offset, extent);
            props.onDetailScroll?.(previous, offset, extent, false);
          }
        }}>
        <View class="gap-[10px] px-[10px] pt-[6px] pb-[70px]">
          {group !== "last" ? props.header() : null}
          {ordered().map(id => group === "all" || leading(id) === (group === "first")
            ? props.renderCard(id) : null)}
          {group !== "first" && !showRestore() && props.footer ? props.footer : null}
        </View>
      </Scroll>
    );
  };
  const moving = () => axes().shift !== 0 || geometry().flipTiltDegrees > 0;
  const canvas = props.gestures.bindings("canvas");
  const strip = props.gestures.bindings("strip");
  const drawer = props.gestures.bindings("drawer");
  return (
    <View class="flex-1 relative overflow-hidden" testID="detail-spatial-layout"
      onLayout={e => {
        const {width, height} = e.bounds.size;
        if (width > 0 && height > 0) {
          if (width !== size().width || height !== size().height) size.set({width, height});
          props.gestures.layout(width, height, side());
        }
      }}
      style={{flexDirection: side() ? props.swap() ? "row-reverse" : "row" : "column"}}>
      {wings() ? <View style={{width: base().leftWingPanelRect.width}}>{column("first")}</View> : null}
      {!side() && dockAlpha() > 0.02 && props.collapsedDock ? (
        <View
          testID="detail-collapsed-dock-bar"
          class="shrink-0 px-[10px] pt-[8px] pb-[4px]"
          {...strip}
          style={{
            opacity: dockAlpha(),
            ...transition("opacity"),
          }}
        >
          {props.collapsedDock()}
        </View>
      ) : null}
      <View testID="detail-spatial-media" class="justify-center overflow-hidden" {...canvas}
        onLayout={e => {
          if (!side() && !expansion() && e.bounds.size.height > 0) restingHeight.set(e.bounds.size.height);
        }}
        style={{
          ...(side() ? {flex: 1, minWidth: 0} : {flexShrink: 0, maxHeight: viewport()}),
          opacity: mediaAlpha(),
          transformOrigin: "50% 8%",
          transform: motion().enableSpatialTransform && moving() ? [
            { perspective: 667 }, { rotateX: -geometry().flipTiltDegrees }, { translateX: axes().shift },
          ] : [],
          ...transition("transform, max-height, opacity"),
        }}>
        {props.renderMedia(mediaHeight)}
      </View>
      {!side() && props.belowImageTabs ? (
        <View testID="detail-below-image-tabs" class="shrink-0 px-[10px] pt-[4px] pb-[2px]" {...strip}>
          {props.belowImageTabs()}
        </View>
      ) : null}
      <View testID="detail-spatial-panel" class="overflow-hidden"
        style={{
          ...(side() ? {width: base().sidePanelRect.width} : {flex: 1, minHeight: 0}),
          backgroundColor: framelessBottom() ? "transparent" : props.scheme().surfaceContainerLow,
          borderTopLeftRadius: side() || framelessBottom() ? 0 : 26,
          borderTopRightRadius: side() || framelessBottom() ? 0 : 26,
          borderTopWidth: !side() && !framelessBottom() ? 1 : 0,
          borderColor: detailHexAlpha(props.scheme().outlineVariant, 0.22),
        }}>
        {side() && props.belowImageTabs ? props.belowImageTabs() : null}
        <View testID="detail-gesture-strip" {...strip}>{props.toolbar}</View>
        <View class="flex-1 flex-row">
          {split() ? column("first") : null}
          {column(split() || wings() ? "last" : "all")}
        </View>
      </View>
      {drawerVisible() ? (
        <View class="absolute left-0 overflow-hidden" testID="detail-artist-drawer"
          {...drawer} style={{ width: drawerWidth(), top: 0, bottom: 0,
            backgroundColor: detailHexAlpha(props.scheme().surfaceContainerLow, 0.96),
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
              {props.renderCard("identity")}
              {props.renderCard("artistMore")}
              {props.renderCard("related")}
              {props.renderCard("stats")}
            </View>
          </Scroll>
        </View>
      ) : null}
      {showSideExpandPill() ? (
        <View
          testID="ptilo_detail_expand_side_pill"
          accessibilityLabel={tr("detail.sidebar_expand_detail")}
          onPress={props.gestures.collapse}
          class="absolute right-[12px] rounded-full flex-row items-center gap-[6px] px-[14px] py-[10px]"
          style={{
            cursor: "pointer",
            top: "46%",
            backgroundColor: detailHexAlpha(props.scheme().primaryContainer, 0.94),
            borderWidth: 1,
            borderColor: detailHexAlpha(props.scheme().primary, 0.24),
          }}
        >
          <DetailGlyph name="back" size={16} color={() => props.scheme().onPrimaryContainer} />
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
  );
}
