import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:shared_preferences_platform_interface/in_memory_shared_preferences_async.dart';
import 'package:shared_preferences_platform_interface/shared_preferences_async_platform_interface.dart';
import 'package:venire_unified_app/startup_config.dart';
import 'package:venire_unified_app/unified_preferences.dart';
import 'package:venire_unified_app/unified_settings.dart';

void main() {
  setUp(() {
    final previous = SharedPreferencesAsyncPlatform.instance;
    SharedPreferencesAsyncPlatform.instance =
        InMemorySharedPreferencesAsync.empty();
    if (previous != null) {
      addTearDown(() => SharedPreferencesAsyncPlatform.instance = previous);
    }
  });

  testWidgets('settings selection is read on a fresh launch', (tester) async {
    final first = UnifiedPreferences(SharedPreferencesAsync());
    addTearDown(first.dispose);
    await first.load();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: UnifiedSettings(
            preferences: first,
            fallbackEntry: VenireEntry.rossi,
          ),
        ),
      ),
    );
    final setting = find.byKey(const ValueKey('venire_startup_entry'));
    await tester.tap(setting);
    await tester.pumpAndSettle();
    await tester.tap(find.text('Ptilo').last);
    await tester.pumpAndSettle();
    final next = UnifiedPreferences(SharedPreferencesAsync());
    addTearDown(next.dispose);
    await next.load();
    expect(
      resolveVenireEntry(arguments: [], fallback: 'rossi', stored: next.entry),
      'ptilo',
    );
    expect(
      resolveVenireEntry(
        arguments: ['rossi'],
        fallback: 'ptilo',
        stored: next.entry,
        override: 'ptilo',
      ),
      'rossi',
    );
    expect(
      resolveVenireEntry(
        arguments: [],
        fallback: 'ptilo',
        stored: next.entry,
        override: 'rossi',
      ),
      'rossi',
    );
  });

  test(
    'invalid persisted entry and invalid override fall back safely',
    () async {
      final storage = SharedPreferencesAsync();
      await storage.setString(UnifiedPreferences.entryKey, 'fushi');
      final settings = UnifiedPreferences(storage);
      addTearDown(settings.dispose);
      await settings.load();
      expect(settings.entry, isNull);
      expect(
        resolveVenireEntry(
          arguments: ['unknown'],
          fallback: 'ptilo',
          stored: settings.entry,
          override: 'fushi',
        ),
        'ptilo',
      );
    },
  );

  group('external startup config', () {
    Future<StartupConfigFile> tempConfig() async {
      final directory = await Directory.systemTemp.createTemp(
        'venire_startup_',
      );
      addTearDown(() => directory.delete(recursive: true));
      return StartupConfigFile('${directory.path}/system/startup.json');
    }

    Future<void> storeEntry(
      SharedPreferencesAsync storage,
      String entry,
      DateTime at,
    ) async {
      await storage.setString(UnifiedPreferences.entryKey, entry);
      await storage.setString(
        UnifiedPreferences.entryUpdatedAtKey,
        '${at.millisecondsSinceEpoch}',
      );
    }

    test('newer external file overrides the stored preference', () async {
      final config = await tempConfig();
      final storage = SharedPreferencesAsync();
      await storeEntry(
        storage,
        'ptilo',
        DateTime.now().subtract(const Duration(minutes: 5)),
      );
      expect(await config.write(VenireEntry.rossi), isTrue);

      final preferences = UnifiedPreferences(storage, startupConfig: config);
      addTearDown(preferences.dispose);
      await preferences.load();

      expect(preferences.entry, VenireEntry.rossi);
      expect(await storage.getString(UnifiedPreferences.entryKey), 'rossi');
    });

    test('stale file loses to the newer stored preference', () async {
      final config = await tempConfig();
      await config.write(VenireEntry.ptilo);
      final file = File(config.path);
      await file.setLastModified(
        DateTime.now().subtract(const Duration(days: 1)),
      );
      final storage = SharedPreferencesAsync();
      await storeEntry(storage, 'rossi', DateTime.now());

      final preferences = UnifiedPreferences(storage, startupConfig: config);
      addTearDown(preferences.dispose);
      await preferences.load();

      expect(preferences.entry, VenireEntry.rossi);
      expect(
        StartupConfigFile.parseStartupConfig(await file.readAsString()),
        VenireEntry.rossi,
      );
    });

    test('hand-edited plain text file is honoured', () async {
      final config = await tempConfig();
      final file = File(config.path);
      await file.create(recursive: true);
      await file.writeAsString('ptilo\n');
      final storage = SharedPreferencesAsync();
      await storeEntry(
        storage,
        'rossi',
        DateTime.now().subtract(const Duration(hours: 1)),
      );

      final preferences = UnifiedPreferences(storage, startupConfig: config);
      addTearDown(preferences.dispose);
      await preferences.load();

      expect(preferences.entry, VenireEntry.ptilo);
    });

    test('first load seeds the file from the stored preference', () async {
      final config = await tempConfig();
      final storage = SharedPreferencesAsync();
      await storage.setString(UnifiedPreferences.entryKey, 'ptilo');

      final preferences = UnifiedPreferences(storage, startupConfig: config);
      addTearDown(preferences.dispose);
      await preferences.load();

      expect(preferences.entry, VenireEntry.ptilo);
      expect(
        StartupConfigFile.parseStartupConfig(
          await File(config.path).readAsString(),
        ),
        VenireEntry.ptilo,
      );
    });

    test('invalid file falls back to the stored preference', () async {
      final config = await tempConfig();
      final file = File(config.path);
      await file.create(recursive: true);
      await file.writeAsString('{not json');
      final storage = SharedPreferencesAsync();
      await storeEntry(
        storage,
        'rossi',
        DateTime.now().subtract(const Duration(hours: 1)),
      );

      final preferences = UnifiedPreferences(storage, startupConfig: config);
      addTearDown(preferences.dispose);
      await preferences.load();

      expect(preferences.entry, VenireEntry.rossi);
      expect(
        StartupConfigFile.parseStartupConfig(await file.readAsString()),
        VenireEntry.rossi,
      );
    });

    test('changing the entry writes both stores', () async {
      final config = await tempConfig();
      final storage = SharedPreferencesAsync();
      final preferences = UnifiedPreferences(storage, startupConfig: config);
      addTearDown(preferences.dispose);
      await preferences.load();

      await preferences.setEntry(VenireEntry.ptilo);

      expect(preferences.entry, VenireEntry.ptilo);
      expect(await storage.getString(UnifiedPreferences.entryKey), 'ptilo');
      expect(
        StartupConfigFile.parseStartupConfig(
          await File(config.path).readAsString(),
        ),
        VenireEntry.ptilo,
      );
    });

    testWidgets('settings surfaces the editable config path', (tester) async {
      final config = (await tester.runAsync(tempConfig))!;
      final preferences = UnifiedPreferences(
        SharedPreferencesAsync(),
        startupConfig: config,
      );
      addTearDown(preferences.dispose);
      await tester.runAsync(preferences.load);

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: UnifiedSettings(
              preferences: preferences,
              fallbackEntry: VenireEntry.rossi,
            ),
          ),
        ),
      );

      expect(find.textContaining(config.path), findsOneWidget);
    });
  });
}
