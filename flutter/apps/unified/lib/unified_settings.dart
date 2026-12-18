import 'package:flutter/material.dart';
import 'package:flutter/foundation.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';

import 'workspace_windows.dart';

import 'package:venire_design_system/venire_design_system.dart';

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
      CalmToast.show(
        context,
        title: _translations(context).host.saveFailed,
        tone: CalmTone.danger,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final labels = _translations(context).host;
    final service = VenireShellScope.maybeOf(context)?.windowService;
    final windows =
        !kIsWeb &&
            defaultTargetPlatform == TargetPlatform.macOS &&
            service?.mode == VenireWindowMode.desktopMultiWindow
        ? WorkspaceWindows.instance
        : null;
    final configPath = preferences.startupConfigPath;
    final scheme = Theme.of(context).colorScheme;
    return ListenableBuilder(
      listenable: preferences,
      builder: (context, _) {
        final current = preferences.entry ?? fallbackEntry;
        final currentLabel = current == VenireEntry.rossi ? 'Rossi' : 'Ptilo';
        return VenireSurfaceCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              if (windows != null && service != null)
                ListenableBuilder(
                  listenable: windows,
                  builder: (context, _) => ListTile(
                    title: Text(labels.manageWindows),
                    subtitle: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(labels.windowsHint),
                        Wrap(
                          spacing: 6,
                          children: [
                            for (final entry in const {
                              'rossi': 'Rossi',
                              'ptilo': 'Ptilo',
                            }.entries)
                              TextButton(
                                onPressed: () =>
                                    service.openModuleWindow(entry.key),
                                child: Text(entry.value),
                              ),
                            TextButton(
                              onPressed: windows.canMerge
                                  ? windows.merge
                                  : null,
                              child: Text(labels.mergeWindows),
                            ),
                            TextButton(
                              onPressed: windows.canDetach
                                  ? windows.detach
                                  : null,
                              child: Text(labels.detachWindow),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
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
                trailing: VenireMoreMenuButton(
                  key: const ValueKey('venire_startup_entry'),
                  enabled: !preferences.saving,
                  itemsBuilder: (_) => [
                    VenireMoreMenuItem(
                      label: 'Rossi',
                      checked: current == VenireEntry.rossi,
                      onPressed: () => _save(
                        context,
                        preferences.setEntry(VenireEntry.rossi),
                      ),
                    ),
                    VenireMoreMenuItem(
                      label: 'Ptilo',
                      checked: current == VenireEntry.ptilo,
                      onPressed: () => _save(
                        context,
                        preferences.setEntry(VenireEntry.ptilo),
                      ),
                    ),
                  ],
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 8,
                    ),
                    decoration: BoxDecoration(
                      color: scheme.surfaceContainerHigh,
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(
                        color: scheme.outlineVariant.withValues(alpha: 0.6),
                      ),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          currentLabel,
                          style: Theme.of(context).textTheme.labelLarge
                              ?.copyWith(fontWeight: FontWeight.w600),
                        ),
                        const SizedBox(width: 6),
                        GlyphIcon(
                          AppGlyphs.chevronDown,
                          size: 16,
                          color: scheme.onSurfaceVariant,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}
