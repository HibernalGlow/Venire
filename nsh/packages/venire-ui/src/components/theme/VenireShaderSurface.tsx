/**
 * Shared GPU `<Shader>` surface primitive for any Venire theme pack.
 *
 * Uses NSH native WGSL `<Shader>` when `shadersAvailable()` is true and the
 * pipeline compiles cleanly; automatically honors `reduceMotion()` by pausing
 * time-driven redraws and gracefully falls back to `props.fallback()` when
 * shaders are unavailable or fail at runtime (e.g. headless test runner).
 */

import {
  effect,
  reduceMotion,
  Shader,
  shadersAvailable,
  signal,
  type JSX,
  type ShaderUniform,
  type StyleProp,
  type ViewStyle,
} from "nsh";

export interface VenireShaderSurfaceProps {
  /** WGSL source defining `fn shade(uv: vec2f) -> vec4f`. */
  readonly source: string;
  /** Uniform bindings matching the shader's `struct Uniforms`. */
  readonly uniforms?: Record<string, ShaderUniform>;
  /** Freeze `nsh.time` when idle, offscreen, or showing a static state. */
  readonly paused?: boolean;
  /** Allows callers or theme capabilities to disable GPU shaders cleanly. */
  readonly enabled?: boolean;
  /** Fraction of device pixels per point (0 < scale <= 1). */
  readonly renderScale?: number;
  /** Optional FPS cap for time-driven redraws. */
  readonly frameRate?: number;
  readonly class?: string;
  readonly style?: StyleProp<ViewStyle>;
  /** Rendered whenever shaders are unavailable, disabled, or fail to compile. */
  readonly fallback?: () => JSX.Element | null;
  readonly children?: JSX.Element;
  readonly testID?: string;
}

export function canRenderVenireShader(
  enabled: boolean,
  available: boolean,
  failed: boolean,
): boolean {
  return enabled && available && !failed;
}

export function VenireShaderSurface(props: VenireShaderSurfaceProps): JSX.Element {
  const failed = signal(false);

  // Reset error flag if a new shader source is provided.
  effect(() => {
    void props.source;
    failed.set(false);
  });

  const active = () =>
    canRenderVenireShader(props.enabled !== false, shadersAvailable(), failed());

  const isPaused = () => Boolean(props.paused) || reduceMotion();

  return (
    <>
      {active() ? (
        <Shader
          testID={props.testID}
          class={props.class}
          style={props.style}
          source={props.source}
          uniforms={props.uniforms}
          paused={isPaused()}
          renderScale={props.renderScale ?? 1}
          frameRate={props.frameRate}
          accessibilityElementsHidden={props.children === undefined}
          onError={() => failed.set(true)}
        >
          {props.children}
        </Shader>
      ) : (
        props.fallback?.() ?? null
      )}
    </>
  );
}
