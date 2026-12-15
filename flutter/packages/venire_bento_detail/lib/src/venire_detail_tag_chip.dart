import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';

/// 统一详情标签语义角色（对齐 Ptilo `TagHighlightKind` 与 Rossi 收藏画师/收藏标签语义）。
enum VenireDetailTagTone {
  /// 普通标签（`surfaceContainerHigh`）
  normal,

  /// 收藏/强调标签（`tertiaryContainer`）
  favorite,

  /// 画师/次级强调（`secondaryContainer`）
  accent,

  /// 屏蔽/风险标签（`errorContainer` + 描边）
  blocked,
}

/// 跨模块统一的 Material 3 Expressive 超椭圆标签胶囊：
/// - 使用 `RoundedSuperellipseBorder` + 临界阻尼零过冲弹簧圆角形变（按压与选中态平滑收紧）；
/// - 8% content color 悬停状态层；
/// - 供 Ptilo 详情标签卡与 Rossi 展墙原地展开标签共用，不再用平庸的 `ActionChip` 替代。
class VenireDetailTagChip extends StatefulWidget {
  const VenireDetailTagChip({
    super.key,
    required this.label,
    this.tone = VenireDetailTagTone.normal,
    this.prefixText,
    this.leadingIcon,
    this.trailing,
    this.selectable = false,
    this.selected = false,
    this.onTap,
    this.onLongPress,
    this.tooltip,
  });

  final String label;
  final VenireDetailTagTone tone;
  final String? prefixText;
  final IconData? leadingIcon;
  final Widget? trailing;
  final bool selectable;
  final bool selected;
  final VoidCallback? onTap;
  final VoidCallback? onLongPress;
  final String? tooltip;

  @override
  State<VenireDetailTagChip> createState() => _VenireDetailTagChipState();
}

class _VenireDetailTagChipState extends State<VenireDetailTagChip> {
  bool _hovered = false;
  bool _pressed = false;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    final duration = reduceMotion ? Duration.zero : VenireMotion.fastEffects;
    final checked = widget.selectable && widget.selected;

    final baseRadius = switch (widget.tone) {
      VenireDetailTagTone.favorite => checked ? 12.0 : 18.0,
      VenireDetailTagTone.accent => checked ? 10.0 : 16.0,
      VenireDetailTagTone.normal => checked ? 6.0 : 10.0,
      VenireDetailTagTone.blocked => checked ? 3.0 : 6.0,
    };
    final targetRadius = _pressed
        ? (baseRadius - 2.0).clamp(2.0, 18.0)
        : baseRadius;

    final (Color baseBg, Color fg, Color accent) = switch (widget.tone) {
      VenireDetailTagTone.favorite => (
        scheme.tertiaryContainer,
        scheme.onTertiaryContainer,
        scheme.tertiary,
      ),
      VenireDetailTagTone.accent => (
        scheme.secondaryContainer,
        scheme.onSecondaryContainer,
        scheme.secondary,
      ),
      VenireDetailTagTone.blocked => (
        scheme.errorContainer,
        scheme.onErrorContainer,
        scheme.error,
      ),
      VenireDetailTagTone.normal =>
        checked
            ? (
                scheme.primaryContainer,
                scheme.onPrimaryContainer,
                scheme.primary,
              )
            : (
                scheme.surfaceContainerHigh,
                scheme.onSurfaceVariant,
                scheme.primary,
              ),
    };

    final bgColor = _hovered
        ? Color.alphaBlend(fg.withValues(alpha: 0.08), baseBg)
        : baseBg;

    final BorderSide borderSide;
    if (checked) {
      borderSide = BorderSide(color: fg, width: 2.0);
    } else if (widget.tone == VenireDetailTagTone.blocked) {
      borderSide = BorderSide(color: accent, width: 1.0);
    } else if (widget.selectable) {
      borderSide = BorderSide(color: scheme.outlineVariant, width: 1.0);
    } else {
      borderSide = BorderSide.none;
    }

    final labelStyle = Theme.of(context).textTheme.labelMedium?.copyWith(
      color: fg,
      fontWeight: widget.tone != VenireDetailTagTone.normal || checked
          ? FontWeight.w700
          : FontWeight.w600,
    );

    Widget chip = MouseRegion(
      cursor: (widget.onTap != null || widget.onLongPress != null)
          ? SystemMouseCursors.click
          : MouseCursor.defer,
      onEnter: (_) {
        if (!_hovered) setState(() => _hovered = true);
      },
      onExit: (_) {
        if (_hovered) setState(() => _hovered = false);
      },
      child: GestureDetector(
        onTapDown: (_) {
          if (!_pressed) setState(() => _pressed = true);
        },
        onTapUp: (_) {
          if (_pressed) setState(() => _pressed = false);
        },
        onTapCancel: () {
          if (_pressed) setState(() => _pressed = false);
        },
        onTap: widget.onTap,
        onLongPress: widget.onLongPress,
        child: AnimatedContainer(
          duration: duration,
          curve: VenireMotion.fastSpatialCurve,
          constraints: BoxConstraints(
            minHeight: widget.selectable ? 40.0 : 32.0,
          ),
          decoration: ShapeDecoration(
            color: bgColor,
            shape: RoundedSuperellipseBorder(
              borderRadius: BorderRadius.circular(targetRadius),
              side: borderSide,
            ),
          ),
          padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              if (widget.leadingIcon != null) ...[
                VenireAutoGlyphIcon.fromIconData(
                  widget.leadingIcon,
                  size: 14,
                  color: fg,
                ),
                const SizedBox(width: 4),
              ] else if (widget.prefixText != null &&
                  widget.prefixText!.isNotEmpty) ...[
                ExcludeSemantics(
                  child: Text(widget.prefixText!, style: labelStyle),
                ),
                const SizedBox(width: 2),
              ],
              Flexible(
                child: Text(
                  widget.label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: labelStyle,
                ),
              ),
              if (widget.trailing != null) ...[
                const SizedBox(width: 4),
                widget.trailing!,
              ],
              if (checked) ...[
                const SizedBox(width: 4),
                VenireAutoGlyphIcon.fromIconData(
                  Icons.check_rounded,
                  size: 13,
                  color: fg,
                ),
              ],
            ],
          ),
        ),
      ),
    );

    if (widget.tooltip != null && widget.tooltip!.isNotEmpty) {
      chip = Tooltip(
        message: widget.tooltip!,
        triggerMode: TooltipTriggerMode.manual,
        child: chip,
      );
    }

    return Semantics(
      button: widget.onTap != null,
      selected: checked,
      label: widget.label,
      child: chip,
    );
  }
}
