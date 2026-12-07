import 'package:file_selector/file_selector.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:module_ptilo/i18n/strings.g.dart';
import 'package:ptilo_bridge/ptilo_bridge.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_quick_review/venire_quick_review.dart';

import 'ptilo_async_image.dart';
import 'ptilo_quick_review_page.dart';
import 'ptilo_settings_store.dart';
import 'ptilo_workspace_controller.dart';

part 'ptilo_recommendation_batch_detail.dart';

const _historyFilters = [
  [
    PtiloRecommendationType.illust,
    PtiloRecommendationType.manga,
    PtiloRecommendationType.artist,
  ],
  [PtiloRecommendationType.novel],
  [PtiloRecommendationType.artist],
];
const _cloudPlaceholder = 'ptilo-reading-cloud-ref';

Future<void> openPtiloRecommendationHistory(
  BuildContext context,
  PtiloWorkspaceController controller,
  ValueChanged<PtiloArtworkItem> onOpenDetail, {
  PtiloSettingsStore? settingsStore,
  int filter = 0,
}) => Navigator.of(context).push<void>(
  MaterialPageRoute(
    builder: (context) => Scaffold(
      appBar: AppBar(title: Text(context.t.ptilo.recommend_history)),
      body: PtiloRecommendationHistoryView(
        controller: controller,
        settingsStore: settingsStore,
        initialFilter: filter,
        onOpenDetail: (item) {
          Navigator.of(context).pop();
          onOpenDetail(item);
        },
      ),
    ),
  ),
);

/// Also hosted as a library panel. Every entry is read from account-scoped Rust storage.
class PtiloRecommendationHistoryView extends StatefulWidget {
  const PtiloRecommendationHistoryView({
    super.key,
    required this.controller,
    required this.onOpenDetail,
    this.onBack,
    this.settingsStore,
    this.initialFilter = 0,
  });

  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;
  final VoidCallback? onBack;
  final PtiloSettingsStore? settingsStore;
  final int initialFilter;

  @override
  State<PtiloRecommendationHistoryView> createState() => _HistoryState();
}

class _HistoryState extends State<PtiloRecommendationHistoryView> {
  late int _filter = widget.initialFilter;
  PtiloWorkspaceController get _controller => widget.controller;
  int _account = 0;
  int _generation = 0;
  int? _next;
  String? _query;
  Object? _error;
  bool _busy = false;
  PtiloRecommendationBatch? _selected;
  List<PtiloRecommendationEntry> _entries = const [];

  @override
  void initState() {
    super.initState();
    _controller.addListener(_accountChanged);
    _accountChanged();
  }

  @override
  void dispose() {
    _controller.removeListener(_accountChanged);
    super.dispose();
  }

  void _accountChanged() {
    final id = _controller.recommendHistory.accountId;
    if (id == _account) return;
    _account = id;
    _query = null;
    _selected = null;
    _entries = const [];
    _load();
  }

  Future<void> _load({bool more = false, bool locate = false}) async {
    if (more && (_next == null || _busy)) return;
    final generation = ++_generation;
    setState(() {
      _busy = true;
      _error = null;
    });
    if (_account == 0 || !_controller.routesRecommendationHistory) {
      setState(() => _busy = false);
      return;
    }
    try {
      final result = await _controller.client.listRecommendationHistory(
        _account,
        types: _query == null ? _historyFilters[_filter] : const [],
        query: _query,
        offset: more ? _next! : 0,
      );
      if (!mounted || _generation != generation) return;
      setState(() {
        _entries = [if (more) ..._entries, ...result.entries];
        _next = result.nextOffset;
        if (locate && _entries.length == 1 && _next == null)
          _selected = _entries.single.batch;
      });
    } catch (error) {
      if (mounted && _generation == generation) setState(() => _error = error);
    } finally {
      if (mounted && _generation == generation) setState(() => _busy = false);
    }
  }

