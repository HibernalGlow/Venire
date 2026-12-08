// Shared pure GLSL ribbon optics: sharp, almost opaque leading edge + velvety diffused tail.
// Grounded in gemini-ai-visual-design/assets/images/01_img_01.jpg.

vec3 venireSharpRibbon(vec2 uv, float curveY, vec3 baseCol, float tailLen, float coreBoost) {
  float d = uv.y - curveY;
  float above = step(0.0, d);
  float sharpEdge = exp(-abs(d) * 95.0) * coreBoost;
  float tail = above * exp(-d * tailLen) * 0.92;
  float underBleed = (1.0 - above) * exp(d * 18.0) * 0.28;
  vec3 coreWhite = mix(baseCol, vec3(1.0, 0.98, 0.96), 0.75);
  return baseCol * (tail + underBleed) + coreWhite * sharpEdge;
}
