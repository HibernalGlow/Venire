import 'package:flutter/material.dart';

import '../energy/venire_energy_theme.dart';
import '../expressive_shapes.dart';
import 'venire_connected_button_group.dart';
import 'venire_surface.dart';

import 'package:venire_design_system/icons.dart';
/// 一个页面头部操作按钮的配置。
class VenirePageHeaderAction {
  const VenirePageHeaderAction({
    this.key,
    required this.tooltip,
    required this.icon,
    required this.onPressed,
    this.selected = false,
  });

  final Key? key;
  final String tooltip;
  final IconData icon;
  final VoidCallback? onPressed;
  final bool selected;
}

/// 可放入 Sliver 的 Expressive 页面头部，替代 [AppBar]。
///
/// 统一复用 `flutter/material.dart` 主题与 [ConnectedButtonGroup]，
/// 与 Ptilo / Rossi 顶栏视觉一致，返回按钮提示由 [backTooltip] 提供。
class VenirePageHeader extends StatelessWidget {
  const VenirePageHeader({
    super.key,
    required this.title,
    this.subtitle,
    this.actions = const [],
    this.showBack,
    this.onBack,
    this.backTooltip = '返回',
    this.padding = const EdgeInsets.fromLTRB(12, 8, 12, 4),
  });

  final String title;
  final String? subtitle;
  final List<VenirePageHeaderAction> actions;

  /// 为 null 时根据 `Navigator.canPop` 自动决定。
  final bool? showBack;
  final VoidCallback? onBack;
  final String backTooltip;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final navigator = Navigator.maybeOf(context);
    final canPop = showBack ?? (navigator?.canPop() ?? false);
    return SafeArea(
      bottom: false,
      child: Padding(
        padding: padding,
        child: Row(
          spacing: 8,
          children: [
            if (canPop)
              IconButton.filledTonal(
                tooltip: backTooltip,
                constraints: const BoxConstraints.tightFor(
                  width: 38,
                  height: 38,
                ),
                padding: EdgeInsets.zero,
                style: IconButton.styleFrom(
                  backgroundColor: scheme.surfaceContainerHigh,
                  foregroundColor: scheme.onSurface,
                ),
                onPressed: onBack ?? () => navigator?.maybePop(),
                icon: const GlyphIcon(AppGlyphs.arrowBack, size: 20),
              ),
            Expanded(
              child: Padding(
                padding: EdgeInsets.only(left: canPop ? 2 : 4),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.textTheme.headlineSmall?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    if (subtitle != null && subtitle!.trim().isNotEmpty)
                      Text(
                        subtitle!,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: theme.textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                  ],
                ),
              ),
            ),
            if (actions.isNotEmpty)
              ConnectedButtonGroup(
                size: ConnectedButtonSize.s,
                height: 38,
                items: [
                  for (final a in actions)
                    ConnectedButtonItem(
                      key: a.key,
                      icon: VenireAutoGlyphIcon.fromIconData(a.icon, size: 18),
                      tooltip: a.tooltip,
                      selected: a.selected,
                      onPressed: a.onPressed,
                    ),
                ],
              ),
          ],
        ),
      ),
    );
  }
}

/// 胶囊形搜索框（对齐 PtiloSearchBar / PtiloInlineSearchPill 视觉），替代 [SearchBar]。
class VenireSearchField extends StatefulWidget {
  const VenireSearchField({
    super.key,
    required this.controller,
    required this.onSubmit,
    this.onClear,
    this.hintText = '搜索…',
    this.submitLabel = '搜索',
    this.leadingIcon = Icons.search_rounded,
    this.height = 44,
    this.compact = false,
    this.showSubmitButton = true,
  });

  final TextEditingController controller;
  final VoidCallback onSubmit;
  final VoidCallback? onClear;
  final String hintText;
  final String submitLabel;
  final IconData leadingIcon;
  final double height;

