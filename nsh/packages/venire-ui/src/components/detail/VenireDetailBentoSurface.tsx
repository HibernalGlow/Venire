/**
 * Atomic Bento detail surface primitives ported 1:1 from:
 * - `flutter/packages/venire_bento_detail/lib/src/bento_surfaces.dart`
 * - `flutter/packages/venire_bento_detail/lib/src/venire_bento_detail_surface.dart`
 */

import { type CanvasRenderingContext2D, Canvas, signal, Text, View } from "nsh";
import type { VenireThemeMode } from "../../tokens/venire_theme";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { DetailStageContext } from "./PtiloDetailStageContext";
import { DetailGlyph, type DetailGlyphName } from "./DetailGlyph";
import {
  detailHexAlpha,
  detailSchemeFromExpressiveColors,
  resolveDetailBentoStyle,
  type DetailBentoVariant,
  type VenireDetailPalette,
} from "./detail_tokens";

export type DetailSectionLeadingShape = "sunny" | "clover4Leaf";

function drawLeadingBadgeShape(
  ctx: CanvasRenderingContext2D,
  shape: DetailSectionLeadingShape,
  size: number,
  color: string,
) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2;

  ctx.clearRect(0, 0, size, size);
  ctx.beginPath();
  if (shape === "sunny") {
    const lobes = 8;
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const rad = r * (0.86 + 0.14 * Math.cos(lobes * a));
      const x = cx + Math.cos(a) * rad;
      const y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  } else {
    const lobes = 4;
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2 - Math.PI / 4;
      const rad = r * (0.76 + 0.24 * Math.cos(lobes * a));
      const x = cx + Math.cos(a) * rad;
      const y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  }
  ctx.closePath();
  ctx.fillStyle = detailHexAlpha(color, 0.22);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

export interface VenireDetailBentoSurfaceProps {
  readonly variant?: DetailBentoVariant;
  readonly moduleFrame?: () => number;
  readonly padding?: number;
  readonly radius?: number;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly palette?: VenireDetailPalette;
  readonly children?: any;
}

export function VenireDetailBentoSurface(props: VenireDetailBentoSurfaceProps) {
  const stage = DetailStageContext();
  const strength = () => props.moduleFrame?.() ?? stage.moduleFrame();
  const theme = useVenireExpressiveTheme();
  const variant = props.variant ?? "standard";
  const padding = props.padding ?? 14;
  const scheme = () =>
    detailSchemeFromExpressiveColors(
      theme().colors,
      props.isDark(),
      theme().amoledBlack,
    );
  const st = () =>
    resolveDetailBentoStyle(variant, scheme(), props.radius ?? 20);

  return (
    <View class="flex-col" testID={`detail-flow-${variant}`}
      style={detailFrameStyle(st(),padding,strength())}>
      {props.children}
    </View>
  );
}

// Fade only the material. Applying opacity to a whole subtree would also
// fade text, controls and focus rings. Preserve the theme's original alpha.
function frameColor(color: string, amount: number) {
  if (amount >= 1) return color;
  const rgba = /^(rgba?\([^)]*),\s*([\d.]+)\)$/.exec(color);
  if (rgba && color.startsWith("rgba(")) return rgba[1]+", "+(Number(rgba[2])*amount).toFixed(4)+")";
  if (color.startsWith("rgb(")) return color.replace("rgb(","rgba(").replace(")",", "+amount+")");
  return detailHexAlpha(color,amount);
}

export function detailFrameStyle(st: ReturnType<typeof resolveDetailBentoStyle>, padding: number, percent: number) {
  const t = Math.min(1,Math.max(0,percent/100));

  return {
    minWidth:0, overflow:t ? "hidden" as const : "visible" as const,
    padding: padding*t,
    backgroundColor:t ? frameColor(st.bg,t) : "transparent",
    borderWidth:t,
    borderColor:t ? frameColor(st.borderColor,t) : "transparent",
    borderTopLeftRadius:st.radii.borderTopLeftRadius*t,
    borderTopRightRadius:st.radii.borderTopRightRadius*t,
    borderBottomLeftRadius:st.radii.borderBottomLeftRadius*t,
    borderBottomRightRadius:st.radii.borderBottomRightRadius*t,
  };
}

export interface VenireDetailMiniPillProps {
  readonly testID?: string;
  readonly label: string;
  readonly leadingIcon?: DetailGlyphName;
  readonly trailingIcon?: DetailGlyphName;
  readonly highlighted?: () => boolean;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly palette?: VenireDetailPalette;
  readonly onPress?: () => void;
}

