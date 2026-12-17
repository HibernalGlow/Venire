/// Web media source classification, request header sanitization, and
/// untransferable browser boundary checks (blob:/mediastream:/DRM/MSE).
library;

import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';

import 'package:venire_media_player/src/model/video_media_kind.dart';

/// Canonical media category for extracted webpage media.
enum WebMediaKind { image, animatedImage, video, unknown }

/// Reasons an extracted webpage media source cannot be handed off for
/// out-of-tab playback by Rossi, Fushi, or the loopback WebView fallback.
enum WebMediaTransferRejection {
  empty,
  blobUrl,
  mediaStreamUrl,
  dataUrl,
  drmProtected,
  mseOnly,
  unsupportedScheme,
}

/// Classification and transferability assessment for a webpage media source.
@immutable
class WebMediaSourceAssessment {
  const WebMediaSourceAssessment({
    required this.normalizedUrl,
    required this.kind,
    required this.transferable,
    required this.isHls,
    required this.supportsWebViewFallback,
    this.rejection,
    this.resolvedExtension,
    this.resolvedMimeType,
    this.sanitizedHeaders = const <String, String>{},
  });

  final String normalizedUrl;
  final WebMediaKind kind;
  final bool transferable;
  final bool isHls;
  final bool supportsWebViewFallback;
  final WebMediaTransferRejection? rejection;
  final String? resolvedExtension;
  final String? resolvedMimeType;
  final Map<String, String> sanitizedHeaders;

  bool get isPlayableVideo => transferable && kind == WebMediaKind.video;

  bool get isReusableImage =>
      transferable &&
      (kind == WebMediaKind.image || kind == WebMediaKind.animatedImage);
}

const Set<String> _nativeStreamSchemes = <String>{
  'http',
  'https',
  'rtsp',
  'rtmp',
  'rtmps',
  'mms',
  'udp',
  'rtp',
};

const Set<String> _hlsMimeTypes = <String>{
  'application/vnd.apple.mpegurl',
  'application/x-mpegurl',
  'audio/mpegurl',
  'audio/x-mpegurl',
};

const Set<String> _drmMimeTypes = <String>{
  'application/vnd.apple.fps',
  'application/vnd.ms-playready.initiator+xml',
  'application/x-widevine',
};

final RegExp _hlsDrmKeyTagPattern = RegExp(
  r'^#EXT-X-(?:SESSION-)?KEY:.*$',
  caseSensitive: false,
);

/// Normalizes a MIME content type string (stripping `; parameters`).
String? normalizeMimeType(String? raw) {
  if (raw == null) return null;
  final trimmed = raw.trim().toLowerCase();
  if (trimmed.isEmpty) return null;
  final semi = trimmed.indexOf(';');
  final base = (semi < 0 ? trimmed : trimmed.substring(0, semi)).trim();
  return base.isEmpty ? null : base;
}

/// Returns `true` when [mimeType] identifies an HLS playlist.
bool isHlsMimeType(String? mimeType) {
  final normalized = normalizeMimeType(mimeType);
  return normalized != null && _hlsMimeTypes.contains(normalized);
}

/// Returns `true` when an HLS playlist uses DRM key delivery/encryption
/// (`SAMPLE-AES*`, `skd://`, FairPlay, Widevine, or PlayReady).
///
/// Standard cleartext-key `METHOD=AES-128` playlists are NOT DRM and return `false`.
bool isDrmHlsPlaylist(String playlist) {
  for (final line in const LineSplitter().convert(playlist)) {
    final trimmed = line.trim();
    if (!_hlsDrmKeyTagPattern.hasMatch(trimmed)) continue;
    final upper = trimmed.toUpperCase();
    if (upper.contains('METHOD=SAMPLE-AES')) return true;
    if (upper.contains('SKD://')) return true;
    if (upper.contains('COM.APPLE.STREAMINGKEYDELIVERY') ||
        upper.contains('EDEF8BA9-79D6-4ACE-A3C8-27DCD51D21ED') ||
        upper.contains('9A04F079-9840-4286-AB92-E65BE0885F95') ||
        upper.contains('E2719D58-A985-B3C9-781A-B030AF78D30E') ||
        upper.contains('COM.MICROSOFT.PLAYREADY')) {
      return true;
    }
  }
  return false;
}

/// Headers permitted when forwarding webpage credentials/context to the active
/// Rossi Reader playback session.
const Set<String> readerSessionAllowedHeaders = <String>{
  'user-agent',
  'referer',
  'cookie',
};

