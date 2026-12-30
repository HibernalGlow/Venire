import 'dart:io';

import 'package:hooks/hooks.dart';
import 'package:native_toolchain_rust/native_toolchain_rust.dart';

void main(List<String> arguments) async {
  final builder = RustBuilder(
    assetName: 'lib/src/rust/frb_generated.io.dart',
    cratePath: 'rust',
    buildMode: BuildMode.release,
    enableDefaultFeatures: false,
    extraCargoEnvironmentVariables: Platform.isMacOS
        ? {
            'CARGO_TARGET_DIR':
                Platform.environment['CARGO_TARGET_DIR'] ??
                _resolveUnifiedTargetDir(),
          }
        : const {},
  );
  await build(
    arguments,
    (input, output) => builder.run(input: input, output: output),
  );
}

String _resolveUnifiedTargetDir() {
  var dir = Directory.current;
  for (var i = 0; i < 8; i++) {
    final candidate = Directory('${dir.path}/nsh/workbench');
    if (candidate.existsSync()) {
      return '${candidate.path}/target';
    }
    final parent = dir.parent;
    if (parent.path == dir.path) break;
    dir = parent;
  }
  return 'nsh/workbench/target';
}
