import 'dart:async';
import 'dart:io';

import 'package:material_ui/material_ui.dart';
import 'package:otoban_browser/otoban_browser.dart';
import 'package:venire_design_system/venire_design_system.dart';

import 'browser_strings.dart';
import 'src/extension_host/extension_host_feature.dart';
import 'src/extension_host/extension_manager_page.dart';
import 'src/extension_host/extension_models.dart';
import 'src/extension_host/extension_storage.dart';
import 'src/extension_host/freya_extension_loader.dart';
import 'src/extension_host/freya_extension_storage_backend.dart';
import 'src/venire_browser_icons.dart';

export 'browser_strings.dart' show browserDownloadResult, browserLabel;
export 'src/extension_host/beidewu_site_extension.dart'
    show
        buildBeidewuSiteExtension,
        kBeidewuAdapterJs,
        kBeidewuCleanupCss,
        kBeidewuExtensionId;
export 'src/extension_host/extension_bundle.dart'
    show
        buildVenireExtensionBundle,
        kVenireExtensionHandler,
        kVenireExtensionInstalledFlag;
export 'src/extension_host/extension_host_feature.dart'
    show VenireBrowserExtensionHostFeature, VenireExtensionMessageHandler;
export 'src/extension_host/extension_manager_page.dart'
    show VenireBrowserExtensionsPage, openVenireBrowserExtensionsManager;
export 'src/extension_host/extension_manager_service.dart'
    show
        VenireBrowserExtensionManager,
        VenireExtensionHttpFetcher,
        VenireInstalledExtensionRecord,
        compareVenireExtensionVersions;
export 'src/extension_host/extension_models.dart'
    show
        VenireBrowserExtension,
        VenireExtensionRunAt,
        isValidVenireExtensionId,
        parseVenireExtensionMatchPattern,
        venireExtensionMatchHost,
        venireExtensionMatchesUri;
export 'src/extension_host/extension_storage.dart'
    show
        MemoryVenireExtensionStorageBackend,
        VenireBrowserExtensionStorage,
        VenireExtensionStorageBackend,
        VenireExtensionStorageChange,
        VenireExtensionStorageEvent,
        venireExtensionChangesToJson;
export 'src/extension_host/freya_extension_loader.dart'
    show
        kFreyaBrowserExtensionsSubpath,
        loadFreyaBrowserExtensions,
        loadFreyaBrowserExtensionsSync,
        resolveFreyaBrowserExtensionsDir;
export 'src/extension_host/freya_extension_storage_backend.dart'
    show
        FreyaVenireExtensionStorageBackend,
        kFreyaBrowserExtensionStorageSubpath,
        resolveFreyaBrowserExtensionStorageDir,
        resolveFreyaRootDirectory;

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

List<VenireBrowserExtension> _mergeExtensions(
  List<VenireBrowserExtension> fromDisk,
  List<VenireBrowserExtension> explicit,
) {
  if (fromDisk.isEmpty) return explicit;
  if (explicit.isEmpty) return fromDisk;
  final Set<String> overrideIds = <String>{for (final e in explicit) e.id};
  return <VenireBrowserExtension>[
    for (final e in fromDisk)
      if (!overrideIds.contains(e.id)) e,
    ...explicit,
  ];
}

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
    this.extensions = const <VenireBrowserExtension>[],
    this.extensionStorage,
    this.onExtensionMessage,
    this.loadFreyaExtensions = true,
    this.freyaExtensionsDir,
    this.showExtensionsButton = true,
  });

  final Uri? initialUrl;
  final Object? navigationId;
  final ValueChanged<OtobanMediaCollection> onSendToReader;
  final VoidCallback? onRequestExitBrowser;
  final OtobanTabWebViewBuilder? webViewBuilder;
  final Widget? toolbarTrailing;
  final OtobanCookieHeaderLookup cookieLookup;
  final List<VenireBrowserExtension> extensions;
  final VenireBrowserExtensionStorage? extensionStorage;
  final VenireExtensionMessageHandler? onExtensionMessage;

  /// Whether to also load MV3 extension folders from Freya's Venire plugin
  /// directory (`~/.freya/projects/venire/plugins/browser_extensions/extensions`).
  final bool loadFreyaExtensions;

  /// Optional directory override for [loadFreyaExtensions] (useful in tests).
  final Directory? freyaExtensionsDir;

  /// Whether to show the Extensions Manager button in the browser toolbar.
  final bool showExtensionsButton;

  @override
  State<VenireBrowser> createState() => _VenireBrowserState();
}

