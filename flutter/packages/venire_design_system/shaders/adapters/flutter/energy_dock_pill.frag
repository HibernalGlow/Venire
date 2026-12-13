#version 460 core
#include <flutter/runtime_effect.glsl>
#include "../../effects/energy_dock_pill_effect.glsl"

// Flutter Runtime Effect adapter for EnergyUI Floating Dock active pill.
// Uniform layout (setFloat index):
//  0-1  u_res      logical size (w, h)
//  2    u_is_dark  1.0 dark mode, 0.0 light mode
//  3    u_pulse    0..1 kinetic energy (peaks mid-slide / drag lift, 0 at rest)
//  4    u_dir      -1..+1 horizontal travel direction
//  5-7  u_top      family topColor rgb
//  8-10 u_mid      family midColor rgb
// 11-13 u_core     family ignitionCore rgb ("1 + 1 = 3" third color)
// 14   u_free_shape 1.0 = outline from host clip path, 0.0 = built-in stadium
// 15   u_host_layers 1.0 = the host supplies the lower-right silhouettes

uniform vec2 u_res;
uniform float u_is_dark;
uniform float u_pulse;
uniform float u_dir;
uniform vec3 u_top;
uniform vec3 u_mid;
uniform vec3 u_core;
uniform float u_free_shape;
uniform float u_host_layers;

out vec4 fragColor;

void main() {
  vec2 px = FlutterFragCoord().xy;
  fragColor = evalEnergyDockPill(
    px,
    u_res,
    u_is_dark,
    u_pulse,
    u_dir,
    u_top,
    u_mid,
    u_core,
    u_free_shape,
    u_host_layers
  );
}
