import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/physics.dart' show SpringDescription;
import 'package:flutter_test/flutter_test.dart';
import 'package:venire_design_system/venire_design_system.dart'
    hide SpringDescription;

void main() {
  group('VenireMotion 临界阻尼（零过冲）', () {
    const springs = <String, SpringDescription>{
      'defaultSpatial': VenireMotion.defaultSpatial,
      'fastSpatial': VenireMotion.fastSpatial,
      'snappyPress': VenireMotion.snappyPress,
      'sheetSettle': VenireMotion.sheetSettle,
    };

    for (final entry in springs.entries) {
      final name = entry.key;
      final spring = entry.value;

      test('$name 满足 damping >= 2*sqrt(k*m)（临界阻尼以上）', () {
        final critical = 2 * math.sqrt(spring.stiffness * spring.mass);
        expect(
          spring.damping,
          greaterThanOrEqualTo(critical - 0.001),
          reason: '$name 的 dampingRatio 必须 >= 1.0，否则圆角插值会被过冲推成负数',
        );
      });

      test('$name 的 VenireSpringCurve 严格单调且不越界', () {
        final curve = VenireSpringCurve(spring);
        var previous = 0.0;
        for (var i = 1; i <= 100; i++) {
          final value = curve.transform(i / 100);
          expect(value, greaterThanOrEqualTo(0.0));
          expect(value, lessThanOrEqualTo(1.0), reason: '$name 不得过冲');
          expect(value, greaterThanOrEqualTo(previous - 1e-9));
          previous = value;
        }
        expect(curve.transform(1.0), 1.0);
      });
    }

    test('弹簧时长为正且递减关系合理', () {
      expect(VenireMotion.fastEffects.inMilliseconds, 160);
      expect(VenireMotion.defaultEffects.inMilliseconds, 240);
      expect(VenireMotion.navMorphTransition.inMilliseconds, 260);
      expect(VenireMotion.sidebarTransition.inMilliseconds, 300);
      expect(
        VenireMotion.fastEffects,
        lessThan(VenireMotion.defaultEffects),
      );
    });
  });

  group('VenireShapes 圆角数值', () {
    test('七档圆角取值符合 MD3E 规范', () {
      expect(VenireShapes.extraSmall, 4.0);
      expect(VenireShapes.small, 8.0);
      expect(VenireShapes.medium, 12.0);
      expect(VenireShapes.large, 16.0);
      expect(VenireShapes.extraLarge, 24.0);
      expect(VenireShapes.extraLargeIncreased, 28.0);
      expect(VenireShapes.full, 999.0);
    });

    test('语义 radius 与档位一致', () {
      expect(VenireShapes.islandRadius, BorderRadius.circular(24));
      expect(VenireShapes.cardRadius, BorderRadius.circular(16));
      expect(VenireShapes.stackCardRadius, BorderRadius.circular(24));
    });

    test('全部形状令牌为超椭圆（禁圆弧）', () {
      final shapes = <OutlinedBorder>[
        VenireShapes.topListItemShape,
        VenireShapes.middleListItemShape,
        VenireShapes.bottomListItemShape,
        VenireShapes.singleListItemShape,
        VenireShapes.islandShape,
        VenireShapes.cardShape,
        VenireShapes.stackCardShape,
        VenireShapes.pillShape,
      ];
      for (final shape in shapes) {
        expect(shape, isA<RoundedSuperellipseBorder>());
      }
      expect(VenireShapes.shapeOf(VenireShapes.cardRadius), isA<RoundedSuperellipseBorder>());
      expect(VenireShapes.allShape(10), isA<RoundedSuperellipseBorder>());
    });

    test('列表项形状首尾圆角正确', () {
      final top = VenireShapes.topListItemShape as RoundedSuperellipseBorder;
      expect(
        top.borderRadius,
        const BorderRadius.only(
          topLeft: Radius.circular(16),
          topRight: Radius.circular(16),
          bottomLeft: Radius.circular(4),
          bottomRight: Radius.circular(4),
        ),
      );
      final bottom =
          VenireShapes.bottomListItemShape as RoundedSuperellipseBorder;
      expect(
        bottom.borderRadius,
        const BorderRadius.only(
          topLeft: Radius.circular(4),
          topRight: Radius.circular(4),
          bottomLeft: Radius.circular(16),
          bottomRight: Radius.circular(16),
        ),
      );
    });
  });

  group('VenireUiStrings 默认值为英文且可格式化', () {
    test('fallback 为英文', () {
      const s = VenireUiStrings.fallback;
      expect(s.retry, 'Retry');
      expect(s.confirm, 'Confirm');
      expect(s.loadingMore, 'Loading more…');
    });

    test('format 替换占位符', () {
      expect(
        VenireUiStrings.format(
          VenireUiStrings.fallback.selectedRatio,
          {'selected': 2, 'total': 5},
        ),
        '2 / 5 selected',
      );
      expect(
        VenireUiStrings.format(
          VenireUiStrings.fallback.selectedCount,
          {'count': 3},
        ),
        '3 selected',
      );
    });
  });
}
