/**
 * 1:1 Flutter→NSH parity port for EnergyUI widget group A:
 * - `energy_biolum_icon.dart` (`VenireEnergyBiolumIcon`)
 * - `energy_canvas_stage.dart` (`VenireEnergyCanvasStage`, `VenireEnergyScene`)
 * - `energy_decorators.dart` (`VenireEnergyAccentFamily`, `VenireEnergyScope`,
 *   `VenireEnergyOverlapBadge`, `VenireEnergyHaloDecorator`,
 *   `VenireEnergyHeaderHorizon`)
 * - `energy_pill_input.dart` (`VenireEnergyPillInput`)
 *
 * Reuses `nsh-m3@0.3.3` (`Button`, `Icon`, `TextField`) and existing
 * `VenireEnergy*` helpers without touching shared hotspots (`theme.json`,
 * `venire-ui/src/index.ts`, `ledger/`).
 */

import {
  Canvas, cleanup, computed, context, effect, shadersAvailable, signal, Text, View,
  type Accessor, type JSX, type ShaderUniform,
} from "nsh";
import { VenireShaderSurface } from "../theme/VenireShaderSurface";
import {
  BOREALIS_DOME_WGSL,
  ENERGY_RIBBON_WGSL,
  RADIAL_VOICE_BEACON_WGSL,
  THINKING_MORPH_WGSL,
} from "./shaders";
import { Button, Icon, TextField } from "nsh-m3";
import { SEARCH, STAR } from "nsh-m3/icons/rounded";
import {
  energyAccentFamilyForIndex, energyRestingTint, VENIRE_ENERGY_ACCENT_FAMILIES,
  VENIRE_ENERGY_ACCENT_PALETTES, VenireEnergyOverlapBadge,
  type VenireEnergyAccentFamily, type VenireEnergyOverlapBadgeProps,
} from "../expressive/VenireEnergyDecorators";
import { useVenireExpressiveTheme } from "../expressive/expressive_theme";
import {
  buildVenireTransitionStyle,
  evaluateVenireSpringCurve,
  resolveVenireMotionSpec,
  useVenireMotion,
  VENIRE_MOTION_DURATIONS,
} from "../expressive/expressive_motion";
import { VENIRE_ENERGY_SURFACES } from "../../tokens/venire_theme";
import { hexToRgba, VENIRE_ENERGY_SPECTRUM } from "./energy_math";
import { VenireEnergyHaloDecorator, type VenireEnergyHaloDecoratorProps } from "./VenireEnergyHaloDecorator";
import { VenireEnergyHeaderHorizon, type VenireEnergyHeaderHorizonProps } from "./VenireEnergyHeaderHorizon";

export {
  energyAccentFamilyForIndex, energyRestingTint, VENIRE_ENERGY_ACCENT_FAMILIES,
  VENIRE_ENERGY_ACCENT_PALETTES, VenireEnergyHaloDecorator, VenireEnergyHeaderHorizon,
  VenireEnergyOverlapBadge,
};
export type {
  VenireEnergyAccentFamily, VenireEnergyHaloDecoratorProps,
  VenireEnergyHeaderHorizonProps, VenireEnergyOverlapBadgeProps,
};

/** Exact visual scenes from `venire_energy_state.dart`. */
export type VenireEnergyScene =
  | "spectrumShiftRibbon"
  | "concentratedBlueHorizon"
  | "radialVoiceBeacon"
  | "borealisNavyDome"
  | "thinkingMorphPolygons"
  | "recededRest";

/** Export family list constant matching Dart `VenireEnergyAccentFamily.values`. */
export const ENERGY_ACCENT_FAMILY_VALUES = VENIRE_ENERGY_ACCENT_FAMILIES;

/** Helper mirroring Dart `VenireEnergyAccentFamily.forIndex(index)`. */
export function resolveEnergyAccentFamilyForIndex(index: number): VenireEnergyAccentFamily {
  return energyAccentFamilyForIndex(index);
}

