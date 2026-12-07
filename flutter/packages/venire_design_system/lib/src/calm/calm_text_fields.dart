import 'package:flutter/material.dart';

import '../expressive_motion.dart';
import '../expressive_shapes.dart';
import 'theme/calm_metrics.dart';
import 'theme/calm_theme.dart';

/// 胶囊风格输入框 / 搜索框（带清空按钮、快捷键徽章、错误提示）。
class CalmTextField extends StatefulWidget {
  const CalmTextField({
    super.key,
    this.controller,
    this.hintText,
    this.prefixIcon,
    this.shortcutHint,
    this.errorText,
    this.obscureText = false,
    this.clearable = true,
    this.onChanged,
    this.onSubmitted,
    this.keyboardType,
  });

  final TextEditingController? controller;
  final String? hintText;
  final IconData? prefixIcon;
  final String? shortcutHint;
  final String? errorText;
  final bool obscureText;
  final bool clearable;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;
  final TextInputType? keyboardType;

  @override
  State<CalmTextField> createState() => _CalmTextFieldState();
}

class _CalmTextFieldState extends State<CalmTextField> {
  late final TextEditingController _ctrl =
      widget.controller ?? TextEditingController();
  final FocusNode _focus = FocusNode();
  bool _focused = false;
  late bool _obscured = widget.obscureText;

  @override
  void initState() {
    super.initState();
    _focus.addListener(() {
      if (mounted) setState(() => _focused = _focus.hasFocus);
    });
    _ctrl.addListener(_onTextChanged);
  }

  void _onTextChanged() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _ctrl.removeListener(_onTextChanged);
    if (widget.controller == null) _ctrl.dispose();
    _focus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    final hasError = widget.errorText != null && widget.errorText!.isNotEmpty;
    final hasText = _ctrl.text.isNotEmpty;
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    final iconSize = m.isPhone
        ? 20.0
        : (m.mode == CalmLayoutMode.tablet ? 18.0 : 15.0);
    final shortcutFontSize = m.isMobile ? 11.0 : 9.5;

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        AnimatedContainer(
          duration: reduceMotion ? Duration.zero : VenireMotion.fastEffects,
          curve: VenireMotion.standardSpatialCurve,
          constraints: BoxConstraints(minHeight: m.inputHeight),
          padding: EdgeInsets.symmetric(
            horizontal: m.isPhone ? 14 : 12,
            vertical: 6,
          ),
          decoration: ShapeDecoration(
            color: hasError ? c.dangerSoft : c.surface2,
            shape: VenireShapes.pillShape.copyWith(
              side: BorderSide(
                color: hasError
                    ? c.danger.withValues(alpha: 0.5)
                    : _focused
                    ? c.accentBorder
                    : Colors.transparent,
                width: 1.5,
              ),
            ),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              if (widget.prefixIcon != null) ...[
                Icon(widget.prefixIcon, size: iconSize, color: c.text3),
                const SizedBox(width: 8),
              ],
              Expanded(
                child: TextField(
                  controller: _ctrl,
                  focusNode: _focus,
                  obscureText: _obscured,
                  keyboardType: widget.keyboardType,
                  onChanged: widget.onChanged,
                  onSubmitted: widget.onSubmitted,
                  style: TextStyle(
                    fontSize: m.bodyLarge,
                    color: c.text,
                    height: 1.2,
                  ),
                  decoration: InputDecoration(
                    isDense: true,
                    border: InputBorder.none,
                    contentPadding: EdgeInsets.zero,
                    hintText: widget.hintText,
                    hintStyle: TextStyle(fontSize: m.bodyLarge, color: c.text3),
                  ),
                ),
              ),
              if (widget.obscureText)
                GestureDetector(
                  onTap: () => setState(() => _obscured = !_obscured),
                  child: Padding(
                    padding: const EdgeInsets.only(left: 6),
                    child: Icon(
                      _obscured
                          ? Icons.visibility_off_rounded
                          : Icons.visibility_rounded,
                      size: iconSize,
                      color: c.text3,
                    ),
                  ),
                )
              else if (widget.clearable && hasText)
                GestureDetector(
                  onTap: () {
                    _ctrl.clear();
                    widget.onChanged?.call('');
                  },
                  child: Padding(
                    padding: const EdgeInsets.only(left: 6),
                    child: Icon(
                      Icons.close_rounded,
                      size: iconSize,
                      color: c.text3,
                    ),
                  ),
                )
              else if (widget.shortcutHint != null)
                Container(
                  constraints: BoxConstraints(minHeight: m.isPhone ? 21 : 18),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 7,
                    vertical: 2,
                  ),
                  decoration: ShapeDecoration(
                    color: c.surface,
                    shape: VenireShapes.pillShape,
                  ),
                  alignment: Alignment.center,
                  child: Text(
                    widget.shortcutHint!,
                    textHeightBehavior: kCalmTextHeightBehavior,
                    strutStyle: calmStrut(shortcutFontSize),
                    style: TextStyle(
                      fontSize: shortcutFontSize,
                      color: c.text3,
                      height: 1.2,
                      leadingDistribution: TextLeadingDistribution.even,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ),
            ],
          ),
        ),
        if (hasError)
          Padding(
            padding: const EdgeInsets.only(left: 12, top: 4),
            child: Text(
              widget.errorText!,
              style: TextStyle(fontSize: m.micro, color: c.danger),
            ),
          ),
      ],
    );
  }
}

