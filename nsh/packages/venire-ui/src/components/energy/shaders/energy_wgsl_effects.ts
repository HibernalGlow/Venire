/**
 * All 7 Venire EnergyUI optical shaders ported 1:1 from Flutter GLSL to NSH WGSL.
 *
 * Output contract: straight sRGB `vec4f(rgb, alpha)` (NOT premultiplied),
 * matching NSH `<Shader>` specification (`fn shade(uv: vec2f) -> vec4f`).
 * Uniform colors are declared as `vec4f` to eliminate `vec3f` alignment pitfalls.
 */

import {
  WGSL_ENERGY_COLOR,
  WGSL_ENERGY_RIBBON,
  WGSL_ENERGY_SDF,
} from "./energy_wgsl_common";

export const ENERGY_RIBBON_WGSL = /* wgsl */ `
struct Uniforms {
  intensity: f32,
  recede: f32,
  focused: f32,
  time_offset: f32,
}
${WGSL_ENERGY_COLOR}
${WGSL_ENERGY_RIBBON}

fn shade(uv: vec2f) -> vec4f {
  let p_uv = vec2f(uv.x, 1.0 - uv.y);
  let time = nsh.time + uniforms.time_offset;
  var col = vec3f(0.0);
  if (uniforms.focused < 0.5) {
    let curve = 0.24
      + sin(p_uv.x * 5.4 - time * 1.35) * 0.075 * sin(p_uv.x * 3.14159265)
      + sin(p_uv.x * 2.8 + time * 0.85) * 0.035;
    let spec = venireSpectrumColor(p_uv.x * 0.95 + 0.05 * sin(time * 0.6));
    col = venireSharpRibbon(p_uv, curve, spec, 3.6, 1.25 * uniforms.intensity);
    let d = max(0.0, p_uv.y - curve);
    let edgeFade = smoothstep(0.0, 0.15, p_uv.x) * (1.0 - smoothstep(0.85, 1.0, p_uv.x));
    col = col + spec * exp(-d * 1.9) * 0.22 * edgeFade;
  } else {
    let curve = 0.22 + 0.015 * sin(p_uv.x * 3.14159265) * (0.6 + 0.4 * sin(time * 2.2));
    let blueHi = mix(vec3f(0.16, 0.46, 1.0), vec3f(0.45, 0.78, 1.0), exp(-abs(p_uv.x - 0.5) * 3.5));
    col = venireSharpRibbon(p_uv, curve, blueHi, 3.2, 1.35 * uniforms.intensity);
  }
  let outCol = clamp(col * (1.0 - uniforms.recede), vec3f(0.0), vec3f(1.0));
  return vec4f(outCol, 1.0);
}
`;

export const RADIAL_VOICE_BEACON_WGSL = /* wgsl */ `
struct Uniforms {
  intensity: f32,
  recede: f32,
  time_offset: f32,
  alpha_mode: f32,
}
${WGSL_ENERGY_COLOR}

fn shade(uv: vec2f) -> vec4f {
  let res = max(nsh.size, vec2f(1.0));
  let p_uv = vec2f(uv.x, 1.0 - uv.y);
  let time = nsh.time + uniforms.time_offset;
  let aspect = vec2f(res.x / res.y, 1.0);
  let c = (p_uv - vec2f(0.5, 0.22)) * aspect;
  let angMask = 1.0 - smoothstep(0.25, 0.95, abs(atan2(c.x, max(c.y, 0.001))));
  let r = length(c);
  var col = vec3f(0.0);

  for (var i: i32 = 0; i < 3; i = i + 1) {
    let fi = f32(i);
    let phase = fract(time * 0.42 + fi * 0.333);
    let waveR = 0.14 + phase * 0.54;
    let d = waveR - r;
    let sharpTop = exp(-abs(d) * res.y * 0.5) * 1.15 * uniforms.intensity;
    let cobaltTail = step(0.0, d) * exp(-d * 9.0) * 0.85;
    let env = sin(phase * 3.14159265) * angMask;
    var rimCol = vec3f(0.88, 0.96, 1.0);
    if (phase > 0.58) {
      rimCol = mix(rimCol, venireSpectrumColor(0.5 + c.x * 2.2), 0.55);
    }
    col = col + (vec3f(0.12, 0.45, 0.98) * cobaltTail + rimCol * sharpTop) * env;
  }
  let outCol = clamp(col * (1.0 - uniforms.recede), vec3f(0.0), vec3f(1.0));
  if (uniforms.alpha_mode > 0.5) {
    let a = clamp(max(max(outCol.r, outCol.g), outCol.b), 0.0, 1.0);
    let safeRgb = select(vec3f(0.0), clamp(outCol / max(a, 0.001), vec3f(0.0), vec3f(1.0)), a > 0.001);
    return vec4f(safeRgb, a);
  }
  return vec4f(outCol, 1.0);
}
`;

