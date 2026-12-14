import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

import 'creator_ui/creator_profile_page.dart';
import 'creator_ui/creator_work_detail_page.dart';
import 'pawchive_artist_bridge.dart';
import 'pawchive_source_adapter.dart';

/// 向 [VenireCreatorPageHost] 注册 Prisma 的创作者主页，让 Ptilo 等宿主直接复用
/// 同一个 [CreatorProfilePage]（与「创作者」目录里点进去的是同一页），不再另做一套。
void registerPrismaCreatorPageHosts(ContentSourceRegistry registry) {
  VenireCreatorPageHost.register(PawchiveArtistBridge.providerId, (
    context,
    request,
  ) {
    final source = registry.byId(PawchiveArtistBridge.providerId);
    if (source is! PawchiveSourceAdapter) return null;
    return _PrismaCreatorProfileHost(
      key: ValueKey(
        'prisma_creator_${request.providerId}_${request.service}_${request.creatorId}',
      ),
      source: source,
      creator: CreatorRef(
        providerId: request.providerId,
        service: request.service,
        creatorId: request.creatorId,
      ),
      name: request.name,
      onOpenWork: request.onOpenWork,
      onDownloadWorks: request.onDownloadWorks,
      onBack: request.onBack,
      isFavorite: request.isFavorite,
      onToggleFavorite: request.onToggleFavorite,
      pixivUserId: request.pixivUserId,
      onOpenPixiv: request.onOpenPixiv,
      onTapCreatorLink: request.onOpenLinkedCreator,
      onProfileLoaded: request.onReportCreatorMetadata,
    );
  });
}

class _PrismaCreatorProfileHost extends StatefulWidget {
  const _PrismaCreatorProfileHost({
    super.key,
    required this.source,
    required this.creator,
    required this.name,
    this.onOpenWork,
    this.onDownloadWorks,
    this.onBack,
    this.isFavorite,
    this.onToggleFavorite,
    this.pixivUserId,
    this.onOpenPixiv,
    this.onTapCreatorLink,
    this.onProfileLoaded,
  });

  final PawchiveSourceAdapter source;
  final CreatorRef creator;
  final String name;
  final void Function(Object work, List<Object> all)? onOpenWork;
  final Future<void> Function(List<Object> works)? onDownloadWorks;
  final VoidCallback? onBack;
  final bool? isFavorite;
  final VoidCallback? onToggleFavorite;
  final String? pixivUserId;
  final void Function(String? pixivUserId)? onOpenPixiv;
  final void Function(String url)? onTapCreatorLink;
  final void Function(String bio, List<String> urls, List<String> aliases)?
  onProfileLoaded;

  @override
  State<_PrismaCreatorProfileHost> createState() =>
      _PrismaCreatorProfileHostState();
}

class _PrismaCreatorProfileHostState extends State<_PrismaCreatorProfileHost> {
  late final PawchiveArtistBridge _bridge = PawchiveArtistBridge(
    widget.source,
  );

  @override
  void dispose() {
    _bridge.dispose();
    super.dispose();
  }

  Future<void> _openLink(String url) async {
    final uri = Uri.tryParse(url);
    if (uri == null) return;
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  void _openDetail(BuildContext ctx, MediaWork work, [List<MediaWork>? all]) {
    // 宿主（Ptilo）接管时直接打开宿主现有的详情页，不再另推一套。
    final hostOpen = widget.onOpenWork;
    if (hostOpen != null) {
      hostOpen(work, all ?? [work]);
      return;
    }
    if (VenireCreatorPageHost.openWork(work, all)) return;
    Navigator.of(ctx).push(
      MaterialPageRoute<void>(
        builder: (_) =>
            CreatorWorkDetailPage(work: work, onOpenLink: _openLink),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final hostDownload = widget.onDownloadWorks;
    return CreatorProfilePage(
      catalog: _bridge,
      creator: widget.creator,
      initialName: widget.name.isEmpty ? null : widget.name,
      onOpenWork: _openDetail,
      onPlayVideo: (ctx, work) => _openDetail(ctx, work),
      onOpenLink: _openLink,
      onDownloadWorks: hostDownload == null
          ? null
          : (_, works) => hostDownload(works),
      onBack: widget.onBack,
      isFavorite: widget.isFavorite,
      onToggleFavorite: widget.onToggleFavorite,
      pixivUserId: widget.pixivUserId,
      onOpenPixiv: widget.onOpenPixiv,
      onTapCreatorLink: widget.onTapCreatorLink,
      onProfileLoaded: widget.onProfileLoaded,
    );
  }
}
