import 'ptilo_bridge_models.dart';
import 'ptilo_core_client.dart';

/// Artist-page sub-capabilities (`artistPage` in `source.capabilities`).
final class PtiloArtistPageCaps {
  const PtiloArtistPageCaps({
    this.works = false,
    this.tags = false,
    this.links = false,
    this.announcements = false,
  });

  factory PtiloArtistPageCaps.fromJson(Object? raw) {
    final m = raw is Map ? raw : const {};
    return PtiloArtistPageCaps(
      works: m['works'] == true,
      tags: m['tags'] == true,
      links: m['links'] == true,
      announcements: m['announcements'] == true,
    );
  }

  final bool works;
  final bool tags;
  final bool links;
  final bool announcements;
}

/// Bookmark sub-capabilities (`bookmark`).
final class PtiloBookmarkCaps {
  const PtiloBookmarkCaps({this.local = false, this.remoteSync = false});

  factory PtiloBookmarkCaps.fromJson(Object? raw) {
    final m = raw is Map ? raw : const {};
    return PtiloBookmarkCaps(
      local: m['local'] == true,
      remoteSync: m['remoteSync'] == true,
    );
  }

  final bool local;
  final bool remoteSync;
}

/// Download sub-capabilities (`download`).
final class PtiloDownloadCaps {
  const PtiloDownloadCaps({
    this.referer = false,
    this.needsCookie = false,
    this.originalQuality = false,
  });

  factory PtiloDownloadCaps.fromJson(Object? raw) {
    final m = raw is Map ? raw : const {};
    return PtiloDownloadCaps(
      referer: m['referer'] == true,
      needsCookie: m['needsCookie'] == true,
      originalQuality: m['originalQuality'] == true,
    );
  }

  final bool referer;
  final bool needsCookie;
  final bool originalQuality;
}

/// One entry of the Rust `source.capabilities` registry (design D1).
/// Single source of truth lives in
/// `ptilo-engine::external_sites::source_capabilities`; this is a thin mirror.
final class PtiloSourceCapabilities {
  const PtiloSourceCapabilities({
    required this.sourceId,
    this.service,
    required this.engine,
    required this.displayName,
    this.search = false,
    this.autocomplete = false,
    this.popular = false,
    this.detail = false,
    this.comments = false,
    this.notes = false,
    this.related = false,
    this.wiki = false,
    this.artistPage = const PtiloArtistPageCaps(),
    this.bookmark = const PtiloBookmarkCaps(),
    this.accountLogin = false,
    this.download = const PtiloDownloadCaps(),
    this.ratingFilter = false,
    this.blacklist = false,
    this.pagination = 'page',
  });

  factory PtiloSourceCapabilities.fromJson(Map<String, Object?> m) =>
      PtiloSourceCapabilities(
        sourceId: (m['sourceId'] as String?) ?? '',
        service: m['service'] as String?,
        engine: (m['engine'] as String?) ?? '',
        displayName: (m['displayName'] as String?) ?? '',
        search: m['search'] == true,
        autocomplete: m['autocomplete'] == true,
        popular: m['popular'] == true,
        detail: m['detail'] == true,
        comments: m['comments'] == true,
        notes: m['notes'] == true,
        related: m['related'] == true,
        wiki: m['wiki'] == true,
        artistPage: PtiloArtistPageCaps.fromJson(m['artistPage']),
        bookmark: PtiloBookmarkCaps.fromJson(m['bookmark']),
        accountLogin: m['accountLogin'] == true,
        download: PtiloDownloadCaps.fromJson(m['download']),
        ratingFilter: m['ratingFilter'] == true,
        blacklist: m['blacklist'] == true,
        pagination: (m['pagination'] as String?) ?? 'page',
      );

  final String sourceId;
  final String? service;
  final String engine;
  final String displayName;
  final bool search;
  final bool autocomplete;
  final bool popular;
  final bool detail;
  final bool comments;
  final bool notes;
  final bool related;
  final bool wiki;
  final PtiloArtistPageCaps artistPage;
  final PtiloBookmarkCaps bookmark;
  final bool accountLogin;
  final PtiloDownloadCaps download;
  final bool ratingFilter;
  final bool blacklist;

  /// `'page'` or `'cursor'`.
  final String pagination;

  bool get isPixiv => engine == 'pixiv';
}

/// `source.capabilities` RPC on [PtiloCoreClient].
extension PtiloCoreClientSourceCapabilities on PtiloCoreClient {
  /// Returns the registry; [sourceId] (with or without `booru.` prefix) and
  /// [service] narrow the result. Throws [PtiloBridgeError] on RPC failure.
  Future<List<PtiloSourceCapabilities>> getSourceCapabilities({
    String? sourceId,
    String? service,
  }) async {
    final resp = await transport.invoke('source.capabilities', {
      if (sourceId != null && sourceId.isNotEmpty) 'sourceId': sourceId,
      if (service != null && service.isNotEmpty) 'service': service,
    });
    if (!resp.ok) {
      throw PtiloBridgeError(
        code: resp.error?.code ?? 'RUST_RPC_ERROR',
        message: resp.error?.message ?? 'Rust RPC failed: source.capabilities',
      );
    }
    var payload = resp.result;
    if (payload is Map && payload['data'] is Map) payload = payload['data'];
    final items = payload is Map ? payload['items'] : null;
    if (items is! List) return const [];
    return [
      for (final it in items)
        if (it is Map<String, Object?>) PtiloSourceCapabilities.fromJson(it),
    ];
  }
}