/// Returns `true` when [cookieDomain] authorizes sending a cookie to [host]
/// according to RFC 6265 host/domain matching boundaries.
bool cookieDomainMatchesHost(
  String cookieDomain,
  String host, {
  bool hostOnly = false,
}) {
  final rawDomain = cookieDomain.trim().toLowerCase();
  final normHost = host.trim().toLowerCase();
  if (rawDomain.isEmpty ||
      normHost.isEmpty ||
      _containsControlChars(rawDomain) ||
      _containsControlChars(normHost)) {
    return false;
  }
  final effectiveHostOnly = hostOnly && !rawDomain.startsWith('.');
  final normDomain = rawDomain.startsWith('.')
      ? rawDomain.substring(1)
      : rawDomain;
  if (normDomain.isEmpty || normDomain.contains('/') || normDomain.contains(':')) {
    return false;
  }
  if (normHost == normDomain) return true;
  if (effectiveHostOnly) return false;
  if (InternetAddress.tryParse(normHost) != null ||
      InternetAddress.tryParse(normDomain) != null) {
    return false;
  }
  if (!normDomain.contains('.')) return false;
  return normHost.endsWith('.$normDomain');
}

/// Sanitizes extracted browser headers and optionally supplies a safe
/// `Referer` from [fallbackReferer] (stripping credentials and fragments).
///
/// When [readerSessionOnly] is `true`, only `User-Agent`, `Referer`, and
/// `Cookie` are preserved, and `Cookie` is dropped if [mediaUri] +
/// [cookieOriginHost] fail [cookieDomainMatchesHost].
Map<String, String> sanitizeMediaRequestHeaders(
  Map<String, String> headers, {
  String? fallbackReferer,
  bool readerSessionOnly = false,
  Uri? mediaUri,
  String? cookieOriginHost,
}) {
  final result = <String, String>{};
  final lowerKeyMap = <String, String>{};

  void putHeader(String key, String value) {
    final cleanKey = key.trim();
    final cleanValue = value.trim();
    if (cleanKey.isEmpty || cleanValue.isEmpty) return;
    if (_containsControlChars(cleanKey) || _containsControlChars(cleanValue)) {
      return;
    }
    final lower = cleanKey.toLowerCase();
    if (readerSessionOnly && !readerSessionAllowedHeaders.contains(lower)) {
      return;
    }
    if (lower == 'cookie' &&
        mediaUri != null &&
        cookieOriginHost != null &&
        !cookieDomainMatchesHost(cookieOriginHost, mediaUri.host)) {
      return;
    }
    final existingKey = lowerKeyMap[lower];
    if (existingKey != null && existingKey != cleanKey) {
      result.remove(existingKey);
    }
    lowerKeyMap[lower] = cleanKey;
    result[cleanKey] = cleanValue;
  }

  for (final entry in headers.entries) {
    putHeader(entry.key, entry.value);
  }

  if (!lowerKeyMap.containsKey('referer') && fallbackReferer != null) {
    final sanitizedReferer = sanitizeRefererUrl(fallbackReferer);
    if (sanitizedReferer != null) {
      putHeader('Referer', sanitizedReferer);
    }
  }
  return Map<String, String>.unmodifiable(result);
}

/// Builds an in-memory, domain-scoped `User-Agent`/`Referer`/`Cookie` header
/// map for a Rossi Reader session without persisting anything to disk or logs.
Map<String, String> buildScopedReaderSessionHeaders({
  required Uri mediaUri,
  String? userAgent,
  String? referer,
  String? Function(Uri mediaUri)? readInMemoryCookieForUri,
  Map<String, String> sourceHeaders = const <String, String>{},
  String? cookieDomain,
}) {
  if ((mediaUri.scheme != 'http' && mediaUri.scheme != 'https') ||
      mediaUri.host.isEmpty ||
      mediaUri.userInfo.isNotEmpty) {
    return const <String, String>{};
  }
  final merged = <String, String>{...sourceHeaders};
  if (userAgent != null && userAgent.trim().isNotEmpty) {
    merged['User-Agent'] = userAgent;
  }
  if (readInMemoryCookieForUri != null) {
    final scopedCookie = readInMemoryCookieForUri(mediaUri);
    if (scopedCookie != null && scopedCookie.trim().isNotEmpty) {
      merged['Cookie'] = scopedCookie;
    } else {
      merged.removeWhere((k, _) => k.toLowerCase() == 'cookie');
    }
  }
  return sanitizeMediaRequestHeaders(
    merged,
    fallbackReferer: referer,
    readerSessionOnly: true,
    mediaUri: mediaUri,
    cookieOriginHost: cookieDomain,
  );
}

