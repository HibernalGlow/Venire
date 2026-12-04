import 'package:flutter/material.dart';
import 'package:venire_contracts/venire_contracts.dart';
import 'package:venire_shell_ui/venire_shell_ui.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

import 'prisma_site_catalog.dart';

/// Venire 隔离模块：Prisma 多源图站、创作者归档与漫画/轻小说客户端。
final class PrismaModule implements VenireUiModule {
  PrismaModule({ContentSourceRegistry? registry})
    : _registry = registry ?? ContentSourceRegistry.instance;

  final ContentSourceRegistry _registry;

  @override
  IconData get icon => Icons.auto_awesome_mosaic_rounded;

  @override
  ModuleDescriptor get descriptor => const ModuleDescriptor(
    id: 'prisma',
    displayName: 'Prisma',
    summary: '多源 Booru、Pawchive/Kemono/Coomer 创作者归档与 MangaDex/RanobeLib',
    capabilities: {
      ModuleCapability.illustDiscovery,
      ModuleCapability.novelReader,
    },
  );

  @override
  Future<void> initialize(CapabilityDispatcher dispatcher) async {
    PrismaSourceRegistrar.registerAll(_registry);
  }

  @override
  Future<void> dispose() async {}

  @override
  Future<CapabilityResult> handleCapability(CapabilityRequest request) async {
    if (request is SearchQueryRequest) {
      PrismaSourceRegistrar.registerAll(_registry);
      final works = await _registry.searchAcrossSources(query: request.query);
      return CapabilityResult.ok(
        handledByModuleId: descriptor.id,
        payload: {'count': works.length},
      );
    }
    return const CapabilityResult.unhandled('Prisma 暂不处理该能力请求');
  }

  @override
  Widget buildWorkspace(
    BuildContext context,
    CapabilityDispatcher dispatcher,
  ) {
    PrismaSourceRegistrar.registerAll(_registry);
    return PrismaWorkspaceView(
      registry: _registry,
      dispatcher: dispatcher,
    );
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
  bool _includeR18 = false;
  bool _hideAi = false;
  SourceSearchResult? _result;
  MediaWork? _openedWork;

  @override
  void initState() {
    super.initState();
    _runSearch();
  }

  @override
  void dispose() {
    _queryController.dispose();
    super.dispose();
  }

  Future<void> _runSearch() async {
    final source = widget.registry.byId(_selectedSourceId);
    if (source == null) return;
    final res = await source.search(
      SourceSearchQuery(
        sourceId: _selectedSourceId,
        query: _queryController.text,
        includeR18: _includeR18,
        hideAi: _hideAi,
        creatorService: _service,
      ),
      credentials: widget.registry.credentialsFor(_selectedSourceId),
    );
    if (!mounted) return;
    setState(() => _result = res);
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final sources = widget.registry.byOrigin(PrismaSourceRegistrar.originId);
    final activeSource = widget.registry.byId(_selectedSourceId);

    if (_openedWork != null) {
      return _buildWorkDetail(_openedWork!, scheme);
    }

    return Scaffold(
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
        children: [
          Row(
            children: [
              Icon(Icons.auto_awesome_mosaic_rounded, color: scheme.primary),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Prisma 多源图站与创作者归档（${sources.length} 站已继承给 Ptilo）',
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Text(
                      'Pawchive · Kemono · Coomer · 7 大 Booru · MangaDex/MangaLib/RanobeLib',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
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
                    setState(() {
                      _selectedSourceId = src.descriptor.id;
                      _service = CreatorArchiveService.all;
                    });
                    _runSearch();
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
                  decoration: InputDecoration(
                    isDense: true,
                    hintText: '输入标签/关键词/排除项（如 ptilopsis -monochrome）',
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                  onSubmitted: (_) => _runSearch(),
                ),
              ),
              const SizedBox(width: 8),
              FilledButton(
                key: const ValueKey('prisma_search_btn'),
                onPressed: _runSearch,
                child: const Text('搜索'),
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
                      _runSearch();
                    },
                  ),
              ],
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
                    '方言转译预览：${_result!.translated.requestPreview}',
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
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            for (final work in _result!.works)
              Card(
                margin: const EdgeInsets.only(bottom: 10),
                child: ListTile(
                  leading: CircleAvatar(
                    backgroundColor: Color(work.accentTopHex),
                    child: Text(
                      work.sourceDisplayName.substring(0, 1),
                      style: const TextStyle(color: Colors.white),
                    ),
                  ),
                  title: Text(work.title),
                  subtitle: Text(
                    '${work.sourceDisplayName} · ${work.artistName} · ${work.kind.label}'
                    '${work.attachments.isNotEmpty ? ' · ${work.attachments.length} 个附件' : ''}'
                    '${work.chapters.isNotEmpty ? ' · ${work.chapters.length} 话' : ''}',
                  ),
                  trailing: FilledButton.tonal(
                    onPressed: () => setState(() => _openedWork = work),
                    child: const Text('详情'),
                  ),
                ),
              ),
          ],
        ],
      ),
    );
  }

  Widget _buildWorkDetail(MediaWork work, ColorScheme scheme) {
    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded),
          onPressed: () => setState(() => _openedWork = null),
        ),
        title: Text('${work.sourceDisplayName} · 便当详情'),
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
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
            '作者：${work.artistName} · 评分：${work.score}',
            style: Theme.of(context).textTheme.titleSmall,
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              for (final tag in work.tags) Chip(label: Text('#$tag')),
            ],
          ),
          if (work.attachments.isNotEmpty) ...[
            const SizedBox(height: 10),
            Text(
              '创作者附件（${work.attachments.length}）',
              style: Theme.of(context).textTheme.titleSmall,
            ),
            for (final att in work.attachments)
              ListTile(
                dense: true,
                contentPadding: EdgeInsets.zero,
                leading: const Icon(Icons.attach_file_rounded, size: 18),
                title: Text(att.name),
                subtitle: Text(
                  '${(att.sizeBytes / (1024 * 1024)).toStringAsFixed(1)} MB · ${att.kind}',
                ),
              ),
          ],
          if (work.chapters.isNotEmpty) ...[
            const SizedBox(height: 10),
            Text(
              '章节目录（${work.chapters.length}）',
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
          const SizedBox(height: 12),
          FilledButton.icon(
            key: const ValueKey('prisma_handoff_rossi_btn'),
            onPressed: () {
              widget.dispatcher.dispatch(
                OpenMediaRequest(
                  sourceId: work.sourceId,
                  uri: 'venire://${work.sourceId}/work/${work.id}',
                  title: work.title,
                ),
              );
            },
            icon: const Icon(Icons.fullscreen_rounded),
            label: const Text('移交 Rossi 阅读器全屏无损看图'),
          ),
        ],
      ),
    );
  }
}
