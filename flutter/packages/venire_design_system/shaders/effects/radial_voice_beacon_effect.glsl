// Platform-agnostic effect: 3 stacked radial voice arcs + subtle prism rim on outer edge
// Grounded in sheet_gemini_04_SpectrumShift_16x9_02_x2_v08.jpg.

vec3 evalRadialVoiceBeacon(vec2 uv, vec2 res, float time, float intensity, float recede) {
  vec2 aspect = vec2(res.x / max(res.y, 1.0), 1.0);
  vec2 c = (uv - vec2(0.5, 0.22)) * aspect;
  float angMask = smoothstep(0.95, 0.25, abs(atan(c.x, max(c.y, 0.001))));
  float r = length(c);
  vec3 col = vec3(0.0);

  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float phase = fract(time * 0.42 + fi * 0.333);
    float waveR = 0.14 + phase * 0.54;
    float d = waveR - r;
    // Leading edge measured in pixels (~2px falloff) instead of UV units,
    // so it stays sharp on high-DPI / tall stages.
    float sharpTop = exp(-abs(d) * max(res.y, 1.0) * 0.5) * 1.15 * intensity;
    float cobaltTail = step(0.0, d) * exp(-d * 9.0) * 0.85;
    float env = sin(phase * 3.14159) * angMask;
    vec3 rimCol = vec3(0.88, 0.96, 1.0);
    if (phase > 0.58) {
      rimCol = mix(rimCol, venireSpectrumColor(0.5 + c.x * 2.2), 0.55);
    }
    col += (vec3(0.12, 0.45, 0.98) * cobaltTail + rimCol * sharpTop) * env;
  }
  return clamp(col * (1.0 - recede), 0.0, 1.0);
}
