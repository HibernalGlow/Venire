import 'package:flutter/widgets.dart';

/// 设置详情页中的「舞台型」子项标记。
///
/// 普通设置项在宽屏下仍限制在阅读列宽（如 600），被本组件包裹的子项
/// （实时预览舞台、沙盒等）允许放宽到 [VenireSettingsColumnWidths.wide]，
/// 从而让 [VenireSettingsLivePreview] 拿到超过窄屏阈值的宽度、启用
/// 两侧引线卡片与原地气泡布局。
class VenireSettingsWideSlot extends StatelessWidget {
  const VenireSettingsWideSlot({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) => child;
}

/// 详情页列宽配置。
@immutable
class VenireSettingsColumnWidths {
  const VenireSettingsColumnWidths({
    this.reading = 600,
    this.wide = 1200,
  });

  /// 普通设置项的阅读列最大宽度。
  final double reading;

  /// [VenireSettingsWideSlot] 子项的最大宽度。
  final double wide;
}

/// 按子项类型居中限宽：舞台走 [VenireSettingsColumnWidths.wide]，其余走阅读列。
Widget venireConstrainSettingsChild(
  Widget child, {
  VenireSettingsColumnWidths widths = const VenireSettingsColumnWidths(),
}) {
  final maxWidth =
      child is VenireSettingsWideSlot ? widths.wide : widths.reading;
  return Align(
    alignment: Alignment.topCenter,
    child: ConstrainedBox(
      constraints: BoxConstraints(maxWidth: maxWidth),
      child: child,
    ),
  );
}
