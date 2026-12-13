import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'venire_settings_live_preview.dart';

/// Small, bounded editors stay on the board. The selected form is mounted once,
/// at the reading width outside the transform and the layer capture tree.
class VenireSettingsActionNode extends StatelessWidget {
  const VenireSettingsActionNode({
    super.key,
    required this.title,
    required this.icon,
    required this.value,
    required this.selected,
    required this.onOpen,
    this.controls,
  });
  final String title;
  final String value;
  final IconData icon;
  final bool selected;
  final VoidCallback? onOpen;
  final Widget? controls;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final tt = Theme.of(context).textTheme;
    return M3ECard(
      variant: M3ECardVariant.filled,
      color: selected ? scheme.secondaryContainer : scheme.surfaceContainer,
      borderRadius: BorderRadius.circular(22),
      elevation: 0,
      padding: const EdgeInsets.fromLTRB(12, 8, 10, 10),
      child: Material(
        type: MaterialType.transparency,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            ListTile(
              contentPadding: EdgeInsets.zero,
              dense: true,
              leading: Icon(icon, color: scheme.primary),
              title: Text(
                title,
                style: tt.titleSmall?.copyWith(fontWeight: FontWeight.w700),
              ),
              subtitle: value.isEmpty
                  ? null
                  : Text(
                      value,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: tt.labelLarge?.copyWith(color: scheme.primary),
                    ),
              trailing: onOpen == null
                  ? null
                  : Icon(
                      selected
                          ? Icons.expand_less_rounded
                          : Icons.expand_more_rounded,
                    ),
              onTap: onOpen,
            ),
            ?controls,
          ],
        ),
      ),
    );
  }
}

typedef VenireStageStep = ({String id, IconData icon, String label});

/// A responsive sequence of live preview targets, also used by layer view.
class VenireSettingsFlow extends StatelessWidget {
  const VenireSettingsFlow({
    super.key,
    required this.steps,
    this.direction = Icons.arrow_forward_rounded,
    this.linkTargets = true,
  });
  final List<VenireStageStep> steps;
  final IconData direction;

  /// Disable for a read-only flow outside a live editor.
  final bool linkTargets;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final tones = [
      (colors.primaryContainer, colors.onPrimaryContainer),
      (colors.tertiaryContainer, colors.onTertiaryContainer),
      (colors.secondaryContainer, colors.onSecondaryContainer),
    ];
    return LayoutBuilder(
      builder: (context, box) {
        final vertical =
            box.maxWidth < steps.length * 76 + (steps.length - 1) * 20;
        return Flex(
          direction: vertical ? Axis.vertical : Axis.horizontal,
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: vertical
              ? CrossAxisAlignment.stretch
              : CrossAxisAlignment.center,
          children: [
            for (final (i, step) in steps.indexed) ...[
              if (i > 0)
                RotatedBox(
                  quarterTurns: vertical ? 1 : 0,
                  child: Icon(direction, size: 20, color: colors.outline),
                ),
              Builder(
                builder: (_) {
                  final tone = tones[i % tones.length];
                  final content = Padding(
                    padding: const EdgeInsets.all(6),
                    child: Flex(
                      direction: vertical ? Axis.horizontal : Axis.vertical,
                      mainAxisSize: MainAxisSize.min,
                      spacing: 6,
                      children: [
                        CircleAvatar(
                          radius: 22,
                          backgroundColor: tone.$1,
                          foregroundColor: tone.$2,
                          child: Icon(step.icon, size: 23),
                        ),
                        Flexible(
                          fit: FlexFit.loose,
                          child: Text(
                            step.label,
                            style: theme.textTheme.labelLarge,
                            textAlign: TextAlign.center,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    ),
                  );
                  final target = linkTargets
                      ? VenirePreviewTarget(id: step.id, child: content)
                      : content;
                  return vertical ? target : Expanded(child: target);
                },
              ),
            ],
          ],
        );
      },
    );
  }
}

/// Exact adjustment and a visible bound, without requiring a drag.
class VenireSettingsStepControl extends StatelessWidget {
  const VenireSettingsStepControl({
    super.key,
    required this.value,
    required this.label,
    required this.min,
    required this.max,
    required this.onChanged,
    this.step = 1,
  });
  final int value;
  final String label;
  final int min;
  final int max;
  final int step;
  final ValueChanged<int>? onChanged;
  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        IconButton.filledTonal(
          tooltip: '−$step',
          onPressed: value <= min || onChanged == null
              ? null
              : () => onChanged!((value - step).clamp(min, max)),
          icon: const Icon(Icons.remove_rounded),
        ),
        Expanded(
          child: Semantics(
            liveRegion: true,
            child: Text(
              label,
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.titleMedium
                  ?.copyWith(fontWeight: FontWeight.w700),
            ),
          ),
        ),
        IconButton.filledTonal(
          tooltip: '+$step',
          onPressed: value >= max || onChanged == null
              ? null
              : () => onChanged!((value + step).clamp(min, max)),
          icon: const Icon(Icons.add_rounded),
        ),
      ],
    );
  }
}
