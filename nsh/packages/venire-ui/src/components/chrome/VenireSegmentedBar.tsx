/**
 * Atomic 1:1 port of:
 * 1. `VenireAdaptiveSegmentedTabs` / `ConnectedButtonGroup.singleSelect`
 *    (`venire_top_workspace.dart` + `venire_connected_button_group.dart`)
 *    with smooth sliding selection indicator driven by critically damped spring
 *    (`VenireMotion.fastSpatial`: stiffness=620, damping=49.85, mass=1.0).
 * 2. `_WorkspaceIslandSegments` (`27bc6bf9c` fullscreen workspace segmented pill
 *    from `flutter/packages/venire_workspace_bubbles/lib/src/workspace_island_segments.dart`).
 */

import { Canvas, createAnimatedValue, effect, Text, View } from "nsh";
import { ButtonGroup, ButtonGroupItem, Icon } from "nsh-m3";
import {
  APPS,
  AUTO_AWESOME,
  TUNE as EDIT,
  FAVORITE,
  LAYERS,
  LEADERBOARD,
  LAYERS as LIST,
  MORE_VERT,
  PLAY_ARROW,
  REFRESH,
  SEARCH,
  SETTINGS,
} from "nsh-m3/icons/rounded";
import {
  VENIRE_CRITICAL_SPRINGS,
  VENIRE_MOTION_DURATIONS,
  configureVenireLayoutSpring,
  evaluateVenireSpringCurve as evaluateUnifiedSpringCurve,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  useVenireMotion,
  type VenireMotionRole,
  type VenireMotionSpec,
  type VenireMotionTier,
} from "../expressive/expressive_motion";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import { FREYA_PTILO_DEFAULTS } from "../../tokens/freya_defaults";
import { VENIRE_EXPRESSIVE_SURFACES } from "../../tokens/venire_theme";
import {
  hexToRgba,
  resolveChromePalette,
  VENIRE_ENERGY_FAMILIES,
  type ChromeGlyphName,
  type VenireEnergyAccentFamily,
  type VenireThemeMode,
} from "./chrome_tokens";

const SEGMENT_GLYPH_ICON_MAP: Readonly<Record<ChromeGlyphName, string>> = {
  apps: APPS,
  sparkle: AUTO_AWESOME,
  leaderboard: LEADERBOARD,
  layers: LAYERS,
  search: SEARCH,
  refresh: REFRESH,
  settings: SETTINGS,
  list: LIST,
  edit: EDIT,
  more: MORE_VERT,
  heart: FAVORITE,
  play: PLAY_ARROW,
};

export type TopBarNavMotionTarget = "tab" | "workspace" | "overflow" | "layout";

/** Maps topbar navigation transition targets to Venire semantic motion roles. */
export function resolveTopBarNavMotionRole(
  target: TopBarNavMotionTarget,
): VenireMotionRole {
  switch (target) {
    case "workspace":
      return "navWorkspace";
    case "overflow":
      return "overlayPopover";
    case "tab":
    case "layout":
      return "navTab";
  }
}

/**
 * Resolves the unified critically-damped `VenireMotionSpec` for topbar transitions,
 * aligned with `nsh-m3@0.3.3` `MotionToken` and strict `reducedMotion` degradation.
 */
export function resolveTopBarNavMotionSpec(
  target: TopBarNavMotionTarget,
  tier: VenireMotionTier,
  systemReducedMotion = false,
  explicitReducedMotion = false,
): VenireMotionSpec {
  return resolveVenireMotionSpec(
    resolveTopBarNavMotionRole(target),
    tier,
    systemReducedMotion || explicitReducedMotion,
  );
}

/** Resolves the paired `nsh-m3@0.3.3` `MotionToken` for a topbar motion target. */
export function resolveTopBarNavM3Token(target: TopBarNavMotionTarget) {
  return resolveM3MotionToken(resolveTopBarNavMotionRole(target));
}

/**
 * Clamps or snaps the segmented bar indicator index. Under `reducedMotion` or
 * non-spatial `reduced`/`off` tiers, snaps immediately to `selectedIndex`.
 */
