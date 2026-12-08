// Shared pure GLSL color math (platform-agnostic: Flutter Runtime Effect & WebGL 2)
// Hand-picked Hue-Shifting spectrum sampled from Google Design AI Era 01_img_01.jpg.

vec3 venireSpectrumColor(float x) {
  vec3 cBlue   = vec3(0.192, 0.525, 1.000); // #3186FF
  vec3 cPeri   = vec3(0.651, 0.698, 1.000); // #A6B2FF
  vec3 cPink   = vec3(1.000, 0.369, 0.600); // #FF5E99
  vec3 cYellow = vec3(1.000, 0.792, 0.000); // #FFCA00
  vec3 cGreen  = vec3(0.000, 0.722, 0.325); // #00B853
  vec3 cCyan   = vec3(0.424, 0.831, 1.000); // #6CD4FF

  float t = clamp(x, 0.0, 1.0) * 5.0;
  if (t < 1.0) return mix(cBlue, cPeri, smoothstep(0.0, 1.0, t));
  if (t < 2.0) return mix(cPeri, cPink, smoothstep(0.0, 1.0, t - 1.0));
  if (t < 3.0) return mix(cPink, cYellow, smoothstep(0.0, 1.0, t - 2.0));
  if (t < 4.0) return mix(cYellow, cGreen, smoothstep(0.0, 1.0, t - 3.0));
  return mix(cGreen, cCyan, smoothstep(0.0, 1.0, t - 4.0));
}
