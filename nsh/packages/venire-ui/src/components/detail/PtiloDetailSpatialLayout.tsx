import { Scroll, signal, View, type JSX } from "nsh";
import { SpatialAdaptiveEngine, SpatialBentoTopology } from "./bento_spatial_parity";
import type { PtiloDetailModuleId } from "./detail_customizer_contract";
import type { VenireDetailScheme } from "./detail_tokens";

export function inspectorGeometry(width: number, height: number, resolution: string, count: number) {
  const [w, h] = resolution.split(/[×x]/).map(Number);
  return SpatialAdaptiveEngine.computeLayout({
    canvasWidth: width, canvasHeight: height,
    imageAspectRatio: w > 0 && h > 0 ? w / h : 1,
    isCompactScreen: width < 640, isMultiPage: count > 1,
    thumbnailBarHeight: count > 1 ? 0 : 60,
  });
}

// Flutter _buildSideFirstLayout and _buildStackedSpatialLayout partition the
// same ordered cards. Measure the inspector itself, including after a dock drag.
export function PtiloDetailSpatialLayout(props: {
  resolution: string;
  count: number;
  scheme: () => VenireDetailScheme;
  order: () => readonly PtiloDetailModuleId[];
  renderCard: (id: PtiloDetailModuleId) => JSX.Element;
  renderMedia: (height: number) => JSX.Element;
  toolbar: JSX.Element;
  header: () => JSX.Element;
  footer: JSX.Element;
  compactSheet: () => boolean;
  immersive: () => boolean;
  swap: () => boolean;
}) {
  const size = signal({width: 390, height: 800});
  const geometry = () => inspectorGeometry(size().width, size().height, props.resolution, props.count);
  const side = () => geometry().isSideFirstLayout;
  const wings = () => geometry().bentoTopology === SpatialBentoTopology.flankingThreeColumn;
  const split = () => side()
    ? geometry().bentoTopology === SpatialBentoTopology.leftHeroDualBento
    : size().width >= 680;
  const mediaHeight = () => {
    const { height } = size();
    const width = side() ? size().width - geometry().sidePanelRect.width - geometry().leftWingPanelRect.width : size().width;
    const strip = props.count > 1 && width < 640 ? 66 : 0;
    const available = height - strip;
    if (side()) return Math.max(96, available - 12);
    const target = props.immersive() ? available - 84
      : props.compactSheet() ? height * 0.28 : geometry().mediaRect.height;
    return Math.max(96, Math.min(available - 145, target));
  };
  const leading = (id: PtiloDetailModuleId) =>
    id === "identity" || id === "stats" || id === "artistMore" || id === "tabs" || (side() && id === "tags");
  const column = (group: "all" | "first" | "last") => (
    <Scroll testID={`detail-column-${group}`} class="flex-1" style={{minWidth: 0}}>
      <View class="gap-[10px] px-[10px] pt-[6px] pb-[70px]">
        {group !== "last" ? props.header() : null}
        {props.order().map(id => group === "all" || leading(id) === (group === "first")
          ? props.renderCard(id) : null)}
        {group !== "first" ? props.footer : null}
      </View>
    </Scroll>
  );
  return (
    <View class="flex-1 overflow-hidden" testID="detail-spatial-layout"
      onLayout={e => {
        const {width, height} = e.bounds.size;
        if (width > 0 && height > 0 && (width !== size().width || height !== size().height)) {
          size.set({width, height});
        }
      }}
      style={{flexDirection: side() ? props.swap() ? "row-reverse" : "row" : "column"}}>
      {wings() ? <View style={{width: geometry().leftWingPanelRect.width}}>{column("first")}</View> : null}
      <View testID="detail-spatial-media" class="justify-center overflow-hidden"
        style={side() ? {flex: 1, minWidth: 0} : {flexShrink: 0}}>
        {props.renderMedia(mediaHeight())}
      </View>
      <View testID="detail-spatial-panel" class="overflow-hidden"
        style={{
          ...(side() ? {width: geometry().sidePanelRect.width} : {flex: 1, minHeight: 0}),
          backgroundColor: props.scheme().surfaceContainerLow,
          borderTopLeftRadius: side() ? 0 : 26, borderTopRightRadius: side() ? 0 : 26,
        }}>
        {props.toolbar}
        <View class="flex-1 flex-row">
          {split() ? column("first") : null}
          {column(split() || wings() ? "last" : "all")}
        </View>
      </View>
    </View>
  );
}