  Future<void> _find() async {
    String input = _query ?? '';
    final result = await showVenireOverlay<String>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: Text(dialog.t.ptilo.recommend_history_locate),
        content: TextFormField(
          initialValue: input,
          autofocus: true,
          decoration: InputDecoration(
            labelText: dialog.t.ptilo.recommend_history_locate_hint,
          ),
          onChanged: (value) => input = value,
          onFieldSubmitted: (value) => Navigator.pop(dialog, value.trim()),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialog),
            child: Text(dialog.t.ptilo.cancel),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialog, input.trim()),
            child: Text(dialog.t.ptilo.apply),
          ),
        ],
      ),
    );
    if (!mounted || result == null) return;
    _query = result.isEmpty ? null : result;
    await _load(locate: _query != null);
  }

  Future<void> _action(Future<void> Function(int account) action) async {
    if (_account == 0 || _busy) return;
    final generation = ++_generation;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await action(_account);
      if (mounted && generation == _generation) await _load();
    } catch (error) {
      if (mounted && generation == _generation) setState(() => _error = error);
    } finally {
      if (mounted && generation == _generation) setState(() => _busy = false);
    }
  }

  Future<void> _retention() async {
    final texts = context.t.ptilo;
    final store = widget.settingsStore;
    var count =
        store?.intValue('browsing.recommendationHistoryMaxBatches', 100) ?? 100;
    var age =
        store?.intValue('browsing.recommendationHistoryMaxAgeDays', 30) ?? 30;
    if (store == null) {
      try {
        final settings = await _controller.client.recommendationHistory(
          _account,
          'retention',
        );
        count = settings['maxBatches'] as int;
        age = settings['maxAgeDays'] as int;
      } catch (error) {
        if (mounted) setState(() => _error = error);
        return;
      }
    }
    if (!mounted) return;
    final confirmed = await showVenireOverlay<bool>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: Text(texts.recommend_history_retention),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextFormField(
              initialValue: '$count',
              keyboardType: TextInputType.number,
              decoration: InputDecoration(
                labelText: texts.recommend_history_max_batches,
              ),
              onChanged: (value) => count = int.tryParse(value) ?? 100,
            ),
            TextFormField(
              initialValue: '$age',
              keyboardType: TextInputType.number,
              decoration: InputDecoration(
                labelText: texts.recommend_history_max_age,
              ),
              onChanged: (value) => age = int.tryParse(value) ?? 30,
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialog),
            child: Text(texts.cancel),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialog, true),
            child: Text(texts.apply),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    await _action((account) async {
      final values = {
        'browsing.recommendationHistoryMaxBatches': count.clamp(1, 5000),
        'browsing.recommendationHistoryMaxAgeDays': age.clamp(0, 3650),
      };
      if (store != null) {
        if (!await store.setValues(values, optimistic: false))
          throw StateError(
            store.lastError ?? texts.recommend_history_retention,
          );
      } else {
        for (final entry in values.entries) {
          await _controller.client.setSetting(entry.key, '${entry.value}');
        }
      }
      await _controller.client.recommendationHistory(account, 'prune');
    });
  }

  Future<void> _sync() async {
    final account = _account;
    var key = '';
    final confirmed = await showVenireOverlay<bool>(
      context: context,
      builder: (dialog) {
        final texts = dialog.t.ptilo;
        return AlertDialog(
          title: Text(texts.recommend_history_sync),
          content: TextField(
            obscureText: true,
            autocorrect: false,
            enableSuggestions: false,
            decoration: InputDecoration(
              labelText: texts.recommend_history_sync_key,
              helperText: texts.recommend_history_sync_hint,
              helperMaxLines: 3,
            ),
            onChanged: (value) => key = value.trim(),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialog),
              child: Text(texts.cancel),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(dialog, true),
              child: Text(texts.apply),
            ),
          ],
        );
      },
    );
    if (!mounted || confirmed != true || _account != account || key.isEmpty)
      return;
    await _action((account) async {
      await _controller.client.recommendationHistory(account, 'sync_webdav', {
        'recoveryKey': key,
      });
    });
  }

  Future<void> _import() async => _action((account) async {
    final file = await openFile();
    if (file == null || !mounted || account != _account) return;
    if (await file.length() > 6100000) {
      if (mounted) _message(context.t.ptilo.recommend_history_shaft_ignored);
      return;
    }
    final result = await _controller.client.recommendationHistory(
      account,
      'import_shaft',
      {'fileName': file.name, 'text': await file.readAsString()},
    );
    if (!mounted) return;
    if (result['status'] == 'already_imported')
      _message(context.t.ptilo.recommend_history_shaft_duplicate);
    if (result['status'] == 'ignored')
      _message(context.t.ptilo.recommend_history_shaft_ignored);
  });

  void _message(String text) =>
      ScaffoldMessenger.maybeOf(context)
          ?.showSnackBar(SnackBar(content: Text(text)));

  Future<void> _remove([String? id]) async {
    final texts = context.t.ptilo;
    final label = id == null
        ? texts.recommend_history_clear
        : texts.recommend_history_delete;
    final account = _account;
    final filter = _filter;
    final confirmed = await showVenireOverlay<bool>(
      context: context,
      builder: (dialog) => AlertDialog(
        title: Text(label),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialog),
            child: Text(texts.cancel),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialog, true),
            child: Text(label),
          ),
        ],
      ),
    );
    if (!mounted || confirmed != true || account != _account) return;
    await _action((account) async {
      if (id != null) {
        await _controller.client.recommendationHistory(account, 'delete', {
          'batchId': id,
        });
      } else {
        await _controller.client.recommendationHistory(account, 'clear', {
          'types': _historyFilters[filter]
              .map((type) => type.name)
              .toList(growable: false),
        });
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final texts = context.t.ptilo;
    final selected = _selected;
    if (selected != null)
      return _PtiloRecommendationBatchDetail(
        key: ValueKey((_account, selected.id)),
        controller: _controller,
        account: _account,
        batch: selected,
        onOpenDetail: widget.onOpenDetail,
        onBack: () {
          setState(() => _selected = null);
          _load();
        },
      );
    return ListView(
      key: const ValueKey('ptilo_recommendation_history_page'),
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 100),
      children: [
        if (widget.onBack != null)
          Align(
            alignment: Alignment.centerLeft,
            child: BackButton(onPressed: widget.onBack),
          ),
        if (_account == 0 || !_controller.routesRecommendationHistory)
          Text(texts.recommend_history_sign_in)
        else ...[
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              FilledButton.tonalIcon(
                onPressed: _find,
                icon: const Icon(Icons.search),
                label: Text(texts.recommend_history_locate),
              ),
              PopupMenuButton<int>(
                enabled: !_busy,
                onSelected: (value) => switch (value) {
                  0 => _retention(),
                  1 => _import(),
                  2 => _remove(),
                  _ => _sync(),
                },
                itemBuilder: (_) => [
                  PopupMenuItem(
                    value: 0,
                    child: Text(texts.recommend_history_retention),
                  ),
                  PopupMenuItem(
                    value: 1,
                    child: Text(texts.recommend_history_shaft),
                  ),
                  PopupMenuItem(
                    value: 2,
                    child: Text(texts.recommend_history_clear),
                  ),
                  PopupMenuItem(
                    value: 3,
                    child: Text(texts.recommend_history_sync),
                  ),
                ],
              ),
              IconButton(
                onPressed: _busy ? null : _load,
                tooltip: texts.refresh,
                icon: const Icon(Icons.refresh),
              ),
            ],
          ),
          Wrap(
            spacing: 8,
            children: [
              for (final (index, label) in [
                texts.recommend_history_illust,
                texts.recommend_history_novel,
                texts.recommend_history_artist,
              ].indexed)
                ChoiceChip(
                  label: Text(label),
                  selected: _filter == index && _query == null,
                  onSelected: (_) {
                    _filter = index;
                    _query = null;
                    _load();
                  },
                ),
              if (_query case final String query)
                InputChip(
                  label: Text(query),
                  onDeleted: () {
                    _query = null;
                    _load();
                  },
                ),
            ],
          ),
          if (_busy) const LinearProgressIndicator(),
          if (_error case final Object error)
            Text(texts.recommend_history_failed(error: error)),
          if (_entries.isEmpty && !_busy && _error == null)
            Text(texts.recommend_history_empty),
          for (final entry in _entries)
            M3ECard(
              variant: M3ECardVariant.filled,
              child: Column(
                children: [
                  ListTile(
                    title: Text(_utcLabel(entry.batch.createdAt)),
                    subtitle: Text(
                      '#${entry.batch.id.split('-').first} · ${texts.recommend_history_count(count: entry.batch.count)} · '
                      '${entry.batch.complete ? texts.recommend_history_complete : texts.recommend_history_partial}',
                    ),
                    trailing: IconButton(
                      tooltip: texts.recommend_history_delete,
                      icon: const Icon(Icons.delete_outline),
                      onPressed: _busy ? null : () => _remove(entry.batch.id),
                    ),
                    onTap: () => setState(() => _selected = entry.batch),
                  ),
                  if (entry.preview.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
                      child: Row(
                        children: [
                          for (final item in entry.preview)
                            Expanded(
                              child: Padding(
                                padding: const EdgeInsets.all(3),
                                child: AspectRatio(
                                  aspectRatio: 1.25,
                                  child: _HistoryImage(
                                    client: _controller.client,
                                    item: item,
                                  ),
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                ],
              ),
            ),
          if (_next != null)
            Center(
              child: FilledButton.tonal(
                onPressed: _busy ? null : () => _load(more: true),
                child: Text(texts.recommend_history_load_saved),
              ),
            ),
        ],
      ],
    );
  }
}

String _utcLabel(DateTime date) =>
    '${date.toIso8601String().replaceFirst('T', ' ').split('.').first} UTC';

class _HistoryImage extends StatelessWidget {
  const _HistoryImage({required this.client, required this.item});
  final PtiloCoreClient client;
  final PtiloRecommendationSnapshot item;

  @override
  Widget build(BuildContext context) {
    final color = Theme.of(context).colorScheme.surfaceContainerHighest;
    return PtiloAsyncImage(
      url: item['previewUrl'] as String? ?? '',
      client: client,
      fit: BoxFit.cover,
      fallbackTopColor: color,
      fallbackBottomColor: color,
    );
  }
}
