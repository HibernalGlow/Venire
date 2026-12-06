/// Pure-Dart, zero-Flutter thin contract descriptors mirroring `core/venire_source_core`
/// (ADR-0020). All download orchestration, path hashing, virtual-book materialization,
/// and zero-copy export logic live in Rust (`venire_source_core`).
enum VenireVirtualBookKind {
  artwork,
  series,
  artistPortfolio,
  searchSession,
  tagPoolSession,
  quickReviewSession,
}

final class VenireNativeSourceDescriptor {
  const VenireNativeSourceDescriptor({
    required this.sourceId,
    required this.displayName,
    required this.description,
    this.bypassesQuickJs = true,
    this.supportsDirectDownload = true,
  });

  final String sourceId;
  final String displayName;
  final String description;
  final bool bypassesQuickJs;
  final bool supportsDirectDownload;
}

final class VenireVirtualBookRef {
  const VenireVirtualBookRef({
    required this.sourceId,
    required this.comicId,
    required this.kind,
    required this.title,
    this.ephemeral = true,
    this.persistInHostHistory = false,
  });

  final String sourceId;
  final String comicId;
  final VenireVirtualBookKind kind;
  final String title;
  final bool ephemeral;
  final bool persistInHostHistory;
}
