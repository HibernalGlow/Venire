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
}
