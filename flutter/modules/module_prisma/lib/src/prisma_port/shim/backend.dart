// Venire port shim: narrow replacement for Prisma backend/backend.dart.
// Exports only what the ported artists feature references.
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:module_prisma/src/prisma_port/artists/domain/pawchive_accounts_store.dart';
import 'package:module_prisma/src/prisma_port/shim/app_settings.dart';
import 'package:module_prisma/src/prisma_port/shim/content_provider.dart';
import 'package:module_prisma/src/prisma_port/shim/content_provider_config.dart';
import 'package:module_prisma/src/prisma_port/shim/post.dart';
import 'package:module_prisma/src/prisma_port/shim/result.dart';
import 'package:module_prisma/src/prisma_port/shim/settings_service.dart';

export 'package:module_prisma/src/prisma_port/artists/domain/pawchive_accounts_store.dart';
export 'package:module_prisma/src/prisma_port/artists/domain/pawchive_sync_service.dart';
export 'package:module_prisma/src/prisma_port/artists/models/artist_announcement.dart';
export 'package:module_prisma/src/prisma_port/artists/models/artist_link.dart';
export 'package:module_prisma/src/prisma_port/artists/models/artist_profile.dart';
export 'package:module_prisma/src/prisma_port/artists/models/artist_sort_order.dart';
export 'package:module_prisma/src/prisma_port/artists/models/artist_tag.dart';
export 'package:module_prisma/src/prisma_port/artists/models/artist_work_query.dart';
export 'package:module_prisma/src/prisma_port/artists/models/creator_link.dart';
export 'package:module_prisma/src/prisma_port/artists/models/pawchive_account.dart';
export 'package:module_prisma/src/prisma_port/shim/app_settings.dart';
export 'package:module_prisma/src/prisma_port/shim/cloud_link_extractor.dart';
export 'package:module_prisma/src/prisma_port/shim/cloud_media_link.dart';
export 'package:module_prisma/src/prisma_port/shim/content_provider.dart';
export 'package:module_prisma/src/prisma_port/shim/content_provider_config.dart';
export 'package:module_prisma/src/prisma_port/shim/favorite_artist_item.dart';
export 'package:module_prisma/src/prisma_port/shim/logger.dart';
export 'package:module_prisma/src/prisma_port/shim/media_quality.dart';
export 'package:module_prisma/src/prisma_port/shim/post.dart';
export 'package:module_prisma/src/prisma_port/shim/post_comment.dart';
export 'package:module_prisma/src/prisma_port/shim/post_note.dart';
export 'package:module_prisma/src/prisma_port/shim/provider_health.dart';
export 'package:module_prisma/src/prisma_port/shim/settings_service.dart';
export 'package:module_prisma/src/prisma_port/shim/tag_suggestion.dart';
export 'package:module_prisma/src/prisma_port/shim/top_period_filter.dart';

/// Holds the artist providers available to the port. Injected by the host
/// (Venire wires PawchiveSourceAdapter through an ArtistProvider bridge).
class ProviderManager {
  ProviderManager({
    List<ContentProviderConfig> configs = const [],
    List<ArtistProvider> artistProviders = const [],
  })  : _configs = configs,
        _artistProviders = artistProviders;

  final List<ContentProviderConfig> _configs;
  final List<ArtistProvider> _artistProviders;

  Future<Result<List<ContentProviderConfig>>> loadArtistConfigs({
    bool enabledOnly = true,
  }) async {
    final list = _configs.where((c) => !enabledOnly || c.enabled).toList()
      ..sort((a, b) => a.priority.compareTo(b.priority));
    return Success(list);
  }

  Future<Result<List<ArtistProvider>>> activeArtistProviders() async =>
      Success(List<ArtistProvider>.unmodifiable(_artistProviders));
}

/// Overridden by the host with real configs/providers.
final providerManagerProvider = Provider<ProviderManager>((ref) => ProviderManager());

final settingsServiceProvider = Provider<SettingsService>((ref) => SettingsService());

final pawchiveAccountsStoreProvider = Provider<PawchiveAccountsStore>(
  (ref) => PawchiveAccountsStore(ref.watch(settingsServiceProvider)),
);

/// Post cache is a no-op during the port stage.
class CacheService {
  const CacheService();
  Future<void> cachePosts(List<Post> posts) async {}
}

final cacheServiceProvider = Provider<CacheService>((ref) => const CacheService());

/// Post favorites are not persisted yet during the port stage.
class FavoriteService {
  const FavoriteService();
  Future<Result<void>> addFavorite(
    Post post, {
    AppSettings? settings,
    DownloadManagerService? downloadManager,
  }) async =>
      const Success(null);
  Future<Result<void>> removeFavorite(String postId, String providerId) async =>
      const Success(null);
}

final favoriteServiceProvider = Provider<FavoriteService>((ref) => const FavoriteService());

class DownloadManagerService {
  const DownloadManagerService();
}

final downloadManagerServiceProvider =
    Provider<DownloadManagerService>((ref) => const DownloadManagerService());

final viewedKeysProvider = FutureProvider<Set<String>>((ref) async => <String>{});
