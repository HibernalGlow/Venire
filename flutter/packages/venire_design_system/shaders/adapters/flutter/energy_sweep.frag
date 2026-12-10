#version 460 core
#include <flutter/runtime_effect.glsl>

// One-shot directional sharp-leading-edge sweep (EnergyUI "1 + 1 = 3").
// Used by VenireEnergyButton (hover/press sweep) and
// VenireEnergyProgressBar (leading-edge ignition). Never loops by itself:
// the host drives u_t from 0 -> 1 and stops its ticker afterwards.
//
// Uniform layout (setFloat index):
//  0-1 u_res      size in logical px
//  2   u_t        sweep progress 0..1 (button) / edge position 0..1 (bar)
//  3   u_mode     0 = button sweep, 1 = progress leading edge,
//                 2 = rounded-rect border orbit (image load frame)
//  4-6 u_core     ignitionCore rgb
//  7-9 u_edge     ignitionEdge rgb
//  10  u_alpha    global strength 0..1
//  11  u_radius   border corner radius in logical px (mode 2 only)
//  12  u_progress <0 = indeterminate orbit (u_t loops 0..1), else 0..1 fill

uniform vec2 u_res;
uniform float u_t;
uniform float u_mode;
uniform vec3 u_core;
uniform vec3 u_edge;
uniform float u_alpha;
uniform float u_radius;
uniform float u_progress;

out vec4 fragColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

// Mode 2: twin counter-heads orbiting the border, spectral tail + inward bloom.
void borderOrbit(vec2 px) {
  vec2 hs = u_res * 0.5;
  vec2 p = px - hs;
  float stroke = 2.5;
  float r = clamp(u_radius, 0.0, min(hs.x, hs.y));
  float d = sdRoundBox(p, hs - vec2(stroke), max(r - stroke, 0.0));
  float s = fract(atan(p.x, -p.y) / 6.2831853 + 1.0);
  bool indet = u_progress < 0.0;
  float head = indet ? fract(u_t) : clamp(u_progress, 0.0, 1.0);
  float tail = 0.42;
  float b1 = fract(head - s);
  float b2 = fract(head + 0.5 - s);
  float t1 = pow(1.0 - clamp(b1 / tail, 0.0, 1.0), 2.4) * smoothstep(0.0, 0.012, b1);
  float t2 = indet ? pow(1.0 - clamp(b2 / tail, 0.0, 1.0), 2.4) * smoothstep(0.0, 0.012, b2) : 0.0;
  float e1 = 1.0 - smoothstep(0.0, 0.012, b1);
  float e2 = indet ? 1.0 - smoothstep(0.0, 0.012, b2) : 0.0;
  float filled = indet ? 0.0 : 0.75 * smoothstep(0.0, 0.02, s) * (1.0 - smoothstep(head - 0.02, head, s));
  float k = max(max(t1, t2), filled);
  float e = max(e1, e2);
  float ring = 1.0 - smoothstep(0.0, 1.2, abs(d + stroke * 0.5) - stroke * 0.5);
  // Inward bloom confined to a ~24px band so angular boundaries never cut across the image.
  float band = smoothstep(-24.0, -6.0, d);
  float inner = d < 0.0 ? exp(d / 9.0) * band * k * 0.5 : 0.0;
  float outer = d > 0.0 ? exp(-d / 6.0) * e * 0.7 : 0.0;
  float flow = 0.5 + 0.5 * sin(s * 12.5663706 + u_t * 6.2831853);
  vec3 spectrum = mix(u_edge, u_core, flow);
  vec3 col = mix(spectrum, vec3(1.0), e * 0.6);
  float a = clamp((ring * (k + e) + inner + outer) * u_alpha, 0.0, 1.0);
  fragColor = vec4(col * a, a); // premultiplied
}

void main() {
  vec2 px = FlutterFragCoord().xy;
  vec2 uv = px / max(u_res, vec2(1.0));
  float aspect = u_res.x / max(u_res.y, 1.0);
  if (u_mode > 1.5) { borderOrbit(px); return; }

  float lead;
  float tail;
  float x;
  if (u_mode < 0.5) {
    // Slanted sweep travelling left -> right, overshooting both ends.
    x = uv.x + (uv.y - 0.5) * (0.35 / max(aspect, 1.0));
    lead = -0.25 + u_t * 1.5;
    tail = 0.45;
  } else {
    x = uv.x;
    lead = u_t;
    tail = 0.28;
  }

  float d = lead - x; // >0 behind the edge
  if (d < -0.02 || d > tail) {
    fragColor = vec4(0.0);
    return;
  }

  // Sharp leading edge, feathered trailing glow.
  float edge = smoothstep(-0.02, 0.0, d) * (1.0 - smoothstep(0.0, 0.03, d));
  float trail = smoothstep(-0.01, 0.0, d) * pow(1.0 - clamp(d / tail, 0.0, 1.0), 2.2);

  // Vertical core concentration + subtle bioluminescent grain.
  float vy = 1.0 - abs(uv.y - 0.5) * 2.0;
  float core = mix(0.65, 1.0, vy);
  float grain = 0.9 + 0.1 * hash(floor(px * 0.5) + floor(u_t * 60.0));

  // Fade in/out at the ends of a button sweep so it never pops.
  float life = u_mode < 0.5 ? sin(clamp(u_t, 0.0, 1.0) * 3.14159265) : 1.0;

  vec3 col = mix(u_edge, u_core, edge);
  float a = clamp((edge * 0.95 + trail * 0.42) * core * grain * life * u_alpha, 0.0, 1.0);
  fragColor = vec4(col * a, a); // premultiplied
}
