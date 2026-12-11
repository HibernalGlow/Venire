import 'package:flutter/services.dart';
import 'package:flutter/material.dart';

import '../expressive_motion.dart';
import '../expressive_shapes.dart';
import 'theme/calm_theme.dart';

import 'package:venire_design_system/icons.dart';
/// 常规二态复选框（柔和圆角方框 + 缩放对勾）。
class CalmCheckbox extends StatelessWidget {
  const CalmCheckbox({
    super.key,
    required this.value,
    required this.onChanged,
    this.size,
  });

  final bool value;
  final ValueChanged<bool>? onChanged;
  final double? size;

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    final effectiveSize = size ?? m.checkboxSize;
    final enabled = onChanged != null;
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    final duration = reduceMotion ? Duration.zero : VenireMotion.fastEffects;
    return MouseRegion(
      cursor: enabled ? SystemMouseCursors.click : SystemMouseCursors.basic,
      child: GestureDetector(
        onTap: enabled ? () => onChanged!(!value) : null,
        child: AnimatedOpacity(
          opacity: enabled ? 1.0 : 0.45,
          duration: duration,
          child: AnimatedContainer(
            duration: duration,
            curve: VenireMotion.standardSpatialCurve,
            width: effectiveSize,
            height: effectiveSize,
            decoration: ShapeDecoration(
              color: value ? c.accent : c.surface,
              shape: VenireShapes.allShape(5.5).copyWith(
                side: BorderSide(
                  color: value ? c.accent : c.borderStrong,
                  width: 1.4,
                ),
              ),
            ),
            alignment: Alignment.center,
            child: AnimatedScale(
              scale: value ? 1.0 : 0.0,
              duration: duration,
              curve: VenireMotion.snappyPressCurve,
              child: GlyphIcon(AppGlyphs.check, size: effectiveSize * 0.72, color: c.accentFg),
            ),
          ),
        ),
      ),
    );
  }
}

/// 高密度复选框列表行（选中时带柔和主色底）。
class CalmCheckboxTile extends StatelessWidget {
  const CalmCheckboxTile({
    super.key,
    required this.label,
    required this.value,
    required this.onChanged,
    this.subtitle,
  });

  final String label;
  final String? subtitle;
  final bool value;
  final ValueChanged<bool> onChanged;

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    return MouseRegion(
      cursor: SystemMouseCursors.click,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => onChanged(!value),
        child: AnimatedContainer(
          duration: reduceMotion ? Duration.zero : VenireMotion.fastEffects,
          curve: VenireMotion.standardSpatialCurve,
          margin: const EdgeInsets.symmetric(vertical: 2),
          padding: EdgeInsets.symmetric(
            horizontal: m.isPhone ? 13 : 11,
            vertical: m.rowVPadding(c),
          ),
          decoration: ShapeDecoration(
            color: value ? c.accentSoft : Colors.transparent,
            shape: VenireShapes.allShape(11),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              CalmCheckbox(value: value, onChanged: onChanged),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      label,
                      style: TextStyle(
                        fontSize: m.bodyLarge,
                        fontWeight: value ? FontWeight.w600 : FontWeight.w400,
                        color: value ? c.accent : c.text,
                        height: 1.25,
                      ),
                    ),
                    if (subtitle != null) ...[
                      const SizedBox(height: 2),
                      Text(
                        subtitle!,
                        style: TextStyle(
                          fontSize: m.listSubtitle,
                          color: c.text3,
                        ),
                      ),
                    ],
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

/// 紧凑胶囊数字步进器（用于列数、并发数、页码、间隔调节）。
class CalmStepper extends StatelessWidget {
  const CalmStepper({
    super.key,
    required this.value,
    required this.min,
    required this.max,
    required this.onChanged,
    this.step = 1,
    this.suffix = '',
  });

  final int value;
  final int min;
  final int max;
  final int step;
  final String suffix;
  final ValueChanged<int> onChanged;

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    final canDec = value - step >= min;
    final canInc = value + step <= max;

    return Container(
      constraints: BoxConstraints(minHeight: m.stepperHeight),
      padding: const EdgeInsets.all(3),
      decoration: ShapeDecoration(
        color: c.surface2,
        shape: VenireShapes.pillShape,
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          _StepperBtn(
            icon: Icons.remove_rounded,
            enabled: canDec,
            size: m.stepperBtnSize,
            onTap: () => onChanged((value - step).clamp(min, max)),
          ),
          ConstrainedBox(
            constraints: BoxConstraints(minWidth: m.isPhone ? 48 : 44),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 6),
              child: Text(
                '$value$suffix',
                textAlign: TextAlign.center,
                textHeightBehavior: kCalmTextHeightBehavior,
                strutStyle: calmStrut(m.bodyCompact),
                style: TextStyle(
                  fontSize: m.bodyCompact,
                  fontWeight: FontWeight.w600,
                  color: c.text,
                  height: 1.2,
                  leadingDistribution: TextLeadingDistribution.even,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
            ),
          ),
          _StepperBtn(
            icon: Icons.add_rounded,
            enabled: canInc,
            size: m.stepperBtnSize,
            onTap: () => onChanged((value + step).clamp(min, max)),
          ),
        ],
      ),
    );
  }
}

class _StepperBtn extends StatelessWidget {
  const _StepperBtn({
    required this.icon,
    required this.enabled,
    required this.size,
    required this.onTap,
  });

