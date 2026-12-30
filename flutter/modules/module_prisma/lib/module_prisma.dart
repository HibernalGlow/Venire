/// Legacy Flutter compatibility thin-adapter boundary (`NSH-47` / ADR-0032).
///
/// Pure external-site business logic (source normalization, query dialects,
/// structured post filtering, cloud link extraction, Pawchive post mapping,
/// atomic creators disk cache, and AC #3 credential security auditing) has been
/// converged into `core/venire_source_core::prisma` and exposed to NSH via
/// `venire-ptilo-native::PtiloPrismaFacade` (`nshm`), alongside `ptilo-engine`
/// (`vendor/ptilo/rust`).
///
/// This Dart library barrel is retained strictly as a temporary compatibility
/// shim for legacy Flutter entrypoints (`flutter/apps/unified/lib/main.dart`
/// and `vendor/ptilo/flutter`) until the 3 remaining Manga/Novel sites
/// (`mangadex`, `mangalib`, `ranobelib`) and `booru.session.save` storage
/// migration finish retirement. Do NOT add new business logic here.
export 'src/pawchive_models.dart';
export 'src/pawchive_account_service.dart';
export 'src/pawchive_source_adapter.dart';
export 'src/prisma_artists_entry.dart';
export 'src/prisma_cloud_link_extractor.dart';
export 'src/prisma_http_transport.dart';
export 'src/prisma_query_dialect.dart';
export 'src/prisma_site_adapter.dart';
export 'src/prisma_site_catalog.dart';
export 'src/prisma_workspace_view.dart';
