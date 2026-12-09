import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

import 'creator_ui/creator_list_page.dart';
import 'creator_ui/creator_profile_page.dart';
import 'creator_ui/pawchive_accounts_sheet.dart';
import 'pawchive_artist_bridge.dart';
import 'pawchive_source_adapter.dart';
import 'prisma_port/artists/domain/pawchive_accounts_store.dart';
import 'prisma_port/artists/domain/pawchive_sync_service.dart';
import 'prisma_port/shim/result.dart';
import 'prisma_port/shim/settings_service.dart';

/// 宿主注入的作品打开方式（如经 CapabilityDispatcher 发 OpenMediaRequest 给 Rossi）。
typedef CreatorWorkOpener =
    void Function(BuildContext context, MediaWork work, List<MediaWork> all);

/// 是否可以打开创作者目录（注册表中存在 Pawchive 适配器）。
bool canOpenPrismaArtistsCatalog(ContentSourceRegistry registry) =>
    registry.byId(PawchiveArtistBridge.providerId) is PawchiveSourceAdapter;

/// 打开基于 Venire 公共组件的创作者目录；返回 `false` 表示没有 Pawchive 适配器。
bool openPrismaArtistsCatalog(
  BuildContext context, {
  ContentSourceRegistry? registry,
  CreatorWorkOpener? onOpenWork,
}) {
  final reg = registry ?? ContentSourceRegistry.instance;
  final source = reg.byId(PawchiveArtistBridge.providerId);
  if (source is! PawchiveSourceAdapter) return false;
  final bridge = PawchiveArtistBridge(source);
  final settingsService = SettingsService();
  final accountsStore = PawchiveAccountsStore(settingsService);
  final syncService = PawchiveSyncService(accountsStore: accountsStore);

  Future<void> openLink(String url) async {
    final uri = Uri.tryParse(url);
    if (uri == null) return;
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  void openWork(BuildContext ctx, MediaWork w, List<MediaWork> all) {
    if (onOpenWork != null) {
      onOpenWork(ctx, w, all);
    } else if (w.sourceUrl.isNotEmpty) {
      openLink(w.sourceUrl);
    } else if (w.originalUrl.isNotEmpty) {
      openLink(w.originalUrl);
    }
  }

  void openCreator(BuildContext ctx, CreatorSummary c) {
    Navigator.of(ctx).push(
      MaterialPageRoute<void>(
        builder: (_) => CreatorProfilePage(
          catalog: bridge,
          creator: c.ref,
          initialName: c.effectiveName,
          onOpenWork: openWork,
          // 契约暂无 OpenVideoRequest：视频先走外链兜底。
          onPlayVideo: (_, w) => openLink(
            w.originalUrl.isNotEmpty ? w.originalUrl : w.sourceUrl,
          ),
          onOpenLink: openLink,
        ),
      ),
    );
  }

  Navigator.of(context)
      .push(
        MaterialPageRoute<void>(
          builder: (_) => Builder(
            builder: (pageContext) => CreatorListPage(
              catalog: bridge,
              title: '创作者',
              onOpenCreator: openCreator,
              onOpenAccounts: () => showPawchiveAccountsSheet(
                pageContext,
                loadSettings: () async {
                  final r = await settingsService.getSettings();
                  return r is Success<AppSettings>
                      ? r.data
                      : AppSettings.defaults;
                },
                saveSettings: (s) => settingsService.updateSettings(s),
                accountsStore: accountsStore,
                syncService: syncService,
              ),
            ),
          ),
        ),
      )
      .whenComplete(bridge.dispose);
  return true;
}
