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
                '/Volumes/BOX/rossi-target',
          }
        : const {},
  );
  await build(
    arguments,
    (input, output) => builder.run(input: input, output: output),
  );
}
