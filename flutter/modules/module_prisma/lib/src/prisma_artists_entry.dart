import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_design_system/venire_design_system.dart'
    show VenireCreatorPageHost;
import 'package:venire_source_contracts/venire_source_contracts.dart';

import 'creator_ui/creator_list_page.dart';
import 'creator_ui/creator_profile_page.dart';
import 'creator_ui/creator_work_detail_page.dart';
import 'creator_ui/pawchive_accounts_sheet.dart';
import 'pawchive_artist_bridge.dart';
import 'pawchive_source_adapter.dart';
import 'prisma_port/artists/domain/pawchive_accounts_store.dart';
import 'prisma_port/artists/domain/pawchive_sync_service.dart';
import 'prisma_port/shim/result.dart';
import 'prisma_port/shim/settings_service.dart';

export 'creator_ui/creator_list_page.dart'
    show CreatorListFavorites, CreatorListWorkFavorites;

/// 宿主注入的画师页打开方式（如接入 Ptilo 统一画师工作区 `_PtiloArtistWorkspace`）。
typedef CreatorProfileOpener = void Function(
  BuildContext context,
  CreatorSummary creator,
);

/// 宿主注入的作品打开方式（如接入 Ptilo 站内详情页或经 CapabilityDispatcher 发 OpenMediaRequest 给 Rossi）。
typedef CreatorWorkOpener = void Function(
  BuildContext context,
  MediaWork work,
  List<MediaWork> all,
);

typedef CreatorWorkReaderOpener = void Function(
  BuildContext context,
  MediaWork work, {
  ReaderPlaybackSurface? playbackSurface,
});

/// 是否可以打开创作者目录（注册表中存在 Pawchive 适配器）。
bool canOpenPrismaArtistsCatalog(ContentSourceRegistry registry) =>
    registry.byId(PawchiveArtistBridge.providerId) is PawchiveSourceAdapter;

/// 打开基于 Venire 公共组件的创作者目录；返回 `false` 表示没有 Pawchive 适配器。
bool openPrismaArtistsCatalog(
  BuildContext context, {
  ContentSourceRegistry? registry,
  CreatorProfileOpener? onOpenCreator,
  CreatorWorkOpener? onOpenWork,
  void Function(BuildContext context, MediaWork work)? onOpenInReader,
  CreatorWorkReaderOpener? onOpenInReaderWithSurface,
  Future<void> Function(BuildContext context)? openAccounts,
  CreatorListFavorites? hostFavorites,
  CreatorListWorkFavorites? hostWorkFavorites,
  VoidCallback? onClosed,
}) {
  final page = buildPrismaArtistsCatalog(
    registry: registry,
    onOpenCreator: onOpenCreator,
    onOpenWork: onOpenWork,
    onOpenInReader: onOpenInReader,
    onOpenInReaderWithSurface: onOpenInReaderWithSurface,
    openAccounts: openAccounts,
    hostFavorites: hostFavorites,
    hostWorkFavorites: hostWorkFavorites,
  );
  if (page == null) return false;
  Navigator.of(context)
      .push(MaterialPageRoute<void>(builder: (_) => page))
      .whenComplete(() => onClosed?.call());
  return true;
}

/// Builds the same catalog for an embedded workspace, without pushing a route.
Widget? buildPrismaArtistsCatalog({
  ContentSourceRegistry? registry,
  String? title,
  VoidCallback? onBack,
  String? backTooltip,
  CreatorProfileOpener? onOpenCreator,
  CreatorWorkOpener? onOpenWork,
  void Function(BuildContext context, MediaWork work)? onOpenInReader,
  CreatorWorkReaderOpener? onOpenInReaderWithSurface,
  Future<void> Function(BuildContext context)? openAccounts,
  CreatorListFavorites? hostFavorites,
  CreatorListWorkFavorites? hostWorkFavorites,
}) {
  final reg = registry ?? ContentSourceRegistry.instance;
  final source = reg.byId(PawchiveArtistBridge.providerId);
  if (source is! PawchiveSourceAdapter) return null;
  return _PrismaCatalogScope(
    key: ObjectKey(source),
    source: source,
    builder: (context, bridge) {
      // Construct the Prisma account stores only when opening its own account UI.
      Future<void> openPrismaAccounts(BuildContext context) {
        final settingsService = SettingsService();
        final accountsStore = PawchiveAccountsStore(settingsService);
        return showPawchiveAccountsSheet(
          context,
          loadSettings: () async {
            final result = await settingsService.getSettings();
            return result is Success<AppSettings>
                ? result.data
                : AppSettings.defaults;
          },
          saveSettings: (settings) => settingsService.updateSettings(settings),
          accountsStore: accountsStore,
          syncService: PawchiveSyncService(accountsStore: accountsStore),
        );
      }

      Future<void> openLink(String url) async {
        final uri = Uri.tryParse(url);
        if (uri == null) return;
        await launchUrl(uri, mode: LaunchMode.externalApplication);
      }

      void openDetail(BuildContext ctx, MediaWork w, [List<MediaWork>? all]) {
        // 唯一入口：宿主注册了作品打开器就交给宿主详情页。
        if (VenireCreatorPageHost.openWork(w, all)) return;
        Navigator.of(ctx).push(
          MaterialPageRoute<void>(
            builder: (_) => CreatorWorkDetailPage(
              work: w,
              onOpenLink: openLink,
              onOpenInReader: onOpenInReader,
              onOpenInReaderWithSurface: onOpenInReaderWithSurface,
            ),
          ),
        );
      }

      void openWork(BuildContext ctx, MediaWork w, List<MediaWork> all) {
        if (onOpenWork != null) {
          onOpenWork(ctx, w, all);
        } else {
          openDetail(ctx, w, all);
        }
      }

      void openCreator(BuildContext ctx, CreatorSummary c) {
        if (onOpenCreator != null) {
          onOpenCreator(ctx, c);
          return;
        }
        Navigator.of(ctx).push(
          MaterialPageRoute<void>(
            builder: (_) => CreatorProfilePage(
              catalog: bridge,
              creator: c.ref,
              initialName: c.effectiveName,
              onOpenWork: openWork,
              // 视频在应用内详情页内嵌播放。
              onPlayVideo: openDetail,
              onOpenLink: openLink,
            ),
          ),
        );
      }

      return CreatorListPage(
        catalog: bridge,
        title: title ?? '创作者',
        onBack: onBack,
        backTooltip: backTooltip,
        onOpenCreator: openCreator,
        onOpenWork: openWork,
        hostFavorites: hostFavorites,
        hostWorkFavorites: hostWorkFavorites,
        onOpenAccounts: () => (openAccounts ?? openPrismaAccounts)(context),
      );
    },
  );
}

class _PrismaCatalogScope extends StatefulWidget {
  const _PrismaCatalogScope({
    super.key,
    required this.source,
    required this.builder,
  });

  final PawchiveSourceAdapter source;
  final Widget Function(BuildContext context, PawchiveArtistBridge bridge)
  builder;

  @override
  State<_PrismaCatalogScope> createState() => _PrismaCatalogScopeState();
}

class _PrismaCatalogScopeState extends State<_PrismaCatalogScope> {
  late final _bridge = PawchiveArtistBridge(widget.source);

  @override
  Widget build(BuildContext context) => widget.builder(context, _bridge);

  @override
  void dispose() {
    _bridge.dispose();
    super.dispose();
  }
}
