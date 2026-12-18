import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:module_ptilo/module_ptilo.dart';
import 'package:venire_window_chrome/venire_window_chrome.dart';

import 'i18n/strings.g.dart';

VenireTitleBarStyle workspaceTitleStyle(
  PtiloModule module,
  VenireTitleBarStyle fallback,
) {
  final initial = splitVenireTitleBarStyle(fallback);
  return resolveVenireTitleBarStyle(
    transparent: module.settingsStore.boolValue(
      ptiloTransparentTitleBarKey,
      initial.transparent,
    ),
    fused: module.settingsStore.boolValue(
      ptiloTransparentTitleBarFusedKey,
      initial.fused,
    ),
  );
}

/// Single AppKit menu and tab group state for the lifetime of the engine.
class WorkspaceWindows extends ChangeNotifier {
  WorkspaceWindows._() {
    _channel.setMethodCallHandler(_handleLayout);
  }
  static final instance = WorkspaceWindows._();
  static const _channel = MethodChannel('dev.venire/workspace_windows');
  bool canMerge = false;
  bool canDetach = false;
  Map<int, double> _insets = const {};

  Future<void> _handleLayout(MethodCall call) async {
    if (call.method != 'layout') return;
    final layout = call.arguments as Map;
    canMerge = layout['merge'] == true;
    canDetach = layout['detach'] == true;
    _insets = (layout['insets'] as Map).cast<int, double>();
    notifyListeners();
  }

  Future<int?> register(int viewId) =>
      _channel.invokeMethod<int>('register', viewId);
  Future<void> merge() => _channel.invokeMethod<void>('merge');
  Future<void> detach() => _channel.invokeMethod<void>('detach');

  double contentInset(int viewId, VenireTitleBarStyle style) {
    if (!style.hidesNativeTitleBar) return 0;
    final inset = _insets[viewId] ?? 0;
    return style.contentUnderTitleBar
        ? inset
        : (inset - VenireWindowChromeMetrics.titleBarHeight).clamp(
            0.0,
            double.infinity,
          );
  }

  List<PlatformMenuItem> menu(
    Locale locale,
    PtiloModule module,
    VenireTitleBarStyle fallback,
  ) {
    final labels =
        (locale.languageCode == 'zh' ? AppLocale.zhCn : AppLocale.enUs)
            .translations
            .host;
    final current = workspaceTitleStyle(module, fallback);
    final styles = {
      VenireTitleBarStyle.native: labels.nativeTitle,
      VenireTitleBarStyle.transparent: labels.transparentTitle,
      VenireTitleBarStyle.fused: labels.fusedTitle,
    };
    return [
      PlatformMenuItem(
        label: labels.mergeWindows,
        onSelected: canMerge ? merge : null,
      ),
      PlatformMenuItem(
        label: labels.detachWindow,
        onSelected: canDetach ? detach : null,
      ),
      PlatformMenu(
        label: labels.titleBar,
        menus: [
          for (final entry in styles.entries)
            PlatformMenuItem(
              label: '${entry.key == current ? '✓ ' : '    '}${entry.value}',
              onSelected: () {
                final split = splitVenireTitleBarStyle(entry.key);
                module.settingsStore.setValues({
                  ptiloTransparentTitleBarKey: split.transparent,
                  ptiloTransparentTitleBarFusedKey: split.fused,
                });
              },
            ),
        ],
      ),
    ];
  }
}
