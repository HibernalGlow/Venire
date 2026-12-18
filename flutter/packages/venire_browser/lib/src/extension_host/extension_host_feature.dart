import 'dart:async';
import 'dart:convert';
import 'dart:math';

import 'package:flutter/foundation.dart';
import 'package:flutter_inappwebview/flutter_inappwebview.dart';
import 'package:otoban_browser/otoban_browser.dart';

import 'extension_bundle.dart';
import 'extension_models.dart';
import 'extension_storage.dart';

/// Callback invoked when a site extension sends a `runtime.sendMessage` call.
typedef VenireExtensionMessageHandler =
    FutureOr<Object?> Function(
      OtobanBrowserTab tab,
      String extensionId,
      Map<String, Object?> message,
    );

bool _isSafeWebUri(Uri? uri) =>
    uri != null &&
    (uri.scheme == 'http' || uri.scheme == 'https') &&
    uri.host.isNotEmpty &&
    uri.userInfo.isEmpty;

Uri? _parseNonEmptyUri(Object? raw) {
  final String text = '${raw ?? ''}'.trim();
  if (text.isEmpty) return null;
  return Uri.tryParse(text);
}

/// Pluggable site-script extension host for [VenireBrowser], modeled after
/// Fushi's `WebBrowserExtensionHostFeature` and cleanly decoupled from Fushi
/// app features.
///
/// One mounted [VenireBrowser] owns one [VenireBrowserExtensionHostFeature]
/// with its own random session [secret], tab registry, and pending RPC map.
class VenireBrowserExtensionHostFeature extends OtobanBrowserFeature {
  VenireBrowserExtensionHostFeature({
    required List<VenireBrowserExtension> extensions,
    VenireBrowserExtensionStorage? storage,
    this.onMediaReported,
    this.onMessage,
    String? secret,
  }) : _extensions = List<VenireBrowserExtension>.unmodifiable(extensions),
       _storage = storage ?? VenireBrowserExtensionStorage(),
       _ownsStorage = storage == null,
       secret = secret ?? _newSecret() {
    _rebuildBundle();
    _storageSubscription = _storage.changes.listen(_broadcastStorageChange);
  }

  List<VenireBrowserExtension> _extensions;
  final VenireBrowserExtensionStorage _storage;
  final bool _ownsStorage;
  final ValueChanged<OtobanMediaCollection>? onMediaReported;
  final VenireExtensionMessageHandler? onMessage;

  /// Per-instance session secret embedded into the injected IIFE closure.
  final String secret;

  final Set<String> _enabledIds = <String>{};
  final Map<String, OtobanBrowserTab> _tabs = <String, OtobanBrowserTab>{};
  final Set<String> _tabsMissingStartScript = <String>{};
  final Map<String, Completer<Object?>> _pendingRequests =
      <String, Completer<Object?>>{};

  late final StreamSubscription<VenireExtensionStorageEvent>
  _storageSubscription;
  late String _bundle;

  int _requestSeq = 0;
  bool _disposed = false;

  /// Currently loaded extension definitions.
  List<VenireBrowserExtension> get extensions => _extensions;

  /// Replaces the active extension list and rebuilds the injected bundle.
  ///
  /// Newly created tabs receive the updated bundle via [userScripts], and
  /// existing tabs are flagged to inject the updated bundle on next load.
  void reloadExtensions(List<VenireBrowserExtension> nextExtensions) {
    if (_disposed) return;
    _extensions = List<VenireBrowserExtension>.unmodifiable(nextExtensions);
    _rebuildBundle();
    _tabsMissingStartScript.clear();
    if (_bundle.isNotEmpty) {
      _tabsMissingStartScript.addAll(_tabs.keys);
    }
  }

  void _rebuildBundle() {
    _enabledIds.clear();
    for (final VenireBrowserExtension ext in _extensions) {
      if (ext.enabled) _enabledIds.add(ext.id);
    }
    _bundle = buildVenireExtensionBundle(_extensions, secret: secret);
  }

  static String _newSecret() {
    final Random rng = Random.secure();
    return base64UrlEncode(List<int>.generate(24, (_) => rng.nextInt(256)));
  }

  @override
  String get id => 'venire_extension_host';

  @override
  bool get available => _bundle.isNotEmpty;

  @visibleForTesting
  String get bundleSource => _bundle;

