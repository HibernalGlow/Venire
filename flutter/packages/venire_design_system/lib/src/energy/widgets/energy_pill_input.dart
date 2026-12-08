import 'package:flutter/material.dart';

import '../venire_energy_motion.dart';
import '../venire_energy_theme.dart';
import '../venire_energy_tokens.dart';
import 'energy_decorators.dart';

/// Utility-First AI Mode Pill Input.
/// Grounded 1:1 in sheet_ai-era_03_Google_in_AI_Era_02:
/// Calm neutral pill at rest; activates a feathered Gaussian Under-Glow Halo
/// (zero hard rings) behind a crisp white (light) / #121419 (dark) StadiumBorder
/// pill when AI Mode is enabled.
class VenireEnergyPillInput extends StatelessWidget {
  const VenireEnergyPillInput({
    super.key,
    required this.aiModeEnabled,
    required this.onToggleAiMode,
    this.controller,
    this.hintText = '搜索漫画、图库标签，或开启 AI Mode 语义检索...',
    this.isLoading = false,
    this.onSubmitted,
    this.family,
  });

  final bool aiModeEnabled;
  final VoidCallback onToggleAiMode;
  final TextEditingController? controller;
  final String hintText;
  final bool isLoading;
  final ValueChanged<String>? onSubmitted;
  final VenireEnergyAccentFamily? family;

  @override
  Widget build(BuildContext context) {
    final energy = context.venireEnergy;
    final activeFamily = family ?? VenireEnergyScope.of(context);
    final isDark = energy.brightness == Brightness.dark;
    final pillFill = isDark ? const Color(0xFF121419) : Colors.white;

    return VenireEnergyHaloDecorator(
      active: aiModeEnabled,
      isLoading: isLoading,
      child: AnimatedContainer(
        duration: VenireEnergyTokens.stateMorph,
        curve: VenireEnergyMotion.recedeCurve,
        padding: const EdgeInsets.fromLTRB(18, 6, 8, 6),
        decoration: BoxDecoration(
          color: pillFill,
          borderRadius: BorderRadius.circular(999),
          border: Border.all(
            color: aiModeEnabled
                ? activeFamily.midColor.withValues(alpha: isDark ? 0.42 : 0.30)
                : energy.outlineVariant,
            width: 1.0,
          ),
        ),
        child: Row(
          children: [
            Icon(
              Icons.search_rounded,
              size: 20,
              color: aiModeEnabled
                  ? (isDark ? activeFamily.midColor : activeFamily.topColor)
                  : energy.onSurfaceVariant,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: TextField(
                controller: controller,
                onSubmitted: onSubmitted,
                style: TextStyle(color: energy.onSurface, fontSize: 14.5),
                decoration: InputDecoration(
                  hintText: hintText,
                  hintStyle: TextStyle(color: energy.onSurfaceVariant),
                  filled: false,
                  border: InputBorder.none,
                  enabledBorder: InputBorder.none,
                  focusedBorder: InputBorder.none,
                  isDense: true,
                  contentPadding: const EdgeInsets.symmetric(vertical: 10),
                ),
              ),
            ),
            const SizedBox(width: 8),
            if (aiModeEnabled)
              VenireEnergyButton(
                height: 36,
                family: activeFamily,
                onPressed: onToggleAiMode,
                icon: const Icon(Icons.auto_awesome_rounded, size: 15),
                label: const Text('AI Mode ON'),
              )
            else
              OutlinedButton.icon(
                onPressed: onToggleAiMode,
                icon: const Icon(Icons.auto_awesome_outlined, size: 15),
                label: const Text('AI Mode'),
              ),
          ],
        ),
      ),
    );
  }
}
