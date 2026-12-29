/**
 * Thin responsive stage container backed by `PtiloResponsiveMediaLayout.ts`.
 * Positions the unobstructed media stage, fitted media frame, and optional
 * sidebar slot using dynamic `useVenireExpressiveTheme()` semantic tokens.
 */

import { Text, View } from "nsh";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  computeResponsiveMediaLayout,
  describeResponsiveMediaLayout,
  type PtiloResponsiveMediaLayoutInput,
  type PtiloResponsiveMediaLayoutResult,
} from "./PtiloResponsiveMediaLayout";

export interface PtiloResponsiveMediaStageProps
  extends PtiloResponsiveMediaLayoutInput {
  readonly testID?: string;
  readonly showLayoutBadge?: boolean;
  readonly media?: unknown;
  readonly sidebar?: unknown;
  readonly children?: unknown;
  readonly onLayoutComputed?: (result: PtiloResponsiveMediaLayoutResult) => void;
}

export function PtiloResponsiveMediaStage(props: PtiloResponsiveMediaStageProps) {
  const theme = useVenireExpressiveTheme();
  const c = () => theme().colors;

  const layout = computeResponsiveMediaLayout({
    viewportWidth: props.viewportWidth,
    viewportHeight: props.viewportHeight,
    mediaWidth: props.mediaWidth,
    mediaHeight: props.mediaHeight,
    sidebarForm: props.sidebarForm,
    sidebarWidth: props.sidebarWidth,
    floatingAnchor: props.floatingAnchor,
    autoYieldByOrientation: props.autoYieldByOrientation,
    safeInsets: props.safeInsets,
    gap: props.gap,
    chromeTopOffset: props.chromeTopOffset,
    chromeBottomOffset: props.chromeBottomOffset,
    autoAdaptNarrowWidth: props.autoAdaptNarrowWidth,
    isPhone: props.isPhone,
    minScale: props.minScale,
    maxScale: props.maxScale,
    allowUpscale: props.allowUpscale,
  });

  if (props.onLayoutComputed) {
    props.onLayoutComputed(layout);
  }

  const relativeMediaX = Math.max(0, layout.mediaRect.x - layout.stageRect.x);
  const relativeMediaY = Math.max(0, layout.mediaRect.y - layout.stageRect.y);
  const showSideSlot =
    Boolean(props.sidebar) && layout.effectiveSidebarForm !== "floatingCenter";

  return (
    <View
      testID={props.testID ?? "ptilo_responsive_media_stage"}
      accessibilityLabel={describeResponsiveMediaLayout(layout)}
      style={{
        position: "relative",
        width: props.viewportWidth,
        height: props.viewportHeight,
        backgroundColor: c().surface,
        overflow: "hidden",
      }}
    >
      <View
        testID="ptilo_responsive_stage_bounds"
        style={{
          position: "absolute",
          left: layout.stageRect.x,
          top: layout.stageRect.y,
          width: layout.stageRect.width,
          height: layout.stageRect.height,
          overflow: "hidden",
        }}
      >
        <View
          testID="ptilo_responsive_media_frame"
          style={{
            position: "absolute",
            left: relativeMediaX,
            top: relativeMediaY,
            width: layout.mediaRect.width,
            height: layout.mediaRect.height,
            borderRadius: 14,
            backgroundColor: c().surfaceContainerLow,
            overflow: "hidden",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {props.media ?? props.children}
        </View>
      </View>

      {showSideSlot ? (
        <View
          testID="ptilo_responsive_sidebar_slot"
          style={{
            position: "absolute",
            left: layout.sidebarRect.x,
            top: layout.sidebarRect.y,
            width: layout.sidebarRect.width,
            height: layout.sidebarRect.height,
            borderRadius: 20,
            backgroundColor: c().surfaceContainerLow,
            borderWidth: 1,
            borderColor: c().outlineVariant,
            overflow: "hidden",
          }}
        >
          {props.sidebar}
        </View>
      ) : null}

      {Boolean(props.showLayoutBadge) ? (
        <View
          testID="ptilo_responsive_layout_badge"
          style={{
            position: "absolute",
            left: layout.stageRect.x + 8,
            top: layout.stageRect.y + 8,
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 999,
            backgroundColor: c().secondaryContainer,
          }}
        >
          <Text
            style={{
              fontSize: 11,
              fontWeight: "600",
              color: c().onSecondaryContainer,
            }}
          >
            {describeResponsiveMediaLayout(layout)}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
