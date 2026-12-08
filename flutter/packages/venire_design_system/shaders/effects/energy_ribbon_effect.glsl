// Platform-agnostic effect: Spectrum Shift Ribbon (mode=0) & Concentrated Blue Horizon (mode=1)

vec3 evalEnergyRibbon(vec2 uv, float time, float intensity, float recede, float focusedMode) {
  vec3 col = vec3(0.0);
  if (focusedMode < 0.5) {
    float curve = 0.24
      + sin(uv.x * 5.4 - time * 1.35) * 0.075 * sin(uv.x * 3.14159)
      + sin(uv.x * 2.8 + time * 0.85) * 0.035;
    vec3 spec = venireSpectrumColor(uv.x * 0.95 + 0.05 * sin(time * 0.6));
    col = venireSharpRibbon(uv, curve, spec, 3.6, 1.25 * intensity);
    float d = max(0.0, uv.y - curve);
    col += spec * exp(-d * 1.9) * 0.22 * smoothstep(0.0, 0.15, uv.x) * smoothstep(1.0, 0.85, uv.x);
  } else {
    float curve = 0.22 + 0.015 * sin(uv.x * 3.14159) * (0.6 + 0.4 * sin(time * 2.2));
    vec3 blueHi = mix(vec3(0.16, 0.46, 1.0), vec3(0.45, 0.78, 1.0), exp(-abs(uv.x - 0.5) * 3.5));
    col = venireSharpRibbon(uv, curve, blueHi, 3.2, 1.35 * intensity);
  }
  return clamp(col * (1.0 - recede), 0.0, 1.0);
}
