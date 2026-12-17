import 'dart:async';

import 'package:flutter/material.dart';
import 'package:otoban_browser/otoban_browser.dart';

import 'browser_strings.dart';
import 'src/venire_browser_icons.dart';

export 'browser_strings.dart' show browserLabel;

export 'package:otoban_browser/otoban_browser.dart'
    show
        OtobanCookieHeaderLookup,
        OtobanMediaCollection,
        OtobanMediaItem,
        OtobanMediaType,
        OtobanTabWebViewBuilder,
        otobanWebViewCookieLookup;

bool _webAddress(Uri? value) =>
    value != null &&
    (value.scheme == 'https' || value.scheme == 'http') &&
    value.host.isNotEmpty &&
    value.userInfo.isEmpty;

Uri? browserSelectionTarget(String input) {
  final text = input.trim();
  if (text.isEmpty || text.contains(RegExp(r'[\x00-\x1f]'))) return null;
  final parsed = parseOtobanBrowserAddress(text);
  if (parsed != null) return _webAddress(parsed) ? parsed : null;
  if (RegExp(r'^[a-zA-Z][a-zA-Z0-9+.-]*:').hasMatch(text)) return null;
  return resolveOtobanBrowserInput(text, OtobanSearchEngine.google);
}

/// Keep native edit actions. Resolve locally and navigate only on explicit tap.
EditableTextContextMenuBuilder browserTextMenu({
  required String label,
  required ValueChanged<Uri> onOpen,
}) => (context, editable) {
  final value = editable.textEditingValue;
  final selection = value.selection;
  final target =
      editable.widget.obscureText ||
          !selection.isValid ||
          selection.end > value.text.length
      ? null
      : browserSelectionTarget(selection.textInside(value.text));
  return AdaptiveTextSelectionToolbar.buttonItems(
    anchors: editable.contextMenuAnchors,
    buttonItems: [
      ...editable.contextMenuButtonItems,
      if (target != null)
        ContextMenuButtonItem(
          label: label,
          onPressed: () {
            if (!editable.mounted) return;
            editable.hideToolbar();
            onOpen(target);
          },
        ),
    ],
  );
};

/// One mounted panel owns one browser. Never bind a selection to a global
/// "current" workspace: the user can change focus while the picker is open.
class VenireBrowser extends StatefulWidget {
  const VenireBrowser({
    super.key,
    this.initialUrl,
    this.navigationId,
    required this.onSendToReader,
    this.onRequestExitBrowser,
    this.webViewBuilder,
    this.toolbarTrailing,
    this.cookieLookup = otobanWebViewCookieLookup,
  });

  final Uri? initialUrl;
  final Object? navigationId;
  final ValueChanged<OtobanMediaCollection> onSendToReader;
  final VoidCallback? onRequestExitBrowser;
  final OtobanTabWebViewBuilder? webViewBuilder;
  final Widget? toolbarTrailing;
  final OtobanCookieHeaderLookup cookieLookup;

  @override
  State<VenireBrowser> createState() => _VenireBrowserState();
}

class _VenireBrowserState extends State<VenireBrowser> {
  late final _controller = OtobanBrowserController(
    strings: browserStrings(context),
    mediaScanner: const OtobanMediaScanner(
      options: OtobanMediaScanOptions(includeCookies: false),
    ),
    preferences: OtobanBrowserPreferences(
      fullscreenTakeover: false,
      fullscreenAutoRotate: false,
    ),
  )..openTab(_webAddress(widget.initialUrl) ? widget.initialUrl : null);

  @override
  void didUpdateWidget(VenireBrowser oldWidget) {
    super.didUpdateWidget(oldWidget);
    if ((oldWidget.initialUrl != widget.initialUrl ||
            oldWidget.navigationId != widget.navigationId) &&
        _webAddress(widget.initialUrl)) {
      _controller.openTab(widget.initialUrl);
    }
  }

  @override
  void dispose() {
    for (final selection in _pending) {
      selection.release();
    }
    _pending.clear();
    _controller.dispose();
    _controller.preferences.dispose();
    super.dispose();
  }

  final _pending = <OtobanMediaCollection>{};

  Future<void> _deliver(OtobanMediaCollection selection) async {
    if (!mounted || selection.isReleased || selection.isEmpty) {
      selection.release();
      return;
    }
    // Avoid the upstream scanner's origin cache. A path-scoped Cookie may
    // be valid for just one of several selected assets on the same host.
    _pending.add(selection);
    final items = <OtobanMediaItem>[];
    var transferred = false;
    try {
      for (final item in selection.items) {
        if (!_webAddress(item.uri)) continue;
        final cookie = await widget.cookieLookup(item.uri);
        if (!mounted || selection.isReleased) return;
        items.add(
          item.copyWith(
            headers: {
              for (final e in item.headers.entries)
                if (e.key.toLowerCase() != 'cookie') e.key: e.value,
              if (cookie != null && cookie.isNotEmpty) 'Cookie': cookie,
            },
          ),
        );
      }
      if (items.isEmpty) return;
      widget.onSendToReader(
        OtobanMediaCollection(
          pageUri: selection.pageUri,
          pageTitle: selection.pageTitle,
          referer: selection.referer,
          items: items,
        ),
      );
      transferred = true;
    } finally {
      if (!transferred) {
        for (final item in items) {
          item.release();
        }
      }
      _pending.remove(selection);
      selection.release();
    }
  }

  @override
  Widget build(BuildContext context) => OtobanBrowser(
    controller: _controller,
    strings: browserStrings(context),
    initialUrl: _controller.activeTab?.url ?? Uri.parse('about:blank'),
    incognitoAvailable: false,
    cookieHeaderLookup: (_) async => null,
    onSendToReader: (selection) => unawaited(_deliver(selection)),
    onRequestExitBrowser: () {
      if (mounted) widget.onRequestExitBrowser?.call();
    },
    iconBuilder: buildVenireBrowserIcon,
    webViewBuilder: widget.webViewBuilder,
    toolbarTrailing: widget.toolbarTrailing,
  );
}
