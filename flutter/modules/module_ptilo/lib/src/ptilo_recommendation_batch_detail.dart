part of 'ptilo_recommendation_history_page.dart';

class _PtiloRecommendationBatchDetail extends StatefulWidget {
  const _PtiloRecommendationBatchDetail({
    super.key,
    required this.batch,
    required this.controller,
    required this.account,
    required this.onOpenDetail,
    required this.onBack,
  });
  final PtiloRecommendationBatch batch;
  final PtiloWorkspaceController controller;
  final int account;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;
  final VoidCallback onBack;

  @override
  State<_PtiloRecommendationBatchDetail> createState() => _BatchDetailState();
}

class _BatchDetailState extends State<_PtiloRecommendationBatchDetail> {
  late PtiloRecommendationBatch _batch = widget.batch;
  List<PtiloRecommendationSnapshot> _items = [];
  int? _next;
  bool _loading = false;
  Object? _error;
  PtiloCoreClient get _client => widget.controller.client;
  bool get _isCurrent =>
      mounted && widget.account == widget.controller.recommendHistory.accountId;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load({bool more = false, bool online = false}) async {
    if (_loading || !_isCurrent) return;
    final offset = online ? _items.length : (more ? _next ?? 0 : 0);
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      if (online) {
        await _client.loadRecommendationFeed(
          accountId: widget.account,
          type: _batch.type,
          batchId: _batch.id,
          offset: offset,
        );
      }
      final page = await _client.readRecommendationBatch(
        widget.account,
        _batch.id,
        offset: offset,
        limit: 12,
      );
      if (!_isCurrent) return;
      setState(() {
        _batch = page.batch!;
        _items = [if (more || online) ..._items, ...page.items];
        _next = page.nextOffset;
      });
      if (page.items.any((item) => item['type'] == _cloudPlaceholder)) {
        final hydrated = await _client.readRecommendationBatch(
          widget.account,
          _batch.id,
          offset: offset,
          limit: 12,
          hydrate: true,
        );
        if (!_isCurrent) return;
        setState(() => _items = [..._items.take(offset), ...hydrated.items]);
      }
    } catch (error) {
      if (_isCurrent) setState(() => _error = error);
    } finally {
      if (_isCurrent) setState(() => _loading = false);
    }
  }

  void _open(PtiloRecommendationSnapshot item) {
    if (item['type'] == _cloudPlaceholder) return;
    if (_batch.type == PtiloRecommendationType.artist) {
      widget.controller.openArtistBubble(
        'artist:${item['id']}',
        item['title'] as String? ?? '',
      );
      return;
    }
    widget.onOpenDetail(
      widget.controller.recommendationSnapshotArtwork(item, _batch.type),
    );
  }

  Future<void> _review() async {
    final works = _items
        .where((item) => item['type'] != _cloudPlaceholder)
        .map(
          (item) => widget.controller.recommendationSnapshotArtwork(
            item,
            _batch.type,
          ),
        )
        .toList(growable: false);
    if (works.isEmpty) return;
    final review = QuickReviewController(useStackMode: true);
    review.startBatch(works.map((work) => work.id).toList(growable: false));
    try {
      await Navigator.of(context).push<void>(
        MaterialPageRoute(
          builder: (context) => Scaffold(
            appBar: AppBar(title: Text(context.t.ptilo.quick_review)),
            body: _BatchReview(
              works: works,
              review: review,
              controller: widget.controller,
              onOpenDetail: (item) {
                Navigator.of(context).pop();
                widget.onOpenDetail(item);
              },
            ),
          ),
        ),
      );
    } finally {
      review.dispose();
    }
  }

  @override
  Widget build(BuildContext context) {
    final texts = context.t.ptilo;
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 100),
      children: [
        ListTile(
          leading: BackButton(onPressed: widget.onBack),
          title: Text(_utcLabel(_batch.createdAt)),
          subtitle: SelectableText(
            '${_batch.id}\n${_batch.createdAt.millisecondsSinceEpoch}',
          ),
          trailing: IconButton(
            tooltip: texts.recommend_history_copy,
            icon: const Icon(Icons.copy),
            onPressed: () => Clipboard.setData(
              ClipboardData(
                text:
                    '${_batch.id}\n${_batch.createdAt.millisecondsSinceEpoch}',
              ),
            ),
          ),
        ),
        if (_batch.type == PtiloRecommendationType.illust ||
            _batch.type == PtiloRecommendationType.manga)
          Align(
            alignment: Alignment.centerLeft,
            child: FilledButton.tonalIcon(
              onPressed: _items.isEmpty ? null : _review,
              icon: const Icon(Icons.play_arrow),
              label: Text(texts.quick_review),
            ),
          ),
        if (_error case final Object error)
          ListTile(
            title: Text(texts.recommend_history_failed(error: error)),
            trailing: IconButton(
              tooltip: texts.refresh,
              icon: const Icon(Icons.refresh),
              onPressed: _load,
            ),
          ),
        if (_loading) const LinearProgressIndicator(),
        for (final item in _items)
          ListTile(
            leading: SizedBox(
              width: 48,
              height: 48,
              child: _HistoryImage(client: _client, item: item),
            ),
            title: Text(
              (item['title'] as String?)?.isNotEmpty == true
                  ? item['title']! as String
                  : '#${item['id']}',
            ),
            subtitle: item['authorName'] is String
                ? Text(item['authorName']! as String)
                : null,
            onTap: item['type'] == _cloudPlaceholder ? null : () => _open(item),
          ),
        if (_next != null)
          Center(
            child: FilledButton.tonal(
              onPressed: _loading ? null : () => _load(more: true),
              child: Text(texts.recommend_history_load_saved),
            ),
          ),
        if (_next == null &&
            _batch.canContinue &&
            _items.length == _batch.count)
          Center(
            child: FilledButton.tonal(
              onPressed: _loading ? null : () => _load(online: true),
              child: Text(texts.recommend_history_continue),
            ),
          ),
      ],
    );
  }
}

class _BatchReview extends StatefulWidget {
  const _BatchReview({
    required this.works,
    required this.review,
    required this.controller,
    required this.onOpenDetail,
  });
  final List<PtiloArtworkItem> works;
  final QuickReviewController review;
  final PtiloWorkspaceController controller;
  final ValueChanged<PtiloArtworkItem> onOpenDetail;

  @override
  State<_BatchReview> createState() => _BatchReviewState();
}

class _BatchReviewState extends State<_BatchReview> {
  int _index = 0;

  @override
  Widget build(BuildContext context) => PtiloQuickReviewPage(
    artworks: widget.works,
    controller: widget.review,
    currentIndex: _index,
    onAdvanceIndex: (index) => setState(() => _index = index),
    client: widget.controller.client,
    onOpenDetail: widget.onOpenDetail,
    onClose: () => Navigator.of(context).pop(),
  );
}