  @override
  List<UserScript> userScripts() {
    if (_disposed || _bundle.isEmpty) return const <UserScript>[];
    return <UserScript>[
      UserScript(
        groupName: id,
        source: _bundle,
        injectionTime: UserScriptInjectionTime.AT_DOCUMENT_START,
        forMainFrameOnly: true,
      ),
    ];
  }

  @override
  void onWebViewCreated(
    OtobanBrowserTab tab,
    InAppWebViewController controller,
  ) {
    if (_disposed) return;
    _tabs[tab.id] = tab;
    if (_bundle.isEmpty) {
      _tabsMissingStartScript.add(tab.id);
    } else {
      _tabsMissingStartScript.remove(tab.id);
    }
    controller.addJavaScriptHandler(
      handlerName: kVenireExtensionHandler,
      callback: limitOtobanPayload(
        kVenireExtensionHandler,
        kOtobanPayloadMediumMaxChars,
        (List<dynamic> args) => _onJsCall(tab, args),
      ),
    );
  }

  @override
  Future<void> onLoadStop(
    OtobanBrowserTab tab,
    InAppWebViewController controller,
    Uri? url,
  ) async {
    if (_disposed) return;
    _tabs[tab.id] = tab;
    if (!_tabsMissingStartScript.remove(tab.id) || _bundle.isEmpty) return;
    try {
      await controller.evaluateJavascript(source: _bundle);
    } catch (_) {}
  }

  @override
  void onTabClosed(OtobanBrowserTab tab) {
    _tabs.remove(tab.id);
    _tabsMissingStartScript.remove(tab.id);
  }

  @override
  void onWebViewDisposed(OtobanBrowserTab tab) {
    _tabs.remove(tab.id);
    _tabsMissingStartScript.remove(tab.id);
  }

  Future<Object?> _onJsCall(OtobanBrowserTab tab, List<dynamic> args) async {
    if (_disposed || args.isEmpty) return null;
    final Object? raw = args.first;
    if (raw is! Map) return null;
    return handleCall(tab, Map<String, Object?>.from(raw));
  }

  /// Processes a single page -> Dart bridge call. Exposed for unit testing.
  @visibleForTesting
  Future<Object?> handleCall(
    OtobanBrowserTab tab,
    Map<String, Object?> body,
  ) async {
    if (_disposed) return null;
    if (body['secret'] != secret) return null;
    final Object? rawExtId = body['extensionId'];
    if (rawExtId is! String || !_enabledIds.contains(rawExtId)) return null;

    switch (body['op']) {
      case 'storageGet':
        final Object? keys = body['keys'];
        final List<String>? keyList = keys is List
            ? <String>[for (final Object? k in keys) '$k']
            : null;
        return _storage.get(rawExtId, keyList);

      case 'storageSet':
        if (tab.incognito) return false;
        final Object? items = body['items'];
        if (items is! Map) return false;
        return _storage.set(rawExtId, Map<String, Object?>.from(items));

      case 'storageRemove':
        if (tab.incognito) return null;
        final Object? keys = body['keys'];
        if (keys is! List) return null;
        await _storage.remove(rawExtId, <String>[
          for (final Object? k in keys) '$k',
        ]);
        return null;

      case 'sendMedia':
        final Object? payload = body['payload'];
        if (payload is! Map) return false;
        return _handleSendMedia(tab, Map<String, Object?>.from(payload));

      case 'message':
        final Object? message = body['message'];
        if (message is! Map || onMessage == null) return null;
        return await onMessage!(tab, rawExtId, Map<String, Object?>.from(message));

      case 'reply':
        final Completer<Object?>? completer = _pendingRequests.remove(
          '${body['id']}',
        );
        if (completer != null && !completer.isCompleted) {
          completer.complete(body['response']);
        }
        return null;
    }
    return null;
  }

