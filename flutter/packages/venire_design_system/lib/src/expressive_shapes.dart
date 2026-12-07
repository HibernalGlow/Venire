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

  static const OutlinedBorder topListItemShape = RoundedSuperellipseBorder(
    borderRadius: BorderRadius.only(
      topLeft: Radius.circular(large),
      topRight: Radius.circular(large),
      bottomLeft: Radius.circular(extraSmall),
      bottomRight: Radius.circular(extraSmall),
    ),
  );

  static const OutlinedBorder middleListItemShape = RoundedSuperellipseBorder(
    borderRadius: BorderRadius.all(Radius.circular(extraSmall)),
  );

  static const OutlinedBorder bottomListItemShape = RoundedSuperellipseBorder(
    borderRadius: BorderRadius.only(
      topLeft: Radius.circular(extraSmall),
      topRight: Radius.circular(extraSmall),
      bottomLeft: Radius.circular(large),
      bottomRight: Radius.circular(large),
    ),
  );

  static const OutlinedBorder singleListItemShape = RoundedSuperellipseBorder(
    borderRadius: BorderRadius.all(Radius.circular(large)),
  );

  // 超椭圆（superellipse / 连续圆角）形状令牌：对齐 FlClash prism_ui `AppShape`
  // 与 Venire 仓库「所有圆角一律超椭圆、禁圆弧」的形状规范，供组件与主题直接消费。
  static const OutlinedBorder islandShape = RoundedSuperellipseBorder(
    borderRadius: islandRadius,
  );
  static const OutlinedBorder cardShape = RoundedSuperellipseBorder(
    borderRadius: cardRadius,
  );
  static const OutlinedBorder stackCardShape = RoundedSuperellipseBorder(
    borderRadius: stackCardRadius,
  );
  static const OutlinedBorder pillShape = RoundedSuperellipseBorder(
    borderRadius: BorderRadius.all(Radius.circular(full)),
  );

  static RoundedSuperellipseBorder shapeOf(BorderRadius borderRadius) =>
      RoundedSuperellipseBorder(borderRadius: borderRadius);

  static RoundedSuperellipseBorder allShape(double corner) =>
      RoundedSuperellipseBorder(
        borderRadius: BorderRadius.all(Radius.circular(corner)),
      );
}
