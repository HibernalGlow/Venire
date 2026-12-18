part of 'quick_review_models.dart';

/// The same wire format is used for Rust-owned snapshots and scoped reviews.
/// A null batch denotes a legacy single-work edit that never moves the cursor.
final class _ReviewUndoEntry {
  const _ReviewUndoEntry(this.batchId, this.previous);

  final String? batchId;
  final Map<String, QuickReviewReadState> previous;

  Map<String, Object?> toJson() => batchId == null
      ? {'workId': previous.keys.single, 'prev': previous.values.single.name}
      : {
          'batchId': batchId,
          'previousStatuses': previous.map(
            (id, state) => MapEntry(id, state.name),
          ),
        };

  static _ReviewUndoEntry? parse(
    Object? raw,
    List<QuickReviewBatchSnapshot> history,
  ) {
    if (raw is! Map) return null;
    final id = raw['batchId'];
    if (id == null) {
      final work = '${raw['workId'] ?? ''}'.trim();
      final prev = QuickReviewReadState.values
          .where((s) => s.name == raw['prev'])
          .firstOrNull;
      if (work.isEmpty || prev == null) return null;
      return _ReviewUndoEntry(null, {work: prev});
    }
    final batch = history.where((b) => b.id == id).firstOrNull;
    final statuses = raw['previousStatuses'];
    if (batch == null || statuses is! Map) return null;
    final works = batch.workIds.toSet();
    final before = <String, QuickReviewReadState>{};
    for (final e in statuses.entries) {
      final status = switch (e.value) {
        'unread' => QuickReviewReadState.unread,
        'viewed' => QuickReviewReadState.viewed,
        _ => null,
      };
      if (status == null || !works.contains(e.key)) return null;
      before[e.key as String] = status;
    }
    return _ReviewUndoEntry(batch.id, before);
  }
}
