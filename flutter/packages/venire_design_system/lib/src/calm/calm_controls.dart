import 'package:flutter/material.dart';

import '../expressive_motion.dart';
import '../expressive_shapes.dart';
import '../venire_motion_tier.dart';
import '../venire_prism_controls.dart';
import '../venire_ui_strings.dart';
import 'theme/calm_colors.dart';
import 'theme/calm_metrics.dart';
import 'theme/calm_theme.dart';

/// Stock switch fitted to Calm's density and palette.
class CalmSwitch extends StatelessWidget {
  const CalmSwitch({super.key, required this.value, required this.onChanged});

  final bool value;
  final ValueChanged<bool>? onChanged;

  @override
  Widget build(BuildContext context) {
    final m = context.calmMetrics;
    return SizedBox(
      width: m.switchWidth,
      height: m.switchHeight,
      child: FittedBox(
        child: VenireSwitch(
          value: value,
          onChanged: onChanged,
        ),
      ),
    );
  }
}

/// 三态筛选状态：忽略 / 包含 / 排除（漫画标签筛选必备）。
enum CalmTriState { none, include, exclude }

class CalmTriCheckbox extends StatelessWidget {
  const CalmTriCheckbox({
    super.key,
    required this.label,
    required this.state,
    required this.onChanged,
  });

  final String label;
  final CalmTriState state;
  final ValueChanged<CalmTriState> onChanged;

  CalmTriState _next(CalmTriState cur) => switch (cur) {
    CalmTriState.none => CalmTriState.include,
    CalmTriState.include => CalmTriState.exclude,
    CalmTriState.exclude => CalmTriState.none,
  };

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    final s = VenireUiStringsScope.of(context);
    final duration = context.venireMotionDuration(VenireMotion.fastEffects);
    final boxSize = m.isPhone
        ? 19.0
        : (m.mode == CalmLayoutMode.tablet ? 18.0 : 17.0);
    final (boxBg, boxBorder, icon, iconColor, stateLabel) = switch (state) {
      CalmTriState.include => (
        c.accent,
        c.accent,
        Icons.check_rounded,
        c.accentFg,
        s.triStateInclude,
      ),
      CalmTriState.exclude => (
        c.dangerSoft,
        c.danger.withValues(alpha: 0.5),
        Icons.remove_rounded,
        c.danger,
        s.triStateExclude,
      ),
      CalmTriState.none => (
        c.surface,
        c.borderStrong,
        null,
        Colors.transparent,
        s.triStateIgnore,
      ),
    };