  final IconData icon;
  final bool enabled;
  final double size;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    return MouseRegion(
      cursor: enabled ? SystemMouseCursors.click : SystemMouseCursors.basic,
      child: GestureDetector(
        onTap: enabled ? onTap : null,
        child: AnimatedOpacity(
          opacity: enabled ? 1.0 : 0.35,
          duration: reduceMotion ? Duration.zero : VenireMotion.fastEffects,
          child: Container(
            width: size,
            height: size,
            decoration: ShapeDecoration(
              color: c.surface,
              shape: VenireShapes.allShape(size / 2),
              shadows: c.shadowSm,
            ),
            alignment: Alignment.center,
            child: VenireAutoGlyphIcon.fromIconData(icon, size: size * 0.58, color: c.text),
          ),
        ),
      ),
    );
  }
}

/// 分段式数字 PIN 码输入框（4 位或 6 位，隐私锁与验证弹窗通用）。
class CalmPinField extends StatefulWidget {
  const CalmPinField({
    super.key,
    this.length = 4,
    this.obscure = false,
    this.initialValue = '',
    this.onChanged,
    this.onCompleted,
  });

  final int length;
  final bool obscure;
  final String initialValue;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onCompleted;

  @override
  State<CalmPinField> createState() => _CalmPinFieldState();
}

class _CalmPinFieldState extends State<CalmPinField> {
  late final TextEditingController _ctrl = TextEditingController(
    text: widget.initialValue,
  );
  final FocusNode _focus = FocusNode();

  @override
  void initState() {
    super.initState();
    _focus.addListener(() {
      if (mounted) setState(() {});
    });
  }

  @override
  void dispose() {
    _ctrl.dispose();
    _focus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    final text = _ctrl.text;
    final activeIdx = text.length.clamp(0, widget.length - 1);
    final reduceMotion = MediaQuery.disableAnimationsOf(context);

    return GestureDetector(
      onTap: () => _focus.requestFocus(),
      child: Stack(
        alignment: Alignment.center,
        children: [
          // 隐藏真实输入承接键盘与粘贴
          Opacity(
            opacity: 0,
            child: SizedBox(
              width: 1,
              height: 1,
              child: TextField(
                controller: _ctrl,
                focusNode: _focus,
                keyboardType: TextInputType.number,
                inputFormatters: [
                  FilteringTextInputFormatter.digitsOnly,
                  LengthLimitingTextInputFormatter(widget.length),
                ],
                onChanged: (v) {
                  setState(() {});
                  widget.onChanged?.call(v);
                  if (v.length == widget.length) {
                    widget.onCompleted?.call(v);
                  }
                },
              ),
            ),
          ),
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              for (var i = 0; i < widget.length; i++) ...[
                if (i > 0) const SizedBox(width: 8),
                AnimatedContainer(
                  duration: reduceMotion
                      ? Duration.zero
                      : VenireMotion.fastEffects,
                  curve: VenireMotion.standardSpatialCurve,
                  width: m.pinBoxWidth,
                  height: m.pinBoxHeight,
                  decoration: ShapeDecoration(
                    color: c.surface2,
                    shape: VenireShapes.allShape(VenireShapes.medium).copyWith(
                      side: BorderSide(
                        color: _focus.hasFocus && i == activeIdx
                            ? c.accent
                            : i < text.length
                            ? c.accentBorder
                            : Colors.transparent,
                        width: 1.6,
                      ),
                    ),
                  ),
                  alignment: Alignment.center,
                  child: i < text.length
                      ? widget.obscure
                            ? Container(
                                width: m.isPhone ? 9 : 8,
                                height: m.isPhone ? 9 : 8,
                                decoration: ShapeDecoration(
                                  color: c.text,
                                  shape: VenireShapes.allShape(4),
                                ),
                              )
                            : Text(
                                text[i],
                                textHeightBehavior: kCalmTextHeightBehavior,
                                strutStyle: calmStrut(m.pinDigit),
                                style: TextStyle(
                                  fontSize: m.pinDigit,
                                  fontWeight: FontWeight.w600,
                                  color: c.text,
                                  height: 1.2,
                                  leadingDistribution:
                                      TextLeadingDistribution.even,
                                  fontFeatures: const [
                                    FontFeature.tabularFigures(),
                                  ],
                                ),
                              )
                      : null,
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }
}
