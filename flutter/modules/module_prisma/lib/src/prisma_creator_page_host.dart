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
    );
  });
}

class _PrismaCreatorProfileHost extends StatefulWidget {
  const _PrismaCreatorProfileHost({
    super.key,
    required this.source,
    required this.creator,
    required this.name,
  });

  final PawchiveSourceAdapter source;
  final CreatorRef creator;
  final String name;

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

  void _openDetail(BuildContext ctx, MediaWork work) {
    Navigator.of(ctx).push(
      MaterialPageRoute<void>(
        builder: (_) =>
            CreatorWorkDetailPage(work: work, onOpenLink: _openLink),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return CreatorProfilePage(
      catalog: _bridge,
      creator: widget.creator,
      initialName: widget.name.isEmpty ? null : widget.name,
      onOpenWork: (ctx, work, all) => _openDetail(ctx, work),
      onPlayVideo: _openDetail,
      onOpenLink: _openLink,
    );
  }
}