/// Resolves per-resource HTTP headers by combining optional collection headers
/// with resource-specific overrides and enforcing domain-scoped Cookie bounds.
///
/// When [resourceHeaders] supplies headers for this URL or
/// [allowCollectionCookies] is `false`, any `Cookie` header in
/// [collectionHeaders] is excluded so collection-wide headers never leak a
/// domain cookie onto unrelated origins in mixed-origin pages.
Map<String, String> resolveResourceMediaHeaders({
  required String mediaUrl,
  Map<String, String> collectionHeaders = const <String, String>{},
  Map<String, String>? resourceHeaders,
  String? cookieDomain,
  bool allowCollectionCookies = true,
}) {
  final uri = Uri.tryParse(mediaUrl.trim());
  if (uri == null ||
      (uri.scheme != 'http' && uri.scheme != 'https') ||
      uri.host.isEmpty ||
      uri.userInfo.isNotEmpty) {
    return const <String, String>{};
  }
  final merged = <String, String>{};
  final allowCollectionCookie =
      allowCollectionCookies && resourceHeaders == null;
  for (final entry in collectionHeaders.entries) {
    if (!allowCollectionCookie && entry.key.trim().toLowerCase() == 'cookie') {
      continue;
    }
    merged[entry.key] = entry.value;
  }
  if (resourceHeaders != null) {
    final sanitizedOverride = sanitizeMediaRequestHeaders(
      resourceHeaders,
      mediaUri: uri,
      cookieOriginHost: cookieDomain,
    );
    for (final entry in sanitizedOverride.entries) {
      merged[entry.key] = entry.value;
    }
  }
  return sanitizeMediaRequestHeaders(
    merged,
    mediaUri: uri,
    cookieOriginHost: cookieDomain,
  );
}

/// Session-scoped, strictly in-memory store for per-URL `User-Agent`,
/// `Referer`, and domain-matched `Cookie` credentials across mixed-origin
/// webpage media in a single Rossi Reader session.
///
/// Never persists credentials to SharedPreferences, favorites, download logs, or
/// console/diagnostic output, and releases all entries when bound to
/// `ReaderSessionDelegate.onReaderClosed`.
final class WebMediaSessionCredentials {
  final Map<String, Map<String, String>> _entries =
      <String, Map<String, String>>{};

  bool get isEmpty => _entries.isEmpty;

  int get length => _entries.length;

  /// Records in-memory `User-Agent`/`Referer`/`Cookie` headers scoped to [url].
  ///
  /// Non-HTTP(S) URLs and `Cookie` values whose [cookieDomain] does not match
  /// [url]'s host are discarded without persistence.
  void setForUrl(
    String url, {
    String? userAgent,
    String? referer,
    String? cookie,
    String? cookieDomain,
    Map<String, String> headers = const <String, String>{},
  }) {
    final uri = _parseCredentialUri(url);
    if (uri == null) return;
    final combined = <String, String>{...headers};
    if (cookie != null && cookie.trim().isNotEmpty) {
      combined['Cookie'] = cookie;
    }
    final scoped = buildScopedReaderSessionHeaders(
      mediaUri: uri,
      userAgent: userAgent,
      referer: referer,
      sourceHeaders: combined,
      cookieDomain: cookieDomain,
    );
    final key = _credentialKey(uri);
    if (scoped.isEmpty) {
      _entries.remove(key);
      return;
    }
    _entries[key] = scoped;
  }

  /// Resolves per-resource `User-Agent`/`Referer`/`Cookie` headers for [url].
  Map<String, String> resolveForUrl(String url) {
    final uri = _parseCredentialUri(url);
    if (uri == null) return const <String, String>{};
    return _entries[_credentialKey(uri)] ?? const <String, String>{};
  }

  /// Releases all in-memory credentials immediately when the Reader closes.
  void clear() {
    _entries.clear();
  }

  /// Wraps a `ReaderSessionDelegate.onReaderClosed` callback so closing Reader
  /// clears all in-memory webpage credentials before notifying downstream hooks.
  Future<void> Function() bindToReaderClose([
    FutureOr<void> Function()? downstreamOnReaderClosed,
  ]) => () async {
    clear();
    await downstreamOnReaderClosed?.call();
  };

  static Uri? _parseCredentialUri(String rawUrl) {
    final trimmed = rawUrl.trim();
    if (trimmed.isEmpty || detectUntransferableSource(trimmed) != null) {
      return null;
    }
    final uri = Uri.tryParse(trimmed);
    if (uri == null ||
        (uri.scheme != 'http' && uri.scheme != 'https') ||
        uri.host.isEmpty ||
        uri.userInfo.isNotEmpty) {
      return null;
    }
    return uri;
  }