export function VenireDetailMiniPill(props: VenireDetailMiniPillProps) {
  const theme = useVenireExpressiveTheme();
  const hl = () => props.highlighted?.() ?? false;
  const scheme = () =>
    detailSchemeFromExpressiveColors(
      theme().colors,
      props.isDark(),
      theme().amoledBlack,
    );
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.label}
      accessibilityState={{ selected: hl() }}
      onPress={() => props.onPress?.()}
      class="px-[9px] py-[3px] rounded-full flex-row items-center gap-[3px]"
      style={{ cursor: "pointer",
        flexShrink: 0,
        maxWidth: "100%",
        backgroundColor: hl()
          ? scheme().primaryContainer
          : scheme().surfaceContainerHigh,
      }}
    >
      {props.leadingIcon ? (
        <View style={{ flexShrink: 0 }}>
          <DetailGlyph
            name={props.leadingIcon}
            size={12}
            color={() =>
              hl() ? scheme().onPrimaryContainer : scheme().onSurfaceVariant
            }
          />
        </View>
      ) : null}
      <Text
        class={`text-[11px] leading-[15px] truncate ${hl() ? "font-bold" : "font-semibold"}`}
        style={{
          flexShrink: 1,
          minWidth: 0,
          color: hl()
            ? scheme().onPrimaryContainer
            : scheme().onSurfaceVariant,
        }}
      >
        {props.label}
      </Text>
      {props.trailingIcon ? (
        <View style={{ flexShrink: 0 }}>
          <DetailGlyph
            name={props.trailingIcon}
            size={12}
            color={() =>
              hl() ? scheme().onPrimaryContainer : scheme().onSurfaceVariant
            }
          />
        </View>
      ) : null}
    </View>
  );
}

export interface VenireDetailBentoSectionHeaderProps {
  readonly title: string;
  readonly countText?: string;
  readonly accentColor?: string;
  readonly leadingShape?: DetailSectionLeadingShape;
  readonly trailing?: any;
  readonly trailingLabel?: string;
  readonly trailingIcon?: DetailGlyphName;
  readonly trailingHighlighted?: () => boolean;
  readonly onTrailingPress?: () => void;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly palette?: VenireDetailPalette;
}

export function VenireDetailBentoSectionHeader(
  props: VenireDetailBentoSectionHeaderProps,
) {
  const theme = useVenireExpressiveTheme();
  const mode = () => (props.themeMode ? props.themeMode() : theme().mode);
  const scheme = () =>
    detailSchemeFromExpressiveColors(
      theme().colors,
      props.isDark(),
      theme().amoledBlack,
    );
  const accent = () => props.accentColor ?? scheme().primary;

  return (
    <View class="flex-row items-center justify-between gap-[6px]">
      <View class="flex-row items-center flex-1 min-w-0">
        {props.leadingShape ? (
          <View
            class="w-[20px] h-[20px] items-center justify-center"
            style={{ flexShrink: 0 }}
          >
            <Canvas
              style={{ width: 20, height: 20 }}
              draw={(ctx: CanvasRenderingContext2D) => {
                drawLeadingBadgeShape(ctx, props.leadingShape!, 20, accent());
              }}
            />
          </View>
        ) : (
          <View
            style={{
              width: 4,
              height: 14,
              borderRadius: 999,
              flexShrink: 0,
              backgroundColor: accent(),
            }}
          />
        )}
        <Text
          class="ml-[7px] text-[14px] leading-[19px] font-extrabold truncate"
          style={{ color: scheme().onSurface, flexShrink: 1, minWidth: 0 }}
        >
          {props.title}
        </Text>
        {props.countText ? (
          <View
            class="ml-[6px] px-[7px] py-[2px] rounded-full"
            style={{
              flexShrink: 0,
              backgroundColor: scheme().surfaceContainerHigh,
            }}
          >
            <Text
              class="text-[11px] leading-[14px] font-bold"
              style={{
                color: scheme().onSurfaceVariant,
              }}
            >
              {props.countText}
            </Text>
          </View>
        ) : null}
      </View>

      {props.trailing ? (
        props.trailing
      ) : props.trailingLabel ? (
        <VenireDetailMiniPill
          label={props.trailingLabel}
          trailingIcon={props.trailingIcon}
          highlighted={props.trailingHighlighted}
          isDark={props.isDark}
          themeMode={mode}
          palette={props.palette}
          onPress={props.onTrailingPress}
        />
      ) : null}
    </View>
  );
}

