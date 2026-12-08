#!/usr/bin/env python3
"""
Compile shared energy_tokens.json -> Dart (Flutter) + CSS (React/Web).
No custom UI compiler or IR required: shared tokens, native implementations.
"""
import json
import os

ROOT = "/Users/glow/Base/Code/Freya/Venire/docs/energy-design-reference/tokens"
SRC = os.path.join(ROOT, "energy_tokens.json")
OUT_DART = os.path.join(ROOT, "generated", "venire_energy_tokens.dart")
OUT_CSS = os.path.join(ROOT, "generated", "venire-energy-tokens.css")


def hex_to_dart(h: str) -> str:
    clean = h.lstrip("#").upper()
    if len(clean) == 6:
        return f"Color(0xFF{clean})"
    return f"Color(0x{clean})"


def main():
    os.makedirs(os.path.dirname(OUT_DART), exist_ok=True)
    data = json.load(open(SRC, "r", encoding="utf-8"))

    # 1. Generate Dart Tokens
    dart_lines = [
        "// GENERATED CODE - DO NOT MODIFY BY HAND",
        "// Source: docs/energy-design-reference/tokens/energy_tokens.json",
        "import 'package:flutter/material.dart';",
        "",
        "abstract final class VenireEnergyTokens {",
        "  // Pure Muted Grayscale Framework (Dark)",
    ]
    for k, v in data["grayscaleFramework"]["dark"].items():
        dart_lines.append(f"  static const Color dark{k[0].upper() + k[1:]} = {hex_to_dart(v)};")
    dart_lines.append("")
    dart_lines.append("  // Pure Muted Grayscale Framework (Light)")
    for k, v in data["grayscaleFramework"]["light"].items():
        dart_lines.append(f"  static const Color light{k[0].upper() + k[1:]} = {hex_to_dart(v)};")

    dart_lines.append("")
    dart_lines.append("  // Hand-Picked Hue-Shifting Pairs")
    for fam, obj in data["hueShiftingPairs"].items():
        for k, v in obj.items():
            dart_lines.append(f"  static const Color {fam}{k[0].upper() + k[1:]} = {hex_to_dart(v)};")

    dart_lines.append("")
    dart_lines.append("  // 1 + 1 = 3 Translucent Intersection Third Colors")
    for pair, obj in data["intersectionThirdColors"].items():
        for k, v in obj.items():
            dart_lines.append(f"  static const Color {pair}{k[0].upper() + k[1:]} = {hex_to_dart(v)};")

    dart_lines.append("")
    dart_lines.append("  // Light-Mode Pastel Under-Glow Halos (AI Mode / Gemini)")
    for k, v in data["lightModeUnderGlow"].items():
        dart_lines.append(f"  static const Color halo{k[0].upper() + k[1:]} = {hex_to_dart(v)};")

    dart_lines.append("")
    dart_lines.append("  // Motion Durations")
    for k, v in data["motion"]["durationsMs"].items():
        dart_lines.append(f"  static const Duration {k} = Duration(milliseconds: {v});")

    dart_lines.append("}")
    with open(OUT_DART, "w", encoding="utf-8") as f:
        f.write("\n".join(dart_lines) + "\n")

    # 2. Generate CSS Tokens
    css_lines = [
        "/* GENERATED CODE - DO NOT MODIFY BY HAND */",
        "/* Source: docs/energy-design-reference/tokens/energy_tokens.json */",
        ":root {",
    ]
    for fam, obj in data["hueShiftingPairs"].items():
        for k, v in obj.items():
            css_lines.append(f"  --venire-energy-{fam}-{k.lower()}: {v};")
    for pair, obj in data["intersectionThirdColors"].items():
        for k, v in obj.items():
            css_lines.append(f"  --venire-intersect-{pair.lower()}-{k.lower()}: {v};")
    for k, v in data["lightModeUnderGlow"].items():
        css_lines.append(f"  --venire-halo-{k.lower()}: {v};")
    for k, v in data["motion"]["durationsMs"].items():
        css_lines.append(f"  --venire-dur-{k.lower()}: {v}ms;")
    css_lines.append("}")
    with open(OUT_CSS, "w", encoding="utf-8") as f:
        f.write("\n".join(css_lines) + "\n")

    print("Generated:", OUT_DART)
    print("Generated:", OUT_CSS)


if __name__ == "__main__":
    main()
