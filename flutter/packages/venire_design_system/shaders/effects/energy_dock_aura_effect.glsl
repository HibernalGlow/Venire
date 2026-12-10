// Platform-agnostic EnergyUI Floating Dock Outer Under-Glow Shader.
// EnergyUI reference: saturated same-family light pooling beneath the active
// capsule, hue-shifting along the dock (blue->lilac, yellow->pink, ...).
// No periwinkle wash, no thin lines; motion = bloom swelling & brightening.

float dockAuraSdStadium(vec2 p, vec2 halfSize) {
  float r = min(halfSize.x, halfSize.y);
  vec2 q = abs(p) - (halfSize - vec2(r));
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float dockAuraHash(vec2 p) {
  p = fract(p * vec2(91.73, 287.19));
  p += dot(p, p + 33.47);
  return fract(p.x * p.y);
}

vec4 evalEnergyDockAura(
  vec2 px,
  vec2 res,
  vec2 pad,
  float focusX,
  float focusW,
  float isDark,
  float pulse,
  vec3 cAccent,
  vec3 cCore
) {
  vec2 safeRes = max(res, vec2(1.0));
  vec2 dockSize = max(safeRes - pad * 2.0, vec2(1.0));
  vec2 center = safeRes * 0.5;
  vec2 halfSize = dockSize * 0.5;

  vec2 localPx = px - pad;
  float ux = clamp(localPx.x / dockSize.x, 0.0, 1.0);
  float uy = (localPx.y / dockSize.y) * 2.0 - 1.0;

  float sigma = max(focusW * (0.80 + 0.35 * pulse), 0.16);
  float dx = ux - focusX;
  float focusEnv = exp(-(dx * dx) / (2.0 * sigma * sigma));
  float wideEnv = exp(-(dx * dx) / (2.0 * (sigma * 2.2) * (sigma * 2.2)));

  vec2 edgeDist = min(px, safeRes - px);
  float edgeFade = smoothstep(0.0, max(min(pad.x, pad.y) * 0.65, 2.0), min(edgeDist.x, edgeDist.y));
  float downBias = smoothstep(-0.9, 0.9, uy);

  vec2 shiftedCenter = center + vec2(0.0, 2.5);
  float dGlow = max(dockAuraSdStadium(px - shiftedCenter, halfSize - vec2(3.0, 1.5)), 0.0);

  float coreBloom = exp(-dGlow * (0.12 - 0.03 * pulse)) * focusEnv * (0.50 + 0.50 * downBias);
  float wideBloom = exp(-dGlow * 0.080) * wideEnv * (0.40 + 0.60 * downBias);

  // Same-family hue shift: centre = accent, shoulders drift to ignition core.
  float shift = clamp(abs(dx) / max(sigma * 2.0, 0.01), 0.0, 1.0);
  vec3 bloomCol = mix(cAccent, cCore, shift * 0.75);
  bloomCol = mix(bloomCol, vec3(1.0), coreBloom * (isDark > 0.5 ? 0.10 : 0.06));

  float gain = isDark > 0.5 ? 1.0 : 0.85;
  float outA = (coreBloom * (0.62 + 0.28 * pulse) + wideBloom * (0.30 + 0.14 * pulse)) * gain * edgeFade;
  outA = clamp(outA, 0.0, 0.90);

  float dither = (dockAuraHash(px) - 0.5) / 255.0;
  outA = clamp(outA + dither * step(0.004, outA), 0.0, 1.0);

  return vec4(bloomCol * outA, outA); // premultiplied alpha
}
