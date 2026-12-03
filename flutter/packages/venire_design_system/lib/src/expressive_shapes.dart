import 'package:flutter/material.dart';

/// 对齐 Ptilo `TomatoShapeDefaults` 与 `SidebarMetrics` 的 MD3E 形状规范。
abstract final class VenireShapes {
  static const double extraSmall = 4.0;
  static const double small = 8.0;
  static const double medium = 12.0;
  static const double large = 16.0;
  static const double extraLarge = 24.0;
  static const double extraLargeIncreased = 28.0;
  static const double full = 999.0;

  static const BorderRadius islandRadius = BorderRadius.all(
    Radius.circular(extraLarge),
  );
  static const BorderRadius cardRadius = BorderRadius.all(
    Radius.circular(large),
  );
  static const BorderRadius stackCardRadius = BorderRadius.all(
    Radius.circular(extraLarge),
  );

  static const RoundedRectangleBorder topListItemShape = RoundedRectangleBorder(
    borderRadius: BorderRadius.only(
      topLeft: Radius.circular(large),
      topRight: Radius.circular(large),
      bottomLeft: Radius.circular(extraSmall),
      bottomRight: Radius.circular(extraSmall),
    ),
  );

  static const RoundedRectangleBorder middleListItemShape =
      RoundedRectangleBorder(
        borderRadius: BorderRadius.all(Radius.circular(extraSmall)),
      );

  static const RoundedRectangleBorder bottomListItemShape =
      RoundedRectangleBorder(
        borderRadius: BorderRadius.only(
          topLeft: Radius.circular(extraSmall),
          topRight: Radius.circular(extraSmall),
          bottomLeft: Radius.circular(large),
          bottomRight: Radius.circular(large),
        ),
      );

  static const RoundedRectangleBorder singleListItemShape =
      RoundedRectangleBorder(
        borderRadius: BorderRadius.all(Radius.circular(large)),
      );

  /// 分段列表项形状：首项大顶角、中项微圆角、尾项大底角（与 Tomato/Ptilo 设置项一致）。
  static RoundedRectangleBorder segmentedListItemShape({
    required int index,
    required int count,
  }) {
    if (count <= 1) return singleListItemShape;
    if (index == 0) return topListItemShape;
    if (index == count - 1) return bottomListItemShape;
    return middleListItemShape;
  }

  /// 多选项连接胶囊（Connected Expressive Capsule）：两端大圆角、内侧小圆角，选中态切为全圆胶囊。
  static RoundedRectangleBorder connectedTabShape({
    required int index,
    required int count,
    required bool selected,
  }) {
    if (selected || count <= 1) {
      return const RoundedRectangleBorder(
        borderRadius: BorderRadius.all(Radius.circular(full)),
      );
    }
    if (index == 0) {
      return const RoundedRectangleBorder(
        borderRadius: BorderRadius.only(
          topLeft: Radius.circular(full),
          bottomLeft: Radius.circular(full),
          topRight: Radius.circular(extraSmall),
          bottomRight: Radius.circular(extraSmall),
        ),
      );
    }
    if (index == count - 1) {
      return const RoundedRectangleBorder(
        borderRadius: BorderRadius.only(
          topLeft: Radius.circular(extraSmall),
          bottomLeft: Radius.circular(extraSmall),
          topRight: Radius.circular(full),
          bottomRight: Radius.circular(full),
        ),
      );
    }
    return const RoundedRectangleBorder(
      borderRadius: BorderRadius.all(Radius.circular(extraSmall)),
    );
  }
}
