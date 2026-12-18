import 'package:flutter/material.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';
import 'package:venire_media_player/venire_media_player.dart';

import '../i18n/strings.g.dart';
import 'prisma_artists_entry.dart';
import 'creator_ui/creator_work_detail_page.dart';
import 'prisma_http_transport.dart';
import 'prisma_site_catalog.dart';

import 'package:venire_design_system/venire_design_system.dart';

/// Venire 隔离模块：Prisma 多源图站、创作者归档与漫画/轻小说客户端。
final class PrismaModule implements VenireUiModule {
  PrismaModule({
    ContentSourceRegistry? registry,
    PrismaHttpTransport? httpTransport,
  }) : _registry = registry ?? ContentSourceRegistry.instance,
       _httpTransport = httpTransport;

  final ContentSourceRegistry _registry;
  final PrismaHttpTransport? _httpTransport;

  @override
  IconData get icon => Icons.auto_awesome_mosaic_rounded;

  @override
  ModuleDescriptor get descriptor => ModuleDescriptor(
    id: 'prisma',
    displayName: 'Prisma',
    summary: t.prisma.moduleSummary,
    capabilities: const {
      ModuleCapability.illustDiscovery,
      ModuleCapability.novelReader,
    },
  );

  @override
  Future<void> initialize(CapabilityDispatcher dispatcher) async {
    PrismaSourceRegistrar.registerAll(_registry, _httpTransport);
  }

  @override
  Future<void> dispose() async {}

  @override
  Future<CapabilityResult> handleCapability(CapabilityRequest request) async {
    if (request is SearchQueryRequest) {
      PrismaSourceRegistrar.registerAll(_registry, _httpTransport);
      final works = await _registry.searchAcrossSources(query: request.query);
      return CapabilityResult.ok(
        handledByModuleId: descriptor.id,
        payload: {'count': works.length},
      );
    }
    return CapabilityResult.unhandled(t.prisma.capabilityUnhandled);
  }

  @override
  Widget buildWorkspace(BuildContext context, CapabilityDispatcher dispatcher) {
    PrismaSourceRegistrar.registerAll(_registry, _httpTransport);
    return PrismaWorkspaceView(registry: _registry, dispatcher: dispatcher);
  }
}

/// Prisma 独立浏览工作台（同时所有站点已通过 `ContentSourceRegistry` 共享给 Ptilo）。
class PrismaWorkspaceView extends StatefulWidget {
  const PrismaWorkspaceView({
    super.key,
    required this.registry,
    required this.dispatcher,
  });

  final ContentSourceRegistry registry;
  final CapabilityDispatcher dispatcher;

  @override
  State<PrismaWorkspaceView> createState() => _PrismaWorkspaceViewState();
}

class _PrismaWorkspaceViewState extends State<PrismaWorkspaceView> {
  final TextEditingController _queryController = TextEditingController();
  String _selectedSourceId = 'pawchive';
  CreatorArchiveService _service = CreatorArchiveService.all;
  final bool _includeR18 = false;
  final bool _hideAi = false;
  int _page = 0;
  bool _loading = false;
  bool _loadingDetail = false;
  String? _errorMessage;
  SourceSearchResult? _result;
  MediaWork? _openedWork;

  @override
  void initState() {
    super.initState();
    _page = _initialPageFor(_selectedSourceId);
    _runSearch();
  }

  @override
  void dispose() {
    _queryController.dispose();
    super.dispose();
  }

  int _initialPageFor(String sourceId) {
    final source = widget.registry.byId(sourceId);
    if (source != null && source.descriptor.zeroBasedPagination) {
      return 0;
    }
    return 1;
  }

  Future<void> _runSearch({int? targetPage}) async {
    final source = widget.registry.byId(_selectedSourceId);
    if (source == null) return;
    final nextPage = targetPage ?? _page;
    setState(() {
      _page = nextPage;
      _loading = true;
      _errorMessage = null;
    });

    try {
      final res = await source.search(
        SourceSearchQuery(
          sourceId: _selectedSourceId,
          query: _queryController.text,
          page: nextPage,
          includeR18: _includeR18,
          hideAi: _hideAi,
          creatorService: _service,
        ),
        credentials: widget.registry.credentialsFor(_selectedSourceId),
      );
      if (!mounted) return;
      setState(() {
        _result = res;
        _loading = false;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _errorMessage = error.toString();
      });
    }
  }

