/**
 * Shared GPU ambient aurora backdrop ported 1:1 from Yoin's `MemoriesAurora`
 * (`ref/Yoin/harmony/lib/memories/memories_aurora.dart` + `MemoriesAuroraTokens`).
 *
 * Designed as a reusable primitive for any theme pack with `supportsAmbientAurora`:
 * - Strictly **still at rest** (`paused={true}` by default): zero idle wobble or
 *   per-frame GPU churn. Redraws only when `phase`, seed colors, or brightness change.
 * - Dark mode uses soft screen-style additive blend (`alphaDark = 0.26`).
 * - Light mode uses gentle source-over tint (`alphaLight = 0.20`).
 * - Gracefully degrades to a multi-stop CSS radial gradient when WGSL shaders are
 *   unavailable or `reduceMotion()` is active.
 */

import { View, type JSX, type StyleProp, type ViewStyle } from "nsh";
import { hexToRgbaVec4 } from "../energy/shaders/energy_wgsl_common";
import { VenireShaderSurface } from "./VenireShaderSurface";
import { useVenireTheme } from "./venire_theme_provider";

export const YOIN_AURORA_TOKENS = {
  alphaDark: 0.26,
  alphaLight: 0.2,
  driftPerPage: 0.18,
  breathPerPage: 1.9,
  orbitX: 0.2,
  orbitY: 0.16,
  orbitYRate: 1.3,
  radius: 0.5,
  radiusWobble: 0.12,
  depthStep: 0.18,
  minPresence: 0.01,
} as const;

export const YOIN_AURORA_WGSL = /* wgsl */ `
struct Uniforms {
  uBaseColor: vec4f,
  uAccentColor: vec4f,
  uGroundColor: vec4f,
  uParams: vec4f, // x=phase, y=presence, z=alphaCap, w=isDark (1.0 dark / 0.0 light)
}

fn auroraBloom(uv: vec2f, center: vec2f, radius: f32, col: vec3f, alpha: f32) -> vec4f {
  let d = length(uv - center);
  let t = clamp(d / max(radius, 0.001), 0.0, 1.0);
  // Linear radial falloff matching Compose Brush.radialGradient reach.
  let falloff = 1.0 - t;
  return vec4f(col, falloff * alpha);
}

fn shade(uv: vec2f) -> vec4f {
  let phase = uniforms.uParams.x;
  let presence = uniforms.uParams.y;
  let alphaCap = uniforms.uParams.z;
  let isDark = uniforms.uParams.w;

  if (presence <= 0.01) {
    return vec4f(0.0, 0.0, 0.0, 0.0);
  }

  let tau = 6.2831853;
  // Exact port of ref/Yoin MemoriesAuroraBackground.kt
  let flow = phase * 0.18;
  let breath = 0.5 + 0.5 * sin(phase * 1.9);

  let c0 = uniforms.uBaseColor.rgb;
  let c1 = uniforms.uAccentColor.rgb;
  let c2 = mix(c0, c1, 0.5);

  let a0 = vec2f(0.24, 0.22);
  let a1 = vec2f(0.78, 0.44);
  let a2 = vec2f(0.34, 0.80);

  let ang0 = tau * flow * 0.6;
  let ang1 = tau * flow * 1.0 + tau / 3.0;
  let ang2 = tau * flow * 1.4 + (2.0 * tau) / 3.0;

  let p0 = a0 + vec2f(cos(ang0) * 0.20, sin(ang0 * 1.3) * 0.16);
  let p1 = a1 + vec2f(cos(ang1) * 0.20, sin(ang1 * 1.3) * 0.16);
  let p2 = a2 + vec2f(cos(ang2) * 0.20, sin(ang2 * 1.3) * 0.16);

  let w0 = sin(tau * breath);
  let w1 = sin(tau * breath + 1.0);
  let w2 = sin(tau * breath + 2.0);

  let d0 = 1.0;
  let d1 = 0.82;
  let d2 = 0.64;

  let r0 = (0.50 + 0.12 * w0) * d0;
  let r1 = (0.50 + 0.12 * w1) * d1;
  let r2 = (0.50 + 0.12 * w2) * d2;

  let cyc0 = mix(c0, c1, 0.5 + 0.5 * sin(tau * flow));
  let cyc1 = mix(c1, c2, 0.5 + 0.5 * sin(tau * flow + 1.0));
  let cyc2 = mix(c2, c0, 0.5 + 0.5 * sin(tau * flow + 2.0));

  let al0 = alphaCap * presence * (0.80 + 0.20 * w0) * (0.72 + 0.28 * d0);
  let al1 = alphaCap * presence * (0.80 + 0.20 * w1) * (0.72 + 0.28 * d1);
  let al2 = alphaCap * presence * (0.80 + 0.20 * w2) * (0.72 + 0.28 * d2);

  let b0 = auroraBloom(uv, p0, r0, cyc0, al0);
  let b1 = auroraBloom(uv, p1, r1, cyc1, al1);
  let b2 = auroraBloom(uv, p2, r2, cyc2, al2);

  if (isDark > 0.5) {
    // Weighted soft screen-style aurora over dark room surface.
    let wSum = max(b0.a + b1.a + b2.a, 0.001);
    let rgb = clamp((b0.rgb * b0.a + b1.rgb * b1.a + b2.rgb * b2.a) / wSum, vec3f(0.0), vec3f(1.0));
    let alpha = clamp(wSum, 0.0, 0.42);
    return vec4f(rgb, alpha);
  }

  // Gentle SrcOver tint wash in light mode.
  var accRgb = vec3f(0.0);
  var accA = 0.0;
  accRgb = mix(accRgb, b0.rgb, b0.a);
  accA = accA + b0.a * (1.0 - accA);
  accRgb = mix(accRgb, b1.rgb, b1.a);
  accA = accA + b1.a * (1.0 - accA);
  accRgb = mix(accRgb, b2.rgb, b2.a);
  accA = accA + b2.a * (1.0 - accA);
  return vec4f(accRgb, clamp(accA, 0.0, 0.36));
}
`;

