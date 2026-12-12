import 'dart:io';

import 'package:media_kit/media_kit.dart';

/// Use the same Mach-O install name as the native texture plugin. Loading by
/// filesystem path can map a second copy if a debug build replaces the bundled
/// framework while this process is running. Passing a handle from that copy to
/// the linked renderer can abort in libmpv, before Dart can handle an error.
void initializeVenireMediaKit() {
  MediaKit.ensureInitialized(
    libmpv: Platform.isMacOS && _isMacAppExecutable(Platform.resolvedExecutable)
        ? '@rpath/Mpv.framework/Versions/A/Mpv'
        : null,
  );
}

bool _isMacAppExecutable(String executable) =>
    executable.contains('.app/Contents/MacOS/');
