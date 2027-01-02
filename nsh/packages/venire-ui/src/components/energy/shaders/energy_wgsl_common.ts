/**
 * Shared WGSL math primitives ported 1:1 from Flutter GLSL shaders:
 * - `flutter/packages/venire_design_system/shaders/common/energy_color.glsl`
 * - `flutter/packages/venire_design_system/shaders/common/energy_ribbon.glsl`
 * - `flutter/packages/venire_design_system/shaders/common/energy_sdf.glsl`
 */

/** Parse `#RRGGBB` into normalized `[r, g, b, a]` tuple suitable for WGSL `vec4f` uniforms. */
export function hexToRgbaVec4(hex: string, alpha = 1.0): readonly [number, number, number, number] {
  const clean = hex.trim().replace(/^#/, "");
  const full =
    clean.length === 3
      ? `${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`
      : clean.slice(0, 6);
  const r = Number.parseInt(full.slice(0, 2), 16);
  const g = Number.parseInt(full.slice(2, 4), 16);
  const b = Number.parseInt(full.slice(4, 6), 16);
  return [
    Number.isFinite(r) ? r / 255 : 0,
    Number.isFinite(g) ? g / 255 : 0,
    Number.isFinite(b) ? b / 255 : 0,
    alpha,
  ];
}

export const WGSL_ENERGY_COLOR = /* wgsl */ `
fn venireSpectrumColor(x: f32) -> vec3f {
  let cBlue   = vec3f(0.192, 0.525, 1.000); // #3186FF
  let cPeri   = vec3f(0.651, 0.698, 1.000); // #A6B2FF
  let cPink   = vec3f(1.000, 0.369, 0.600); // #FF5E99
  let cYellow = vec3f(1.000, 0.792, 0.000); // #FFCA00
  let cGreen  = vec3f(0.000, 0.722, 0.325); // #00B853
  let cCyan   = vec3f(0.424, 0.831, 1.000); // #6CD4FF

  let t = clamp(x, 0.0, 1.0) * 5.0;
  if (t < 1.0) { return mix(cBlue, cPeri, smoothstep(0.0, 1.0, t)); }
  if (t < 2.0) { return mix(cPeri, cPink, smoothstep(0.0, 1.0, t - 1.0)); }
  if (t < 3.0) { return mix(cPink, cYellow, smoothstep(0.0, 1.0, t - 2.0)); }
  if (t < 4.0) { return mix(cYellow, cGreen, smoothstep(0.0, 1.0, t - 3.0)); }
  return mix(cGreen, cCyan, smoothstep(0.0, 1.0, t - 4.0));
}
`;

export const WGSL_ENERGY_RIBBON = /* wgsl */ `
fn venireSharpRibbon(uv: vec2f, curveY: f32, baseCol: vec3f, tailLen: f32, coreBoost: f32) -> vec3f {
  let d = uv.y - curveY;
  let above = step(0.0, d);
  let sharpEdge = exp(-abs(d) * 95.0) * coreBoost;
  let tail = above * exp(-d * tailLen) * 0.92;
  let underBleed = (1.0 - above) * exp(d * 18.0) * 0.28;
  let coreWhite = mix(baseCol, vec3f(1.0, 0.98, 0.96), 0.75);
  return baseCol * (tail + underBleed) + coreWhite * sharpEdge;
}
`;

export const WGSL_ENERGY_SDF = /* wgsl */ `
fn venireThinkingRadius(angle: f32, cycle: f32) -> f32 {
  let f0 = 0.22 + 0.030 * cos(angle * 2.0);
  let f1 = 0.22 + 0.018 * cos(angle * 5.0);
  let f2 = 0.20 + 0.075 * pow(max(abs(cos(angle * 2.0)), 0.0), 2.2);
  let f3 = 0.21 + 0.036 * cos(angle * 8.0);

  if (cycle < 1.0) { return mix(f0, f1, smoothstep(0.0, 1.0, cycle)); }
  if (cycle < 2.0) { return mix(f1, f2, smoothstep(0.0, 1.0, cycle - 1.0)); }
  if (cycle < 3.0) { return mix(f2, f3, smoothstep(0.0, 1.0, cycle - 2.0)); }
  return mix(f3, f0, smoothstep(0.0, 1.0, cycle - 3.0));
}
`;
