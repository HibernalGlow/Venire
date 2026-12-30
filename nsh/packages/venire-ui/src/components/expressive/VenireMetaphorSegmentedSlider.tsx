/**
 * Metaphor-visualized chunky segmented slider (`components.metaphor_segmented_slider`).
 *
 * Flutter source of truth:
 * - `flutter/packages/venire_design_system/lib/src/ui/venire_metaphor_segmented_slider.dart`
 *
 * Reuses `nsh-m3@0.3.3` + Batch 1/2 foundations:
 * - `nsh-m3`: `Slider` (native drag/keyboard/a11y detent track), `ButtonGroup` + `ButtonGroupItem`,
 *   `Shape` (morph-trail polygon badges), `Icon`
 * - Batch 1/2: `useVenireExpressiveTheme`, `useVenireMotion`, `configureVenireLayoutSpring`,
 *   `VenireSuperellipseSurface`, `VENIRE_SHAPE_TOKENS`, `lerpHexColor`, `withHexAlpha`
 */

import { Canvas, Text, View, type JSX } from "nsh";
import {
  ButtonGroup,
  ButtonGroupItem,
  Icon,
  Shape,
  Slider,
  type ColorRole,
  type MaterialShape,
} from "nsh-m3";
import {
  configureVenireLayoutSpring,
  useVenireMotion,
} from "./expressive_motion";
import { useVenireExpressiveTheme } from "./expressive_theme";
import {
  VENIRE_SHAPE_TOKENS,
  VenireSuperellipseSurface,
} from "./VenireSuperellipse";
import { lerpHexColor, withHexAlpha } from "./VenireSurfaceTint";

export interface VenireMetaphorStop<T> {
  readonly value: T;
  readonly label: string;
  readonly headline?: string;
  readonly subtitle?: string;
  readonly semanticLabel?: string;
  readonly metaphorIntensity?: number;
}

export type VenireMetaphorVariant =
  | "dotMatrixDensity"
  | "morphTrail"
  | "plainDetent";

export interface VenireMetaphorGroupOption<G> {
  readonly value: G;
  readonly label: string;
  readonly iconSource?: string;
  readonly icon?: JSX.Element;
  readonly tooltip?: string;
  readonly enabled?: boolean;
  readonly testID?: string;
}

export function resolveMetaphorHeadline<T>(stop: VenireMetaphorStop<T>): string {
  return stop.headline ?? stop.label;
}

export function resolveMetaphorSemanticLabel<T>(stop: VenireMetaphorStop<T>): string {
  if (stop.semanticLabel && stop.semanticLabel.length > 0) return stop.semanticLabel;
  const h = resolveMetaphorHeadline(stop);
  if (stop.subtitle && stop.subtitle.length > 0) return `${h} ${stop.subtitle}`;
  return h;
}

export function resolveMetaphorIntensity<T>(
  stops: readonly VenireMetaphorStop<T>[],
  index: number,
): number {
  const stop = stops[index];
  if (!stop) return 1.0;
  if (stop.metaphorIntensity != null) {
    return Math.min(1, Math.max(0, stop.metaphorIntensity));
  }
  if (stops.length <= 1) return 1.0;
  return Math.min(1, Math.max(0, index / (stops.length - 1)));
}

export interface VenireDotMatrixMetaphorProps {
  readonly intensity: number;
  readonly columns?: number;
  readonly rows?: number;
  readonly height?: number;
}

/** Dot-matrix density ripple visualization matching Dart `VenireDotMatrixMetaphor`. */
export function VenireDotMatrixMetaphor(props: VenireDotMatrixMetaphorProps) {
  const theme = useVenireExpressiveTheme();
  const columns = () => props.columns ?? 24;
  const rows = () => props.rows ?? 6;
  const height = () => props.height ?? 68;

  const draw = (ctx: any, sz: { width: number; height: number }) => {
    const w = sz.width;
    const h = sz.height;
    if (w <= 0 || h <= 0) return;

    const cols = columns();
    const rs = rows();
    const gap = 3.0;
    const cellW = (w - gap * (cols - 1)) / cols;
    const cellH = (h - gap * (rs - 1)) / rs;
    const dotSize = Math.min(12.0, Math.max(4.0, Math.min(cellW, cellH)));
    const totalW = dotSize * cols + gap * (cols - 1);
    const totalH = dotSize * rs + gap * (rs - 1);
    const startX = (w - totalW) * 0.5;
    const startY = (h - totalH) * 0.5;

    const t = Math.min(1, Math.max(0, props.intensity));
    const peakCol = (0.15 + 0.72 * t) * (cols - 1);
    const baseFillRows = 1.2 + t * 1.4;

    const c = theme().colors;
    const activeColor = c.primary;
    const midColor = lerpHexColor(c.secondaryContainer, c.primary, 0.35);
    const inactiveColor = withHexAlpha(c.onSurface, 0.12);
    const r = dotSize * 0.32;

    for (let col = 0; col < cols; col++) {
      const dist = Math.abs(col - peakCol);
      const bell = Math.exp(-(dist * dist) / 7.5);
      const litHeight = Math.min(rs, Math.max(1.0, baseFillRows + bell * (rs - baseFillRows)));
      for (let row = 0; row < rs; row++) {
        const fromBottom = rs - 1 - row;
        const isPeak = dist < 2.2 && fromBottom < litHeight;
        const isLit = fromBottom < litHeight;
        ctx.fillStyle = isPeak ? activeColor : isLit ? midColor : inactiveColor;
        const x = startX + col * (dotSize + gap);
        const y = startY + row * (dotSize + gap);
        ctx.beginPath();
        ctx.roundRect(x, y, dotSize, dotSize, r);
        ctx.fill();
      }
    }
  };

  return (
    <View style={{ height: height(), width: "100%" }}>
      <Canvas class="w-full h-full" draw={draw} />
    </View>
  );
}