export interface VenireAmbientAuroraProps {
  readonly baseColor?: string;
  readonly accentColor?: string;
  readonly groundColor?: string;
  /** Orbit/hue phase driven externally by scroll or page index (default `0`). */
  readonly phase?: number;
  /** Overall bloom opacity multiplier `[0, 1]` (default `0.78`). */
  readonly presence?: number;
  readonly enabled?: boolean;
  readonly class?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

function hexToRgbaCss(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgbaVec4(hex, alpha);
  const a = Math.max(0, Math.min(1, alpha)).toFixed(3);
  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${a})`;
}

export function VenireAmbientAurora(props: VenireAmbientAuroraProps): JSX.Element | null {
  const theme = useVenireTheme();

  const isEnabled = () =>
    props.enabled !== undefined
      ? props.enabled
      : theme().capabilities.supportsAmbientAurora;
  const presence = () => Math.max(0, Math.min(1, props.presence ?? 0.78));
  const active = () => isEnabled() && presence() > YOIN_AURORA_TOKENS.minPresence;

  const baseColor = () => props.baseColor ?? theme().colors.primaryContainer;
  const accentColor = () => props.accentColor ?? theme().colors.tertiaryContainer;
  const groundColor = () =>
    props.groundColor ??
    (theme().isDark ? theme().colors.surfaceContainerLowest : theme().colors.surface);
  const alphaCap = () =>
    theme().isDark ? YOIN_AURORA_TOKENS.alphaDark : YOIN_AURORA_TOKENS.alphaLight;

  const uniforms = () => ({
    uBaseColor: hexToRgbaVec4(baseColor(), 1),
    uAccentColor: hexToRgbaVec4(accentColor(), 1),
    uGroundColor: hexToRgbaVec4(groundColor(), 1),
    uParams: [
      props.phase ?? 0,
      presence(),
      alphaCap(),
      theme().isDark ? 1 : 0,
    ] as const,
  });

  const cssFallback = () => {
    const a = alphaCap() * presence();
    return [
      `radial-gradient(circle at 24% 22%, ${hexToRgbaCss(baseColor(), a)} 0%, transparent 56%)`,
      `radial-gradient(circle at 78% 44%, ${hexToRgbaCss(accentColor(), a * 0.9)} 0%, transparent 52%)`,
      `radial-gradient(circle at 34% 80%, ${hexToRgbaCss(theme().colors.primary, a * 0.55)} 0%, transparent 48%)`,
    ].join(", ");
  };

  return (
    <VenireShaderSurface
      testID={props.testID ?? "venire-ambient-aurora"}
      source={YOIN_AURORA_WGSL}
      uniforms={uniforms()}
      paused={true}
      enabled={active()}
      renderScale={0.5}
      class={props.class}
      style={props.style}
      fallback={() =>
        active() ? (
          <View
            testID={`${props.testID ?? "venire-ambient-aurora"}-fallback`}
            class={props.class}
            style={{
              pointerEvents: "none",
              ...(props.style && typeof props.style === "object" ? props.style : {}),
              backgroundImage: cssFallback(),
            }}
          />
        ) : null
      }
    />
  );
}
