import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

/// 公共包不得出现面向用户的中文字面量（AGENTS.md §5）。
///
/// `venire_design_system` 是领域无关公共包，各模块自带 slang 翻译表、不做跨模块
/// 共享生成包，因此公共包**既不能硬编码面向用户的中文，也不能用 `context.t`**；
/// 所有面向用户的文案必须走参数注入（`VenireUiStringsScope` / 构造参数）。
///
/// 扫描范围：`lib/**` 的 `.dart` 源码，跳过注释行。
///
/// 白名单（**不是** UI 硬编码，勿加新条目而不说明理由）：
/// - `venire_prism_bridge.dart`：实现 prism `UiLocalizations` 抽象 getter 的
///   中英双语适配层，是上游框架契约要求的实现细节，宿主可用自身委托覆盖。
void main() {
  test('lib/ 下不含面向用户的硬编码中文字面量', () {
    const allowed = {'lib/src/venire_prism_bridge.dart'};
    final cjk = RegExp(r'[\u4e00-\u9fff\u3400-\u4dbf]');
    final offenders = <String>[];

    for (final entity in Directory('lib').listSync(recursive: true)) {
      if (entity is! File || !entity.path.endsWith('.dart')) continue;
      final path = entity.path.replaceAll(r'\', '/');
      if (allowed.contains(path)) continue;

      final lines = entity.readAsLinesSync();
      for (var i = 0; i < lines.length; i++) {
        final line = lines[i];
        final trimmed = line.trimLeft();
        if (trimmed.startsWith('//')) continue;
        if (cjk.hasMatch(line)) {
          offenders.add('$path:${i + 1}: ${line.trim()}');
        }
      }
    }

    expect(
      offenders,
      isEmpty,
      reason:
          '公共包不得硬编码面向用户的中文，请改为参数注入'
          '（VenireUiStringsScope 或构造参数）：\n${offenders.join('\n')}',
    );
  });
}
