import 'package:flutter/widgets.dart';
import 'package:module_ptilo/module_ptilo.dart';
import 'package:module_rossi/module_rossi.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

/// 支持通过 `--dart-define=VENIRE_ENTRY=rossi|ptilo` 动态指定默认主入口。
/// 按 ADR-0007，Fushi 仅作底层能力与 MD3E 主题复用，不设独立顶级 UI 入口。
const String _defaultEntry = String.fromEnvironment(
  'VENIRE_ENTRY',
  defaultValue: 'rossi',
);

void main() {
  runApp(
    VenireApp(
      title: 'Venire',
      preferredEntryModuleId: _defaultEntry,
      modules: [
        RossiModule(),
        PtiloModule(),
      ],
    ),
  );
}
