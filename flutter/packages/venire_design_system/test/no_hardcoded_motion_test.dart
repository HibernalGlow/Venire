import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

/// 静态动效规范门禁测试：
/// 扫描业务模块、壳层、共享详情/设置组件包与 `vendor/ptilo/flutter/lib/`，
/// 防止业务代码与共享 UI 包继续手写散落的动效时长与缓动曲线：
///
/// 1. 禁止直接写 `Duration(milliseconds: ...)` 作为动效时长
///    （强制引用 `context.venireMotionRole(VenireMotionRole.*)` / `VenireMotion.*`）；
/// 2. 禁止直接写 `Curves.ease*`
///    （强制引用 `VenireMotion.standardSpatialCurve` 等统一物理曲线）；
/// 3. 提示优先复用 `VenireAutoMotion` / `VenireAutoLayout` / `VenireAutoSize` /
///    `VenireStateSwitcher` / `VenireSelectablePill` 与 `showVenireDialog` / `showVenireOverlay`。
void main() {
  final scanRoots = <Directory>[
    Directory('../../modules'),
    Directory('../venire_shell_ui/lib'),
    Directory('../venire_side_detail/lib'),
    Directory('../venire_bento_detail/lib'),
    Directory('../venire_settings_kit/lib'),
    Directory('../../../vendor/ptilo/flutter/lib'),
  ];

  final hardcodedMsDuration = RegExp(r'\bDuration\s*\(\s*milliseconds\s*:');
  final nonMotionLineHint = RegExp(
    r'(Timer|delayed|backoff|retry|timeout|debounce|throttle|baseDelay|poll|cooldown|interval|lockPrimary|minPrimaryDuration|CueDuration|HoverGrace|deadline|undoDuration)',
    caseSensitive: false,
  );
  final hardcodedEaseCurve = RegExp(r'\bCurves\.ease\w*');

  List<File> collectTargetDartFiles() {
    final files = <File>[];
    for (final root in scanRoots) {
      if (!root.existsSync()) continue;
      for (final entity in root.listSync(recursive: true)) {
        if (entity is! File || !entity.path.endsWith('.dart')) continue;
        final normalized = entity.path.replaceAll(r'\', '/');
        if (normalized.endsWith('.g.dart')) continue;
        if (normalized.contains('/modules/') && !normalized.contains('/lib/')) {
          continue;
        }
        files.add(entity);
      }
    }
    return files;
  }

  test('业务模块、共享 UI 包与 Ptilo 禁止硬编码动效 Duration(milliseconds: ...)', () {
    final offenders = <String>[];
    for (final file in collectTargetDartFiles()) {
      final path = file.path.replaceAll(r'\', '/');
      final lines = file.readAsLinesSync();
      for (var i = 0; i < lines.length; i++) {
        final line = lines[i];
        final trimmed = line.trimLeft();
        if (trimmed.startsWith('//')) continue;
        if (!hardcodedMsDuration.hasMatch(line)) continue;
        final prevContext = [
          if (i > 1) lines[i - 2],
          if (i > 0) lines[i - 1],
          line,
        ].join(' ');
        if (nonMotionLineHint.hasMatch(prevContext)) {
          continue;
        }
        offenders.add('$path:${i + 1}: ${line.trim()}');
      }
    }

    expect(
      offenders,
      isEmpty,
      reason:
          '请勿硬编码动效 Duration(milliseconds: ...)，'
          '请改用 context.venireMotionRole(VenireMotionRole.*) / VenireMotion.*，'
          '并优先复用 VenireAutoMotion / VenireAutoLayout / VenireAutoSize：\n'
          '${offenders.join('\n')}',
    );
  });

  test('业务模块、共享 UI 包与 Ptilo 禁止手写 Curves.ease*', () {
    final offenders = <String>[];
    for (final file in collectTargetDartFiles()) {
      final path = file.path.replaceAll(r'\', '/');
      final lines = file.readAsLinesSync();
      for (var i = 0; i < lines.length; i++) {
        final line = lines[i];
        final trimmed = line.trimLeft();
        if (trimmed.startsWith('//')) continue;
        if (hardcodedEaseCurve.hasMatch(line)) {
          offenders.add('$path:${i + 1}: ${line.trim()}');
        }
      }
    }

    expect(
      offenders,
      isEmpty,
      reason:
          '请勿手写 Curves.ease*，'
          '请统一引用 context.venireMotionRole(VenireMotionRole.*).curve 或 '
          'VenireMotion.standardSpatialCurve，'
          '并优先复用 VenireAutoMotion / VenireAutoLayout / VenireAutoSize：\n'
          '${offenders.join('\n')}',
    );
  });

  test(
    '业务模块、共享 UI 包与 Ptilo 禁止直接调用原生 showDialog（统一走 showVenireDialog / showVenireOverlay）',
    () {
      final rawShowDialog = RegExp(r'\bshowDialog\s*(?:<[^>]+>)?\s*\(');
      final offenders = <String>[];
      for (final file in collectTargetDartFiles()) {
        final path = file.path.replaceAll(r'\', '/');
        final lines = file.readAsLinesSync();
        for (var i = 0; i < lines.length; i++) {
          final line = lines[i];
          final trimmed = line.trimLeft();
          if (trimmed.startsWith('//')) continue;
          if (rawShowDialog.hasMatch(line)) {
            offenders.add('$path:${i + 1}: ${line.trim()}');
          }
        }
      }

      expect(
        offenders,
        isEmpty,
        reason:
            '请勿直接调用原生 showDialog，'
            '请改用 showVenireDialog 或 showVenireOverlay 以自动继承统一浮层动效与降级门控：\n'
            '${offenders.join('\n')}',
      );
    },
  );
}
