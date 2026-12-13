// Platform-agnostic EnergyUI Floating Dock Active Pill Shader.
// Modeled on the official Energy layered icons & gradient bars:
// - Front layer: saturated solid primary (never darkened).
// - Bar-style hue drift: primary holds ~55% width, then shifts toward the
//   same-family partner hue at the trailing end (blue->lilac, yellow->pink).
// - Back layer: lighter pastel translucent plane peeking out lower-right.
// - Overlap "1 + 1 = 3": where front sits over back, a third blended hue.
// No darkening shade, no moving bright lines.

float dockPillSdStadium(vec2 p, vec2 halfSize) {
  float r = min(halfSize.x, halfSize.y);
  vec2 q = abs(p) - (halfSize - vec2(r));
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float dockPillSdRoundedBox(vec2 p, vec2 halfSize, float r) {
  vec2 q = abs(p) - (halfSize - vec2(r));
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float dockPillHash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec4 evalEnergyDockPill(
  vec2 px,
  vec2 res,
  float isDark,
  float pulse,
  float dir,
  vec3 cTop,
  vec3 cMid,
  vec3 cCore,
  float freeShape,
  float hostLayers
) {
  vec2 safeRes = max(res, vec2(1.0));
  vec2 center = safeRes * 0.5;
  vec2 halfSize = safeRes * 0.5 - vec2(0.5);

  float d = dockPillSdStadium(px - center, halfSize);
  // freeShape = 1: outline is supplied by a host-side clip path (M3E shape /
  // morph); the stadium SDF is bypassed so non-capsule corners survive.
  float mask = mix(1.0 - smoothstep(-0.75, 0.75, d), 1.0, step(0.5, freeShape));
  if (mask <= 0.001) {
    return vec4(0.0);
  }

  vec2 n = (px - center) / max(halfSize, vec2(1.0));
  float nx = clamp(n.x, -1.0, 1.0);
  float ny = clamp(n.y, -1.0, 1.0);

  // 1. Front layer: solid primary, bar-style drift to partner hue at the end.
  vec3 primary = mix(cTop, cMid, 0.35);
  float drift = smoothstep(0.10, 0.95, nx + ny * 0.12);
  vec3 front = mix(primary, cCore, drift * mix(0.85, 0.42, hostLayers));

  // 2. Back layer: pastel translucent plane, offset lower-right (follows motion dir).
  vec3 back = mix(cCore, vec3(1.0), isDark > 0.5 ? 0.38 : 0.30);
  vec2 off = vec2(0.42 - dir * 0.20 * pulse, 0.30 - 0.10 * pulse);
  float a = -0.18 + dir * 0.10 * pulse;
  vec2 rp = mat2(cos(a), -sin(a), sin(a), cos(a)) * (vec2(nx, ny) - off);
  float backD = dockPillSdRoundedBox(rp, vec2(0.62 + 0.10 * pulse, 0.78), 0.42);
  float backMask = (1.0 - hostLayers) * (1.0 - smoothstep(-0.10, 0.14, backD));

  // 3. Overlap: translucent front over pastel back ignites a third hue.
  vec3 third = mix(front, back, 0.55);
  third = mix(third, vec3(1.0), 0.06 + 0.06 * pulse);
  vec3 col = mix(front, third, backMask * (0.62 + 0.18 * pulse));

  // Soft volumetric lift during transitions (no lines).
  vec2 diff = (vec2(nx, ny) - vec2(0.30 - dir * 0.20 * pulse, 0.35)) * vec2(0.9, 1.2);
  float bloom = exp(-dot(diff, diff) * 1.8);
  col = mix(col, mix(back, vec3(1.0), 0.15), bloom * 0.18 * pulse);

  float dither = (dockPillHash(px) + dockPillHash(px + vec2(17.3, 31.7)) - 1.0) / 255.0;
  col = clamp(col + vec3(dither * 0.75), 0.0, 1.0);

  return vec4(col * mask, mask); // premultiplied alpha
}