export function resolveSegmentedIndicatorIndex(
  rawAnimatedIndex: number,
  selectedIndex: number,
  spec: VenireMotionSpec,
): number {
  if (spec.isInstant || !spec.enableSpatialTransform) {
    return selectedIndex;
  }
  return rawAnimatedIndex;
}

export type VenireSegmentedDisplayMode = "expanded" | "compact" | "selectedOnly";

export interface VenireSegmentOption<T extends string = string> {
  readonly value: T;
  readonly label: string;
  readonly glyph: ChromeGlyphName;
  readonly family?: VenireEnergyAccentFamily;
}

export interface VenireSegmentedBarProps<T extends string = string> {
  readonly options: readonly VenireSegmentOption<T>[];
  readonly selected: () => T;
  readonly onChanged: (value: T) => void;
  readonly isDark: () => boolean;
  readonly themeMode?: () => VenireThemeMode;
  readonly mode?: () => VenireSegmentedDisplayMode;
  /** Segment height in points (default `38`, matching `kPtiloConnectedTabHeight`). */
  readonly height?: number;
  /** Gap between adjacent connected segments (default `2`). */
  readonly spacing?: number;
  /** Fixed segment width when using equal-width sliding indicator (default `84` expanded / `40` compact). */
  readonly segmentWidth?: number;
  /**
   * Optional deterministic animated index (`0 .. options.length - 1`) for
   * keyframe filmstrip verification (`t = 0..300ms`). When omitted, uses native
   * `AnimatedValue` driven by `expressive_motion.tsx` critically-damped spring.
   */
  readonly animatedIndexOverride?: () => number;
  /** Optional explicit motion tier override (defaults to `VenireMotionScope`). */
  readonly motionTier?: () => VenireMotionTier;
  /** Optional explicit `reducedMotion` override for accessibility degradation. */
  readonly reducedMotion?: () => boolean;
}

function resolveSegmentRadii(
  index: number,
  count: number,
  selected: boolean,
  outerCorner: number,
  innerCorner: number,
): [number, number, number, number] {
  if (count <= 1 || selected) {
    return [outerCorner, outerCorner, outerCorner, outerCorner];
  }
  if (index === 0) {
    return [outerCorner, innerCorner, innerCorner, outerCorner];
  }
  if (index === count - 1) {
    return [innerCorner, outerCorner, outerCorner, innerCorner];
  }
  return [innerCorner, innerCorner, innerCorner, innerCorner];
}

