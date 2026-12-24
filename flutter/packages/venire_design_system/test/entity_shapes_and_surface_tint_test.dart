import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart';

void main() {
  test('VenireEntityShape maps all 6 semantic entities to canonical M3E shapes', () {
    expect(VenireEntityShape.album.kind, M3EShapeKind.bun);
    expect(VenireEntityShape.itemOrCreator.kind, M3EShapeKind.circle);
    expect(VenireEntityShape.activeOrPlaying.kind, M3EShapeKind.triangle);
    expect(VenireEntityShape.collectionOrPool.kind, M3EShapeKind.ghostish);
    expect(VenireEntityShape.honorScoreSelected.kind, M3EShapeKind.cookie12Sided);
    expect(VenireEntityShape.destructiveClear.kind, M3EShapeKind.cookie9Sided);

    for (final entity in VenireEntityShape.values) {
      final border = entity.toShapeBorder();
      final path = border.getOuterPath(const Rect.fromLTWH(0, 0, 48, 48));
      expect(path.getBounds().width, greaterThan(0));
      expect(path.getBounds().height, greaterThan(0));
    }
  });

  test('VenireSurfaceTint enforces dark calm container guard (T45 -> T26)', () {
    // High-lightness neon cyan in dark mode (lightness ~0.65 > 0.45)
    const brightNeon = Color(0xFF42F5E9);
    final guarded = VenireSurfaceTint.guardDarkCalmContainer(
      brightNeon,
      brightness: Brightness.dark,
    );
    final guardedLightness = HSLColor.fromColor(guarded).lightness;
    expect(guardedLightness, closeTo(0.26, 0.02));

    // Light mode should not clamp light containers down to T26.
    final lightUnchanged = VenireSurfaceTint.guardDarkCalmContainer(
      brightNeon,
      brightness: Brightness.light,
    );
    expect(lightUnchanged, brightNeon);
  });

  test('deriveCoverTintedSurface meets WCAG AA text and 3.0 band contrast in light & dark', () {
    const testSeeds = [
      Color(0xFF5D7A44), // sage
      Color(0xFFE86655), // coral
      Color(0xFF2B8CEE), // sky
      Color(0xFFFFD54F), // bright yellow stress test
      Color(0xFF9C27B0), // deep purple
    ];

    for (final brightness in Brightness.values) {
      final base = ColorScheme.fromSeed(
        seedColor: const Color(0xFF4F6D7A),
        brightness: brightness,
      );
      for (final seed in testSeeds) {
        final palette = VenireSurfaceTint.deriveCoverTintedSurface(
          baseScheme: base,
          coverSeed: seed,
        );

        expect(
          VenireSurfaceTint.contrastRatio(palette.onSurface, palette.surface),
          greaterThanOrEqualTo(VenireSurfaceTintTokens.textMinContrast),
        );
        expect(
          VenireSurfaceTint.contrastRatio(
            palette.onSurfaceVariant,
            palette.surface,
          ),
          greaterThanOrEqualTo(VenireSurfaceTintTokens.bandLabelMinContrast),
        );
        expect(
          VenireSurfaceTint.contrastRatio(
            palette.bandLabelColor,
            palette.surface,
          ),
          greaterThanOrEqualTo(VenireSurfaceTintTokens.bandLabelMinContrast),
        );
        expect(
          VenireSurfaceTint.contrastRatio(
            palette.rankBadgeForeground,
            palette.rankBadgeBackground,
          ),
          greaterThanOrEqualTo(VenireSurfaceTintTokens.textMinContrast),
        );
        if (brightness == Brightness.dark) {
          expect(
            HSLColor.fromColor(palette.surface).lightness,
            lessThanOrEqualTo(
              VenireSurfaceTintTokens.darkCalmContainerTriggerLightness,
            ),
          );
        }
      }
    }
  });
}
