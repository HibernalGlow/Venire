import 'package:flutter/material.dart';

import '../venire_prism_motion.dart';

import 'package:venire_design_system/icons.dart';
/// 通用「可展开浮层抽屉」入口按钮（提取自关注动态页的「全部」筛选按钮）：
/// - 静止态采用中性描边胶囊（[OutlinedButton]），激活态切换为柔和填充胶囊（[FilledButton.tonal]）；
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
    final effectiveIcon = active ? (activeIcon ?? icon) : icon;
    final hasLabel = label != null && label!.isNotEmpty;
    final child = Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        VenireAutoGlyphIcon.fromIconData(effectiveIcon, size: iconSize),
        if (hasLabel) ...[
          const SizedBox(width: 5),
          Flexible(
            child: Text(
              label!,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
        ],
        if (trailingIcon != null) ...[
          const SizedBox(width: 2),
          VenireAutoGlyphIcon.fromIconData(trailingIcon, size: iconSize - 2),
        ],
      ],
    );

    final Widget button = active
        ? FilledButton.tonal(
            key: buttonKey,
            style: FilledButton.styleFrom(
              minimumSize: Size(0, height),
              padding: EdgeInsets.symmetric(horizontal: horizontalPadding),
              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
              visualDensity: height <= 34
                  ? VisualDensity.compact
                  : VisualDensity.standard,
            ),
            onPressed: () => _open(context),
            child: child,
          )
        : OutlinedButton(
            key: buttonKey,
            style: OutlinedButton.styleFrom(
              minimumSize: Size(0, height),
              padding: EdgeInsets.symmetric(horizontal: horizontalPadding),
              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
              visualDensity: height <= 34
                  ? VisualDensity.compact
                  : VisualDensity.standard,
            ),
            onPressed: () => _open(context),
            child: child,
          );

    if (tooltip != null && tooltip!.isNotEmpty) {
      return Tooltip(message: tooltip!, child: button);
    }
    return button;
  }
}
