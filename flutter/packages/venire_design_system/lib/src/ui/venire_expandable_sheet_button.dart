import 'package:material_3_expressive/material_3_expressive.dart';
import 'package:material_ui/material_ui.dart';
import 'package:venire_design_system/icons.dart';

import '../energy/venire_energy_theme.dart';
import '../expressive_control_tokens.dart';
import '../expressive_shapes.dart';
import '../venire_prism_motion.dart';

/// 通用「可展开浮层抽屉」入口按钮（Material 3 Expressive 规范）：
/// - 静止态采用 `surfaceContainerHigh` 柔角方块（12dp 超椭圆语义），激活态形变为
///   `primaryContainer` 全圆角胶囊（[M3EButtonShape.round]），按压时触发 M3E 弹簧形变；
/// - 点击后弹出 [VenireAdaptiveSheet]（手机端为支持上滑铺满的多档位悬浮弹簧抽屉，宽屏端为右侧滑入抽屉）。
class VenireExpandableSheetButton extends StatelessWidget {
  const VenireExpandableSheetButton({
    super.key,
    required this.sheetTitle,
    required this.sheetBuilder,
    this.buttonKey,
    this.label,
    this.icon = Icons.tune_rounded,
    this.activeIcon,
    this.trailingIcon,
    this.active = false,
    this.height = 40,
    this.horizontalPadding = 14,
    this.iconSize = 18,
    this.tooltip,
    this.detents = const [0.58, 0.9],
    this.fitsContent = true,
  });

  final Key? buttonKey;
  final String? label;
  final IconData icon;
  final IconData? activeIcon;
  final IconData? trailingIcon;
  final bool active;
  final double height;
  final double horizontalPadding;
  final double iconSize;
  final String? tooltip;
  final String sheetTitle;
  final List<double> detents;
  final bool fitsContent;
  final Widget Function(
    BuildContext sheetContext,
    ScrollController? scrollController,
  )
  sheetBuilder;

  void _open(BuildContext context) {
    VenireAdaptiveSheet.show<void>(
      context: context,
      title: sheetTitle,
      detents: detents,
      fitsContent: fitsContent,
      builder: sheetBuilder,
    );
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final energy = Theme.of(context).extension<VenireEnergyTheme>();
    final isEnergy = energy != null;
    final effectiveIcon = active ? (activeIcon ?? icon) : icon;
    final hasLabel = label != null && label!.isNotEmpty;
    final bg = active
        ? (isEnergy ? scheme.primary : scheme.primaryContainer)
        : (isEnergy ? scheme.surfaceContainer : scheme.surfaceContainerHigh);
    final fg = active
        ? (isEnergy ? scheme.onPrimary : scheme.onPrimaryContainer)
        : scheme.onSurfaceVariant;
    final restRadius = (isEnergy || active)
        ? height / 2
        : VenireShapes.medium;

    final child = Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        VenireAutoGlyphIcon.fromIconData(
          effectiveIcon,
          size: iconSize,
          color: fg,
        ),
        if (hasLabel) ...[
          const SizedBox(width: 6),
          Flexible(
            child: Text(
              label!,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
        ],
        if (trailingIcon != null) ...[
          const SizedBox(width: 3),
          VenireAutoGlyphIcon.fromIconData(
            trailingIcon,
            size: iconSize - 2,
            color: fg,
          ),
        ],
      ],
    );

    return M3EButton.tonal(
      key: buttonKey,
      shape: active ? M3EButtonShape.round : M3EButtonShape.square,
      size: M3EButtonSize.sm.copyWith(
        height: height,
        hPadding: horizontalPadding,
      ),
      tooltip: tooltip,
      onPressed: () => _open(context),
      decoration: M3EButtonDecoration(
        backgroundColor: WidgetStatePropertyAll(bg),
        foregroundColor: WidgetStatePropertyAll(fg),
        side: isEnergy && !active
            ? WidgetStatePropertyAll(BorderSide(color: scheme.outlineVariant))
            : null,
        textStyle: Theme.of(context).textTheme.labelLarge?.copyWith(
          color: fg,
          fontWeight: active ? FontWeight.w700 : FontWeight.w600,
        ),
        padding: EdgeInsets.symmetric(horizontal: horizontalPadding),
        minimumSize: Size(0, height),
        borderRadius: restRadius,
        tapTargetSize: venireCompactM3ETapTarget,
      ),
      child: child,
    );
  }
}
