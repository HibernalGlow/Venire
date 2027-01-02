/**
 * Atomic 1:1 mobile floating bottom dock (`VenireEnergyFloatingDock` + `VenireMobileWorkspaceDockButton`).
 * Grounded in:
 * - `flutter/packages/venire_design_system/lib/src/navigation/venire_energy_dock.dart`
 * - `flutter/packages/venire_design_system/lib/src/navigation/venire_energy_dock_indicator.dart`
 * - `flutter/packages/venire_design_system/lib/src/navigation/venire_dock_renderers.dart`
 * - `vendor/ptilo/flutter/lib/shell/ptilo_floating_bottom_dock.dart`
 *
 * 4-layer optical Energy structure:
 * 1. Localized outer contour & under-glow aura canvas beneath the active capsule
 * 2. Neutral grayscale outer dock container (`#121318` / `#FFFFFF` + 1px `#22252C` / `#E2E6EE` hairline)
 * 3. Clipped elastic sliding active optical capsule (`RadialGradient` + `0.8px` specular border + `VenireNavigationHighlightLayer`)
 * 4. Foreground icons, labels, and floating circular workspace switcher orb (`56x56`)
 */

import { Canvas, cleanup, effect, shadersAvailable, signal, Text, untracked, View } from "nsh";
import type { ColorRole } from "nsh-m3";
import {
  traceRoundedRectClip,
  VenireNavigationHighlightLayer,
} from "../expressive/VenireNavigationHighlightLayer";
import { VenireNavigationLayers } from "../chrome/navigation_dock_parity_part2";
import { VenireShaderSurface } from "../theme/VenireShaderSurface";
import {
  ENERGY_DOCK_AURA_WGSL,
  ENERGY_DOCK_PILL_WGSL,
  hexToRgbaVec4,
} from "../energy/shaders";
import { VENIRE_ENERGY_SURFACES } from "../../tokens/venire_theme";
import {
  hexToRgba,
  resolveChromePalette,
  VENIRE_ENERGY_FAMILIES,
  type VenireEnergyFamilyTokens,
} from "../chrome/chrome_tokens";
import {
  buildVenireTransitionStyle,
  configureVenireLayoutSpring,
  resolveM3MotionToken,
  resolveVenireMotionSpec,
  useVenireMotion,
  type VenireMotionRole,
  type VenireMotionSpec,
  type VenireMotionTier,
  type VenireTransitionStyle,
} from "../expressive/expressive_motion";
import { VenireGlyph, type VenireGlyphName } from "../icons/VenireGlyph";
import { lerpColorCss, rgbaColor } from "../sidebar/sidebar_theme";
import { ENERGY_FAMILIES } from "../sidebar/VenireSidebarNavItem";
import { VenireNavigationMark, type VenireNavigationLayersSpec } from "../sidebar/VenireNavigationMark";

export type MobileDockMotionTarget = "tab" | "workspaceOrb";

export function resolveMobileDockMotionRole(target: MobileDockMotionTarget): VenireMotionRole {
  return target === "workspaceOrb" ? "navWorkspace" : "navTab";
}

export function resolveMobileDockM3Token(target: MobileDockMotionTarget) {
  return resolveM3MotionToken(resolveMobileDockMotionRole(target));
}

export function resolveMobileDockMotionSpec(
  target: MobileDockMotionTarget,
  tier: VenireMotionTier,
  systemReducedMotion = false,
  explicitReducedMotion = false,
): VenireMotionSpec {
  return resolveVenireMotionSpec(
    resolveMobileDockMotionRole(target),
    tier,
    systemReducedMotion || explicitReducedMotion,
  );
}

export function resolveMobileDockIndicatorStyle(spec: VenireMotionSpec): VenireTransitionStyle {
  return buildVenireTransitionStyle(spec, "background-color, opacity", "opacity");
}

import {
  MOBILE_DOCK_ACTIVE_PILL_HEIGHT_PX,
  MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX,
  MOBILE_DOCK_MAX_CLEARANCE_PX,
  MOBILE_DOCK_ORB_SIZE_PX,
  MOBILE_DOCK_OUTER_HEIGHT_PX,
  normalizeSafeAreaBottom,
  resolveMobileBottomPadding,
  resolveMobileDockBottomOffset,
  type ResolveMobileBottomPaddingOptions,
  type SafeAreaBottomInput,
} from "./mobileDockLayout";

