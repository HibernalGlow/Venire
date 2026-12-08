import 'package:flutter/material.dart';

import '../venire_energy_motion.dart';
import '../venire_energy_theme.dart';
import 'energy_decorators.dart';

/// Single-dominant-hue bioluminescent app icon grounded 1:1 in Google AI Era
/// 02_img_02.jpg with MouseRegion hover ignition, ambient bioluminescent aura,
/// and optional Monochrome Silhouette verification mode.
class VenireEnergyBiolumIcon extends StatefulWidget {
  const VenireEnergyBiolumIcon({
    super.key,
    required this.label,
    required this.subtitle,
    required this.backSheetColor,
    required this.frontGradient,
    required this.ignitionColor,
    required this.icon,
    this.family,
    this.monochromeSilhouette = false,
  });

  final String label;
  final String subtitle;
  final Color backSheetColor;
  final List<Color> frontGradient;
  final Color ignitionColor;
  final IconData icon;
  final VenireEnergyAccentFamily? family;
  final bool monochromeSilhouette;

  @override
  State<VenireEnergyBiolumIcon> createState() => _VenireEnergyBiolumIconState();
}

class _VenireEnergyBiolumIconState extends State<VenireEnergyBiolumIcon> {
  bool _hovered = false;

  VenireEnergyAccentFamily _inferFamily() {
    if (widget.family != null) return widget.family!;
    final hue = HSLColor.fromColor(widget.frontGradient.first).hue;
    if (hue >= 35 && hue < 75) return VenireEnergyAccentFamily.yellow;
    if (hue >= 75 && hue < 165) return VenireEnergyAccentFamily.green;
    if (hue >= 245 && hue < 310) return VenireEnergyAccentFamily.violet;
    if (hue >= 310 || hue < 35) return VenireEnergyAccentFamily.red;
    return VenireEnergyAccentFamily.blue;
  }

  @override
  Widget build(BuildContext context) {
    final energy = context.venireEnergy;
    final scheme = Theme.of(context).colorScheme;
    final mono = widget.monochromeSilhouette;
    final family = _inferFamily();

    return MouseRegion(
      cursor: SystemMouseCursors.click,
      onEnter: (_) => setState(() => _hovered = true),
      onExit: (_) => setState(() => _hovered = false),
      child: AnimatedContainer(
        duration: VenireEnergyMotion.microIgnition,
        curve: VenireEnergyMotion.ignitionCurve,
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 18),
        transform: Matrix4.translationValues(0, _hovered ? -3 : 0, 0),
        decoration: BoxDecoration(
          color: mono ? scheme.surfaceContainer : energy.surfaceLow,
          borderRadius: BorderRadius.circular(24),
          border: Border.all(
            color: _hovered
                ? (mono
                      ? scheme.outline
                      : family.ambientGlow.withValues(alpha: 0.55))
                : energy.outlineVariant,
          ),
          boxShadow: (!mono && _hovered)
              ? [
                  BoxShadow(
                    color: family.ambientGlow.withValues(alpha: 0.22),
                    blurRadius: 18,
                    offset: const Offset(0, 6),
                  ),
                ]
              : null,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (mono)
              SizedBox.square(
                dimension: 58,
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    Positioned(
                      top: 3,
                      right: 5,
                      child: Container(
                        width: 40,
                        height: 40,
                        decoration: BoxDecoration(
                          color: scheme.onSurface.withValues(alpha: 0.22),
                          borderRadius: BorderRadius.circular(13),
                        ),
                      ),
                    ),
                    Positioned(
                      bottom: 3,
                      left: 5,
                      child: Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(
                          color: scheme.onSurface,
                          borderRadius: BorderRadius.circular(14),
                        ),
                        child: Icon(
                          widget.icon,
                          color: scheme.surface,
                          size: 24,
                        ),
                      ),
                    ),
                  ],
                ),
              )
            else
              VenireEnergyOverlapBadge(
                icon: widget.icon,
                family: family,
                size: 58,
              ),
            const SizedBox(height: 14),
            // Hue-shifted single-color identity pill bar matching 02_img_02.jpg
            Container(
              width: 68,
              height: 6,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(999),
                color: mono ? scheme.outline : null,
                gradient: mono
                    ? null
                    : LinearGradient(
                        colors: [
                          family.topColor,
                          family.midColor,
                          family.ignitionCore,
                        ],
                      ),
              ),
            ),
            const SizedBox(height: 10),
            Text(
              widget.label,
              style: TextStyle(
                color: energy.onSurface,
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              widget.subtitle,
              style: TextStyle(
                color: energy.onSurfaceVariant,
                fontSize: 10.5,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