  /// 紧凑内联形态（用于嵌入顶部工作区行内），隐藏大提交按钮并缩小高度与内边距。
  final bool compact;
  final bool showSubmitButton;

  @override
  State<VenireSearchField> createState() => _VenireSearchFieldState();
}

class _VenireSearchFieldState extends State<VenireSearchField> {
  bool _hasText = false;

  @override
  void initState() {
    super.initState();
    _hasText = widget.controller.text.isNotEmpty;
    widget.controller.addListener(_onTextChanged);
  }

  @override
  void didUpdateWidget(covariant VenireSearchField oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.controller != widget.controller) {
      oldWidget.controller.removeListener(_onTextChanged);
      _hasText = widget.controller.text.isNotEmpty;
      widget.controller.addListener(_onTextChanged);
    }
  }

  @override
  void dispose() {
    widget.controller.removeListener(_onTextChanged);
    super.dispose();
  }

  void _onTextChanged() {
    final next = widget.controller.text.isNotEmpty;
    if (next != _hasText && mounted) setState(() => _hasText = next);
  }

  void _clear() {
    widget.controller.clear();
    if (widget.onClear != null) {
      widget.onClear!();
    } else {
      widget.onSubmit();
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final energy = theme.extension<VenireEnergyTheme>();
    final effectiveHeight = widget.compact ? 38.0 : widget.height;
    final showSubmit = !widget.compact && widget.showSubmitButton;

    return Material(
      color: energy != null
          ? scheme.surfaceContainer
          : scheme.surfaceContainerHigh,
      elevation: 0,
      shape: StadiumBorder(
        side: BorderSide(
          color: scheme.outlineVariant.withValues(
            alpha: energy != null ? 0.85 : 0.35,
          ),
        ),
      ),
      clipBehavior: Clip.antiAlias,
      child: SizedBox(
        height: effectiveHeight,
        child: Padding(
          padding: EdgeInsets.only(
            left: widget.compact ? 12 : 14,
            right: showSubmit ? 5 : 6,
          ),
          child: Row(
            spacing: 6,
            children: [
              VenireAutoGlyphIcon.fromIconData(widget.leadingIcon, size: widget.compact ? 17 : 19, color: scheme.onSurfaceVariant),
              Expanded(
                child: Theme(
                  data: theme.copyWith(
                    inputDecorationTheme: const InputDecorationTheme(
                      filled: false,
                      border: InputBorder.none,
                      enabledBorder: InputBorder.none,
                      focusedBorder: InputBorder.none,
                      disabledBorder: InputBorder.none,
                      isDense: true,
                      contentPadding: EdgeInsets.zero,
                    ),
                  ),
                  child: TextField(
                    controller: widget.controller,
                    textInputAction: TextInputAction.search,
                    onSubmitted: (_) => widget.onSubmit(),
                    style: (widget.compact
                            ? theme.textTheme.bodySmall
                            : theme.textTheme.bodyMedium)
                        ?.copyWith(color: scheme.onSurface),
                    decoration: InputDecoration(
                      hintText: widget.hintText,
                      hintStyle: (widget.compact
                              ? theme.textTheme.bodySmall
                              : theme.textTheme.bodyMedium)
                          ?.copyWith(color: scheme.onSurfaceVariant),
                      border: InputBorder.none,
                      isCollapsed: true,
                    ),
                  ),
                ),
              ),
              if (_hasText)
                IconButton(
                  tooltip: '清除',
                  visualDensity: VisualDensity.compact,
                  padding: EdgeInsets.zero,
                  constraints: const BoxConstraints.tightFor(
                    width: 28,
                    height: 28,
                  ),
                  iconSize: 16,
                  color: scheme.onSurfaceVariant,
                  onPressed: _clear,
                  icon: const GlyphIcon(AppGlyphs.close),
                ),
              if (showSubmit)
                FilledButton(
                  onPressed: widget.onSubmit,
                  style: FilledButton.styleFrom(
                    shape: const StadiumBorder(),
                    padding: const EdgeInsets.symmetric(horizontal: 14),
                    minimumSize: Size.zero,
                    fixedSize: Size.fromHeight(effectiveHeight - 10),
                    textStyle: theme.textTheme.labelMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  child: Text(widget.submitLabel),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

/// 列表条目外壳：superellipse 按压形变 + 弹簧反馈。
class VenireListTileSurface extends StatelessWidget {
  const VenireListTileSurface({
    super.key,
    required this.child,
    this.onTap,
    this.onLongPress,
    this.padding = const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
    this.color,
  });

  final Widget child;
  final VoidCallback? onTap;
  final VoidCallback? onLongPress;
  final EdgeInsetsGeometry padding;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final isEnergy = Theme.of(context).extension<VenireEnergyTheme>() != null;
    return VenireInteractiveSurface(
      onTap: onTap,
      onLongPress: onLongPress,
      radius: VenireShapes.large,
      pressedRadius: VenireShapes.medium,
      color:
          color ??
          (isEnergy ? scheme.surfaceContainer : scheme.surfaceContainerLow),
      side: BorderSide(
        color: isEnergy
            ? scheme.outlineVariant.withValues(alpha: 0.7)
            : scheme.outlineVariant.withValues(alpha: 0.28),
      ),
      padding: padding,
      child: child,
    );
  }
}

/// 统一的 M3E / EnergyUI 填充圆角输入框装饰，替代旧式硬朗线框 `OutlineInputBorder`。
InputDecoration venireInputDecoration(
  BuildContext context, {
  String? hintText,
  String? labelText,
  String? helperText,
  String? errorText,
  String? counterText,
  Widget? prefixIcon,
  Widget? suffixIcon,
  bool isDense = true,
  double radius = 14,
  bool pill = false,
  EdgeInsetsGeometry? contentPadding,
  Color? fillColor,
}) {
  final scheme = Theme.of(context).colorScheme;
  final isEnergy = Theme.of(context).extension<VenireEnergyTheme>() != null;
  final borderRadius = BorderRadius.circular(pill ? 999 : radius);
  final effectiveFill =
      fillColor ??
      (isEnergy
          ? scheme.surfaceContainerHigh
          : scheme.surfaceContainerHighest.withValues(alpha: 0.72));
  final idleSide = BorderSide(
    color: scheme.outlineVariant.withValues(alpha: isEnergy ? 0.42 : 0.24),
  );
  final focusSide = BorderSide(
    color: isEnergy
        ? scheme.primary.withValues(alpha: 0.85)
        : scheme.primary,
    width: 1.5,
  );
  return InputDecoration(
    hintText: hintText,
    labelText: labelText,
    helperText: helperText,
    errorText: errorText,
    counterText: counterText,
    prefixIcon: prefixIcon,
    suffixIcon: suffixIcon,
    isDense: isDense,
    filled: true,
    fillColor: effectiveFill,
    contentPadding:
        contentPadding ??
        EdgeInsets.symmetric(
          horizontal: pill ? 16 : 14,
          vertical: isDense ? 10 : 12,
        ),
    border: OutlineInputBorder(
      borderRadius: borderRadius,
      borderSide: idleSide,
    ),
    enabledBorder: OutlineInputBorder(
      borderRadius: borderRadius,
      borderSide: idleSide,
    ),
    focusedBorder: OutlineInputBorder(
      borderRadius: borderRadius,
      borderSide: focusSide,
    ),
    errorBorder: OutlineInputBorder(
      borderRadius: borderRadius,
      borderSide: BorderSide(color: scheme.error),
    ),
    focusedErrorBorder: OutlineInputBorder(
      borderRadius: borderRadius,
      borderSide: BorderSide(color: scheme.error, width: 1.5),
    ),
  );
}
