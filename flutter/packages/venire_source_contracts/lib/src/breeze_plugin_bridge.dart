import 'dart:convert';

import 'package:venire_source_contracts/src/source_models.dart';

/// Canonical sourceId prefix for Rossi Breeze comic plugins exposed in Ptilo.
const String kVenireBreezeSourcePrefix = 'breeze.';

/// Virtual image URL scheme resolved via [VenireBreezePluginBridge.resolvePictureFile]
/// (reusing Rossi's plugin `fetchImageBytes`, cache, and JM anti-obfuscation).
const String kVenireBreezePictureScheme = 'venire-breeze';

String venireBreezeSourceId(String pluginId) {
  final trimmed = pluginId.trim();
  if (trimmed.isEmpty) return kVenireBreezeSourcePrefix;
  if (trimmed.startsWith(kVenireBreezeSourcePrefix)) return trimmed;
  return '$kVenireBreezeSourcePrefix$trimmed';
}

bool isVenireBreezeSourceId(String? sourceId) {
  if (sourceId == null) return false;
  final trimmed = sourceId.trim().toLowerCase();
  return trimmed.startsWith(kVenireBreezeSourcePrefix) &&
      trimmed.length > kVenireBreezeSourcePrefix.length;
}

String? extractVenireBreezePluginId(String? sourceId) {
  if (sourceId == null) return null;
  final trimmed = sourceId.trim();
  if (!trimmed.toLowerCase().startsWith(kVenireBreezeSourcePrefix)) {
    return null;
  }
  final id = trimmed.substring(kVenireBreezeSourcePrefix.length).trim();
  return id.isEmpty ? null : id;
}

/// Reference to a Breeze plugin picture (cover or comic page) routed through
/// Rossi's `getCachePicture` pipeline (including custom plugin fetchers and JM
/// anti-obfuscation).
final class BreezePictureRef {
  const BreezePictureRef({
    required this.pluginId,
    this.url = '',
    this.path = '',
    this.cartoonId = '',
    this.chapterId = '',
    this.storageChapterId = '',
    this.pictureType = 'cover',
    this.extern = const {},
  });

  final String pluginId;
  final String url;
  final String path;
  final String cartoonId;
  final String chapterId;
  final String storageChapterId;
  final String pictureType;
  final Map<String, Object?> extern;

  Map<String, Object?> toJson() => {
    'p': pluginId,
    if (url.isNotEmpty) 'u': url,
    if (path.isNotEmpty) 'k': path,
    if (cartoonId.isNotEmpty) 'c': cartoonId,
    if (chapterId.isNotEmpty) 'e': chapterId,
    if (storageChapterId.isNotEmpty) 's': storageChapterId,
    if (pictureType != 'cover') 't': pictureType,
    if (extern.isNotEmpty) 'x': extern,
  };

  factory BreezePictureRef.fromJson(Map<String, Object?> json) {
    final rawExtern = json['x'];
    return BreezePictureRef(
      pluginId: json['p']?.toString() ?? '',
      url: json['u']?.toString() ?? '',
      path: json['k']?.toString() ?? '',
      cartoonId: json['c']?.toString() ?? '',
      chapterId: json['e']?.toString() ?? '',
      storageChapterId: json['s']?.toString() ?? '',
      pictureType: json['t']?.toString() ?? 'cover',
      extern: rawExtern is Map
          ? rawExtern.map((k, v) => MapEntry(k.toString(), v))
          : const {},
    );
  }
}

/// Encodes/decodes [BreezePictureRef] into a self-contained virtual URL so
/// standard Ptilo image widgets (`PtiloAsyncImage`) and Rossi reader handoffs
/// can carry Breeze image descriptors without cross-module imports.
abstract final class VenireBreezePictureUrl {
  static bool isBreezePictureUrl(String? raw) {
    if (raw == null) return false;
    return raw.trim().toLowerCase().startsWith('$kVenireBreezePictureScheme://');
  }

  static String encode(BreezePictureRef ref) {
    final encoded = base64UrlEncode(utf8.encode(jsonEncode(ref.toJson())));
    return '$kVenireBreezePictureScheme://pic?d=$encoded';
  }

  static BreezePictureRef? tryDecode(String? raw) {
    if (!isBreezePictureUrl(raw)) return null;
    final uri = Uri.tryParse(raw!.trim());
    if (uri == null || uri.scheme.toLowerCase() != kVenireBreezePictureScheme) {
      return null;
    }
    final payload = uri.queryParameters['d'];
    if (payload == null || payload.isEmpty) return null;
    try {
      final decoded = jsonDecode(
        utf8.decode(base64Url.decode(base64Url.normalize(payload))),
      );
      if (decoded is! Map) return null;
      final ref = BreezePictureRef.fromJson(
        decoded.map((k, v) => MapEntry(k.toString(), v)),
      );
      return ref.pluginId.trim().isEmpty ? null : ref;
    } catch (_) {
      return null;
    }
  }
}

/// Summary metadata for a Breeze comic plugin installed and enabled in Rossi.
final class BreezePluginSummary {
  const BreezePluginSummary({
    required this.pluginId,
    required this.name,
    this.description = '',
    this.version = '',
    this.iconUrl = '',
    this.isEnabled = true,
  });

  final String pluginId;
  final String name;
  final String description;
  final String version;
  final String iconUrl;
  final bool isEnabled;

  String get sourceId => venireBreezeSourceId(pluginId);
}

