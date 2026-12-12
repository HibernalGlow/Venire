import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart';

import '../expressive_motion.dart';
import '../expressive_shapes.dart';

/// Curated Material 3 Expressive polygon silhouettes for workspace emblems.
const List<M3EShapeKind> kVenireWorkspaceEmblemShapes = [
  M3EShapeKind.clover4Leaf,
  M3EShapeKind.cookie6Sided,
  M3EShapeKind.softBurst,
  M3EShapeKind.gem,
  M3EShapeKind.flower,
  M3EShapeKind.sunny,
  M3EShapeKind.clamShell,
  M3EShapeKind.puffy,
];

/// Deterministically resolves an expressive M3E polygon shape for a workspace.
M3EShapeKind resolveWorkspaceShapeKind(String id, int index) {
  var hash = index * 31;
  for (final code in id.codeUnits) {
    hash = (hash * 37 + code) & 0x7FFFFFFF;
  }
  return kVenireWorkspaceEmblemShapes[hash %
      kVenireWorkspaceEmblemShapes.length];
}

/// Returns the authentic Material 3 Expressive connected grouped list shape
/// for an item at [index] within a list of [count] items.
OutlinedBorder workspaceGroupedItemShape(int index, int count) {
  if (count <= 1) return VenireShapes.singleListItemShape;
  if (index == 0) return VenireShapes.topListItemShape;
  if (index == count - 1) return VenireShapes.bottomListItemShape;
  return VenireShapes.middleListItemShape;
}

/// Tonal surface + foreground pair computed purely in Material 3 Expressive
/// tonal harmony (no neon glows, no blurred dark boxes).
final class WorkspaceTonalColors {
  const WorkspaceTonalColors({
    required this.container,
    required this.onContainer,
    required this.badgeFill,
    required this.badgeForeground,
    required this.outline,
  });

  final Color container;
  final Color onContainer;
  final Color badgeFill;
  final Color badgeForeground;
  final Color outline;
}

WorkspaceTonalColors resolveWorkspaceTonalColors({
  required Color accent,
  required ColorScheme scheme,
  required Brightness brightness,
  required bool isCurrent,
  required bool isFocused,
}) {
  final isDark = brightness == Brightness.dark;
  final blendAlpha = isCurrent
      ? (isDark ? 0.24 : 0.14)
      : (isFocused ? (isDark ? 0.14 : 0.08) : 0.0);
  final baseSurface = isCurrent
      ? scheme.surfaceContainerHigh
      : (isFocused ? scheme.surfaceContainerHigh : scheme.surfaceContainerLow);

  final container = blendAlpha > 0
      ? Color.alphaBlend(accent.withValues(alpha: blendAlpha), baseSurface)
      : baseSurface;

  final onContainer = scheme.onSurface;
  final badgeFill = isCurrent
      ? accent
      : accent.withValues(alpha: isDark ? 0.22 : 0.13);
  final badgeForeground = isCurrent
      ? (accent.computeLuminance() > 0.52
            ? const Color(0xFF101318)
            : Colors.white)
      : accent;
  final outline = isCurrent
      ? accent.withValues(alpha: isDark ? 0.60 : 0.42)
      : (isFocused
            ? scheme.outline.withValues(alpha: 0.42)
            : scheme.outlineVariant.withValues(alpha: isDark ? 0.28 : 0.45));

  return WorkspaceTonalColors(
    container: container,
    onContainer: onContainer,
    badgeFill: badgeFill,
    badgeForeground: badgeForeground,
    outline: outline,
  );
}

/// Expressive Material 3 polygon emblem for a workspace.
///
/// Uses genuine [M3EShapeContainer] silhouettes with crisp tonal contrast and
/// subtle shape-shift feedback when active (zero glow, zero shader).
class VenireWorkspaceEmblem extends StatelessWidget {
  const VenireWorkspaceEmblem({
    super.key,
    required this.id,
    required this.iconText,
    required this.accentColor,
    this.index = 0,
    this.size = 44,
    this.isActive = false,
    this.leading,
  });

  final String id;
  final String iconText;
  final Color accentColor;
  final int index;
  final double size;
  final bool isActive;
  final Widget? leading;

  @override
  Widget build(BuildContext context) {
    final brightness = Theme.of(context).brightness;
    final isDark = brightness == Brightness.dark;
    final shapeKind = resolveWorkspaceShapeKind(id, index);
    final label = iconText.isNotEmpty
        ? iconText.substring(0, iconText.length.clamp(0, 2)).toUpperCase()
        : '?';

    final fillColor = isActive
        ? accentColor
        : Color.alphaBlend(
            accentColor.withValues(alpha: isDark ? 0.24 : 0.14),
            Theme.of(context).colorScheme.surfaceContainerHighest,
          );
    final fgColor = isActive
        ? (accentColor.computeLuminance() > 0.52
              ? const Color(0xFF101318)
              : Colors.white)
        : accentColor;

    return AnimatedScale(
      scale: isActive ? 1.04 : 1.0,
      duration: VenireMotion.fastEffects,
      curve: VenireMotion.standardSpatialCurve,
      child: SizedBox(
        width: size,
        height: size,
        child: M3EShapeContainer(
          kind: shapeKind,
          color: fillColor,
          child: Center(
            child:
                leading ??
                Text(
                  label,
                  style: TextStyle(
                    color: fgColor,
                    fontWeight: FontWeight.w800,
                    fontSize: (size * 0.36).clamp(11.0, 22.0),
                    letterSpacing: -0.3,
                  ),
                ),
          ),
        ),
      ),
    );
  }
}