  bool _handleSendMedia(OtobanBrowserTab tab, Map<String, Object?> payload) {
    final ValueChanged<OtobanMediaCollection>? sink = onMediaReported;
    if (sink == null || _disposed) return false;

    final Uri? pageUri = _parseNonEmptyUri(payload['pageUrl']) ?? tab.url;
    if (!_isSafeWebUri(pageUri)) return false;
    final String pageTitle =
        '${payload['pageTitle'] ?? tab.title}'.trim();
    final Uri? referer = _parseNonEmptyUri(payload['referer']) ?? pageUri;
    final Uri? safeReferer = _isSafeWebUri(referer) ? referer : pageUri;

    final Object? rawItems = payload['items'];
    if (rawItems is! List || rawItems.isEmpty) return false;

    final List<OtobanMediaItem> items = <OtobanMediaItem>[];
    for (final Object? entry in rawItems) {
      if (entry is! Map) continue;
      final Uri? uri = _parseNonEmptyUri(entry['url']);
      if (!_isSafeWebUri(uri)) continue;
      final String kind = '${entry['type'] ?? 'image'}'.toLowerCase();
      final OtobanMediaType type = kind == 'video'
          ? OtobanMediaType.video
          : OtobanMediaType.image;
      final Uri? poster = _parseNonEmptyUri(entry['poster']);
      final String? mimeType = entry['mimeType'] is String
          ? (entry['mimeType'] as String).trim()
          : null;

      // Strip any page-supplied Cookie header; cookies are resolved solely by
      // VenireBrowser._deliver per resource URL inside the session scope.
      final Map<String, String> safeHeaders = <String, String>{};
      final Object? rawHeaders = entry['headers'];
      if (rawHeaders is Map) {
        for (final MapEntry<Object?, Object?> h in rawHeaders.entries) {
          final String k = '${h.key ?? ''}'.trim();
          final String v = '${h.value ?? ''}'.trim();
          if (k.isEmpty || v.isEmpty) continue;
          if (k.toLowerCase() == 'cookie') continue;
          safeHeaders[k] = v;
        }
      }

      items.add(
        OtobanMediaItem(
          uri: uri!,
          type: type,
          pageUri: pageUri!,
          pageTitle: pageTitle,
          referer: safeReferer,
          poster: _isSafeWebUri(poster) ? poster : null,
          mimeType: mimeType?.isEmpty == true ? null : mimeType,
          headers: safeHeaders,
        ),
      );
    }

    if (items.isEmpty) return false;
    sink(
      OtobanMediaCollection(
        pageUri: pageUri!,
        pageTitle: pageTitle,
        referer: safeReferer,
        items: items,
      ),
    );
    return true;
  }

  /// Dispatches a `runtime.onMessage` request to [extensionId] running inside
  /// [tab] and awaits its reply (or `null` on timeout / unavailable WebView).
  Future<Object?> request(
    OtobanBrowserTab tab,
    String extensionId,
    Map<String, Object?> message, {
    Duration timeout = const Duration(seconds: 3),
  }) async {
    if (_disposed || !_enabledIds.contains(extensionId)) return null;
    final InAppWebViewController? controller = tab.controller;
    if (controller == null) return null;

    final String reqId = 'r${++_requestSeq}';
    final Completer<Object?> completer = Completer<Object?>();
    _pendingRequests[reqId] = completer;

    final String script =
        'window.__venireExtHost && window.__venireExtHost.dispatch('
        '${jsonEncode(secret)}, ${jsonEncode(extensionId)}, '
        '${jsonEncode(reqId)}, ${jsonEncode(message)});';
    try {
      await controller.evaluateJavascript(source: script);
      return await completer.future.timeout(timeout);
    } catch (_) {
      return null;
    } finally {
      _pendingRequests.remove(reqId);
    }
  }

  void _broadcastStorageChange(VenireExtensionStorageEvent event) {
    if (_disposed || event.changes.isEmpty) return;
    if (!_enabledIds.contains(event.extensionId)) return;
    final String script =
        'window.__venireExtHost && window.__venireExtHost.storageChanged('
        '${jsonEncode(secret)}, ${jsonEncode(event.extensionId)}, '
        '${jsonEncode(venireExtensionChangesToJson(event.changes))});';
    for (final OtobanBrowserTab tab in _tabs.values.toList()) {
      if (tab.incognito) continue;
      final InAppWebViewController? controller = tab.controller;
      if (controller == null) continue;
      unawaited(controller.evaluateJavascript(source: script).catchError((_) => null));
    }
  }

  @override
  void dispose() {
    if (_disposed) return;
    _disposed = true;
    unawaited(_storageSubscription.cancel());
    if (_ownsStorage) {
      _storage.dispose();
    }
    _tabs.clear();
    _tabsMissingStartScript.clear();
    for (final Completer<Object?> completer in _pendingRequests.values) {
      if (!completer.isCompleted) completer.complete(null);
    }
    _pendingRequests.clear();
  }
}