    return MouseRegion(
      cursor: SystemMouseCursors.click,
      child: GestureDetector(
        onTap: () => onChanged(_next(state)),
        child: Container(
          padding: EdgeInsets.symmetric(
            horizontal: m.isPhone ? 12 : 10,
            vertical: m.controlTileVPadding,
          ),
          decoration: ShapeDecoration(
            color: c.bg,
            shape: VenireShapes.allShape(10),
          ),
          child: Row(
            children: [
              AnimatedContainer(
                duration: duration,
                curve: VenireMotion.standardSpatialCurve,
                width: boxSize,
                height: boxSize,
                decoration: ShapeDecoration(
                  color: boxBg,
                  shape: VenireShapes.allShape(5).copyWith(
                    side: BorderSide(color: boxBorder, width: 1.2),
                  ),
                ),
                alignment: Alignment.center,
                child: icon != null
                    ? Icon(icon, size: boxSize * 0.72, color: iconColor)
                    : null,
              ),
              const SizedBox(width: 9),
              Expanded(
                child: Text(
                  label,
                  style: TextStyle(fontSize: m.bodyCompact, color: c.text),
                ),
              ),
              Text(
                stateLabel,
                style: TextStyle(
                  fontSize: m.micro,
                  color: state == CalmTriState.include
                      ? c.accent
                      : state == CalmTriState.exclude
                      ? c.danger
                      : c.text3,
                  fontWeight: state == CalmTriState.none
                      ? FontWeight.w400
                      : FontWeight.w500,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// 轻盈单选行。
class CalmRadioTile<T> extends StatelessWidget {
  const CalmRadioTile({
    super.key,
    required this.label,
    required this.value,
    required this.groupValue,
    required this.onChanged,
  });

  final String label;
  final T value;
  final T groupValue;
  final ValueChanged<T> onChanged;

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    final selected = value == groupValue;
    final duration = context.venireMotionDuration(VenireMotion.fastEffects);
    final outerSize = m.isPhone
        ? 18.0
        : (m.mode == CalmLayoutMode.tablet ? 17.0 : 16.0);
    return MouseRegion(
      cursor: SystemMouseCursors.click,
      child: GestureDetector(
        onTap: () => onChanged(value),
        child: AnimatedContainer(
          duration: duration,
          curve: VenireMotion.standardSpatialCurve,
          padding: EdgeInsets.symmetric(
            horizontal: m.isPhone ? 12 : 10,
            vertical: m.controlTileVPadding,
          ),
          decoration: ShapeDecoration(
            color: selected ? c.accentSoft : c.bg,
            shape: VenireShapes.allShape(10),
          ),
          child: Row(
            children: [
              Container(
                width: outerSize,
                height: outerSize,
                decoration: ShapeDecoration(
                  shape: VenireShapes.allShape(outerSize / 2).copyWith(
                    side: BorderSide(
                      color: selected ? c.accent : c.borderStrong,
                      width: selected ? 1.8 : 1.3,
                    ),
                  ),
                ),
                alignment: Alignment.center,
                child: AnimatedScale(
                  scale: selected ? 1.0 : 0.0,
                  duration: duration,
                  curve: VenireMotion.standardSpatialCurve,
                  child: Container(
                    width: outerSize * 0.5,
                    height: outerSize * 0.5,
                    decoration: ShapeDecoration(
                      color: c.accent,
                      shape: VenireShapes.allShape(outerSize * 0.25),
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 9),
              Expanded(
                child: Text(
                  label,
                  style: TextStyle(
                    fontSize: m.bodyCompact,
                    fontWeight: selected ? FontWeight.w500 : FontWeight.w400,
                    color: selected ? c.accent : c.text,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// 轻盈滑块控件（带标签与右侧等宽数值）。
class CalmSlider extends StatelessWidget {
  const CalmSlider({
    super.key,
    required this.value,
    required this.min,
    required this.max,
    required this.onChanged,
    this.divisions,
    this.label,
    this.valueText,
  });

  final double value;
  final double min;
  final double max;
  final int? divisions;
  final ValueChanged<double> onChanged;
  final String? label;
  final String? valueText;

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        if (label != null || valueText != null)
          Padding(
            padding: const EdgeInsets.only(bottom: 2),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                if (label != null)
                  Text(
                    label!,
                    style: TextStyle(fontSize: m.label, color: c.text2),
                  ),
                if (valueText != null)
                  Text(
                    valueText!,
                    style: TextStyle(
                      fontSize: m.label,
                      fontWeight: FontWeight.w600,
                      color: c.text,
                      fontFeatures: const [FontFeature.tabularFigures()],
                    ),
                  ),
              ],
            ),
          ),
        SliderTheme(
          data: SliderTheme.of(context).copyWith(
            trackHeight: 4,
            activeTrackColor: c.accent,
            inactiveTrackColor: c.surfaceHover,
            thumbColor: c.accent,
            overlayColor: c.accentSoft,
            thumbShape: const RoundSliderThumbShape(enabledThumbRadius: 7),
            overlayShape: const RoundSliderOverlayShape(overlayRadius: 15),
          ),
          child: Slider(
            value: value.clamp(min, max),
            min: min,
            max: max,
            divisions: divisions,
            onChanged: onChanged,
          ),
        ),
      ],
    );
  }
}

/// WinUI / Fluent 风格轻盈下拉选择器（选中项左侧 3px 垂直居中主色竖条，无对勾）。
class CalmDropdown<T> extends StatefulWidget {
  const CalmDropdown({
    super.key,
    required this.value,
    required this.items,
    required this.onChanged,
  });

  final T value;
  final List<({T value, String label, String? meta})> items;
  final ValueChanged<T> onChanged;

  @override
  State<CalmDropdown<T>> createState() => _CalmDropdownState<T>();
}

class _CalmDropdownState<T> extends State<CalmDropdown<T>> {
  final LayerLink _link = LayerLink();
  OverlayEntry? _entry;
  bool _open = false;

  void _toggle() {
    if (_open) {
      _close();
    } else {
      _show();
    }
  }

  void _close() {
    _entry?.remove();
    _entry = null;
    if (mounted) setState(() => _open = false);
  }

  void _show() {
    final overlay = Overlay.of(context);
    final box = context.findRenderObject() as RenderBox?;
    final width = box?.size.width ?? 220;
    final c = context.calm;
    final m = context.calmMetrics;

    _entry = OverlayEntry(
      builder: (ctx) => Stack(
        children: [
          Positioned.fill(
            child: GestureDetector(
              behavior: HitTestBehavior.translucent,
              onTap: _close,
            ),
          ),
          CompositedTransformFollower(
            link: _link,
            showWhenUnlinked: false,
            offset: Offset(0, (box?.size.height ?? m.inputHeight) + 6),
            child: Material(
              color: Colors.transparent,
              child: Container(
                width: width.clamp(180, 320),
                padding: const EdgeInsets.all(6),
                decoration: ShapeDecoration(
                  color: c.surface,
                  shape: VenireShapes.allShape(VenireShapes.large).copyWith(
                    side: BorderSide(color: c.border),
                  ),
                  shadows: c.shadowMd,
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    for (final item in widget.items)
                      _FluentOptionRow(
                        label: item.label,
                        meta: item.meta,
                        selected: item.value == widget.value,
                        calm: c,
                        metrics: m,
                        onTap: () {
                          widget.onChanged(item.value);
                          _close();
                        },
                      ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
    overlay.insert(_entry!);
    setState(() => _open = true);
  }

  @override
  void dispose() {
    _entry?.remove();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    final duration = context.venireMotionDuration(VenireMotion.fastEffects);
    final current = widget.items.firstWhere(
      (e) => e.value == widget.value,
      orElse: () => widget.items.first,
    );

    return CompositedTransformTarget(
      link: _link,
      child: MouseRegion(
        cursor: SystemMouseCursors.click,
        child: GestureDetector(
          onTap: _toggle,
          child: AnimatedContainer(
            duration: duration,
            curve: VenireMotion.standardSpatialCurve,
            constraints: BoxConstraints(minHeight: m.inputHeight),
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
            decoration: ShapeDecoration(
              color: _open ? c.surfaceHover : c.surface2,
              shape: VenireShapes.pillShape,
            ),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    current.label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: m.bodyLarge,
                      fontWeight: FontWeight.w500,
                      color: c.text,
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                AnimatedRotation(
                  turns: _open ? 0.5 : 0,
                  duration: duration,
                  curve: VenireMotion.standardSpatialCurve,
                  child: Icon(
                    Icons.keyboard_arrow_down_rounded,
                    size: m.isMobile ? 20 : 16,
                    color: c.text3,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _FluentOptionRow extends StatefulWidget {
  const _FluentOptionRow({
    required this.label,
    required this.selected,
    required this.calm,
    required this.metrics,
    required this.onTap,
    this.meta,
  });

  final String label;
  final String? meta;
  final bool selected;
  final CalmColors calm;
  final CalmMetrics metrics;
  final VoidCallback onTap;

  @override
  State<_FluentOptionRow> createState() => _FluentOptionRowState();
}

class _FluentOptionRowState extends State<_FluentOptionRow> {
  bool _hovered = false;

  @override
  Widget build(BuildContext context) {
    final c = widget.calm;
    final m = widget.metrics;
    return MouseRegion(
      cursor: SystemMouseCursors.click,
      onEnter: (_) => setState(() => _hovered = true),
      onExit: (_) => setState(() => _hovered = false),
      child: GestureDetector(
        onTap: widget.onTap,
        child: Container(
          constraints: BoxConstraints(minHeight: m.inputHeight),
          decoration: ShapeDecoration(
            color: widget.selected
                ? c.accentSoft
                : _hovered
                ? c.surface2
                : Colors.transparent,
            shape: VenireShapes.allShape(11),
          ),
          child: Stack(
            alignment: Alignment.centerLeft,
            children: [
              if (widget.selected)
                Positioned(
                  left: 5,
                  child: Container(
                    width: 3,
                    height: m.isPhone ? 18 : 16,
                    decoration: ShapeDecoration(
                      color: c.accent,
                      shape: VenireShapes.pillShape,
                    ),
                  ),
                ),
              Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 14,
                  vertical: 6,
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        widget.label,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: m.bodyCompact,
                          fontWeight: widget.selected
                              ? FontWeight.w600
                              : FontWeight.w400,
                          color: widget.selected ? c.accent : c.text,
                        ),
                      ),
                    ),
                    if (widget.meta != null)
                      Text(
                        widget.meta!,
                        style: TextStyle(fontSize: m.micro, color: c.text3),
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