/** Lookup helper mirroring Dart `VenireEnergyAccentFamily` getters. */
export function getVenireEnergyAccentTokens(family: VenireEnergyAccentFamily) {
  const pal = VENIRE_ENERGY_ACCENT_PALETTES[family];
  return {
    basePlane: pal.basePlane,
    topColor: pal.topColor,
    midColor: pal.midColor,
    highlightColor: pal.highlightColor,
    pillStartColor: pal.pillStartColor,
    pillEndColor: pal.pillEndColor,
    pillGradient: [pal.pillStartColor, pal.pillEndColor] as const,
    onPillForeground: pal.onPillForeground,
    pillForegroundShadowColor: pal.pillForegroundShadowColor,
    ignitionCore: pal.ignitionCore,
    ignitionEdge: pal.ignitionEdge,
    ambientGlow: pal.ambientGlow,
    restingTint: (neutralHex: string, isDark: boolean) => energyRestingTint(neutralHex, family, isDark),
  };
}

/** Contextual `VenireEnergyAccentFamily` scope mirroring Dart `VenireEnergyScope`. */
export const VenireEnergyScopeContext = context<Accessor<VenireEnergyAccentFamily | null>>(() => null);

export interface VenireEnergyScopeProps {
  readonly family: VenireEnergyAccentFamily;
  readonly children?: JSX.Element;
}

export function VenireEnergyScope(props: VenireEnergyScopeProps) {
  const value = computed<VenireEnergyAccentFamily>(() => props.family);
  return <VenireEnergyScopeContext.Provider value={value}>{props.children}</VenireEnergyScopeContext.Provider>;
}

/** Equivalent to Dart `VenireEnergyScope.maybeOf(context)`. */
export function maybeVenireEnergyScope(): VenireEnergyAccentFamily | null {
  return VenireEnergyScopeContext()();
}

/** Equivalent to Dart `VenireEnergyScope.of(context, fallback: ...)`. */
export function useVenireEnergyScope(
  fallback: VenireEnergyAccentFamily = "blue",
): Accessor<VenireEnergyAccentFamily> {
  const scoped = VenireEnergyScopeContext();
  return computed(() => scoped() ?? fallback);
}

function hexHueDegrees(hex: string): number {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return 210;
  const r = (parseInt(clean.slice(0, 2), 16) || 0) / 255;
  const g = (parseInt(clean.slice(2, 4), 16) || 0) / 255;
  const b = (parseInt(clean.slice(4, 6), 16) || 0) / 255;
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d <= 1e-6) return 210;
  let h = 0;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

function inferEnergyFamilyFromGradient(
  frontGradient: readonly string[],
  explicit?: VenireEnergyAccentFamily,
): VenireEnergyAccentFamily {
  if (explicit) return explicit;
  const hue = hexHueDegrees(frontGradient[0] ?? VENIRE_ENERGY_SPECTRUM[0]);
  if (hue >= 35 && hue < 75) return "yellow";
  if (hue >= 75 && hue < 165) return "green";
  if (hue >= 245 && hue < 310) return "violet";
  if (hue >= 310 || hue < 35) return "red";
  return "blue";
}

function drawRoundedBar(ctx: any, x: number, y: number, w: number, h: number, r: number) {
  const cr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, cr);
  else ctx.rect(x, y, w, h);
}

export interface VenireEnergyBiolumIconProps {
  readonly label: string;
  readonly subtitle: string;
  readonly backSheetColor: string;
  readonly frontGradient: readonly string[];
  readonly ignitionColor: string;
  readonly iconSource?: string;
  readonly family?: VenireEnergyAccentFamily;
  readonly monochromeSilhouette?: boolean;
  readonly isDark?: boolean;
  readonly onPress?: () => void;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}

/**
 * 1:1 port of `VenireEnergyBiolumIcon` (`energy_biolum_icon.dart`).
 * Single-dominant-hue bioluminescent app icon with press/hover ignition aura,
 * monochrome silhouette verification mode, and hue-shifted identity pill bar.
 */
