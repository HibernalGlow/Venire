import 'package:flutter/material.dart';

/// Venire 全局超椭圆（superellipse / 连续圆角）形状令牌：
/// 遵循仓库「所有圆角一律超椭圆、禁止普通圆弧圆角矩形」规范，
/// 供全仓所有模块与设计系统统一消费。
abstract final class VenireShapeTokens {
  static const double extraSmall = 4.0;
  static const double small = 8.0;
  static const double medium = 12.0;
  static const double large = 16.0;
  static const double extraLarge = 24.0;
  static const double extraLargeIncreased = 28.0;
  static const double sheetTop = 32.0;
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

  static const RoundedSuperellipseBorder islandShape =
      RoundedSuperellipseBorder(borderRadius: islandRadius);

  static const RoundedSuperellipseBorder cardShape = RoundedSuperellipseBorder(
    borderRadius: cardRadius,
  );

  static const RoundedSuperellipseBorder stackCardShape =
      RoundedSuperellipseBorder(borderRadius: stackCardRadius);

  static const RoundedSuperellipseBorder pillShape = RoundedSuperellipseBorder(
    borderRadius: BorderRadius.all(Radius.circular(full)),
  );

  static const RoundedSuperellipseBorder topListItemShape =
      RoundedSuperellipseBorder(
        borderRadius: BorderRadius.only(
          topLeft: Radius.circular(large),
          topRight: Radius.circular(large),
          bottomLeft: Radius.circular(extraSmall),
          bottomRight: Radius.circular(extraSmall),
        ),
      );

  static const RoundedSuperellipseBorder middleListItemShape =
      RoundedSuperellipseBorder(
        borderRadius: BorderRadius.all(Radius.circular(extraSmall)),
      );

  static const RoundedSuperellipseBorder bottomListItemShape =
      RoundedSuperellipseBorder(
        borderRadius: BorderRadius.only(
          topLeft: Radius.circular(extraSmall),
          topRight: Radius.circular(extraSmall),
          bottomLeft: Radius.circular(large),
          bottomRight: Radius.circular(large),
        ),
      );

  static const RoundedSuperellipseBorder singleListItemShape =
      RoundedSuperellipseBorder(
        borderRadius: BorderRadius.all(Radius.circular(large)),
      );

  static RoundedSuperellipseBorder of(
    BorderRadius borderRadius, {
    BorderSide side = BorderSide.none,
  }) => RoundedSuperellipseBorder(borderRadius: borderRadius, side: side);

  static RoundedSuperellipseBorder all(
    double radius, {
    BorderSide side = BorderSide.none,
  }) => RoundedSuperellipseBorder(
    borderRadius: BorderRadius.all(Radius.circular(radius)),
    side: side,
  );

  static RoundedSuperellipseBorder pill({BorderSide side = BorderSide.none}) =>
      RoundedSuperellipseBorder(
        borderRadius: const BorderRadius.all(Radius.circular(full)),
        side: side,
      );

  static RoundedSuperellipseBorder verticalTop(
    double radius, {
    BorderSide side = BorderSide.none,
  }) => RoundedSuperellipseBorder(
    borderRadius: BorderRadius.vertical(top: Radius.circular(radius)),
    side: side,
  );
}
