import 'dart:convert';
import 'dart:io';

import 'package:ptilo_bridge/ptilo_bridge.dart';

Future<void> main(List<String> args) async {
  final transport = PtiloRustFrbTransport(libraryPath: args.first);
  final client = PtiloCoreClient(transport: transport);
  final ping = await transport.invoke('system.ping');
  if (!ping.ok || ping.backend != 'rust-frb-2.12.0') {
    throw StateError('Expected generated FRB: ${ping.error}');
  }
  if (args[1] == 'write-navigation') {
    final navigation = jsonDecode(args[2]) as Map<String, Object?>;
    for (final entry in navigation.entries) {
      await client.setSetting(
        'navigation.${entry.key}',
        entry.value is String
            ? entry.value! as String
            : jsonEncode(entry.value),
      );
    }
  }
  if (args[1].endsWith('-navigation')) {
    final exported = jsonDecode(await client.exportSettingsJson()) as Map;
    stdout.writeln(jsonEncode(exported['navigation']));
    await client.disconnect();
    return;
  }
  const keys = [
    'appearance.activeThemePresetId',
    'ui.theme',
    'appearance.appTheme',
    'appearance.blackTheme',
  ];
  if (args[1] == 'write') {
    for (final (index, key) in keys.indexed) {
      await client.setSetting(key, args[index + 2]);
    }
  }
  stdout.writeln(
    jsonEncode([for (final key in keys) await client.getSetting(key)]),
  );
  await client.disconnect();
}
