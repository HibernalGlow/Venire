import 'package:flutter/material.dart';

import 'i18n/strings.g.dart';
import 'unified_preferences.dart';

class UnifiedSettings extends StatelessWidget {
  const UnifiedSettings({
    super.key,
    required this.preferences,
    required this.fallbackEntry,
  });

  final UnifiedPreferences preferences;
  final VenireEntry fallbackEntry;

  Translations _translations(BuildContext context) =>
      (Localizations.localeOf(context).languageCode == 'zh'
              ? AppLocale.zhCn
              : AppLocale.enUs)
          .translations;

  Future<void> _save(BuildContext context, Future<void> change) async {
    try {
      await change;
    } catch (_) {
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(_translations(context).host.saveFailed)),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final labels = _translations(context).host;
    final configPath = preferences.startupConfigPath;
    return ListenableBuilder(
      listenable: preferences,
      builder: (context, _) => Card(
        child: Column(
          children: [
            ListTile(
              title: Text(labels.startupEntry),
              subtitle: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(labels.startupHint),
                  if (configPath != null) ...[
                    const SizedBox(height: 4),
                    Text(
                      labels.startupConfigFile(path: configPath),
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ],
                ],
              ),
              trailing: DropdownButton<VenireEntry>(
                key: const ValueKey('venire_startup_entry'),
                value: preferences.entry ?? fallbackEntry,
                onChanged: preferences.saving
                    ? null
                    : (value) {
                        if (value != null) {
                          _save(context, preferences.setEntry(value));
                        }
                      },
                items: const [
                  DropdownMenuItem(
                    value: VenireEntry.rossi,
                    child: Text('Rossi'),
                  ),
                  DropdownMenuItem(
                    value: VenireEntry.ptilo,
                    child: Text('Ptilo'),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