export interface VenireDetailBentoModuleCardProps {
  readonly variant?: DetailBentoVariant;
  readonly moduleFrame?: () => number;
  readonly title?: string;
  readonly countText?: string;
  readonly accentColor?: string;
  readonly leadingShape?: DetailSectionLeadingShape;
  readonly padding?: number;
  readonly collapsible?: boolean;
  readonly initiallyCollapsed?: boolean;
  readonly expandLabel?: string;
  readonly collapseLabel?: string;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly palette?: VenireDetailPalette;
  readonly children?: any;
}

/**
 * 1:1 port of `VenireBentoDetailModuleCard` (`venire_bento_detail_surface.dart`).
 * Supports asymmetric Bento variant styling + collapsible `DetailMiniPill` header toggle.
 */
export function VenireDetailBentoModuleCard(
  props: VenireDetailBentoModuleCardProps,
) {
  const collapsed = signal(props.initiallyCollapsed ?? false);
  const expandLabel = props.expandLabel ?? "展开";
  const collapseLabel = props.collapseLabel ?? "收起";

  return (
    <VenireDetailBentoSurface
      variant={props.variant ?? "standard"} moduleFrame={props.moduleFrame}
      padding={props.padding ?? 14}
      isDark={props.isDark}
      themeMode={props.themeMode}
      palette={props.palette}
    >
      {props.title ? (
        <VenireDetailBentoSectionHeader
          title={props.title}
          countText={props.countText}
          accentColor={props.accentColor}
          leadingShape={props.leadingShape}
          trailingLabel={
            props.collapsible
              ? collapsed()
                ? expandLabel
                : collapseLabel
              : undefined
          }
          trailingIcon={
            props.collapsible
              ? collapsed()
                ? "chevronRight"
                : "chevronUp"
              : undefined
          }
          trailingHighlighted={props.collapsible ? () => !collapsed() : undefined}
          onTrailingPress={
            props.collapsible ? () => collapsed.update((v) => !v) : undefined
          }
          isDark={props.isDark}
          themeMode={props.themeMode}
          palette={props.palette}
        />
      ) : null}
      {!collapsed() ? (
        <View style={{ marginTop: props.title ? 10 : 0 }}>{props.children}</View>
      ) : null}
    </VenireDetailBentoSurface>
  );
}

export interface VenireDetailCollapsePillProps {
  readonly label: string;
  readonly icon?: DetailGlyphName;
  readonly elevated?: boolean;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly palette?: VenireDetailPalette;
  readonly onPress: () => void;
}

export function VenireDetailCollapsePill(props: VenireDetailCollapsePillProps) {
  const theme = useVenireExpressiveTheme();
  const elevated = props.elevated ?? false;
  const scheme = () =>
    detailSchemeFromExpressiveColors(
      theme().colors,
      props.isDark(),
      theme().amoledBlack,
    );
  return (
    <View
      accessibilityLabel={props.label}
      accessibilityState={{ selected: elevated }}
      onPress={props.onPress}
      class="rounded-full flex-row items-center justify-center gap-[6px]"
      style={{ cursor: "pointer",
        minHeight: elevated ? 40 : 44,
        maxWidth: "100%",
        paddingLeft: elevated ? 18 : 20,
        paddingRight: elevated ? 18 : 20,
        backgroundColor: elevated
          ? scheme().primaryContainer
          : scheme().secondaryContainer,
        borderWidth: elevated ? 1 : 0,
        borderColor: elevated
          ? detailHexAlpha(scheme().primary, 0.24)
          : "transparent",
      }}
    >
      <View style={{ flexShrink: 0 }}>
        <DetailGlyph
          name={props.icon ?? "chevronUp"}
          size={elevated ? 16 : 18}
          color={() =>
            elevated ? scheme().onPrimaryContainer : scheme().onSecondaryContainer
          }
        />
      </View>
      <Text
        class="text-[13px] leading-[18px] font-bold truncate"
        style={{
          flexShrink: 1,
          minWidth: 0,
          color: elevated
            ? scheme().onPrimaryContainer
            : scheme().onSecondaryContainer,
        }}
      >
        {props.label}
      </Text>
    </View>
  );
}
