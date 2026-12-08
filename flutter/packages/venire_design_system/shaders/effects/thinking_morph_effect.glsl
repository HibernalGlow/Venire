// Platform-agnostic effect: Crisp-edged M3E Morphing Thinking Polygons
// Grounded in sheet_gemini_05_6c_GPIThinking_C2.jpg.

vec3 evalThinkingMorph(vec2 uv, vec2 res, float time, float intensity, float recede) {
  vec2 aspect = vec2(res.x / max(res.y, 1.0), 1.0);
  vec2 c = (uv - 0.5) * aspect;
  float r = length(c);
  float a = atan(c.y, c.x) + time * 0.55;
  float cycle = mod(time * 0.65, 4.0);
  float targetR = venireThinkingRadius(a, cycle) * (0.85 + 0.25 * intensity);
  // Pixel-accurate AA (~1.25px) keeps the M3E edge crisp at any stage size.
  float aa = 1.25 / max(res.y, 1.0);
  float mask = 1.0 - smoothstep(-aa, aa, r - targetR);
  vec3 gA = mix(vec3(1.0, 0.52, 0.32), vec3(0.22, 0.88, 0.48), 0.5 + 0.5 * sin(time * 0.7));
  vec3 gB = mix(vec3(0.68, 0.52, 1.0), vec3(0.32, 0.78, 1.0), 0.5 + 0.5 * cos(time * 0.7));
  vec3 fill = mix(gA, gB, clamp(0.5 + (c.y - c.x) * 2.1, 0.0, 1.0));
  return clamp(fill * mask * (1.0 - recede), 0.0, 1.0);
}
