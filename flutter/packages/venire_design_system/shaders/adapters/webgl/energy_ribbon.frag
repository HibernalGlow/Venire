#version 300 es
precision highp float;

// WebGL 2 thin adapter sharing the exact same uniform naming contract as Flutter.
// Bundle/preprocess with common/energy_color.glsl, common/energy_ribbon.glsl,
// and effects/energy_ribbon_effect.glsl.
uniform vec2 u_res;
uniform float u_time;
uniform float u_intensity;
uniform float u_recede;
uniform float u_focused;

out vec4 fragColor;

void main() {
  vec2 uv = gl_FragCoord.xy / max(u_res, vec2(1.0));
  vec3 col = evalEnergyRibbon(uv, u_time, u_intensity, u_recede, u_focused);
  fragColor = vec4(col, 1.0);
}