/// Descriptor for one home tab returned by a Breeze plugin's `getPluginHomePagesBundle`.
final class BreezeHomeTabDescriptor {
  const BreezeHomeTabDescriptor({
    required this.id,
    required this.title,
    this.isStandardList = true,
  });

  final String id;
  final String title;

  /// True when the tab exposes a standard paged `ComicListScene`; false when
  /// it is a custom Rossi `FunctionPageContract` that requires opening in Rossi.
  final bool isStandardList;
}

/// One page of comic list items returned by a Breeze plugin home tab or search.
final class BreezeComicListPage {
  const BreezeComicListPage({
    required this.items,
    required this.page,
    this.hasNextPage = false,
    this.nextExtern = const {},
  });

  final List<MediaWork> items;
  final int page;
  final bool hasNextPage;
  final Map<String, Object?> nextExtern;
}

/// One resolved page inside a Breeze comic chapter.
final class BreezeChapterPage {
  const BreezeChapterPage({
    required this.pictureUrl,
    this.name = '',
    this.id = '',
  });

  /// Virtual `venire-breeze://pic?d=...` URL or direct HTTP URL.
  final String pictureUrl;
  final String name;
  final String id;
}

/// Chapter pages returned by a Breeze plugin's `getReadSnapshot` / `getChapter`.
final class BreezeChapterPagesResult {
  const BreezeChapterPagesResult({
    required this.chapterId,
    required this.title,
    required this.pages,
    this.extern = const {},
  });

  final String chapterId;
  final String title;
  final List<BreezeChapterPage> pages;
  final Map<String, Object?> extern;
}

/// Thrown when a Breeze plugin reports that login/session refresh is required.
final class BreezePluginAuthRequiredException implements Exception {
  const BreezePluginAuthRequiredException({
    required this.pluginId,
    this.message = '该插件需要登录后访问，请在 Rossi 插件页完成登录',
  });

  final String pluginId;
  final String message;

  @override
  String toString() => 'BreezePluginAuthRequiredException($pluginId): $message';
}

/// Cross-module bridge contract implemented by `module_rossi` and consumed by
/// `vendor/ptilo/flutter` so Ptilo can browse Rossi's Breeze plugins natively
/// without importing `module_rossi` or `package:zephyr`.
abstract interface class VenireBreezePluginBridge {
  /// Broadcast stream emitting whenever Rossi's installed/enabled plugin list changes.
  Stream<void> get onPluginsChanged;

  /// Lists currently enabled Breeze comic plugins (excluding Rossi's local comic source).
  Future<List<BreezePluginSummary>> listEnabledPlugins({bool refresh = false});

  /// Loads home tabs for [pluginId] (from `getPluginHomePagesBundle`).
  Future<List<BreezeHomeTabDescriptor>> fetchHomeTabs(String pluginId);

  /// Loads a single page of comics from a standard home tab [tabId].
  Future<BreezeComicListPage> fetchHomeTabPage({
    required String pluginId,
    required String tabId,
    required int page,
    Map<String, Object?> extern = const {},
  });

  /// Searches comics in [pluginId] via `searchComic`.
  Future<BreezeComicListPage> searchComics({
    required String pluginId,
    required String keyword,
    required int page,
    Map<String, Object?> extern = const {},
  });

  /// Fetches full comic detail + chapters (`MediaWork.chapters`) for [comicId].
  Future<MediaWork> fetchComicDetail({
    required String pluginId,
    required String comicId,
  });

  /// Fetches all readable page image descriptors for [chapter] of [comicId].
  Future<BreezeChapterPagesResult> fetchChapterPages({
    required String pluginId,
    required String comicId,
    required MediaChapterSummary chapter,
  });

  /// Resolves a Breeze cover or comic page through Rossi's `getCachePicture`
  /// pipeline (custom plugin fetchers, cache reuse, and JM anti-obfuscation).
  Future<String?> resolvePictureFile(BreezePictureRef ref);

  /// Optional handoff to Rossi for plugin login, settings, or custom function pages.
  Future<bool> openPluginInRossi(String pluginId, {String? comicId});
}

/// Process-wide registry connecting `module_rossi`'s Breeze plugin runtime
/// with `vendor/ptilo/flutter` under strict 4-layer isolation.
final class VenireBreezePluginBridgeRegistry {
  VenireBreezePluginBridgeRegistry._();

  static final VenireBreezePluginBridgeRegistry instance =
      VenireBreezePluginBridgeRegistry._();

  VenireBreezePluginBridge? _bridge;
  final List<void Function()> _listeners = [];

  VenireBreezePluginBridge? get bridge => _bridge;
  bool get isAvailable => _bridge != null;

  void addListener(void Function() listener) {
    if (!_listeners.contains(listener)) {
      _listeners.add(listener);
    }
  }

  void removeListener(void Function() listener) {
    _listeners.remove(listener);
  }

  void registerBridge(VenireBreezePluginBridge bridge) {
    if (identical(_bridge, bridge)) return;
    _bridge = bridge;
    _notify();
  }

  void unregisterBridge([VenireBreezePluginBridge? bridge]) {
    if (bridge != null && !identical(_bridge, bridge)) return;
    if (_bridge == null) return;
    _bridge = null;
    _notify();
  }

  void _notify() {
    for (final listener in List<void Function()>.of(_listeners)) {
      listener();
    }
  }

  void resetForTest() {
    _bridge = null;
    _listeners.clear();
  }
}
