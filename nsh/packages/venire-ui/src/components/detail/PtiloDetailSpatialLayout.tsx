import { computed, Scroll, signal, Text, View, type JSX } from "nsh";
import { Button } from "nsh-m3";
import { tr } from "../../i18n/nsh_i18n";
import { buildVenireTransitionStyle, useVenireMotionRole } from "../expressive/expressive_motion";
import { restingAxes, type DetailAxes, type DetailGestures } from "./detail_gestures";
import { computeMainMediaSafeBounds, SpatialAdaptiveEngine, SpatialBentoTopology } from "./bento_spatial_parity";
import type { PtiloDetailModuleId } from "./detail_customizer_contract";
import { rossiPreviewHeight } from "./rossi_detail_layout";
import type { VenireDetailScheme } from "./detail_tokens";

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
  renderMedia: (height: () => number) => JSX.Element;
  toolbar: JSX.Element;
  header: () => JSX.Element;
  footer: JSX.Element;
  previewPercent?: () => number | undefined;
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
  const foldComments = computed(() => axes().flip > 0.35);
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
  const viewport = computed(() => {
    const ceiling = frameHeight() + stripHeight;
    if (!expansion()) return ceiling;
    const full = Math.min(ceiling, restingHeight() || ceiling);
    const dock = props.count > 1 ? 0 : Math.min(60, full);
    return full + (dock - full) * expansion();
  });
  const mediaHeight = computed(() => side() ? frameHeight() : Math.max(60, viewport() - stripHeight));
  const drawerWidth = computed(() => side() ? 0 : geometry().sidePanelRect.width);
  const drawerVisible = computed(() => drawerWidth() > 0);
  const showRestore = computed(() => !side() && geometry().showUnifiedCollapsePill);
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
          if (offset !== previous) props.onDetailScroll?.(previous, offset,
            Math.max(0, e.contentSize.height - e.size.height), false);
        }}>
        <View class="gap-[10px] px-[10px] pt-[6px] pb-[70px]">
          {group !== "last" ? props.header() : null}
          {ordered().map(id => group === "all" || leading(id) === (group === "first")
            ? props.renderCard(id) : null)}
          {group !== "first" && !showRestore() ? props.footer : null}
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
      <View testID="detail-spatial-media" class="justify-center overflow-hidden" {...canvas}
        onLayout={e => {
          if (!side() && !expansion() && e.bounds.size.height > 0) restingHeight.set(e.bounds.size.height);
        }}
        style={{
          ...(side() ? {flex: 1, minWidth: 0} : {flexShrink: 0, maxHeight: viewport()}),
          transformOrigin: "50% 8%",
          transform: motion().enableSpatialTransform && moving() ? [
            { perspective: 667 }, { rotateX: -geometry().flipTiltDegrees }, { translateX: axes().shift },
          ] : [],
          ...transition("transform, max-height"),
        }}>
        {props.renderMedia(mediaHeight)}
      </View>
      <View testID="detail-spatial-panel" class="overflow-hidden"
        style={{
          ...(side() ? {width: base().sidePanelRect.width} : {flex: 1, minHeight: 0}),
          backgroundColor: props.scheme().surfaceContainerLow,
          borderTopLeftRadius: side() ? 0 : 26, borderTopRightRadius: side() ? 0 : 26,
        }}>
        <View testID="detail-gesture-strip" {...strip}>{props.toolbar}</View>
        <View class="flex-1 flex-row">
          {split() ? column("first") : null}
          {column(split() || wings() ? "last" : "all")}
        </View>
      </View>
      {drawerVisible() ? (
        <View class="absolute left-0 overflow-hidden" testID="detail-artist-drawer"
          {...drawer} style={{ width: drawerWidth(), top: 0, bottom: 0,
            backgroundColor: props.scheme().surfaceContainerLow,
            borderTopRightRadius: drawerWidth() < size().width ? 26 : 0,
            borderBottomRightRadius: drawerWidth() < size().width ? 26 : 0,
            ...transition("width") }}>
          <Scroll class="flex-1" style={{minWidth: Math.min(280, size().width)}}>
            <View class="gap-[10px] px-[10px] pt-[6px] pb-[70px]">
              <View class="items-end">
                <Button testID="detail-artist-drawer-close" variant="tonal"
                  label={tr("detail.sidebar_collapse")} onPress={props.gestures.closeArtist} />
              </View>
              {props.renderCard("identity")}
              {props.renderCard("artistMore")}
              {props.renderCard("related")}
              {props.renderCard("stats")}
            </View>
          </Scroll>
        </View>
      ) : null}
      {axes().cue > 0.04 ? (
        <View testID="detail-reader-cue" class="absolute right-0 rounded-l-full px-[14px] py-[10px]"
          style={{pointerEvents: "none", top: "48%", backgroundColor: props.scheme().primaryContainer,
            transform: [{translateX: 24 * (1 - axes().cue)}]}}>
          <Text style={{color: props.scheme().onPrimaryContainer}}>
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
