import 'package:flutter/widgets.dart';

/// Result of attempting to present a shared UI component through an external
/// panel host (for example, NSH).
final class VenireExternalPanelResult {
  const VenireExternalPanelResult.submitted(this.data) : handled = true;
  const VenireExternalPanelResult.canceled() : handled = true, data = null;
  const VenireExternalPanelResult.fallback() : handled = false, data = null;

  /// `true` when the external host handled the session (submitted or canceled).
  /// `false` instructs the caller to seamlessly fall back to its Flutter UI.
  final bool handled;

  /// Non-null when the user submitted changes.
  final Map<String, Object?>? data;
}

typedef VenireExternalPanelOpener =
    Future<VenireExternalPanelResult> Function(
      BuildContext context, {
      required String component,
      required Map<String, Object?> payload,
      required String title,
      required String cancel,
    });

/// Single shared external UI host bridge for all `venire_design_system`
/// components. Installed once by the shell (e.g. `NshComponentHost.install()`),
/// so adding new NSH components never adds new globals or flags.
abstract final class VenireExternalPanelHost {
  static VenireExternalPanelOpener? opener;

  static Future<VenireExternalPanelResult> open(
    BuildContext context, {
    required String component,
    required Map<String, Object?> payload,
    required String title,
    required String cancel,
  }) async {
    final fn = opener;
    if (fn == null) return const VenireExternalPanelResult.fallback();
    return fn(
      context,
      component: component,
      payload: payload,
      title: title,
      cancel: cancel,
    );
  }
}
