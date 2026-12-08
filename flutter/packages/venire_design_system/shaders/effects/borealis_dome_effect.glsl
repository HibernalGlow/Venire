// Platform-agnostic effect: Borealis Deep-Navy Sky + Periwinkle-Sky Sculpted Dome
// Grounded in sheet_ai-era_02_Borealis_-_Overview_-_Energy.jpg.

vec3 evalBorealisDome(vec2 uv, vec2 res, float time, float intensity, float recede) {
  vec2 aspect = vec2(res.x / max(res.y, 1.0), 1.0);
  vec2 c = (uv - vec2(0.5, 0.0)) * aspect;
  float morph = 0.5 + 0.5 * sin(time * 0.85);
  float archY = mix(0.56, 0.72 - dot(c.x, c.x) * 0.78, morph);
  float d = archY - uv.y;
  vec3 navySky = vec3(0.102, 0.161, 0.408); // #1A2968
  float inside = smoothstep(-0.025, 0.012, d);
  vec3 borealis = mix(vec3(0.71, 0.77, 1.0), vec3(0.49, 0.66, 1.0), clamp(d * 1.6, 0.0, 1.0));
  float upperRim = exp(-abs(d) * 42.0) * 0.65 * intensity;
  vec3 col = mix(navySky, borealis, inside) + vec3(0.85, 0.90, 1.0) * upperRim;
  return clamp(col * (1.0 - recede), 0.0, 1.0);
}