export {
  MOBILE_DOCK_ACTIVE_PILL_HEIGHT_PX,
  MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX,
  MOBILE_DOCK_MAX_CLEARANCE_PX,
  MOBILE_DOCK_ORB_SIZE_PX,
  MOBILE_DOCK_OUTER_HEIGHT_PX,
  normalizeSafeAreaBottom,
  resolveMobileBottomPadding,
  resolveMobileDockBottomOffset,
  type ResolveMobileBottomPaddingOptions,
  type SafeAreaBottomInput,
};

export type MobileDockFamily = "blue" | "yellow" | "green" | "violet" | "red";

export interface VenireMobileDockDestination {
  readonly id: string;
  readonly label: string;
  readonly glyph: VenireGlyphName;
  readonly family: MobileDockFamily;
  readonly layers?: VenireNavigationLayersSpec;
}

export interface VenireEnergyFloatingDockProps {
  readonly destinations: readonly VenireMobileDockDestination[];
  readonly activeId: () => string;
  readonly onSelect: (id: string) => void;
  readonly isDark: () => boolean;
  readonly layeredIcons?: () => boolean;
  readonly backgroundShapes?: () => boolean;
  readonly overlapShapes?: () => boolean;
  readonly randomShapes?: () => boolean;
  /** Optional workspace switcher orb shown beside the floating pill dock. */
  readonly bubbleSlot?: () => import("nsh").JSX.Element;
  readonly workspaceShort?: () => string;
  readonly workspaceAccent?: () => string;
  readonly onPressWorkspace?: () => void;
  readonly bottomInset?: number;
  readonly hidden?: () => boolean;
  /** Optional native bottom safe-area inset (px or reactive getter). When > 0, overrides fixed `bottomInset`. */
  readonly safeAreaBottom?: number | (() => number);
  /** Optional explicit motion tier override (defaults to `VenireMotionScope`). */
  readonly motionTier?: () => VenireMotionTier;
  /** Optional explicit accessibility `reducedMotion` override. */
  readonly reducedMotion?: () => boolean;
}

const DOCK_INSET_PX = 6;
const DOCK_SLIDE_DURATION_MS = 360;
const DOCK_MAX_WIDTH_PX = 340;
const AURA_PAD_X = 24;
const AURA_PAD_Y = 20;

const FAMILY_ACCENT: Record<
  MobileDockFamily,
  { dark: string; light: string; glowDark: string; glowLight: string }
> = {
  blue: {
    dark: VENIRE_ENERGY_FAMILIES.blue.highlightColor,
    light: VENIRE_ENERGY_FAMILIES.blue.topColor,
    glowDark: hexToRgba(VENIRE_ENERGY_FAMILIES.blue.ambientGlow, 0.24),
    glowLight: hexToRgba(VENIRE_ENERGY_FAMILIES.blue.ambientGlow, 0.14),
  },
  yellow: {
    dark: VENIRE_ENERGY_FAMILIES.yellow.midColor,
    light: VENIRE_ENERGY_FAMILIES.yellow.pillStartColor,
    glowDark: hexToRgba(VENIRE_ENERGY_FAMILIES.yellow.ambientGlow, 0.22),
    glowLight: hexToRgba(VENIRE_ENERGY_FAMILIES.yellow.ambientGlow, 0.16),
  },
  green: {
    dark: VENIRE_ENERGY_FAMILIES.green.highlightColor,
    light: VENIRE_ENERGY_FAMILIES.green.topColor,
    glowDark: hexToRgba(VENIRE_ENERGY_FAMILIES.green.ambientGlow, 0.24),
    glowLight: hexToRgba(VENIRE_ENERGY_FAMILIES.green.ambientGlow, 0.14),
  },
  violet: {
    dark: VENIRE_ENERGY_FAMILIES.violet.highlightColor,
    light: VENIRE_ENERGY_FAMILIES.violet.topColor,
    glowDark: hexToRgba(VENIRE_ENERGY_FAMILIES.violet.ambientGlow, 0.24),
    glowLight: hexToRgba(VENIRE_ENERGY_FAMILIES.violet.ambientGlow, 0.14),
  },
  red: {
    dark: VENIRE_ENERGY_FAMILIES.red.highlightColor,
    light: VENIRE_ENERGY_FAMILIES.red.topColor,
    glowDark: hexToRgba(VENIRE_ENERGY_FAMILIES.red.ambientGlow, 0.24),
    glowLight: hexToRgba(VENIRE_ENERGY_FAMILIES.red.ambientGlow, 0.14),
  },
};

