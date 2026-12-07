import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

/// 静态动效规范门禁测试：
/// 扫描 `flutter/modules/*/lib/` 与 `flutter/packages/venire_shell_ui/lib/`，
/// 防止业务代码与壳层继续手写散落的动效时长与缓动曲线：
///
/// 1. 禁止业务代码直接写 `Duration(milliseconds: ...)` 作为动效时长
///    （强制引用 `VenireMotion.*` 或 `VenireMotionTheme.of(context)`）；
/// 2. 禁止业务代码直接写 `Curves.ease*`
///    （强制引用 `VenireMotion.standardSpatialCurve` 等统一物理曲线）；
/// 3. 提示优先复用 `VenireStateSwitcher` / `VenireSelectablePill` /
///    `VenireInteractiveSurface` 与 `showVenireDialog` / `showVenireOverlay`。
void main() {
  final scanRoots = <Directory>[
    Directory('../../modules'),
    Directory('../venire_shell_ui/lib'),
  ];

  final hardcodedMsDuration = RegExp(r'\bDuration\s*\(\s*milliseconds\s*:');
  final nonMotionLineHint = RegExp(
    r'\b(Timer|delayed|backoff|retry|timeout|debounce|throttle|baseDelay|poll|cooldown|interval)\b',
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

  test('业务模块与壳层禁止硬编码动效 Duration(milliseconds: ...)', () {
    final offenders = <String>[];
    for (final file in collectTargetDartFiles()) {
      final path = file.path.replaceAll(r'\', '/');
      final lines = file.readAsLinesSync();
      for (var i = 0; i < lines.length; i++) {
        final line = lines[i];
        final trimmed = line.trimLeft();
        if (trimmed.startsWith('//')) continue;
        if (!hardcodedMsDuration.hasMatch(line)) continue;
        if (nonMotionLineHint.hasMatch(line)) continue;
        offenders.add('$path:${i + 1}: ${line.trim()}');
      }
    }

    expect(
      offenders,
      isEmpty,
      reason:
          '请勿在业务层硬编码动效 Duration(milliseconds: ...)，'
          '请改用 VenireMotion.* / VenireMotionTheme.of(context)，'
          '并优先复用 VenireStateSwitcher / VenireSelectablePill / '
          'VenireInteractiveSurface：\n${offenders.join('\n')}',
    );
  });

  test('业务模块与壳层禁止手写 Curves.ease*', () {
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
          '请勿在业务层手写 Curves.ease*，'
          '请统一引用 VenireMotion.standardSpatialCurve / '
          'VenireMotionTheme.of(context).effectiveSpatialCurve(context)，'
          '并优先复用 VenireStateSwitcher / VenireSelectablePill / '
          'VenireInteractiveSurface：\n${offenders.join('\n')}',
    );
  });

  test('业务模块与壳层禁止直接调用原生 showDialog（统一走 showVenireDialog / showVenireOverlay）', () {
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
          '请勿在业务层直接调用原生 showDialog，'
          '请改用 showVenireDialog 或 showVenireOverlay 以自动继承统一浮层动效与降级门控：\n'
          '${offenders.join('\n')}',
    );
  });
}