  static String _credentialKey(Uri uri) => uri.removeFragment().toString();
}

/// Strips userinfo and URL fragment from an HTTP(S) page URL for `Referer`.
String? sanitizeRefererUrl(String rawUrl) {
  final trimmed = rawUrl.trim();
  if (trimmed.isEmpty || _containsControlChars(trimmed)) return null;
  final uri = Uri.tryParse(trimmed);
  if (uri == null ||
      (uri.scheme != 'http' && uri.scheme != 'https') ||
      uri.host.isEmpty) {
    return null;
  }
  return Uri(
    scheme: uri.scheme,
    host: uri.host,
    port: uri.hasPort ? uri.port : null,
    path: uri.path.isEmpty ? '/' : uri.path,
    query: uri.hasQuery ? uri.query : null,
  ).toString();
}

bool _containsControlChars(String value) =>
    value.codeUnits.any((c) => c < 0x20 || c == 0x7f);

/// Classifies an extracted webpage media URL and verifies transfer boundaries.
WebMediaSourceAssessment assessWebMediaSource(
  String url, {
  String? mimeType,
  bool drmProtected = false,
  bool mseOnly = false,
  Map<String, String> headers = const <String, String>{},
  String? pageReferer,
  MediaKindOverrides overrides = MediaKindOverrides.none,
  bool allowBareLocalPath = false,
}) {
  final trimmed = url.trim();
  final cleanMime = normalizeMimeType(mimeType);
  final cleanHeaders = sanitizeMediaRequestHeaders(
    headers,
    fallbackReferer: pageReferer,
  );
  if (trimmed.isEmpty) {
    return WebMediaSourceAssessment(
      normalizedUrl: trimmed,
      kind: WebMediaKind.unknown,
      transferable: false,
      isHls: false,
      supportsWebViewFallback: false,
      rejection: WebMediaTransferRejection.empty,
      resolvedMimeType: cleanMime,
      sanitizedHeaders: cleanHeaders,
    );
  }

  final lower = trimmed.toLowerCase();
  final uri = Uri.tryParse(trimmed);
  final ext = extensionLower(trimmed);
  final kind = _resolveWebMediaKind(
    uri: uri,
    ext: ext,
    mimeType: cleanMime,
    overrides: overrides,
  );
  final isHls = ext == 'm3u8' || isHlsMimeType(cleanMime);
  final resolvedMime =
      cleanMime ??
      (ext != null ? _nonGenericMime(mimeTypeForExtension(ext)) : null);

  WebMediaTransferRejection? rejection;
  if (lower.startsWith('blob:')) {
    rejection = WebMediaTransferRejection.blobUrl;
  } else if (lower.startsWith('mediastream:')) {
    rejection = WebMediaTransferRejection.mediaStreamUrl;
  } else if (lower.startsWith('data:')) {
    rejection = WebMediaTransferRejection.dataUrl;
  } else if (lower.startsWith('skd:') ||
      drmProtected ||
      (cleanMime != null && _drmMimeTypes.contains(cleanMime))) {
    rejection = WebMediaTransferRejection.drmProtected;
  } else if (mseOnly) {
    rejection = WebMediaTransferRejection.mseOnly;
  } else {
    final hasValidHttp =
        uri != null &&
        (uri.scheme == 'http' || uri.scheme == 'https') &&
        uri.host.isNotEmpty &&
        uri.userInfo.isEmpty;
    final hasValidNativeStream =
        uri != null &&
        _nativeStreamSchemes.contains(uri.scheme) &&
        uri.scheme != 'http' &&
        uri.scheme != 'https' &&
        uri.host.isNotEmpty;
    final hasLocalFile =
        (uri != null && uri.scheme == 'file') ||
        (allowBareLocalPath &&
            !_looksLikeExplicitScheme(trimmed) &&
            File(trimmed).existsSync());
    if (!hasValidHttp && !hasValidNativeStream && !hasLocalFile) {
      rejection = WebMediaTransferRejection.unsupportedScheme;
    }
  }

  final supportsWebView =
      rejection == null &&
      ext != 'mpd' &&
      cleanMime != 'application/dash+xml' &&
      ((uri != null &&
              (uri.scheme == 'http' || uri.scheme == 'https') &&
              uri.host.isNotEmpty &&
              uri.userInfo.isEmpty) ||
          (uri != null && uri.scheme == 'file') ||
          (allowBareLocalPath && !_looksLikeExplicitScheme(trimmed)));

  return WebMediaSourceAssessment(
    normalizedUrl: trimmed,
    kind: kind,
    transferable: rejection == null,
    isHls: isHls,
    supportsWebViewFallback: supportsWebView,
    rejection: rejection,
    resolvedExtension: ext,
    resolvedMimeType: resolvedMime,
    sanitizedHeaders: cleanHeaders,
  );
}