export const BOREALIS_DOME_WGSL = /* wgsl */ `
struct Uniforms {
  intensity: f32,
  recede: f32,
  time_offset: f32,
}

fn shade(uv: vec2f) -> vec4f {
  let res = max(nsh.size, vec2f(1.0));
  let p_uv = vec2f(uv.x, 1.0 - uv.y);
  let time = nsh.time + uniforms.time_offset;
  let aspect = vec2f(res.x / res.y, 1.0);
  let c = (p_uv - vec2f(0.5, 0.0)) * aspect;
  let morph = 0.5 + 0.5 * sin(time * 0.85);
  let archY = mix(0.56, 0.72 - (c.x * c.x) * 0.78, morph);
  let d = archY - p_uv.y;
  let navySky = vec3f(0.102, 0.161, 0.408); // #1A2968
  let inside = smoothstep(-0.025, 0.012, d);
  let borealis = mix(vec3f(0.71, 0.77, 1.0), vec3f(0.49, 0.66, 1.0), clamp(d * 1.6, 0.0, 1.0));
  let upperRim = exp(-abs(d) * 42.0) * 0.65 * uniforms.intensity;
  let col = mix(navySky, borealis, inside) + vec3f(0.85, 0.90, 1.0) * upperRim;
  return vec4f(clamp(col * (1.0 - uniforms.recede), vec3f(0.0), vec3f(1.0)), 1.0);
}
`;

export const THINKING_MORPH_WGSL = /* wgsl */ `
struct Uniforms {
  intensity: f32,
  recede: f32,
  time_offset: f32,
  transparent_bg: f32,
}
${WGSL_ENERGY_SDF}

fn shade(uv: vec2f) -> vec4f {
  let res = max(nsh.size, vec2f(1.0));
  let p_uv = vec2f(uv.x, 1.0 - uv.y);
  let time = nsh.time + uniforms.time_offset;
  let aspect = vec2f(res.x / res.y, 1.0);
  let c = (p_uv - vec2f(0.5)) * aspect;
  let r = length(c);
  let a = atan2(c.y, c.x) + time * 0.55;
  let cycleRaw = time * 0.65;
  let cycle = cycleRaw - 4.0 * floor(cycleRaw / 4.0);
  let targetR = venireThinkingRadius(a, cycle) * (0.85 + 0.25 * uniforms.intensity);
  let aa = 1.25 / res.y;
  let mask = 1.0 - smoothstep(-aa, aa, r - targetR);
  let gA = mix(vec3f(1.0, 0.52, 0.32), vec3f(0.22, 0.88, 0.48), 0.5 + 0.5 * sin(time * 0.7));
  let gB = mix(vec3f(0.68, 0.52, 1.0), vec3f(0.32, 0.78, 1.0), 0.5 + 0.5 * cos(time * 0.7));
  let fill = clamp(mix(gA, gB, clamp(0.5 + (c.y - c.x) * 2.1, 0.0, 1.0)), vec3f(0.0), vec3f(1.0));
  let vis = clamp(1.0 - uniforms.recede, 0.0, 1.0);
  if (uniforms.transparent_bg > 0.5) {
    return vec4f(fill, mask * vis);
  }
  return vec4f(fill * mask * vis, 1.0);
}
`;