function easeOutCubic(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function toLayerSpec(raw: VenireNavigationLayers): VenireNavigationLayersSpec {
  return {
    back: raw.back,
    front: raw.front,
    overlap: raw.overlap,
    randomOnSelect: raw.randomOnSelect,
  };
}

function resolveSlotBounds(
  totalWidth: number,
  count: number,
  activeIdx: number,
): { left: number; right: number; width: number } {
  const innerW = Math.max(0, totalWidth - DOCK_INSET_PX * 2);
  if (count <= 0 || innerW <= 0) return { left: DOCK_INSET_PX, right: DOCK_INSET_PX, width: 0 };
  const idx = Math.max(0, Math.min(count - 1, activeIdx));
  const totalWeight = Math.max(1, count - 1 + 1.55);
  let x = DOCK_INSET_PX;
  for (let i = 0; i < count; i++) {
    const w = (innerW * (i === idx ? 1.55 : 1)) / totalWeight;
    if (i === idx) {
      return { left: x, right: x + w, width: w };
    }
    x += w;
  }
  return { left: DOCK_INSET_PX, right: DOCK_INSET_PX + innerW, width: innerW };
}

function familyTokens(family: MobileDockFamily): VenireEnergyFamilyTokens {
  return VENIRE_ENERGY_FAMILIES[family] ?? VENIRE_ENERGY_FAMILIES.blue;
}

export function VenireEnergyFloatingDock(props: VenireEnergyFloatingDockProps) {
  const motion = useVenireMotion();
  const effectiveTier = (): VenireMotionTier =>
    props.motionTier ? props.motionTier() : motion().tier;
  const isReduced = (): boolean =>
    motion().systemReducedMotion || Boolean(props.reducedMotion?.());
  const tabMotionSpec = () => resolveMobileDockMotionSpec("tab", effectiveTier(), isReduced());
  // Radical Muted Grayscale outer dock body matching Flutter venire_energy_dock.dart
  const dockBg = () => (props.isDark() ? "#121318" : "#FFFFFF");
  const dockBorder = () => (props.isDark() ? "#22252C" : "#E2E6EE");
  const inactiveFg = () => resolveChromePalette(props.isDark(), "energy").onSurfaceVariant;
  const defaultOrbAccent = () =>
    props.isDark() ? FAMILY_ACCENT.blue.dark : FAMILY_ACCENT.blue.light;
  const orbShort = () => (props.workspaceShort ? props.workspaceShort() : "PT");
  const orbAccent = () => (props.workspaceAccent ? props.workspaceAccent() : defaultOrbAccent());
  const hidden = () => props.hidden?.() ?? false;
  const bottomPad = () =>
    resolveMobileDockBottomOffset(
      props.safeAreaBottom,
      props.bottomInset ?? MOBILE_DOCK_DEFAULT_BOTTOM_INSET_PX,
    );

  // 1:1 VenireNavigationLayerBuilder semantics for Energy mobile dock.
  const drawnLayers = signal<Record<string, VenireNavigationLayersSpec>>({});
  let prevDrawnId = "";
  effect(() => {
    const activeId = props.activeId();
    const list = props.destinations;
    if (activeId && activeId !== prevDrawnId) {
      prevDrawnId = activeId;
      const item = list.find((d) => d.id === activeId);
      const lyr = item?.layers ?? toLayerSpec(VenireNavigationLayers.forId(activeId));
      if (props.randomShapes?.() || lyr.randomOnSelect) {
        const base = { ...untracked(drawnLayers) };
        const prev = base[activeId] ?? lyr;
        const overlap = props.overlapShapes?.() ?? lyr.overlap ?? false;
        const next = new VenireNavigationLayers(prev.back, prev.front, {
          overlap,
          randomOnSelect: true,
        }).shuffled(activeId);
        base[activeId] = toLayerSpec(next);
        drawnLayers.set(base);
      }
    }
  });

  // Synchronized elastic pill slide animation state (360ms matching Flutter _slideDuration)
  const slideFromIdx = signal(
    Math.max(0, props.destinations.findIndex((d) => d.id === props.activeId())),
  );
  const slideToIdx = signal(untracked(slideFromIdx));
  const slideProgress = signal(1);
  let lastActiveId = props.activeId();
  let slideRaf = 0;

  const cancelSlide = () => {
    if (slideRaf && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(slideRaf);
      slideRaf = 0;
    }
  };
  cleanup(cancelSlide);

  effect(() => {
    const id = props.activeId();
    const idx = Math.max(0, props.destinations.findIndex((d) => d.id === id));
    if (id === lastActiveId) return;
    const prevIdx = Math.max(0, props.destinations.findIndex((d) => d.id === lastActiveId));
    lastActiveId = id;
    cancelSlide();
    if (tabMotionSpec().isInstant || typeof requestAnimationFrame !== "function") {
      slideFromIdx.set(idx);
      slideToIdx.set(idx);
      slideProgress.set(1);
      return;
    }
    slideFromIdx.set(prevIdx);
    slideToIdx.set(idx);
    slideProgress.set(0);
    const start = typeof performance !== "undefined" ? performance.now() : Date.now();
    const tick = (now: number) => {
      const elapsed = Math.max(0, (typeof now === "number" ? now : Date.now()) - start);
      const p = Math.min(1, elapsed / DOCK_SLIDE_DURATION_MS);
      slideProgress.set(p);
      if (p < 1) {
        slideRaf = requestAnimationFrame(tick);
      } else {
        slideFromIdx.set(idx);
        slideRaf = 0;
      }
    };
    slideRaf = requestAnimationFrame(tick);
  });

  const activeDest = () =>
    props.destinations.find((d) => d.id === props.activeId()) ?? props.destinations[0];

  const resolveDestLayers = (dest: VenireMobileDockDestination): VenireNavigationLayersSpec => {
    const fallback = dest.layers ?? toLayerSpec(VenireNavigationLayers.forId(dest.id));
    const base = drawnLayers()[dest.id] ?? fallback;
    return { ...base, overlap: props.overlapShapes?.() ?? base.overlap ?? false };
  };

  const interpolateColors = () => {
    const count = props.destinations.length;
    const fromDest = props.destinations[Math.max(0, Math.min(count - 1, slideFromIdx()))];
    const toDest = props.destinations[Math.max(0, Math.min(count - 1, slideToIdx()))];
    const fromFam = familyTokens(fromDest?.family ?? "blue");
    const toFam = familyTokens(toDest?.family ?? "blue");
    const t = easeInOutCubic(slideProgress());
    const dark = props.isDark();
    return {
      topColor: lerpColorCss(
        dark ? fromFam.midColor : fromFam.pillStartColor,
        dark ? toFam.midColor : toFam.pillStartColor,
        t,
      ),
      midColor: lerpColorCss(fromFam.pillEndColor, toFam.pillEndColor, t),
      coreColor: lerpColorCss(fromFam.ignitionCore, toFam.ignitionCore, t),
      glowColor: lerpColorCss(fromFam.ambientGlow, toFam.ambientGlow, t),
      pulse: slideFromIdx() === slideToIdx() ? 0 : Math.sin(slideProgress() * Math.PI),
    };
  };

  const pillFrame = (totalW: number) => {
    const count = props.destinations.length;
    const fromRect = resolveSlotBounds(totalW, count, slideFromIdx());
    const toRect = resolveSlotBounds(totalW, count, slideToIdx());
    const t = slideProgress();
    const leadT = easeOutCubic(Math.min(1, t / 0.62));
    const trailT = easeInOutCubic(Math.max(0, Math.min(1, (t - 0.18) / 0.82)));
    const movingRight = toRect.left >= fromRect.left;
    const left = movingRight
      ? fromRect.left + (toRect.left - fromRect.left) * trailT
      : fromRect.left + (toRect.left - fromRect.left) * leadT;
    const right = movingRight
      ? fromRect.right + (toRect.right - fromRect.right) * leadT
      : fromRect.right + (toRect.right - fromRect.right) * trailT;
    return { left, right, width: Math.max(0, right - left) };
  };

  return (
    <View
      class="absolute left-0 right-0 flex-row items-center justify-center px-[14px] gap-[8px]"
      accessibilityElementsHidden={hidden()}
      style={{
        bottom: bottomPad(),
        opacity: hidden() ? 0 : 1,
        pointerEvents: hidden() ? "none" : "box-none",
        transform: [{ translateY: hidden() ? bottomPad() + MOBILE_DOCK_OUTER_HEIGHT_PX : 0 }],
        ...buildVenireTransitionStyle(tabMotionSpec(), "transform, opacity"),
      }}
    >
      {/* Main 64px Floating Pill Navigation Dock (4-layer optical Energy structure) */}
      <View
        class="flex-1 h-[64px] relative"
        style={{ maxWidth: DOCK_MAX_WIDTH_PX }}
      >
        {/* Layer 1: Localized outer contour & exponential under-glow aura (WGSL + Canvas fallback) */}
        <VenireShaderSurface
          source={ENERGY_DOCK_AURA_WGSL}
          paused={true}
          renderScale={0.75}
          style={{
            position: "absolute",
            left: -AURA_PAD_X,
            right: -AURA_PAD_X,
            top: -AURA_PAD_Y,
            bottom: -AURA_PAD_Y,
            pointerEvents: "none",
          }}
          uniforms={(() => {
            const list = props.destinations;
            const count = Math.max(1, list.length);
            const idx = Math.max(0, slideToIdx());
            const fam = familyTokens((list[idx] ?? list[0])?.family ?? "blue");
            const totalWeight = Math.max(1, count - 1 + 1.55);
            const focusW = 1.55 / totalWeight;
            const focusX = (idx + 0.775) / totalWeight;
            const pulse = slideFromIdx() === slideToIdx() ? 0 : Math.sin(slideProgress() * Math.PI);
            return {
              pad: [AURA_PAD_X, AURA_PAD_Y],
              focus_x: focusX,
              focus_w: focusW,
              is_dark: props.isDark() ? 1 : 0,
              pulse,
              c_accent: hexToRgbaVec4(fam.ambientGlow),
              c_core: hexToRgbaVec4(fam.ignitionCore),
            };
          })()}
          fallback={() => (
            <Canvas
              class="absolute"
              style={{
                left: -AURA_PAD_X,
                right: -AURA_PAD_X,
                top: -AURA_PAD_Y,
                bottom: -AURA_PAD_Y,
                pointerEvents: "none",
              }}
              draw={(ctx: any, sz: { width: number; height: number }) => {
                if (sz.width <= 0 || sz.height <= 0 || props.destinations.length === 0) return;
                const dark = props.isDark();
                const dockW = Math.max(0, sz.width - AURA_PAD_X * 2);
                const dockH = Math.max(0, sz.height - AURA_PAD_Y * 2);
                const frame = pillFrame(dockW);
                const colors = interpolateColors();
                const cx = AURA_PAD_X + frame.left + frame.width / 2;
                const cy = AURA_PAD_Y + dockH * (dark ? 0.56 : 0.68);
                const r = Math.max(dockH * 0.72, frame.width * 0.85);
                const alpha = (dark ? 0.28 : 0.22) + colors.pulse * 0.12;
                ctx.save();
                if (typeof ctx.clearRect === "function") {
                  ctx.clearRect(0, 0, sz.width, sz.height);
                }
                if (typeof ctx.createRadialGradient === "function") {
                  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
                  grad.addColorStop(0, rgbaColor(colors.glowColor, alpha));
                  grad.addColorStop(0.55, rgbaColor(colors.glowColor, alpha * 0.42));
                  grad.addColorStop(1, rgbaColor(colors.glowColor, 0));
                  ctx.fillStyle = grad;
                  ctx.beginPath();
                  ctx.arc(cx, cy, r, 0, Math.PI * 2);
                  ctx.fill();
                }
                ctx.restore();
              }}
            />
          )}
        />

        {/* Layer 2: Neutral grayscale outer dock body + hairline border */}
        <View
          class="absolute inset-0 rounded-full overflow-hidden"
          style={{
            backgroundColor: dockBg(),
            borderWidth: 1,
            borderColor: dockBorder(),
            boxShadow: [
              {
                x: 0,
                y: props.isDark() ? 6 : 4,
                blur: props.isDark() ? 12 : 10,
                color: props.isDark() ? "rgba(0,0,0,0.40)" : "rgba(11,18,32,0.08)",
              },
            ],
          }}
        >
          {/* Layer 3: Clipped elastic active optical capsule (fallback radial gradient + specular rim) */}
          <Canvas
            class="absolute inset-0"
            style={{ pointerEvents: "none" }}
            draw={(ctx: any, sz: { width: number; height: number }) => {
              if (sz.width <= 0 || sz.height <= 0 || props.destinations.length === 0) return;
              const dark = props.isDark();
              const frame = pillFrame(sz.width);
              if (frame.width <= 0) return;
              const colors = interpolateColors();
              const pillH = MOBILE_DOCK_ACTIVE_PILL_HEIGHT_PX;
              const pillY = (sz.height - pillH) / 2;
              const pillR = pillH / 2;

              ctx.save();
              if (typeof ctx.clearRect === "function") {
                ctx.clearRect(0, 0, sz.width, sz.height);
              }
              // Clip to outer capsule tray
              traceRoundedRectClip(ctx, 0, 0, sz.width, sz.height, sz.height / 2);
              ctx.clip();

              // Active pill fill: radial gradient matching Flutter _paintFallbackCapsule
              traceRoundedRectClip(ctx, frame.left, pillY, frame.width, pillH, pillR);
              if (typeof ctx.createRadialGradient === "function") {
                const gx = frame.left + frame.width * 0.59;
                const gy = pillY + pillH * 0.825;
                const gr = Math.max(frame.width, pillH) * 0.72;
                const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
                grad.addColorStop(
                  0,
                  lerpColorCss(colors.midColor, colors.coreColor, 0.48 + colors.pulse * 0.2),
                );
                grad.addColorStop(0.52, colors.midColor);
                grad.addColorStop(1, colors.topColor);
                ctx.fillStyle = grad;
              } else {
                ctx.fillStyle = colors.midColor;
              }
              ctx.fill();

              // 0.8px top-to-bottom specular highlight border
              traceRoundedRectClip(
                ctx,
                frame.left + 0.6,
                pillY + 0.6,
                Math.max(0, frame.width - 1.2),
                Math.max(0, pillH - 1.2),
                Math.max(0, pillR - 0.6),
              );
              if (typeof ctx.createLinearGradient === "function") {
                const strokeGrad = ctx.createLinearGradient(0, pillY, 0, pillY + pillH);
                strokeGrad.addColorStop(0, dark ? "rgba(255,255,255,0.24)" : "rgba(255,255,255,0.34)");
                strokeGrad.addColorStop(1, rgbaColor(colors.coreColor, 0.42));
                ctx.strokeStyle = strokeGrad;
              } else {
                ctx.strokeStyle = rgbaColor(colors.coreColor, 0.42);
              }
              ctx.lineWidth = 0.8;
              ctx.stroke();

              ctx.restore();
            }}
          />

          {/* Layer 4: Foreground icons, labels, and active-tab onSolid highlight overlay */}
          <View class="absolute inset-0 flex-row items-center px-[6px]">
            {props.destinations.map((dest) => {
              const active = () => props.activeId() === dest.id;
              const fg = () => (active() ? "#FFFFFF" : inactiveFg());

              return (
                <View
                  role="button"
                  accessibilityLabel={dest.label}
                  accessibilityState={{ selected: active(), disabled: false }}
                  onPress={() => {
                    if (!tabMotionSpec().isInstant) {
                      configureVenireLayoutSpring("navTab", effectiveTier(), isReduced());
                    }
                    props.onSelect(dest.id);
                  }}
                  class="h-[52px] rounded-full flex-row items-center justify-center gap-[5px] relative overflow-hidden"
                  style={{
                    flex: active() ? 1.55 : 1,
                    paddingLeft: active() ? 12 : 6,
                    paddingRight: active() ? 12 : 6,
                    ...resolveMobileDockIndicatorStyle(tabMotionSpec()),
                  }}
                >
                  {active() && shadersAvailable() && slideFromIdx() === slideToIdx() ? (
                    <VenireShaderSurface
                      source={ENERGY_DOCK_PILL_WGSL}
                      paused={true}
                      style={{
                        position: "absolute",
                        top: 0,
                        right: 0,
                        bottom: 0,
                        left: 0,
                        pointerEvents: "none",
                      }}
                      uniforms={(() => {
                        const fam = familyTokens(dest.family);
                        return {
                          is_dark: props.isDark() ? 1 : 0,
                          pulse: 0,
                          dir: 0,
                          free_shape: 0,
                          host_layers: 0,
                          c_top: hexToRgbaVec4(fam.topColor),
                          c_mid: hexToRgbaVec4(fam.midColor),
                          c_core: hexToRgbaVec4(fam.ignitionCore),
                        };
                      })()}
                    />
                  ) : null}
                  {(props.backgroundShapes?.() ?? true) ? (
                    <VenireNavigationHighlightLayer
                      layers={() => resolveDestLayers(dest)}
                      selected={active}
                      isEnergy={() => true}
                      onSolid={true}
                      tintHex={() => interpolateColors().coreColor}
                      role={
                        (dest.family === "blue"
                          ? "primary"
                          : dest.family === "red" || dest.family === "violet"
                            ? "tertiary"
                            : "secondary") as ColorRole
                      }
                      height={MOBILE_DOCK_ACTIVE_PILL_HEIGHT_PX}
                      borderRadius={999}
                      strengthOverride={() => (active() ? 1 : 0)}
                      pulseOverride={() => (active() ? interpolateColors().pulse : 0)}
                      progressOverride={() => slideProgress()}
                    />
                  ) : null}
                  {props.layeredIcons?.() ? (
                    <VenireNavigationMark
                      layers={resolveDestLayers(dest)}
                      family={ENERGY_FAMILIES[dest.family]}
                      familyName={dest.family}
                      glyph={dest.glyph}
                      selected={active}
                      isDark={props.isDark}
                      onPill={true}
                      size={22}
                    />
                  ) : (
                    <VenireGlyph name={dest.glyph} size={20} color={fg} filled={active} />
                  )}
                  {active() ? (
                    <Text
                      class="text-[12px] leading-[16px] font-bold truncate"
                      style={{ color: fg() }}
                    >
                      {dest.label}
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        </View>
      </View>

      {props.bubbleSlot?.()}
      {/* Arc-style x M3E Floating Workspace Switcher Orb (VenireMobileWorkspaceDockButton) */}
      {props.onPressWorkspace ? (
        <View
          role="button"
          accessibilityLabel={`切换工作区（当前 ${orbShort()}）`}
          accessibilityState={{ selected: false, disabled: false }}
          onPress={() => {
            if (!resolveMobileDockMotionSpec("workspaceOrb", effectiveTier(), isReduced()).isInstant) {
              configureVenireLayoutSpring("navWorkspace", effectiveTier(), isReduced());
            }
            props.onPressWorkspace?.();
          }}
          class="w-[56px] h-[56px] rounded-full items-center justify-center relative overflow-hidden"
          style={{
            backgroundColor: dockBg(),
            borderWidth: 1,
            borderColor: dockBorder(),
          }}
        >
          <Canvas
            class="absolute inset-0"
            draw={(cx, sz) => {
              const accent = orbAccent();
              const r = Math.min(sz.width, sz.height) / 2;
              cx.beginPath();
              cx.arc(r, r, r - 6, 0, Math.PI * 2);
              cx.fillStyle = hexToRgba(accent, props.isDark() ? 0.2 : 0.12);
              cx.fill();
              cx.lineWidth = 1.6;
              cx.strokeStyle = accent;
              cx.stroke();
            }}
          />
          <Text
            class="text-[13px] leading-[16px] font-extrabold"
            style={{
              color: orbAccent(),
            }}
          >
            {orbShort()}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