/// 轻盈多行文本域（用于评论回复、漫画简介编辑、屏蔽词与多行配置）。
class CalmTextArea extends StatefulWidget {
  const CalmTextArea({
    super.key,
    this.controller,
    this.hintText,
    this.minLines = 3,
    this.maxLines = 6,
    this.maxLength,
    this.errorText,
    this.onChanged,
  });

  final TextEditingController? controller;
  final String? hintText;
  final int minLines;
  final int maxLines;
  final int? maxLength;
  final String? errorText;
  final ValueChanged<String>? onChanged;

  @override
  State<CalmTextArea> createState() => _CalmTextAreaState();
}

class _CalmTextAreaState extends State<CalmTextArea> {
  late final TextEditingController _ctrl =
      widget.controller ?? TextEditingController();
  final FocusNode _focus = FocusNode();
  bool _focused = false;

  @override
  void initState() {
    super.initState();
    _focus.addListener(() {
      if (mounted) setState(() => _focused = _focus.hasFocus);
    });
    _ctrl.addListener(_onChanged);
  }

  void _onChanged() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _ctrl.removeListener(_onChanged);
    if (widget.controller == null) _ctrl.dispose();
    _focus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.calm;
    final m = context.calmMetrics;
    final hasError = widget.errorText != null && widget.errorText!.isNotEmpty;
    final len = _ctrl.text.characters.length;
    final overLimit = widget.maxLength != null && len > widget.maxLength!;
    final reduceMotion = MediaQuery.disableAnimationsOf(context);

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        AnimatedContainer(
          duration: reduceMotion ? Duration.zero : VenireMotion.fastEffects,
          curve: VenireMotion.standardSpatialCurve,
          padding: const EdgeInsets.fromLTRB(13, 10, 13, 10),
          decoration: ShapeDecoration(
            color: hasError || overLimit ? c.dangerSoft : c.surface2,
            shape: VenireShapes.allShape(VenireShapes.large).copyWith(
              side: BorderSide(
                color: hasError || overLimit
                    ? c.danger.withValues(alpha: 0.5)
                    : _focused
                    ? c.accentBorder
                    : Colors.transparent,
                width: 1.5,
              ),
            ),
          ),
          child: TextField(
            controller: _ctrl,
            focusNode: _focus,
            minLines: widget.minLines,
            maxLines: widget.maxLines,
            onChanged: widget.onChanged,
            style: TextStyle(fontSize: m.bodyLarge, color: c.text, height: 1.5),
            decoration: InputDecoration(
              isDense: true,
              border: InputBorder.none,
              contentPadding: EdgeInsets.zero,
              hintText: widget.hintText,
              hintStyle: TextStyle(fontSize: m.bodyLarge, color: c.text3),
            ),
          ),
        ),
        if (hasError || widget.maxLength != null)
          Padding(
            padding: const EdgeInsets.only(left: 10, right: 6, top: 4),
            child: Row(
              children: [
                Expanded(
                  child: hasError
                      ? Text(
                          widget.errorText!,
                          style: TextStyle(fontSize: m.micro, color: c.danger),
                        )
                      : const SizedBox.shrink(),
                ),
                if (widget.maxLength != null)
                  Text(
                    '$len / ${widget.maxLength}',
                    style: TextStyle(
                      fontSize: m.micro,
                      color: overLimit ? c.danger : c.text3,
                      fontFeatures: const [FontFeature.tabularFigures()],
                    ),
                  ),
              ],
            ),
          ),
      ],
    );
  }
}
