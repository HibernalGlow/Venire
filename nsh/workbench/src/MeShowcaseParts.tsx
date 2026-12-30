/**
 * Cohesive tile components, sample fixtures, and layout constants extracted from
 * `nsh/workbench/MeShowcase.tsx` to keep the showcase entry file concise.
 */

import { Canvas, Text, View } from "nsh";
import { VenireSuperellipseSurface } from "../../packages/venire-ui/src/components/expressive/VenireSuperellipse";
import {
  FREYA_ME_PLACEMENTS,
  type MeWidgetPlacement,
  type PtiloDownloadTaskSummary,
  type PtiloMeAccountProfile,
} from "../../packages/venire-ui/src/components/me";
import {
  drawMeOrganicBlob,
  getMeScheme,
  meHexAlpha,
  type MeThemePalette,
} from "../../packages/venire-ui/src/components/me/me_tokens";

export const PIXIV_PROFILE: PtiloMeAccountProfile = {
  displayName: "白面鸮工房",
  handle: "ptilopsis_lab",
  userId: "48102934",
  authenticated: true,
  authState: "authenticated",
  avatarInitial: "白",
};

export const SIGNED_OUT_PROFILE: PtiloMeAccountProfile = {
  displayName: "未登录访客",
  authenticated: false,
  authState: "unauthenticated",
  avatarInitial: "访",
};

export const COMPLETED_DOWNLOAD_TASKS: readonly PtiloDownloadTaskSummary[] = [
  {
    taskId: "dl-1",
    title: "CCさくらさん",
    status: "completed",
    progress: 1.0,
    downloadedBytes: Math.round(12.4 * (1 << 20)),
    totalBytes: Math.round(12.4 * (1 << 20)),
    updatedAt: 300,
  },
];

export function placementById(id: string): MeWidgetPlacement {
  return (
    FREYA_ME_PLACEMENTS.find((p) => p.id === id) ?? {
      id,
      cols: 1,
      rows: 1,
      customHeightDp: 156,
      surfaceStyle: "card",
      chromeMode: "ambient",
      shapeToken: "cookie4Sided",
      visible: true,
    }
  );
}

export interface QuickTileProps {
  readonly label: string;
  readonly kind: "history" | "similarity" | "settings";
  readonly isPhone: () => boolean;
  readonly isDark: () => boolean;
  readonly palette: () => MeThemePalette;
  readonly usePrimaryContainer?: boolean;
}

export function MeQuickActionTile(props: QuickTileProps) {
  const s = () => getMeScheme(props.isDark(), props.palette());
  const badgeBg = () =>
    props.usePrimaryContainer ? s().primaryContainer : s().secondaryContainer;
  const badgeFg = () =>
    props.usePrimaryContainer ? s().onPrimaryContainer : s().onSecondaryContainer;

  return (
    <View class="flex-1" accessibilityLabel={props.label} role="button">
      <VenireSuperellipseSurface
        radius={24}
        fillColor={s().surfaceContainerLow}
        borderColor={meHexAlpha(s().outlineVariant, 0.28)}
        borderWidth={1}
        class="flex-1 flex-row items-center gap-[10px]"
        style={{
          paddingHorizontal: props.isPhone() ? 12 : 18,
          paddingVertical: props.isPhone() ? 10 : 12,
        }}
      >
        <View class="w-[34px] h-[34px] items-center justify-center relative">
          <Canvas
            class="absolute left-0 top-0 w-[34px] h-[34px]"
            draw={(cx, sz) => {
              drawMeOrganicBlob(cx, sz.width / 2, sz.height / 2, 16.5, 4, 0.16, Math.PI / 4);
              cx.fillStyle = badgeBg();
              cx.fill();
            }}
          />
          <Canvas
            class="w-[16px] h-[16px]"
            draw={(cx, sz) => {
              const c = sz.width / 2;
              cx.strokeStyle = badgeFg();
              cx.lineWidth = 1.7;
              cx.lineCap = "round";
              cx.lineJoin = "round";
              if (props.kind === "history") {
                cx.beginPath();
                cx.arc(c, c, 5.8, -Math.PI * 0.4, Math.PI * 1.45);
                cx.stroke();
                cx.beginPath();
                cx.moveTo(c, c - 3);
                cx.lineTo(c, c);
                cx.lineTo(c + 2.4, c + 1.4);
                cx.stroke();
              } else if (props.kind === "settings") {
                cx.beginPath();
                cx.arc(c, c, 3.2, 0, Math.PI * 2);
                cx.stroke();
                cx.beginPath();
                cx.arc(c, c, 6, 0, Math.PI * 2);
                cx.setLineDash([2, 2.2]);
                cx.stroke();
                cx.setLineDash([]);
              } else {
                cx.beginPath();
                cx.moveTo(c - 5.5, c - 3);
                cx.lineTo(c + 2, c - 3);
                cx.moveTo(c - 2, c + 3);
                cx.lineTo(c + 5.5, c + 3);
                cx.moveTo(c, c - 5.5);
                cx.lineTo(c, c + 5.5);
                cx.stroke();
              }
            }}
          />
        </View>
        <Text
          class="flex-1 text-[13px] leading-[18px] font-bold truncate"
          style={{ color: s().onSurface }}
        >
          {props.label}
        </Text>
        <Text class="text-[16px] leading-[16px]" style={{ color: s().onSurfaceVariant }}>
          ›
        </Text>
      </VenireSuperellipseSurface>
    </View>
  );
}

