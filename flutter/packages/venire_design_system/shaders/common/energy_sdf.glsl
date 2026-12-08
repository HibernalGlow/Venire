// Shared pure GLSL SDF for crisp M3E morphing thinking polygons
// Grounded in sheet_gemini_05_6c_GPIThinking_C2.jpg (oval -> pentagon -> 4-star -> 8-scallop).

float venireThinkingRadius(float angle, float cycle) {
  float f0 = 0.22 + 0.030 * cos(angle * 2.0);                  // Oval
  float f1 = 0.22 + 0.018 * cos(angle * 5.0);                  // Rounded Pentagon
  float f2 = 0.20 + 0.075 * pow(abs(cos(angle * 2.0)), 2.2);   // 4-Point Star
  float f3 = 0.21 + 0.036 * cos(angle * 8.0);                  // 8-Petal Scallop

  if (cycle < 1.0) return mix(f0, f1, smoothstep(0.0, 1.0, cycle));
  if (cycle < 2.0) return mix(f1, f2, smoothstep(0.0, 1.0, cycle - 1.0));
  if (cycle < 3.0) return mix(f2, f3, smoothstep(0.0, 1.0, cycle - 2.0));
  return mix(f3, f0, smoothstep(0.0, 1.0, cycle - 3.0));
}
