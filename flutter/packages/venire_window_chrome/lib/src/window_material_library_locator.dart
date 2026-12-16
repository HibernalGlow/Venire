/// Resolves the native asset location used by Flutter desktop app bundles.
List<String> windowMaterialLibraryCandidates({
  required String operatingSystem,
  required String executablePath,
  String? explicitLibraryPath,
  String? cargoTargetDir,
}) {
  final separator = executablePath.lastIndexOf('/');
  final executableDir = separator < 0
      ? ''
      : executablePath.substring(0, separator);
  final fileName = operatingSystem == 'macos'
      ? 'libvenire_window_material.dylib'
      : 'venire_window_material.dll';
  final candidates = <String>[
    if (explicitLibraryPath != null) explicitLibraryPath,
    if (operatingSystem == 'macos' && executableDir.isNotEmpty)
      '$executableDir/../Frameworks/venire_window_material.framework/venire_window_material',
    if (executableDir.isNotEmpty) '$executableDir/$fileName',
    if (operatingSystem == 'macos' && executableDir.isNotEmpty)
      '$executableDir/../Frameworks/$fileName',
    if (cargoTargetDir != null) '$cargoTargetDir/release/$fileName',
    if (cargoTargetDir != null && operatingSystem == 'macos') ...[
      '$cargoTargetDir/aarch64-apple-darwin/release/$fileName',
      '$cargoTargetDir/x86_64-apple-darwin/release/$fileName',
    ],
    if (cargoTargetDir != null && operatingSystem == 'windows') ...[
      '$cargoTargetDir/x86_64-pc-windows-msvc/release/$fileName',
      '$cargoTargetDir/aarch64-pc-windows-msvc/release/$fileName',
    ],
  ];
  return candidates.toSet().toList(growable: false);
}