export const ENERGY_SWEEP_WGSL = /* wgsl */ `
struct Uniforms {
  t: f32,
  mode: f32,
  alpha: f32,
  radius: f32,
  progress: f32,
  core: vec4f,
  edge: vec4f,
}

fn sweepHash(p_in: vec2f) -> f32 {
  var p = fract(p_in * vec2f(123.34, 456.21));
  p = p + vec2f(dot(p, p + vec2f(45.32)));
  return fract(p.x * p.y);
}

fn sweepSdRoundBox(p: vec2f, b: vec2f, r: f32) -> f32 {
  let q = abs(p) - b + vec2f(r);
  return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0) - r;
}

fn sweepBorderOrbit(px: vec2f, res: vec2f) -> vec4f {
  let hs = res * 0.5;
  let p = px - hs;
  let stroke = 2.5;
  let r = clamp(uniforms.radius, 0.0, min(hs.x, hs.y));
  let d = sweepSdRoundBox(p, hs - vec2f(stroke), max(r - stroke, 0.0));
  let s = fract(atan2(p.x, -p.y) / 6.2831853 + 1.0);
  let indet = uniforms.progress < 0.0;
  let head = select(clamp(uniforms.progress, 0.0, 1.0), fract(uniforms.t), indet);
  let tail = 0.42;
  let b1 = fract(head - s);
  let b2 = fract(head + 0.5 - s);
  let t1 = pow(max(1.0 - clamp(b1 / tail, 0.0, 1.0), 0.0), 2.4) * smoothstep(0.0, 0.012, b1);
  let t2 = select(
    0.0,
    pow(max(1.0 - clamp(b2 / tail, 0.0, 1.0), 0.0), 2.4) * smoothstep(0.0, 0.012, b2),
    indet,
  );
  let e1 = 1.0 - smoothstep(0.0, 0.012, b1);
  let e2 = select(0.0, 1.0 - smoothstep(0.0, 0.012, b2), indet);
  let filled = select(
    0.75 * smoothstep(0.0, 0.02, s) * (1.0 - smoothstep(head - 0.02, head, s)),
    0.0,
    indet,
  );
  let k = max(max(t1, t2), filled);
  let e = max(e1, e2);
  let ring = 1.0 - smoothstep(0.0, 1.2, abs(d + stroke * 0.5) - stroke * 0.5);
  let band = smoothstep(-24.0, -6.0, d);
  let inner = select(0.0, exp(d / 9.0) * band * k * 0.5, d < 0.0);
  let outer = select(0.0, exp(-d / 6.0) * e * 0.7, d > 0.0);
  let flow = 0.5 + 0.5 * sin(s * 12.5663706 + uniforms.t * 6.2831853);
  let spectrum = mix(uniforms.edge.rgb, uniforms.core.rgb, flow);
  let col = clamp(mix(spectrum, vec3f(1.0), e * 0.6), vec3f(0.0), vec3f(1.0));
  let a = clamp((ring * (k + e) + inner + outer) * uniforms.alpha, 0.0, 1.0);
  return vec4f(col, a);
}

fn shade(uv: vec2f) -> vec4f {
  let res = max(nsh.size, vec2f(1.0));
  let px = uv * res;
  let aspect = res.x / res.y;
  if (uniforms.mode > 1.5) {
    return sweepBorderOrbit(px, res);
  }

  var x = uv.x;
  var lead = uniforms.t;
  var tail = 0.28;
  if (uniforms.mode < 0.5) {
    x = uv.x + (uv.y - 0.5) * (0.35 / max(aspect, 1.0));
    lead = -0.25 + uniforms.t * 1.5;
    tail = 0.45;
  }

  let d = lead - x;
  if (d < -0.02 || d > tail) {
    return vec4f(0.0);
  }

  let edge = smoothstep(-0.02, 0.0, d) * (1.0 - smoothstep(0.0, 0.03, d));
  let trail = smoothstep(-0.01, 0.0, d) * pow(max(1.0 - clamp(d / tail, 0.0, 1.0), 0.0), 2.2);
  let vy = 1.0 - abs(uv.y - 0.5) * 2.0;
  let core = mix(0.65, 1.0, vy);
  let grain = 0.9 + 0.1 * sweepHash(floor(px * 0.5) + vec2f(floor(uniforms.t * 60.0)));
  let life = select(1.0, sin(clamp(uniforms.t, 0.0, 1.0) * 3.14159265), uniforms.mode < 0.5);

  let col = clamp(mix(uniforms.edge.rgb, uniforms.core.rgb, edge), vec3f(0.0), vec3f(1.0));
  let a = clamp((edge * 0.95 + trail * 0.42) * core * grain * life * uniforms.alpha, 0.0, 1.0);
  return vec4f(col, a);
}
`;

