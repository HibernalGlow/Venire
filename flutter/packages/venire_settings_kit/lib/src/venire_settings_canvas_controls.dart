part of 'venire_settings_node_canvas.dart';

class _CanvasPortDot extends StatelessWidget {
  const _CanvasPortDot({required this.color, required this.active});

  final Color color;
  final bool active;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      width: active ? 11 : 9,
      height: active ? 11 : 9,
      decoration: BoxDecoration(
        color: color,
        shape: BoxShape.circle,
        border: Border.all(color: scheme.surface, width: 1.6),
      ),
    );
  }
}

class _CanvasDragPill extends StatelessWidget {
  const _CanvasDragPill({
    required this.label,
    required this.icon,
    required this.onDrag,
  });

  final String label;
  final IconData icon;
  final ValueChanged<Offset> onDrag;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return MouseRegion(
      cursor: SystemMouseCursors.grab,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onPanUpdate: (d) => onDrag(d.delta),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
          decoration: ShapeDecoration(
            color: scheme.surfaceContainerHigh.withValues(alpha: 0.9),
            shape: VenireShapes.pillShape,
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 12, color: scheme.onSurfaceVariant),
              const SizedBox(width: 4),
              Text(
                label,
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                  fontSize: 10.5,
                  color: scheme.onSurfaceVariant,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _CanvasHudControls extends StatelessWidget {
  const _CanvasHudControls({
    required this.layerBreakdown,
    required this.layerLabel,
    required this.resetTooltip,
    required this.onToggleLayerBreakdown,
    required this.onZoomOut,
    required this.onZoomIn,
    required this.onReset,
  });

  final bool layerBreakdown;
  final String layerLabel;
  final String resetTooltip;
  final VoidCallback onToggleLayerBreakdown;
  final VoidCallback onZoomOut;
  final VoidCallback onZoomIn;
  final VoidCallback onReset;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Material(
      color: scheme.surfaceContainerHigh.withValues(alpha: 0.94),
      shape: RoundedSuperellipseBorder(
        borderRadius: BorderRadius.circular(999),
        side: BorderSide(color: scheme.outlineVariant.withValues(alpha: 0.5)),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            InkWell(
              key: const ValueKey('venire-preview-layer-toggle'),
              borderRadius: BorderRadius.circular(999),
              onTap: onToggleLayerBreakdown,
              child: AnimatedContainer(
                duration: context.venireMotionRole(VenireMotionRole.surfaceBento).duration,
                curve: context.venireMotionRole(VenireMotionRole.surfaceBento).curve,
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 5,
                ),
                decoration: BoxDecoration(
                  color: layerBreakdown
                      ? scheme.primaryContainer
                      : Colors.transparent,
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      Icons.layers_rounded,
                      size: 14,
                      color: layerBreakdown
                          ? scheme.onPrimaryContainer
                          : scheme.onSurfaceVariant,
                    ),
                    const SizedBox(width: 5),
                    Text(
                      layerLabel,
                      style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                        color: layerBreakdown
                            ? scheme.onPrimaryContainer
                            : scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(width: 2),
            IconButton(
              visualDensity: VisualDensity.compact,
              constraints: const BoxConstraints.tightFor(width: 28, height: 28),
              padding: EdgeInsets.zero,
              icon: const VenireAutoGlyphIcon.fromIconData(
                Icons.remove_rounded,
                size: 16,
              ),
              onPressed: onZoomOut,
            ),
            IconButton(
              visualDensity: VisualDensity.compact,
              constraints: const BoxConstraints.tightFor(width: 28, height: 28),
              padding: EdgeInsets.zero,
              icon: const VenireAutoGlyphIcon.fromIconData(
                Icons.add_rounded,
                size: 16,
              ),
              onPressed: onZoomIn,
            ),
            IconButton(
              key: const ValueKey('venire-preview-canvas-reset'),
              visualDensity: VisualDensity.compact,
              constraints: const BoxConstraints.tightFor(width: 28, height: 28),
              padding: EdgeInsets.zero,
              tooltip: resetTooltip,
              icon: const VenireAutoGlyphIcon.fromIconData(
                Icons.center_focus_strong_rounded,
                size: 15,
              ),
              onPressed: onReset,
            ),
          ],
        ),
      ),
    );
  }
}

class _CanvasDotGridPainter extends CustomPainter {
  const _CanvasDotGridPainter({required this.dotColor});

  final Color dotColor;

  @override
  void paint(Canvas canvas, Size size) {
    const step = 22.0;
    final paint = Paint()
      ..color = dotColor
      ..style = PaintingStyle.fill;
    for (double y = 14; y < size.height; y += step) {
      for (double x = 14; x < size.width; x += step) {
        canvas.drawCircle(Offset(x, y), 1.15, paint);
      }
    }
  }

  @override
  bool shouldRepaint(_CanvasDotGridPainter old) => old.dotColor != dotColor;
}
