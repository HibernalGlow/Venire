import 'package:flutter/material.dart';
import 'package:material_3_expressive/material_3_expressive.dart';
import 'package:venire_design_system/icons.dart';

import '../energy/venire_energy_theme.dart';
import '../energy/widgets/energy_decorators.dart';

/// Decorative companion to a page title. The title owns the accessible name.
class VenirePageBadge extends StatelessWidget {
  const VenirePageBadge({
    super.key,
    required this.icon,
    required this.family,
    required this.shape,
    this.size = 26,
  });

  final IconData icon;
  final VenireEnergyAccentFamily family;
  final M3EShapeKind shape;
  final double size;

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: context.isVenireEnergyTheme
        ? VenireEnergyOverlapBadge(
            icon: icon,
            family: family,
            size: size,
            foregroundColor: switch (family) {
              VenireEnergyAccentFamily.yellow => const Color(0xff522600),
              VenireEnergyAccentFamily.cyan => const Color(0xff003452),
              VenireEnergyAccentFamily.green => const Color(0xff003928),
              _ => Colors.white,
            },
          )
        : _expressive(Theme.of(context).colorScheme),
  );

  Widget _expressive(ColorScheme colors) {
    // Keep the glyph entirely on the solid face. The offset underlay uses
    // another role from the same palette, even with dynamic system colors.
    final (face, ink, underlay) = switch (family) {
      VenireEnergyAccentFamily.blue || VenireEnergyAccentFamily.cyan =>
        (colors.primary, colors.onPrimary, colors.tertiaryContainer),
      VenireEnergyAccentFamily.red || VenireEnergyAccentFamily.violet =>
        (colors.tertiary, colors.onTertiary, colors.primaryContainer),
      _ => (colors.secondary, colors.onSecondary, colors.primaryContainer),
    };
    return SizedBox.square(
      dimension: size,
      child: Stack(
        children: [
          M3EShapeContainer(
            kind: M3EShapeKind.circle,
            width: size * .8,
            height: size * .8,
            color: underlay,
          ),
          Align(
            alignment: Alignment.bottomRight,
            child: M3EShapeContainer(
              kind: shape,
              width: size * .88,
              height: size * .88,
              color: face,
              child: Center(
                child: VenireAutoGlyphIcon.fromIconData(
                  icon,
                  color: ink,
                  size: size * .5,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