export function VenireSegmentedBar<T extends string = string>(
  props: VenireSegmentedBarProps<T>,
) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const effectiveTier = (): VenireMotionTier =>
    props.motionTier ? props.motionTier() : motion().tier;
  const isReduced = (): boolean =>
    motion().systemReducedMotion || Boolean(props.reducedMotion?.());
  const tabSpec = () => resolveTopBarNavMotionSpec("tab", effectiveTier(), isReduced());

  const height = props.height ?? 38;
  const spacing = props.spacing ?? 2;
  const outerCorner = height / 2;
  const innerCorner = 8;

  const selectedIdx = () => {
    const cur = props.selected();
    const idx = props.options.findIndex((o) => o.value === cur);
    return idx >= 0 ? idx : 0;
  };

  const activeMode = () => (props.mode ? props.mode() : "expanded");
  const itemWidth = () =>
    props.segmentWidth ?? (activeMode() === "compact" ? 40 : 84);

  const slideAnim = createAnimatedValue(selectedIdx());

  effect(() => {
    const target = selectedIdx();
    if (props.animatedIndexOverride) return;
    const spec = tabSpec();
    if (spec.isInstant || !spec.enableSpatialTransform) {
      slideAnim.set(target);
      return;
    }
    slideAnim.spring(target, {
      stiffness: spec.spring.stiffness,
      damping: spec.spring.damping,
      mass: spec.spring.mass,
    });
  });

  const handleSelect = (value: T) => {
    configureVenireLayoutSpring("navTab", effectiveTier(), isReduced());
    props.onChanged(value);
  };

  const themeMode = () =>
    props.themeMode ? props.themeMode() : FREYA_PTILO_DEFAULTS.appearance.themeMode;
  const isEnergy = () => themeMode() === "energy";

  const totalWidth = () =>
    props.options.length * itemWidth() +
    Math.max(0, props.options.length - 1) * spacing;

  if (props.options.length === 0) return null;

  // Keep Energy vs M3E inside a single reactive JSX ternary so live themeMode
  // switches update cleanly without remounting PtiloTopBar.
  return (
    <>
      {!isEnergy() ? (
        <View
          accessibilityLabel="分段切换栏"
          class="flex-row items-center"
          style={{ height, flexShrink: 0, maxWidth: "100%", overflow: "hidden" }}
        >
          <ButtonGroup
            variant="connected"
            size={height}
            spacing={spacing}
            accessibilityLabel="分段切换栏"
          >
            {props.options.map((opt) => {
              const isSelected = () => props.selected() === opt.value;
              const showLabel = () => {
                const m = activeMode();
                if (m === "expanded") return true;
                if (m === "compact") return false;
                return isSelected();
              };
              return (
                <ButtonGroupItem
                  label={showLabel() ? opt.label : ""}
                  accessibilityLabel={opt.label}
                  selected={isSelected()}
                  onPress={() => handleSelect(opt.value)}
                  leadingIcon={
                    <Icon
                      source={SEGMENT_GLYPH_ICON_MAP[opt.glyph]}
                      size={16}
                    />
                  }
                  style={
                    activeMode() === "compact"
                      ? { width: itemWidth(), paddingHorizontal: 0 }
                      : { minWidth: itemWidth() }
                  }
                />
              );
            })}
          </ButtonGroup>
        </View>
      ) : (
        <View
          accessibilityLabel="分段切换栏"
          class="relative flex-row items-center"
          style={{ width: totalWidth(), height, flexShrink: 0, maxWidth: "100%", overflow: "hidden" }}
        >
          {/* Background connected segments + sliding Energy 2-stop gradient wash */}
          <Canvas
            class="absolute inset-0 w-full h-full"
            draw={(cx, size) => {
              const w = size.width;
              const h = size.height;
              if (w <= 0 || h <= 0) return;

              const dark = props.isDark();
              const mode = themeMode();
              const palette = resolveChromePalette(dark, mode, theme().colors);
              const count = props.options.length;
              const segW = itemWidth();
              const curIdx = selectedIdx();
              const animIdx = resolveSegmentedIndicatorIndex(
                props.animatedIndexOverride ? props.animatedIndexOverride() : curIdx,
                curIdx,
                tabSpec(),
              );

              // 1. Resting connected button segments (M3E outer=pill, inner=8px)
              for (let i = 0; i < count; i++) {
                const x = i * (segW + spacing);
                const distFromIndicator = Math.abs(i - animIdx);
                const selFactor = Math.max(0, 1 - distFromIndicator);
                const baseRadii = resolveSegmentRadii(
                  i,
                  count,
                  false,
                  outerCorner,
                  innerCorner,
                );
                const radii: [number, number, number, number] = [
                  baseRadii[0] + (outerCorner - baseRadii[0]) * selFactor,
                  baseRadii[1] + (outerCorner - baseRadii[1]) * selFactor,
                  baseRadii[2] + (outerCorner - baseRadii[2]) * selFactor,
                  baseRadii[3] + (outerCorner - baseRadii[3]) * selFactor,
                ];

                cx.beginPath();
                cx.roundRect(x, 0, segW, h, radii);
                cx.fillStyle = palette.surfaceContainerHigh;
                cx.fill();
              }

              // 2. Sliding active pill indicator with Energy 2-stop selection wash
              const clampedIdx = Math.max(0, Math.min(count - 1, animIdx));
              const pillX = clampedIdx * (segW + spacing);
              const nearestOpt = props.options[Math.round(clampedIdx)] ?? props.options[0];
              const fam =
                VENIRE_ENERGY_FAMILIES[nearestOpt?.family ?? "blue"];

              cx.save();
              cx.beginPath();
              cx.roundRect(pillX, 0, segW, h, outerCorner);
              cx.clip();

              // Tonal secondaryContainer base
              cx.fillStyle = palette.secondaryContainer;
              cx.fillRect(pillX, 0, segW, h);

              // Subtle Energy 2-stop selection wash over the sliding indicator
              const wash = cx.createLinearGradient(pillX, 0, pillX + segW, h);
              wash.addColorStop(0, hexToRgba(fam.topColor, dark ? 0.24 : 0.16));
              wash.addColorStop(1, hexToRgba(fam.highlightColor, dark ? 0.12 : 0.08));
              cx.fillStyle = wash;
              cx.fillRect(pillX, 0, segW, h);

              // Crisp hairline rim on active pill
              cx.strokeStyle = hexToRgba(fam.midColor, dark ? 0.36 : 0.28);
              cx.lineWidth = 1;
              cx.beginPath();
              cx.roundRect(pillX + 0.5, 0.5, segW - 1, h - 1, outerCorner - 0.5);
              cx.stroke();
              cx.restore();
            }}
          />

          {/* Interactive foreground labels & official nsh-m3 vector icons */}
          <View class="flex-row items-center" style={{ gap: spacing }}>
            {props.options.map((opt, idx) => {
              const isSelected = () => props.selected() === opt.value;
              const showLabel = () => {
                const m = activeMode();
                if (m === "expanded") return true;
                if (m === "compact") return false;
                return isSelected();
              };
              const fgColor = () => {
                const p = resolveChromePalette(props.isDark(), themeMode(), theme().colors);
                return isSelected() ? p.onSecondaryContainer : p.onSurfaceVariant;
              };

              return (
                <View
                  role="button"
                  accessibilityLabel={opt.label}
                  accessibilityState={{ selected: isSelected() }}
                  onPress={() => handleSelect(opt.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      handleSelect(opt.value);
                    } else if (e.key === "ArrowLeft" && idx > 0) {
                      handleSelect(props.options[idx - 1].value);
                    } else if (e.key === "ArrowRight" && idx < props.options.length - 1) {
                      handleSelect(props.options[idx + 1].value);
                    }
                  }}
                  class="flex-row items-center justify-center overflow-hidden"
                  style={{ width: itemWidth(), height, flexShrink: 0 }}
                >
                  <Icon
                    source={SEGMENT_GLYPH_ICON_MAP[opt.glyph]}
                    size={16}
                    color={fgColor()}
                  />
                  {showLabel() ? (
                    <Text
                      class={`pl-[6px] text-[13px] truncate ${
                        isSelected() ? "font-bold" : "font-semibold"
                      }`}
                      style={{ color: fgColor(), flexShrink: 1, minWidth: 0 }}
                    >
                      {opt.label}
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        </View>
      )}
    </>
  );
}

/**
 * Atomic 1:1 port of `_WorkspaceIslandSegments` from commit `27bc6bf9c`
 * (`flutter/packages/venire_workspace_bubbles/lib/src/workspace_island_segments.dart`).
 *
 * Fullscreen workspace segmented pill strip:
 * - Each segment touch target is `44×44` (`_segmentExtent = 44`).
 * - Single workspace: `40×4` white pill.
 * - Multiple workspaces: `32 + 8*amount` × `4 + 4*amount` rounded pill with
 *   deterministic 2-tone gradient (stops `[0.36, 0.76]`) + inner white bar
 *   (`16*amount × 2`, `opacity = amount`) when selected.
 */
export interface FullscreenWorkspaceSegmentItem {
  readonly id: string;
  readonly title: string;
  readonly startColor: string;
  readonly endColor: string;
}

export interface VenireFullscreenWorkspaceSegmentsProps {
  readonly items: readonly FullscreenWorkspaceSegmentItem[];
  readonly activeId: () => string;
  readonly onSelect: (id: string) => void;
  readonly onManage?: () => void;
  /** Optional deterministic morph progress `[0..1]` per segment id for keyframe filmstrips. */
  readonly morphAmounts?: () => Readonly<Record<string, number>>;
}

export function VenireFullscreenWorkspaceSegments(
  props: VenireFullscreenWorkspaceSegmentsProps,
) {
  const segmentExtent = 44;
  const totalW = () => props.items.length * segmentExtent;

  return (
    <View
      accessibilityLabel="工作区切换分段"
      class="flex-row items-center justify-center"
      style={{ width: totalW(), height: segmentExtent, flexShrink: 0, maxWidth: "100%" }}
    >
      {props.items.map((item) => {
        const isSingle = () => props.items.length === 1;
        const isSelected = () => props.activeId() === item.id;
        const amount = () => {
          const override = props.morphAmounts?.();
          if (override && item.id in override) {
            return Math.max(0, Math.min(1, override[item.id]));
          }
          return isSelected() ? 1.0 : 0.0;
        };

        return (
          <View
            role="button"
            accessibilityLabel={isSelected() ? `管理工作区 ${item.title || item.id}` : `切换到工作区 ${item.title || item.id}`}
            accessibilityState={{ selected: isSelected() }}
            onPress={() => {
              if (isSelected()) {
                props.onManage?.();
              } else {
                props.onSelect(item.id);
              }
            }}
            style={{ width: segmentExtent, height: segmentExtent, flexShrink: 0 }}
          >
            <Canvas
              class="w-full h-full"
              draw={(cx, sz) => {
                const amt = amount();
                const single = isSingle();
                const mw = single ? 40 : 32 + 8 * amt;
                const mh = single ? 4 : 4 + 4 * amt;
                const mx = (sz.width - mw) / 2;
                const my = (sz.height - mh) / 2;
                const r = mh / 2;

                // Soft shadow (blur 3, alpha 0.38)
                cx.save();
                cx.shadowColor = hexToRgba(
                  VENIRE_EXPRESSIVE_SURFACES.light.onSurface,
                  0.38,
                );
                cx.shadowBlur = 3;
                cx.shadowOffsetX = 0;
                cx.shadowOffsetY = 0;

                cx.beginPath();
                cx.roundRect(mx, my, mw, mh, r);
                if (single) {
                  cx.fillStyle = VENIRE_EXPRESSIVE_SURFACES.light.onPrimary;
                } else {
                  const grad = cx.createLinearGradient(mx, my, mx + mw, my);
                  grad.addColorStop(0.36, item.startColor);
                  grad.addColorStop(0.76, item.endColor);
                  cx.fillStyle = grad;
                }
                cx.fill();
                cx.restore();

                // Inner white highlight bar on selected multi-segment pill
                if (!single && amt > 0.01) {
                  const iw = 16 * amt;
                  const ih = 2;
                  const ix = (sz.width - iw) / 2;
                  const iy = (sz.height - ih) / 2;
                  cx.beginPath();
                  cx.roundRect(ix, iy, iw, ih, 1);
                  cx.fillStyle = hexToRgba(
                    VENIRE_EXPRESSIVE_SURFACES.light.onPrimary,
                    amt,
                  );
                  cx.fill();
                }
              }}
            />
          </View>
        );
      })}
    </View>
  );
}

/**
 * Helper to compute deterministic critically-damped spring progress at time `tMs`
 * for `VenireSegmentedBar` (duration 160ms–260ms) so keyframe filmstrips match
 * Flutter's `VenireMotion.fastSpatialCurve` / `standardSpatialCurve`.
 */
export function sampleSegmentedMotionProgress(
  tMs: number,
  durationMs: number = VENIRE_MOTION_DURATIONS.defaultEffects,
  stiffness: number = VENIRE_CRITICAL_SPRINGS.defaultSpatial.stiffness,
  damping: number = VENIRE_CRITICAL_SPRINGS.defaultSpatial.damping,
  spec?: VenireMotionSpec,
): number {
  if (spec?.isInstant) return tMs > 0 ? 1 : 0;
  const norm = Math.max(
    0,
    Math.min(1, tMs / (spec ? Math.max(1, spec.durationMs) : durationMs)),
  );
  const spring = spec ? spec.spring : { mass: 1.0, stiffness, damping };
  return evaluateUnifiedSpringCurve(spring, norm, 0.55);
}