export const ENERGY_DOCK_PILL_WGSL = /* wgsl */ `
struct Uniforms {
  is_dark: f32,
  pulse: f32,
  dir: f32,
  free_shape: f32,
  host_layers: f32,
  c_top: vec4f,
  c_mid: vec4f,
  c_core: vec4f,
}

fn dockPillSdStadium(p: vec2f, halfSize: vec2f) -> f32 {
  let r = min(halfSize.x, halfSize.y);
  let q = abs(p) - (halfSize - vec2f(r));
  return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0) - r;
}

fn dockPillSdRoundedBox(p: vec2f, halfSize: vec2f, r: f32) -> f32 {
  let q = abs(p) - (halfSize - vec2f(r));
  return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0) - r;
}

fn dockPillHash(p_in: vec2f) -> f32 {
  var p = fract(p_in * vec2f(123.34, 456.21));
  p = p + vec2f(dot(p, p + vec2f(45.32)));
  return fract(p.x * p.y);
}

fn shade(uv: vec2f) -> vec4f {
  let safeRes = max(nsh.size, vec2f(1.0));
  let px = uv * safeRes;
  let center = safeRes * 0.5;
  let halfSize = safeRes * 0.5 - vec2f(0.5);

  let d = dockPillSdStadium(px - center, halfSize);
  let mask = mix(1.0 - smoothstep(-0.75, 0.75, d), 1.0, step(0.5, uniforms.free_shape));
  if (mask <= 0.001) {
    return vec4f(0.0);
  }

  let n = (px - center) / max(halfSize, vec2f(1.0));
  let nx = clamp(n.x, -1.0, 1.0);
  let ny = clamp(n.y, -1.0, 1.0);

  let primary = mix(uniforms.c_top.rgb, uniforms.c_mid.rgb, 0.35);
  let drift = smoothstep(0.10, 0.95, nx + ny * 0.12);
  let front = mix(primary, uniforms.c_core.rgb, drift * mix(0.85, 0.42, uniforms.host_layers));

  let backWhite = select(0.30, 0.38, uniforms.is_dark > 0.5);
  let back = mix(uniforms.c_core.rgb, vec3f(1.0), backWhite);
  let off = vec2f(0.42 - uniforms.dir * 0.20 * uniforms.pulse, 0.30 - 0.10 * uniforms.pulse);
  let a = -0.18 + uniforms.dir * 0.10 * uniforms.pulse;
  let ca = cos(a);
  let sa = sin(a);
  let delta = vec2f(nx, ny) - off;
  let rp = vec2f(ca * delta.x + sa * delta.y, -sa * delta.x + ca * delta.y);
  let backD = dockPillSdRoundedBox(rp, vec2f(0.62 + 0.10 * uniforms.pulse, 0.78), 0.42);
  let backMask = (1.0 - uniforms.host_layers) * (1.0 - smoothstep(-0.10, 0.14, backD));

  var third = mix(front, back, 0.55);
  third = mix(third, vec3f(1.0), 0.06 + 0.06 * uniforms.pulse);
  var col = mix(front, third, backMask * (0.62 + 0.18 * uniforms.pulse));

  let diff = (vec2f(nx, ny) - vec2f(0.30 - uniforms.dir * 0.20 * uniforms.pulse, 0.35)) * vec2f(0.9, 1.2);
  let bloom = exp(-dot(diff, diff) * 1.8);
  col = mix(col, mix(back, vec3f(1.0), 0.15), bloom * 0.18 * uniforms.pulse);

  let dither = (dockPillHash(px) + dockPillHash(px + vec2f(17.3, 31.7)) - 1.0) / 255.0;
  col = clamp(col + vec3f(dither * 0.75), vec3f(0.0), vec3f(1.0));

  return vec4f(col, mask);
}
`;