/// Checks if a URL string explicitly uses a non-Windows-drive URI scheme.
bool _looksLikeExplicitScheme(String value) {
  final colon = value.indexOf(':');
  if (colon <= 1) return false;
  final prefix = value.substring(0, colon);
  return RegExp(r'^[a-zA-Z][a-zA-Z0-9+.-]+$').hasMatch(prefix);
}

/// Human-readable diagnostic message for an untransferable browser/DRM/MSE rejection.
String untransferableReasonMessage(WebMediaTransferRejection rejection) =>
    switch (rejection) {
      WebMediaTransferRejection.empty => 'No playable media URL provided',
      WebMediaTransferRejection.blobUrl =>
        'Blob URLs cannot be handed off outside the source browser tab',
      WebMediaTransferRejection.mediaStreamUrl =>
        'MediaStream URLs cannot be handed off',
      WebMediaTransferRejection.dataUrl =>
        'Data URLs are not supported for video streaming',
      WebMediaTransferRejection.drmProtected =>
        'DRM-protected streams cannot be played or handed off',
      WebMediaTransferRejection.mseOnly =>
        'MSE-only streams require a direct playable URL',
      WebMediaTransferRejection.unsupportedScheme =>
        'Unsupported media URL scheme',
    };

/// Returns an explicit untransferable rejection for explicit browser-only or
/// DRM/MSE targets without rejecting schemeless local/placeholder strings.
WebMediaTransferRejection? detectUntransferableSource(
  String source, {
  String? mimeType,
  bool drmProtected = false,
  bool mseOnly = false,
}) {
  if (drmProtected) return WebMediaTransferRejection.drmProtected;
  if (mseOnly) return WebMediaTransferRejection.mseOnly;
  final cleanMime = normalizeMimeType(mimeType);
  if (cleanMime != null && _drmMimeTypes.contains(cleanMime)) {
    return WebMediaTransferRejection.drmProtected;
  }
  final lower = source.trim().toLowerCase();
  if (lower.startsWith('blob:')) return WebMediaTransferRejection.blobUrl;
  if (lower.startsWith('mediastream:')) {
    return WebMediaTransferRejection.mediaStreamUrl;
  }
  if (lower.startsWith('data:')) return WebMediaTransferRejection.dataUrl;
  if (lower.startsWith('skd:')) return WebMediaTransferRejection.drmProtected;
  return null;
}

/// Returns `true` when [failure] indicates an untransferable browser/DRM/MSE
/// boundary error rather than a transient network error eligible for WebView fallback.
bool isUntransferableFailureMessage(String? failure) {
  if (failure == null) return false;
  final trimmed = failure.trim();
  if (trimmed.isEmpty) return false;
  final lower = trimmed.toLowerCase();
  return lower.contains('drm-protected') ||
      lower.contains('blob urls') ||
      lower.contains('mediastream urls') ||
      lower.contains('data urls') ||
      lower.contains('mse-only') ||
      lower.contains('cannot be handed off') ||
      trimmed.contains('受 DRM 保护') ||
      trimmed.contains('无法移交');
}

String? _nonGenericMime(String mime) =>
    mime == 'application/octet-stream' ? null : mime;

WebMediaKind _resolveWebMediaKind({
  required Uri? uri,
  required String? ext,
  required String? mimeType,
  required MediaKindOverrides overrides,
}) {
  if (ext != null) {
    final resolved = disguisedExtensions[ext] ?? ext;
    if (animatedImageExtensions.contains(resolved)) {
      return WebMediaKind.animatedImage;
    }
    if (imageExtensions.contains(resolved)) return WebMediaKind.image;
    if (videoExtensions.contains(resolved) ||
        streamingVideoExtensions.contains(resolved) ||
        overrides.effective().contains(resolved)) {
      return WebMediaKind.video;
    }
  }
  if (uri != null && uri.queryParameters['venire_media'] == 'video') {
    return WebMediaKind.video;
  }
  if (mimeType != null) {
    if (isHlsMimeType(mimeType) || mimeType.startsWith('video/')) {
      return WebMediaKind.video;
    }
    if (mimeType == 'image/gif' || mimeType == 'image/apng') {
      return WebMediaKind.animatedImage;
    }
    if (mimeType.startsWith('image/')) return WebMediaKind.image;
  }
  return WebMediaKind.unknown;
}
