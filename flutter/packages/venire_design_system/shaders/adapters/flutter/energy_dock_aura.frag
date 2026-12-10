#version 460 core
#include <flutter/runtime_effect.glsl>
#include "../../effects/energy_dock_aura_effect.glsl"

// Flutter Runtime Effect adapter for EnergyUI Floating Dock outer aura & contour.
// Uniform layout (setFloat index):
//  0-1  u_res      expanded canvas logical size (w, h)
//  2-3  u_pad      inset padding (padX, padY) to outer dock pill edge
//  4    u_focus_x  normalized 0..1 active pill center X
//  5    u_focus_w  normalized 0..1 active pill width
//  6    u_is_dark  1.0 dark mode, 0.0 light mode
//  7    u_pulse    0..1 kinetic bloom boost
//  8-10 u_accent   active family ambientGlow rgb
// 11-13 u_core    active family ignitionCore rgb

uniform vec2 u_res;
uniform vec2 u_pad;
uniform float u_focus_x;
uniform float u_focus_w;
uniform float u_is_dark;
uniform float u_pulse;
uniform vec3 u_accent;
uniform vec3 u_core;

out vec4 fragColor;

void main() {
  vec2 px = FlutterFragCoord().xy;
  fragColor = evalEnergyDockAura(
    px,
    u_res,
    u_pad,
    u_focus_x,
    u_focus_w,
    u_is_dark,
    u_pulse,
    u_accent,
    u_core
  );
}