export function VenireEnergyBiolumIcon(props: VenireEnergyBiolumIconProps) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const motionSpec = () =>
    resolveVenireMotionSpec("overlayPopover", motion().tier, motion().systemReducedMotion);
  const ignited = signal(false);
  const mono = () => Boolean(props.monochromeSilhouette);
  const dark = () => props.isDark ?? theme().isDark;
  const family = () => inferEnergyFamilyFromGradient(props.frontGradient, props.family);
  const palette = () => VENIRE_ENERGY_ACCENT_PALETTES[family()];

  const drawIdentityPill = (ctx: any, sz: { width: number; height: number }) => {
    const { width: w, height: h } = sz;
    if (w <= 0 || h <= 0) return;
    drawRoundedBar(ctx, 0, 0, w, h, h * 0.5);
    if (mono()) {
      ctx.fillStyle = theme().colors.onSurfaceVariant;
      ctx.fill();
      return;
    }
    const pal = palette();
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, pal.topColor);
    grad.addColorStop(0.5, pal.midColor);
    grad.addColorStop(1, pal.ignitionCore);
    ctx.fillStyle = grad;
    ctx.fill();
  };

  const surfaceColor = mono() ? theme().colors.surfaceContainer : dark() ? VENIRE_ENERGY_SURFACES.dark.surfaceLow : VENIRE_ENERGY_SURFACES.light.surfaceLow;
  const borderColor = ignited()
    ? mono()
      ? theme().colors.onSurfaceVariant
      : hexToRgba(palette().ambientGlow, 0.55)
    : theme().colors.outlineVariant;
  const cardShadow =
    !mono() && ignited()
      ? {
          shadowColor: palette().ambientGlow,
          shadowOpacity: 0.22,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 6 },
        }
      : {};

  const body = (
    <View
      testID={props.testID}
      style={{
        paddingHorizontal: 18,
        paddingVertical: 18,
        borderRadius: 24,
        backgroundColor: surfaceColor,
        borderWidth: 1,
        borderColor,
        alignItems: "center",
        justifyContent: "center",
        transform: [{ translateY: ignited() && motionSpec().enableSpatialTransform ? -3 : 0 }],
        ...buildVenireTransitionStyle(
          motionSpec(),
          "transform, border-color, background-color",
          "border-color, background-color",
        ),
        ...cardShadow,
      }}
    >
      {mono() ? (
        <View style={{ width: 58, height: 58, position: "relative", alignItems: "center", justifyContent: "center" }}>
          <View
            style={{
              position: "absolute",
              top: 3,
              right: 5,
              width: 40,
              height: 40,
              borderRadius: 13,
              backgroundColor: hexToRgba(theme().colors.onSurface, 0.22),
            }}
          />
          <View
            style={{
              position: "absolute",
              bottom: 3,
              left: 5,
              width: 44,
              height: 44,
              borderRadius: 14,
              backgroundColor: theme().colors.onSurface,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon source={props.iconSource ?? STAR} size={24} color={theme().colors.surface} />
          </View>
        </View>
      ) : (
        <VenireEnergyOverlapBadge
          family={family()}
          size={58}
          isDark={dark()}
          ignited={ignited()}
          iconSource={props.iconSource ?? STAR}
          accessibilityLabel={props.label}
        />
      )}
      <View style={{ height: 14 }} />
      <View style={{ width: 68, height: 6 }}>
        <Canvas class="w-full h-full" draw={drawIdentityPill} />
      </View>
      <View style={{ height: 10 }} />
      <Text style={{ color: theme().colors.onSurface, fontSize: 12.5, fontWeight: "600", textAlign: "center" }}>
        {props.label}
      </Text>
      <View style={{ height: 2 }} />
      <Text style={{ color: theme().colors.onSurfaceVariant, fontSize: 10.5, textAlign: "center" }}>
        {props.subtitle}
      </Text>
    </View>
  );

  if (typeof props.onPress !== "function") return body;
  return (
    <View
      role="button"
      accessibilityLabel={props.accessibilityLabel ?? `打开 ${props.label}`}
      accessibilityState={{ selected: ignited() }}
      onPress={props.onPress}
    >
      {body}
    </View>
  );
}

export interface VenireEnergyCanvasStageProps {
  readonly scene: VenireEnergyScene;
  readonly intensity?: number;
  readonly lowPowerMode?: boolean;
  readonly height?: number;
  readonly borderRadius?: number;
  readonly overlay?: JSX.Element;
  readonly testID?: string;
}

/**
 * 1:1 port of `VenireEnergyCanvasStage` (`energy_canvas_stage.dart`).
 * Renders animated Energy scenes via Canvas 2D with unified `expressive_motion`
 * `recededRest` convergence, automatic loop stop in idle/lowPowerMode, and FPS/idle pill.
 */
export function VenireEnergyCanvasStage(props: VenireEnergyCanvasStageProps) {
  const motion = useVenireMotion();
  const recedeSpec = () =>
    resolveVenireMotionSpec("contentState", motion().tier, motion().systemReducedMotion);
  const elapsedSec = signal(0);
  const recede = signal(props.scene === "recededRest" ? 1 : 0);
  const fps = signal(60);
  const isLoopActive = signal(false);

  let timer: ReturnType<typeof setInterval> | null = null;
  let lastStamp = Date.now();
  let lastFpsStamp = Date.now();
  let frameSamples = 0;
  let recedeFrom = recede();
  let recedeTo = recede();
  let recedeProgress = 1;

  const isReceded = () => props.scene === "recededRest";
  const intensity = () => Math.max(0, Math.min(1, props.intensity ?? 0.85));

  const stopLoop = () => {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
    isLoopActive.set(false);
  };

  const syncLoop = () => {
    const target = isReceded() ? 1 : 0;
    const spec = recedeSpec();
    if (target !== recedeTo) {
      if (spec.isInstant || spec.durationMs <= 0) {
        recedeFrom = target;
        recedeTo = target;
        recedeProgress = 1;
        recede.set(target);
      } else {
        recedeFrom = recede();
        recedeTo = target;
        recedeProgress = 0;
      }
    }
    if (!(recedeProgress < 1 || (!shadersAvailable() && !isReceded() && !props.lowPowerMode))) {
      stopLoop();
      return;
    }
    if (timer !== null) return;
    lastStamp = Date.now();
    lastFpsStamp = lastStamp;
    frameSamples = 0;
    isLoopActive.set(true);
    timer = setInterval(() => {
      const now = Date.now();
      const dtMs = Math.max(0, Math.min(50, now - lastStamp));
      lastStamp = now;
      frameSamples += 1;
      if (now - lastFpsStamp >= 500) {
        const secs = (now - lastFpsStamp) / 1000;
        fps.set(secs > 0 ? Math.round(frameSamples / secs) : 60);
        frameSamples = 0;
        lastFpsStamp = now;
      }
      if (recedeProgress < 1) {
        const spec = recedeSpec();
        if (spec.isInstant || spec.durationMs <= 0) {
          recedeProgress = 1;
          recede.set(recedeTo);
        } else {
          const durMs = Math.max(1, spec.durationMs || VENIRE_MOTION_DURATIONS.defaultEffects);
          recedeProgress = Math.min(1, recedeProgress + dtMs / durMs);
          const eased = evaluateVenireSpringCurve(
            spec.spring,
            recedeProgress,
            Math.max(0.16, durMs / 1000),
          );
          recede.set(recedeFrom + (recedeTo - recedeFrom) * eased);
        }
      }
      if (!props.lowPowerMode) elapsedSec.set(elapsedSec() + dtMs / 1000);
      if (recedeProgress >= 1 && (isReceded() || props.lowPowerMode)) stopLoop();
    }, 16);
  };

  effect(() => {
    syncLoop();
    cleanup(stopLoop);
  });

  const drawStage = (ctx: any, sz: { width: number; height: number }) => {
    const { width: w, height: h } = sz;
    if (w <= 0 || h <= 0) return;
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h);
    const alpha = Math.max(0, Math.min(1, 1 - recede())) * intensity();
    if (alpha <= 0.01) return;
    const t = elapsedSec();

    if (props.scene === "radialVoiceBeacon") {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const baseR = Math.min(w, h) * 0.18;
      for (let i = 0; i < 3; i++) {
        const phase = (t * 0.55 + i / 3) % 1;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR + phase * Math.min(w, h) * 0.34, 0, Math.PI * 2);
        ctx.strokeStyle = hexToRgba("#3186FF", (1 - phase) * 0.58 * alpha);
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseR * 1.4);
      core.addColorStop(0, hexToRgba("#A6B2FF", 0.85 * alpha));
      core.addColorStop(0.6, hexToRgba("#3186FF", 0.42 * alpha));
      core.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = core;
      ctx.fillRect(0, 0, w, h);
      return;
    }
    if (props.scene === "borealisNavyDome") {
      const dome = ctx.createRadialGradient(w * 0.5, h * 0.9, h * 0.1, w * 0.5, h * 0.6, h * 0.95);
      dome.addColorStop(0, hexToRgba("#C7D2FF", 0.48 * alpha));
      dome.addColorStop(0.45, hexToRgba("#1A2968", 0.72 * alpha));
      dome.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = dome;
      ctx.fillRect(0, 0, w, h);
      return;
    }
    if (props.scene === "thinkingMorphPolygons") {
      const colors = ["#3186FF", "#A6B2FF", "#FF5E99"];
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(w * 0.5, h * 0.5);
        ctx.rotate(t * (0.45 + i * 0.2) + i * 1.1);
        const s = Math.min(w, h) * (0.28 + i * 0.06);
        drawRoundedBar(ctx, -s * 0.5, -s * 0.5, s, s, s * 0.34);
        ctx.fillStyle = hexToRgba(colors[i], 0.24 * alpha);
        ctx.fill();
        ctx.restore();
      }
      return;
    }
    if (props.scene === "spectrumShiftRibbon") {
      const grad = ctx.createLinearGradient(0, h, w, 0);
      for (let i = 0; i < VENIRE_ENERGY_SPECTRUM.length; i++) {
        grad.addColorStop(
          (i / (VENIRE_ENERGY_SPECTRUM.length - 1) + t * 0.08) % 1,
          hexToRgba(VENIRE_ENERGY_SPECTRUM[i], 0.62 * alpha),
        );
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, h * 0.35, w, h * 0.65);
      return;
    }
    const horizon = ctx.createLinearGradient(0, h, 0, 0);
    horizon.addColorStop(0, hexToRgba("#3186FF", 0.85 * alpha));
    horizon.addColorStop(0.55, hexToRgba("#A6B2FF", 0.35 * alpha));
    horizon.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = horizon;
    ctx.fillRect(0, 0, w, h);
  };

  const wgslConfig = (): { source: string; uniforms: Record<string, ShaderUniform> } | null => {
    const r = recede();
    const inten = intensity();
    switch (props.scene) {
      case "spectrumShiftRibbon":
        return {
          source: ENERGY_RIBBON_WGSL,
          uniforms: { intensity: inten, recede: r, focused: 0, time_offset: 0 },
        };
      case "concentratedBlueHorizon":
        return {
          source: ENERGY_RIBBON_WGSL,
          uniforms: { intensity: inten, recede: r, focused: 1, time_offset: 0 },
        };
      case "radialVoiceBeacon":
        return {
          source: RADIAL_VOICE_BEACON_WGSL,
          uniforms: { intensity: inten, recede: r, time_offset: 0, alpha_mode: 0 },
        };
      case "borealisNavyDome":
        return {
          source: BOREALIS_DOME_WGSL,
          uniforms: { intensity: inten, recede: r, time_offset: 0 },
        };
      case "thinkingMorphPolygons":
        return {
          source: THINKING_MORPH_WGSL,
          uniforms: { intensity: inten, recede: r, time_offset: 0, transparent_bg: 0 },
        };
      case "recededRest":
        return null;
    }
  };

  const shaderReady = () => shadersAvailable() && wgslConfig() !== null;
  const statusText = () =>
    shaderReady()
      ? isReceded() || props.lowPowerMode
        ? "WGSL Shader · idle"
        : "WGSL Shader · live"
      : isLoopActive()
        ? `Canvas Fallback · ${fps()} fps`
        : "Canvas Fallback · idle";

  return (
    <View
      testID={props.testID}
      style={{
        height: props.height ?? 320,
        width: "100%",
        borderRadius: props.borderRadius ?? 28,
        overflow: "hidden",
        position: "relative",
        backgroundColor: "#000000",
      }}
    >
      {wgslConfig() ? (
        <VenireShaderSurface
          source={wgslConfig()!.source}
          uniforms={wgslConfig()!.uniforms}
          paused={isReceded() || Boolean(props.lowPowerMode)}
          frameRate={60}
          class="w-full h-full"
          fallback={() => <Canvas class="w-full h-full" draw={drawStage} />}
        />
      ) : (
        <Canvas class="w-full h-full" draw={drawStage} />
      )}
      <View
        style={{
          position: "absolute",
          top: 14,
          right: 16,
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: 999,
          backgroundColor: "rgba(0,0,0,0.62)",
          borderWidth: 1,
          borderColor: "rgba(255,255,255,0.14)",
        }}
      >
        <Text style={{ color: "#F2F3F5", fontSize: 11, fontWeight: "600", fontVariant: ["tabular-nums"] }}>
          {statusText()}
        </Text>
      </View>
      {props.overlay ?? null}
    </View>
  );
}