const MORPH_TRAIL_SHAPES: readonly {
  readonly shape: MaterialShape;
  readonly containerColor: ColorRole;
  readonly contentColor: ColorRole;
}[] = [
  { shape: "bun", containerColor: "tertiary", contentColor: "onTertiary" },
  { shape: "cookie9Sided", containerColor: "primary", contentColor: "onPrimary" },
  { shape: "clover4Leaf", containerColor: "secondary", contentColor: "onSecondary" },
  { shape: "pentagon", containerColor: "primaryContainer", contentColor: "onPrimaryContainer" },
  { shape: "gem", containerColor: "secondaryContainer", contentColor: "onSecondaryContainer" },
];

export interface VenireMorphTrailMetaphorProps {
  readonly intensity: number;
  readonly height?: number;
}

/** Polygon morph-trail metaphor backed by `nsh-m3@0.3.3` `<Shape />`. */
export function VenireMorphTrailMetaphor(props: VenireMorphTrailMetaphorProps) {
  const t = () => Math.min(1, Math.max(0, props.intensity));
  const activeIdx = () =>
    Math.min(
      MORPH_TRAIL_SHAPES.length - 1,
      Math.max(0, Math.round(t() * (MORPH_TRAIL_SHAPES.length - 1))),
    );
  const trailSpread = () => 2.5 + t() * 8.0;

  return (
    <View
      class="flex-row items-center justify-between w-full"
      style={{ height: props.height ?? 56 }}
    >
      {MORPH_TRAIL_SHAPES.map((entry, idx) => {
        const isActive = idx === activeIdx();
        const size = isActive ? 42 : 34;
        const offset = trailSpread() * 0.45;
        return (
          <View
            class="relative items-center justify-center"
            style={{ width: 52, height: 46 }}
          >
            <View
              style={{
                position: "absolute",
                opacity: 0.16,
                transform: [{ translateX: -2 * offset }],
              }}
            >
              <Shape
                shape={entry.shape}
                size={size}
                containerColor={entry.containerColor}
                contentColor={entry.contentColor}
              />
            </View>
            <View
              style={{
                position: "absolute",
                opacity: 0.34,
                transform: [{ translateX: -offset }],
              }}
            >
              <Shape
                shape={entry.shape}
                size={size}
                containerColor={entry.containerColor}
                contentColor={entry.contentColor}
              />
            </View>
            <View style={{ opacity: isActive ? 1 : 0.72 }}>
              <Shape
                shape={entry.shape}
                size={size}
                containerColor={entry.containerColor}
                contentColor={entry.contentColor}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

export interface VenireMetaphorSegmentedSliderProps<T, G = string> {
  readonly stops: readonly VenireMetaphorStop<T>[];
  readonly selectedValue: T;
  readonly onChanged?: (value: T) => void;
  readonly title?: string | null;
  readonly variant?: VenireMetaphorVariant;
  readonly metaphorBuilder?: (
    currentStop: VenireMetaphorStop<T>,
    selectedIndex: number,
    normalizedIntensity: number,
  ) => JSX.Element;
  readonly attachedGroupTitle?: string | null;
  readonly attachedOptions?: readonly VenireMetaphorGroupOption<G>[];
  readonly selectedAttachedValue?: G;
  readonly onAttachedChanged?: (value: G) => void;
  readonly enabled?: boolean;
  readonly accessibilityLabel?: string | null;
  readonly surfaceColor?: string;
  readonly padding?: number;
  readonly testID?: string;
}

export function VenireMetaphorSegmentedSlider<T, G = string>(
  props: VenireMetaphorSegmentedSliderProps<T, G>,
) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();

  const enabled = () => props.enabled !== false;
  const variant = () => props.variant ?? "dotMatrixDensity";

  const selectedIndex = () => {
    const idx = props.stops.findIndex((s) => s.value === props.selectedValue);
    return idx >= 0 ? idx : 0;
  };

  const currentStop = () => props.stops[selectedIndex()] ?? props.stops[0];
  const intensity = () => resolveMetaphorIntensity(props.stops, selectedIndex());

  const selectIndex = (nextIdx: number) => {
    if (!enabled() || !props.onChanged || props.stops.length === 0) return;
    const clamped = Math.min(props.stops.length - 1, Math.max(0, Math.round(nextIdx)));
    if (clamped === selectedIndex()) return;
    configureVenireLayoutSpring("microEffect", motion().tier, motion().systemReducedMotion);
    props.onChanged(props.stops[clamped].value);
  };

  const c = () => theme().colors;

  const renderMetaphor = () => {
    const stop = currentStop();
    if (!stop) return null;
    if (props.metaphorBuilder) {
      return props.metaphorBuilder(stop, selectedIndex(), intensity());
    }
    const v = variant();
    if (v === "dotMatrixDensity") {
      return <VenireDotMatrixMetaphor intensity={intensity()} />;
    }
    if (v === "morphTrail") {
      return <VenireMorphTrailMetaphor intensity={intensity()} />;
    }
    return null;
  };

  const metaphorNode = renderMetaphor();
  const attached = () => props.attachedOptions ?? [];

  return (
    <View testID={props.testID} class="flex-col" style={{ gap: 14 }}>
      <VenireSuperellipseSurface
        radius={VENIRE_SHAPE_TOKENS.extraLarge}
        fillColor={props.surfaceColor ?? c().surfaceContainer}
        borderColor={withHexAlpha(c().outlineVariant, 0.45)}
        borderWidth={1}
        class="flex-col"
        style={{ padding: props.padding ?? 16, gap: 12 }}
      >
        <View class="flex-col" style={{ gap: 6, minWidth: 0 }}>
          {props.title ? (
            <Text
              style={{
                fontSize: 13,
                fontWeight: "600",
                color: c().onSurfaceVariant,
                flexShrink: 1,
              }}
            >
              {props.title}
            </Text>
          ) : null}

          {currentStop() ? (
            <View class="flex-row items-baseline flex-wrap" style={{ gap: 8, minWidth: 0 }}>
              <Text
                style={{
                  fontSize: 32,
                  lineHeight: 38,
                  fontWeight: "800",
                  letterSpacing: -0.5,
                  color: c().onSurface,
                  flexShrink: 1,
                }}
              >
                {resolveMetaphorHeadline(currentStop()!)}
              </Text>
              {currentStop()!.subtitle ? (
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "500",
                    color: c().onSurfaceVariant,
                    flexShrink: 1,
                  }}
                >
                  {currentStop()!.subtitle}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>

        {metaphorNode ? <View>{metaphorNode}</View> : null}

        {/* Chunky detent track reused directly from `nsh-m3@0.3.3` `<Slider />` */}
        <View class="flex-col" style={{ gap: 8, minWidth: 0 }}>
          <Slider
            value={selectedIndex()}
            min={0}
            max={Math.max(1, props.stops.length - 1)}
            step={1}
            size="extraLarge"
            ticks={true}
            valueIndicator={false}
            disabled={!enabled() || !props.onChanged}
            accessibilityLabel={
              props.accessibilityLabel ??
              props.title ??
              (currentStop() ? resolveMetaphorSemanticLabel(currentStop()!) : "分段滑块")
            }
            onChange={(ev) => {
              const v = Array.isArray(ev.value) ? ev.value[0] : ev.value;
              selectIndex(v);
            }}
          />

          <View class="flex-row items-center">
            {props.stops.map((stop, idx) => {
              const isSelected = idx === selectedIndex();
              const isDisabled = !enabled() || !props.onChanged;
              const textAlign =
                idx === 0
                  ? "left"
                  : idx === props.stops.length - 1
                  ? "right"
                  : "center";
              return (
                <View
                  role="button"
                  accessibilityLabel={`${resolveMetaphorSemanticLabel(stop)}${isSelected ? "（已选中）" : ""}`}
                  accessibilityState={{ selected: isSelected, disabled: isDisabled }}
                  onPress={() => selectIndex(idx)}
                  style={{ flex: 1, minWidth: 0, paddingVertical: 2, opacity: isDisabled ? 0.56 : 1 }}
                >
                  <Text
                    style={{
                      textAlign,
                      fontSize: 12,
                      fontWeight: isSelected ? "700" : "500",
                      color: isSelected ? c().primary : c().onSurfaceVariant,
                      flexShrink: 1,
                    }}
                  >
                    {stop.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </VenireSuperellipseSurface>

      {attached().length > 0 ? (
        <View class="flex-col" style={{ gap: 8, minWidth: 0 }}>
          {props.attachedGroupTitle ? (
            <Text
              style={{
                paddingLeft: 4,
                fontSize: 13,
                fontWeight: "600",
                color: c().onSurfaceVariant,
                flexShrink: 1,
              }}
            >
              {props.attachedGroupTitle}
            </Text>
          ) : null}
          <ButtonGroup variant="connected" size="medium" spacing={2}>
            {attached().map((opt) => (
              <ButtonGroupItem
                label={opt.label}
                leadingIcon={
                  opt.icon ??
                  (opt.iconSource ? <Icon source={opt.iconSource} size={18} /> : undefined)
                }
                selected={props.selectedAttachedValue === opt.value}
                disabled={!enabled() || opt.enabled === false}
                onPress={() => {
                  if (enabled() && opt.enabled !== false) {
                    props.onAttachedChanged?.(opt.value);
                  }
                }}
              />
            ))}
          </ButtonGroup>
        </View>
      ) : null}
    </View>
  );
}
