import 'package:flutter_test/flutter_test.dart';
import 'package:module_ptilo/module_ptilo.dart';
import 'package:module_ptilo/ptilo_locale_host.dart';

void main() {
  test('module_ptilo 薄适配层正常转接 vendor/ptilo/flutter 的 PtiloModule', () {
    final module = PtiloModule(transport: LoopbackPtiloTransport());
    expect(module.descriptor.id, 'ptilo');
    expect(module.descriptor.displayName, 'Ptilo');
    expect(PtiloLocaleHost.supportedLocales, isNotEmpty);
  });
}