export interface VenireEnergyPillInputProps {
  readonly aiModeEnabled: boolean;
  readonly onToggleAiMode: () => void;
  readonly value?: string;
  readonly onChangeText?: (next: string) => void;
  readonly hintText?: string;
  readonly isLoading?: boolean;
  readonly onSubmitted?: (value: string) => void;
  readonly family?: VenireEnergyAccentFamily;
  readonly isDark?: boolean;
  readonly testID?: string;
  readonly accessibilityLabel?: string;
}

/**
 * 1:1 port of `VenireEnergyPillInput` (`energy_pill_input.dart`).
 * Calm neutral pill at rest; activates `VenireEnergyHaloDecorator` feathered
 * under-glow when AI Mode is enabled.
 */
export function VenireEnergyPillInput(props: VenireEnergyPillInputProps) {
  const theme = useVenireExpressiveTheme();
  const motion = useVenireMotion();
  const pillMotionSpec = () =>
    resolveVenireMotionSpec("contentState", motion().tier, motion().systemReducedMotion);
  const scopedFamily = useVenireEnergyScope("blue");
  const draft = signal(props.value ?? "");

  const isDark = () => props.isDark ?? theme().isDark;
  const palette = () => VENIRE_ENERGY_ACCENT_PALETTES[props.family ?? scopedFamily()];
  const currentValue = () => (props.value !== undefined ? props.value : draft());
  const hint = props.hintText ?? "搜索漫画、图库标签，或开启 AI Mode 语义检索...";
  const pillFill = isDark() ? VENIRE_ENERGY_SURFACES.dark.surfaceLow : VENIRE_ENERGY_SURFACES.light.canvas;
  const pillBorder = props.aiModeEnabled
    ? hexToRgba(palette().midColor, isDark() ? 0.42 : 0.3)
    : theme().colors.outlineVariant;
  const searchIconColor = props.aiModeEnabled
    ? isDark()
      ? palette().midColor
      : palette().topColor
    : theme().colors.onSurfaceVariant;

  const handleChange = (next: string) => {
    draft.set(next);
    props.onChangeText?.(next);
  };

  return (
    <VenireEnergyHaloDecorator
      active={() => props.aiModeEnabled}
      isLoading={() => Boolean(props.isLoading)}
      isDark={isDark}
      barHeight={48}
    >
      <View
        testID={props.testID}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          minHeight: 48,
          paddingLeft: 18,
          paddingRight: 8,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: pillFill,
          borderWidth: 1,
          borderColor: pillBorder,
          ...buildVenireTransitionStyle(
            pillMotionSpec(),
            "border-color, background-color",
            "border-color, background-color",
          ),
        }}
      >
        <Icon source={SEARCH} size={20} color={searchIconColor} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <TextField
            value={currentValue()}
            placeholder={hint}
            variant="filled"
            onChangeText={handleChange}
            onSubmit={() => props.onSubmitted?.(currentValue())}
            accessibilityLabel={props.accessibilityLabel ?? hint}
          />
        </View>
        <Button
          variant={props.aiModeEnabled ? "filled" : "outlined"}
          size="small"
          shape="round"
          icon={STAR}
          label={props.aiModeEnabled ? "AI Mode ON" : "AI Mode"}
          accessibilityLabel={props.aiModeEnabled ? "关闭 AI Mode" : "开启 AI Mode"}
          accessibilityState={{ selected: props.aiModeEnabled }}
          onPress={props.onToggleAiMode}
        />
      </View>
    </VenireEnergyHaloDecorator>
  );
}
