import 'dart:async';
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:module_rossi/src/skwir_file_view.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  const channel = MethodChannel('probe');
  final visible = ValueNotifier(false);
  final ready = Completer<void>();
  runApp(
    MaterialApp(
      home: ValueListenableBuilder(
        valueListenable: visible,
        builder: (_, show, _) => show
            ? buildSkwirFileView(
                initialPath: Platform.environment['FREYA_HOME'],
                locale: 'en',
                penetrationEnabled: false,
                openFolderInNewTab: false,
                onOptionsChanged: ({penetrationEnabled, openFolderInNewTab}) {},
                onOpenEntry: (_, _, _) {},
                onToggleFavorite: (_, _, _) {},
                onTabOpenerChanged: (_) {},
                onLocationChanged: (_) {
                  if (!ready.isCompleted) ready.complete();
                },
                onFailed: () => exit(1),
                onClose: () => exit(1),
              )
            : const SizedBox.shrink(),
      ),
    ),
  );
  await Future<void>.delayed(const Duration(seconds: 2));
  await channel.invokeMethod<void>('baseline');
  if (!await probeSkwir()) exit(1);
  visible.value = true;
  await ready.future;
  await Future<void>.delayed(const Duration(seconds: 10));
  await channel.invokeMethod<void>('resize');
  await Future<void>.delayed(const Duration(seconds: 2));
  await channel.invokeMethod<void>('settled');
  await Future<void>.delayed(const Duration(seconds: 2));
  await channel.invokeMethod<void>('idle');
  visible.value = false;
  await Future<void>.delayed(const Duration(seconds: 2));
  await channel.invokeMethod<void>('hidden');
}
