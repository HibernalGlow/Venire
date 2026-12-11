import 'package:flutter/material.dart';
import 'package:venire_design_system/energy.dart';

import 'package:venire_design_system/venire_design_system.dart';
/// Studio wrapper around the built-in [VenireEnergyPlaygroundView] from
/// `venire_design_system`.
class VenireEnergyPlaygroundPage extends StatelessWidget {
  const VenireEnergyPlaygroundPage({
    super.key,
    required this.brightness,
    required this.onToggleBrightness,
    required this.onOpenStudioCatalog,
    this.animate = true,
  });

  final Brightness brightness;
  final VoidCallback onToggleBrightness;
  final VoidCallback onOpenStudioCatalog;
  final bool animate;

  @override
  Widget build(BuildContext context) {
    return VenireEnergyPlaygroundView(
      brightness: brightness,
      onToggleBrightness: onToggleBrightness,
      animate: animate,
      trailingAction: TextButton.icon(
        onPressed: onOpenStudioCatalog,
        icon: const GlyphIcon(AppGlyphs.apps, size: 18),
        label: const Text('M3E Studio'),
      ),
    );
  }
}