export interface DirectEntryProps {
  readonly label: string;
  readonly count: number;
  readonly tone: "primary" | "secondary" | "tertiary" | "muted";
  readonly isPhone: () => boolean;
  readonly isDark: () => boolean;
  readonly palette: () => MeThemePalette;
}

export function MeDirectEntryTile(props: DirectEntryProps) {
  const s = () => getMeScheme(props.isDark(), props.palette());
  const boxBg = () => {
    switch (props.tone) {
      case "primary":
        return s().primaryContainer;
      case "secondary":
        return s().secondaryContainer;
      case "tertiary":
        return s().tertiaryContainer;
      default:
        return s().surfaceContainerHighest;
    }
  };
  const boxFg = () => {
    switch (props.tone) {
      case "primary":
        return s().onPrimaryContainer;
      case "secondary":
        return s().onSecondaryContainer;
      case "tertiary":
        return s().onTertiaryContainer;
      default:
        return s().onSurfaceVariant;
    }
  };
  const size = () => (props.isPhone() ? 30 : 34);

  return (
    <View class="flex-1" accessibilityLabel={`${props.label} ${props.count}`} role="button">
      <VenireSuperellipseSurface
        radius={18}
        fillColor={s().surfaceContainerHigh}
        class="flex-1 flex-row items-center gap-[8px]"
        style={{
          paddingHorizontal: props.isPhone() ? 10 : 14,
          paddingVertical: props.isPhone() ? 8 : 10,
        }}
      >
        <View
          class="items-center justify-center"
          style={{
            width: size(),
            height: size(),
            borderRadius: 11,
            backgroundColor: boxBg(),
          }}
        >
          <Canvas
            class="w-[16px] h-[16px]"
            draw={(cx, sz) => {
              const c = sz.width / 2;
              cx.strokeStyle = boxFg();
              cx.fillStyle = boxFg();
              cx.lineWidth = 1.6;
              cx.lineCap = "round";
              cx.lineJoin = "round";
              if (props.tone === "primary") {
                cx.beginPath();
                cx.moveTo(c - 4.5, c - 5.5);
                cx.lineTo(c + 4.5, c - 5.5);
                cx.lineTo(c + 4.5, c + 5.5);
                cx.lineTo(c, c + 2.5);
                cx.lineTo(c - 4.5, c + 5.5);
                cx.closePath();
                cx.fill();
              } else if (props.tone === "secondary") {
                cx.beginPath();
                cx.roundRect(c - 5.2, c - 4.5, 10.4, 9, 2);
                cx.stroke();
                cx.beginPath();
                cx.moveTo(c - 2, c - 1);
                cx.lineTo(c + 2, c - 1);
                cx.stroke();
              } else if (props.tone === "tertiary") {
                cx.beginPath();
                cx.arc(c, c, 5.5, 0, Math.PI * 2);
                cx.stroke();
                cx.beginPath();
                cx.moveTo(c, c - 3);
                cx.lineTo(c, c + 0.3);
                cx.lineTo(c + 2.4, c + 1.5);
                cx.stroke();
              } else {
                cx.beginPath();
                cx.arc(c, c, 5.5, -Math.PI * 0.35, Math.PI * 1.4);
                cx.stroke();
                cx.beginPath();
                cx.moveTo(c, c - 2.6);
                cx.lineTo(c, c + 0.2);
                cx.lineTo(c - 2.1, c + 1.4);
                cx.stroke();
              }
            }}
          />
        </View>
        <View class="flex-1 flex-col">
          <Text class="text-[13px] leading-[17px] font-bold truncate" style={{ color: s().onSurface }}>
            {props.label}
          </Text>
          <Text class="text-[11px] leading-[14px] font-semibold" style={{ color: s().onSurfaceVariant }}>
            {String(props.count)}
          </Text>
        </View>
      </VenireSuperellipseSurface>
    </View>
  );
}

export interface ShowcaseState {
  readonly isDark: boolean;
  readonly isPhone: boolean;
}

export const STATES: readonly ShowcaseState[] = [
  { isDark: true, isPhone: false },
  { isDark: false, isPhone: false },
  { isDark: true, isPhone: true },
  { isDark: false, isPhone: true },
];