  Future<void> _openWorkDetail(MediaWork work) async {
    setState(() {
      _openedWork = work;
      _loadingDetail = true;
    });
    final source = widget.registry.byId(work.sourceId);
    if (source == null) {
      setState(() => _loadingDetail = false);
      return;
    }
    try {
      final detailed = await source.fetchWorkDetail(work.id);
      if (!mounted) return;
      setState(() {
        if (detailed != null && _openedWork?.id == work.id) {
          _openedWork = detailed;
        }
        _loadingDetail = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() => _loadingDetail = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final sources = widget.registry.byOrigin(PrismaSourceRegistrar.originId);
    final activeSource = widget.registry.byId(_selectedSourceId);

    if (_openedWork != null) {
      return _buildWorkDetail(_openedWork!, scheme);
    }

    final minPage = activeSource?.descriptor.zeroBasedPagination == true
        ? 0
        : 1;
    final displayPage = activeSource?.descriptor.zeroBasedPagination == true
        ? _page + 1
        : _page;

    return Scaffold(
      resizeToAvoidBottomInset: false,
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
        children: [
          Row(
            children: [
              GlyphIcon(AppGlyphs.dashboard, color: scheme.primary),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      t.prisma.workspaceTitle(count: sources.length),
                      style: Theme.of(context).textTheme.titleMedium
                          ?.copyWith(fontWeight: FontWeight.w800),
                    ),
                    Text(
                      t.prisma.workspaceSubtitle,
                      style: Theme.of(context).textTheme.bodySmall
                          ?.copyWith(color: scheme.onSurfaceVariant),
                    ),
                  ],
                ),
              ),
              IconButton(
                key: const ValueKey('prisma_open_artists'),
                tooltip: 'Artists',
                icon: const GlyphIcon(AppGlyphs.search),
                onPressed: () => openPrismaArtistsCatalog(
                  context,
                  registry: widget.registry,
                  onOpenInReaderWithSurface:
                      (_, work, {playbackSurface}) async {
                        final request = buildCreatorWorkReaderRequest(
                          work,
                          playbackSurface: playbackSurface,
                        );
                        final result = await widget.dispatcher.dispatch(
                          request,
                        );
                        if (!result.success) {
                          await request.playbackSurface?.releaseFromReader();
                        }
                      },
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final src in sources)
                ChoiceChip(
                  key: ValueKey('prisma_site_${src.descriptor.id}'),
                  selected: src.descriptor.id == _selectedSourceId,
                  label: Text(src.descriptor.displayName),
                  onSelected: (_) {
                    final nextId = src.descriptor.id;
                    setState(() {
                      _selectedSourceId = nextId;
                      _service = CreatorArchiveService.all;
                    });
                    _runSearch(targetPage: _initialPageFor(nextId));
                  },
                ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: TextField(
                  key: const ValueKey('prisma_search_input'),
                  controller: _queryController,
                  decoration: venireInputDecoration(
                    context,
                    hintText: t.prisma.searchHint,
                  ),
                  onSubmitted: (_) => _runSearch(
                    targetPage: _initialPageFor(_selectedSourceId),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              FilledButton(
                key: const ValueKey('prisma_search_btn'),
                onPressed: () =>
                    _runSearch(targetPage: _initialPageFor(_selectedSourceId)),
                child: Text(t.prisma.searchButton),
              ),
            ],
          ),
          if (activeSource != null &&
              activeSource.descriptor.supportedServices.isNotEmpty) ...[
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 6,
              children: [
                for (final svc in activeSource.descriptor.supportedServices)
                  FilterChip(
                    selected: _service == svc,
                    label: Text(svc.label),
                    onSelected: (_) {
                      setState(() => _service = svc);
                      _runSearch(
                        targetPage: _initialPageFor(_selectedSourceId),
                      );
                    },
                  ),
              ],
            ),
          ],
          if (_loading) ...[
            const SizedBox(height: 12),
            const M3EProgressIndicator.linear(),
          ],
          if (_errorMessage != null) ...[
            const SizedBox(height: 12),
            M3ECard(
              variant: M3ECardVariant.filled,
              color: scheme.errorContainer,
              padding: EdgeInsets.zero,
              child: ListTile(
                leading: GlyphIcon(AppGlyphs.error, color: scheme.error),
                title: Text(t.prisma.requestFailed(error: _errorMessage!)),
                trailing: FilledButton.tonal(
                  onPressed: () => _runSearch(),
                  child: Text(t.prisma.retryButton),
                ),
              ),
            ),
          ],
          if (_result != null) ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: scheme.surfaceContainerLow,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    t.prisma.dialectPreview(
                      preview: _result!.translated.requestPreview,
                    ),
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      fontFamily: 'monospace',
                      color: scheme.primary,
                    ),
                  ),
                  for (final note in _result!.translated.notes)
                    Padding(
                      padding: const EdgeInsets.only(top: 4),
                      child: Text(
                        '• $note',
                        style: Theme.of(context).textTheme.bodySmall
                            ?.copyWith(color: scheme.onSurfaceVariant),
                      ),
                    ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            if (_result!.works.isEmpty && !_loading && _errorMessage == null)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 16),
                child: Text(
                  t.prisma.emptyResults,
                  style: Theme.of(context).textTheme.bodyMedium
                      ?.copyWith(color: scheme.onSurfaceVariant),
                ),
              ),
            for (final work in _result!.works)
              VenireSurfaceCard(
                margin: const EdgeInsets.only(bottom: 10),
                padding: EdgeInsets.zero,
                child: ListTile(
                  leading: CircleAvatar(
                    backgroundColor: Color(work.accentTopHex),
                    child: Text(
                      work.sourceDisplayName.characters.first,
                      style: const TextStyle(color: Colors.white),
                    ),
                  ),
                  title: Text(work.title),
                  subtitle: Text(
                    '${work.sourceDisplayName} · ${work.artistName} · ${work.kind.label}'
                    '${work.attachments.isNotEmpty ? t.prisma.attachmentsCountSuffix(count: work.attachments.length) : ''}'
                    '${work.chapters.isNotEmpty ? t.prisma.chaptersCountSuffix(count: work.chapters.length) : ''}',
                  ),
                  trailing: FilledButton.tonal(
                    onPressed: () => _openWorkDetail(work),
                    child: Text(t.prisma.detailButton),
                  ),
                ),
              ),
            if (_page > minPage || _result!.hasNextPage) ...[
              const SizedBox(height: 8),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  FilledButton.tonal(
                    key: const ValueKey('prisma_prev_page_btn'),
                    onPressed: _page > minPage && !_loading
                        ? () => _runSearch(targetPage: _page - 1)
                        : null,
                    child: Text(t.prisma.prevPage),
                  ),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 14),
                    child: Text(t.prisma.pageIndicator(page: displayPage)),
                  ),
                  FilledButton.tonal(
                    key: const ValueKey('prisma_next_page_btn'),
                    onPressed: _result!.hasNextPage && !_loading
                        ? () => _runSearch(targetPage: _page + 1)
                        : null,
                    child: Text(t.prisma.nextPage),
                  ),
                ],
              ),
            ],
          ],
        ],
      ),
    );
  }

  Widget _buildWorkDetail(MediaWork work, ColorScheme scheme) {
    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const GlyphIcon(AppGlyphs.arrowBack),
          onPressed: () => setState(() => _openedWork = null),
        ),
        title: Text(t.prisma.detailTitle(sourceName: work.sourceDisplayName)),
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          if (_loadingDetail) const M3EProgressIndicator.linear(),
          Container(
            height: 220,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(18),
              gradient: LinearGradient(
                colors: [Color(work.accentTopHex), Color(work.accentBottomHex)],
              ),
            ),
            alignment: Alignment.bottomLeft,
            padding: const EdgeInsets.all(16),
            child: Text(
              work.title,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 18,
                fontWeight: FontWeight.w800,
              ),
            ),
          ),
          const SizedBox(height: 14),
          Text(
            t.prisma.authorAndScore(artist: work.artistName, score: work.score),
            style: Theme.of(context).textTheme.titleSmall,
          ),
          if (work.sourceUrl.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(
              t.prisma.sourceLinkLabel(url: work.sourceUrl),
              style: Theme.of(context).textTheme.bodySmall
                  ?.copyWith(color: scheme.onSurfaceVariant),
            ),
          ],
          if (work.description.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              work.description,
              style: Theme.of(context).textTheme.bodyMedium,
            ),
          ],
          const SizedBox(height: 8),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [for (final tag in work.tags) Chip(label: Text('#$tag'))],
          ),
          if (work.attachments.isNotEmpty) ...[
            const SizedBox(height: 10),
            Text(
              t.prisma.attachmentsHeading(count: work.attachments.length),
              style: Theme.of(context).textTheme.titleSmall,
            ),
            for (final att in work.attachments)
              ListTile(
                dense: true,
                contentPadding: EdgeInsets.zero,
                leading: const GlyphIcon(AppGlyphs.attach, size: 18),
                title: Text(att.name),
                subtitle: Text(
                  t.prisma.attachmentSizeMb(
                    mb: (att.sizeBytes / (1024 * 1024)).toStringAsFixed(1),
                    kind: att.kind,
                  ),
                ),
              ),
          ],
          if (work.chapters.isNotEmpty) ...[
            const SizedBox(height: 10),
            Text(
              t.prisma.chaptersHeading(count: work.chapters.length),
              style: Theme.of(context).textTheme.titleSmall,
            ),
            for (final ch in work.chapters)
              ListTile(
                dense: true,
                contentPadding: EdgeInsets.zero,
                title: Text('${ch.volume} ${ch.number} · ${ch.title}'),
                subtitle: Text(
                  '${ch.language}${ch.scanlationGroup.isNotEmpty ? ' · ${ch.scanlationGroup}' : ''}',
                ),
              ),
          ],
          const SizedBox(height: 10),
          Text(
            t.prisma.commentsHeading(count: work.comments.length),
            style: Theme.of(context).textTheme.titleSmall,
          ),
          if (work.comments.isEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 4),
              child: Text(
                t.prisma.commentsEmpty,
                style: Theme.of(context).textTheme.bodySmall
                    ?.copyWith(color: scheme.onSurfaceVariant),
              ),
            )
          else
            for (final cm in work.comments)
              ListTile(
                dense: true,
                contentPadding: EdgeInsets.zero,
                leading: const GlyphIcon(AppGlyphs.comment, size: 18),
                title: Text(cm.authorName),
                subtitle: Text(cm.body),
              ),
          const SizedBox(height: 12),
          FilledButton.icon(
            key: const ValueKey('prisma_handoff_rossi_btn'),
            onPressed: () async {
              final pageUrls = <String>[
                ...work.resolvedPageUrls,
                for (final attachment in work.attachments)
                  if ((attachment.kind == 'video' ||
                          attachment.kind == 'photo' ||
                          attachment.kind == 'gif' ||
                          CreatorWorkDetailPage.isVideoUrl(attachment.url)) &&
                      !work.resolvedPageUrls.contains(attachment.url))
                    attachment.url,
              ];
              final videoUrls = <String>{
                for (final url in work.resolvedPageUrls)
                  if (CreatorWorkDetailPage.isVideoUrl(url)) url,
                for (final attachment in work.attachments)
                  if (attachment.kind == 'video' ||
                      CreatorWorkDetailPage.isVideoUrl(attachment.url))
                    attachment.url,
              };
              final activeIdentity = ActiveVideoScope.instance.mediaIdentity;
              final belongsToWork =
                  activeIdentity != null && pageUrls.contains(activeIdentity);
              final playbackHandoff = belongsToWork
                  ? ActiveVideoScope.instance.export()
                  : null;
              var initialPage = activeIdentity == null
                  ? 0
                  : pageUrls.indexOf(activeIdentity).clamp(0, pageUrls.length);
              if (playbackHandoff != null &&
                  !pageUrls.contains(playbackHandoff.mediaIdentity)) {
                pageUrls.add(playbackHandoff.mediaIdentity);
                videoUrls.add(playbackHandoff.mediaIdentity);
                initialPage = pageUrls.length - 1;
              }
              final result = await widget.dispatcher.dispatch(
                OpenMediaRequest(
                  sourceId: work.sourceId,
                  uri: work.originalUrl.isNotEmpty
                      ? work.originalUrl
                      : 'venire://${work.sourceId}/work/${work.id}',
                  title: work.title,
                  pageUrls: pageUrls,
                  videoUrls: videoUrls,
                  initialPage: initialPage,
                  headers: work.mediaHeaders,
                  playbackHandoff: playbackHandoff,
                ),
              );
              if (!result.success) await playbackHandoff?.release();
            },
            icon: const GlyphIcon(AppGlyphs.fullscreen),
            label: Text(t.prisma.handoffRossiButton),
          ),
        ],
      ),
    );
  }
}
