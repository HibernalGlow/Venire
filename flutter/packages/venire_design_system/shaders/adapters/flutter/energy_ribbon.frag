#version 460 core
#include <flutter/runtime_effect.glsl>
#include "../../common/energy_color.glsl"
#include "../../common/energy_ribbon.glsl"
#include "../../effects/energy_ribbon_effect.glsl"

uniform vec2 u_res;
uniform float u_time;
uniform float u_intensity;
uniform float u_recede;
uniform float u_focused;

out vec4 fragColor;

void main() {
  vec2 px = FlutterFragCoord().xy;
  vec2 uv = vec2(px.x / max(u_res.x, 1.0), 1.0 - (px.y / max(u_res.y, 1.0)));
  vec3 col = evalEnergyRibbon(uv, u_time, u_intensity, u_recede, u_focused);
  fragColor = vec4(col, 1.0);
}