export const ENERGY_DOCK_AURA_WGSL = /* wgsl */ `
struct Uniforms {
  pad: vec2f,
  focus_x: f32,
  focus_w: f32,
  is_dark: f32,
  pulse: f32,
  c_accent: vec4f,
  c_core: vec4f,
}

fn dockAuraSdStadium(p: vec2f, halfSize: vec2f) -> f32 {
  let r = min(halfSize.x, halfSize.y);
  let q = abs(p) - (halfSize - vec2f(r));
  return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0) - r;
}

fn dockAuraHash(p_in: vec2f) -> f32 {
  var p = fract(p_in * vec2f(91.73, 287.19));
  p = p + vec2f(dot(p, p + vec2f(33.47)));
  return fract(p.x * p.y);
}

fn shade(uv: vec2f) -> vec4f {
  let safeRes = max(nsh.size, vec2f(1.0));
  let px = uv * safeRes;
  let dockSize = max(safeRes - uniforms.pad * 2.0, vec2f(1.0));
  let center = safeRes * 0.5;
  let halfSize = dockSize * 0.5;

  let localPx = px - uniforms.pad;
  let ux = clamp(localPx.x / dockSize.x, 0.0, 1.0);
  let uy = (localPx.y / dockSize.y) * 2.0 - 1.0;

  let sigma = max(uniforms.focus_w * (0.80 + 0.35 * uniforms.pulse), 0.16);
  let dx = ux - uniforms.focus_x;
  let focusEnv = exp(-(dx * dx) / (2.0 * sigma * sigma));
  let wideEnv = exp(-(dx * dx) / (2.0 * (sigma * 2.2) * (sigma * 2.2)));

  let edgeDist = min(px, safeRes - px);
  let edgeFade = smoothstep(0.0, max(min(uniforms.pad.x, uniforms.pad.y) * 0.65, 2.0), min(edgeDist.x, edgeDist.y));
  let downBias = smoothstep(-0.9, 0.9, uy);

  let shiftedCenter = center + vec2f(0.0, 2.5);
  let dGlow = max(dockAuraSdStadium(px - shiftedCenter, max(halfSize - vec2f(3.0, 1.5), vec2f(1.0))), 0.0);

  let coreBloom = exp(-dGlow * (0.12 - 0.03 * uniforms.pulse)) * focusEnv * (0.50 + 0.50 * downBias);
  let wideBloom = exp(-dGlow * 0.080) * wideEnv * (0.40 + 0.60 * downBias);

  let shift = clamp(abs(dx) / max(sigma * 2.0, 0.01), 0.0, 1.0);
  var bloomCol = mix(uniforms.c_accent.rgb, uniforms.c_core.rgb, shift * 0.75);
  let whiteLift = select(0.06, 0.10, uniforms.is_dark > 0.5);
  bloomCol = clamp(mix(bloomCol, vec3f(1.0), coreBloom * whiteLift), vec3f(0.0), vec3f(1.0));

  let gain = select(0.85, 1.0, uniforms.is_dark > 0.5);
  var outA = (coreBloom * (0.62 + 0.28 * uniforms.pulse) + wideBloom * (0.30 + 0.14 * uniforms.pulse)) * gain * edgeFade;
  outA = clamp(outA, 0.0, 0.90);

  let dither = (dockAuraHash(px) - 0.5) / 255.0;
  outA = clamp(outA + dither * step(0.004, outA), 0.0, 1.0);

  return vec4f(bloomCol, outA);
}
`;

export const ENERGY_WGSL_SHADER_MAP = {
  energyRibbon: ENERGY_RIBBON_WGSL,
  radialVoiceBeacon: RADIAL_VOICE_BEACON_WGSL,
  borealisDome: BOREALIS_DOME_WGSL,
  thinkingMorph: THINKING_MORPH_WGSL,
  energySweep: ENERGY_SWEEP_WGSL,
  energyDockPill: ENERGY_DOCK_PILL_WGSL,
  energyDockAura: ENERGY_DOCK_AURA_WGSL,
} as const;

export type EnergyWgslShaderId = keyof typeof ENERGY_WGSL_SHADER_MAP;