class _VenireBrowserState extends State<VenireBrowser> {
  List<VenireBrowserExtension> _resolveEffectiveExtensions() =>
      _mergeExtensions(
        widget.loadFreyaExtensions
            ? loadFreyaBrowserExtensionsSync(
                extensionsDir: widget.freyaExtensionsDir,
              )
            : const <VenireBrowserExtension>[],
        widget.extensions,
      );

  late final VenireBrowserExtensionStorage? _ownedExtensionStorage =
      widget.extensionStorage == null
      ? VenireBrowserExtensionStorage(
          backend: FreyaVenireExtensionStorageBackend(),
        )
      : null;

  late final VenireBrowserExtensionHostFeature _extensionHost =
      VenireBrowserExtensionHostFeature(
        extensions: _resolveEffectiveExtensions(),
        storage: widget.extensionStorage ?? _ownedExtensionStorage,
        onMediaReported: (selection) => unawaited(_deliver(selection)),
        onMessage: widget.onExtensionMessage,
      );

  late final _controller = OtobanBrowserController(
    strings: browserStrings(context),
    mediaScanner: const OtobanMediaScanner(
      options: OtobanMediaScanOptions(includeCookies: false),
    ),
    preferences: OtobanBrowserPreferences(
      fullscreenTakeover: false,
      fullscreenAutoRotate: false,
    ),
    extraFeatures: <OtobanBrowserFeature>[_extensionHost],
  )..openTab(_webAddress(widget.initialUrl) ? widget.initialUrl : null);

  void _reloadExtensions() {
    if (!mounted) return;
    _extensionHost.reloadExtensions(_resolveEffectiveExtensions());
    setState(() {});
  }

  @override
  void didUpdateWidget(VenireBrowser oldWidget) {
    super.didUpdateWidget(oldWidget);
    if ((oldWidget.initialUrl != widget.initialUrl ||
            oldWidget.navigationId != widget.navigationId) &&
        _webAddress(widget.initialUrl)) {
      _controller.openTab(widget.initialUrl);
    }
    if (oldWidget.extensions != widget.extensions ||
        oldWidget.loadFreyaExtensions != widget.loadFreyaExtensions ||
        oldWidget.freyaExtensionsDir != widget.freyaExtensionsDir) {
      _extensionHost.reloadExtensions(_resolveEffectiveExtensions());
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
    _ownedExtensionStorage?.dispose();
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
          downloadOnSend: selection.downloadOnSend,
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

  Widget? _buildToolbarTrailing(BuildContext context) {
    if (!widget.showExtensionsButton) return widget.toolbarTrailing;
    final bool isZh = Localizations.localeOf(context).languageCode == 'zh';
    final Widget extBtn = IconButton(
      key: const Key('venire_browser_extensions_button'),
      tooltip: isZh ? '站点扩展' : 'Extensions',
      visualDensity: VisualDensity.compact,
      onPressed: () {
        unawaited(
          openVenireBrowserExtensionsManager(
            context,
            extensionsDir: widget.freyaExtensionsDir,
            onChanged: _reloadExtensions,
          ),
        );
      },
      icon: const GlyphIcon(AppGlyphs.puzzle, size: 18),
    );
    if (widget.toolbarTrailing == null) return extBtn;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: <Widget>[extBtn, widget.toolbarTrailing!],
    );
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
    toolbarTrailing: _buildToolbarTrailing(context),
  );
}
