import 'ptilo_bridge_models.dart';
import 'ptilo_core_client.dart';

enum PtiloRecommendationType { illust, manga, novel, artist }

typedef PtiloRecommendationSnapshot = Map<String, Object?>;

final class PtiloRecommendationBatch {
  PtiloRecommendationBatch.fromJson(Map<String, Object?> json)
    : id = json['id'] as String,
      type = PtiloRecommendationType.values.byName(
        json['recommendationType'] as String,
      ),
      createdAt = DateTime.fromMillisecondsSinceEpoch(
        json['createdAt'] as int,
        isUtc: true,
      ),
      count = json['itemCount'] as int,
      complete = json['status'] == 'COMPLETE',
      pageCount = json['pageCount'] as int? ?? 0,
      source = json['source'] as String? ?? '',
      canContinue =
          json['nextCursor'] is String && json['recommendationType'] != 'manga';

  final String id;
  final PtiloRecommendationType type;
  final DateTime createdAt;
  final int count;
  final bool complete;
  final int pageCount;
  final String source;
  final bool canContinue;
}

final class PtiloRecommendationPage {
  PtiloRecommendationPage.fromJson(Map<String, Object?> json)
    : items = _maps(json['items']),
      batchId = json['batchId'] as String?,
      batch = json['batch'] is Map<String, Object?>
          ? PtiloRecommendationBatch.fromJson(
              json['batch']! as Map<String, Object?>,
            )
          : null,
      nextOffset = json['nextOffset'] as int?;

  final List<PtiloRecommendationSnapshot> items;
  final String? batchId;
  final PtiloRecommendationBatch? batch;
  final int? nextOffset;
}

typedef PtiloRecommendationEntry = ({
  PtiloRecommendationBatch batch,
  List<PtiloRecommendationSnapshot> preview,
});

List<Map<String, Object?>> _maps(Object? value) =>
    (value as List<Object?>? ?? const [])
        .whereType<Map<String, Object?>>()
        .toList(growable: false);

extension PtiloRecommendationHistoryClient on PtiloCoreClient {
  Future<Map<String, Object?>> recommendationHistory(
    int accountId,
    String operation, [
    Map<String, Object?> params = const {},
  ]) async {
    final response = await transport.invoke(
      'recommendation_history.$operation',
      {...params, 'accountId': accountId},
    );
    if (!response.ok) {
      throw response.error ??
          const PtiloBridgeError(
            code: 'RECOMMENDATION_HISTORY_ERROR',
            message: 'Recommendation history request failed',
          );
    }
    final result = response.result as Map<String, Object?>;
    return result['data'] as Map<String, Object?>;
  }

  Future<PtiloRecommendationPage> loadRecommendationFeed({
    required int accountId,
    required PtiloRecommendationType type,
    String? batchId,
    int? offset,
    bool refresh = false,
    bool onEnter = false,
    bool continueHistory = false,
  }) async => PtiloRecommendationPage.fromJson(
    await recommendationHistory(accountId, 'feed', {
      'recommendationType': type.name,
      if (batchId != null) 'batchId': batchId,
      if (offset != null) 'offset': offset,
      'refresh': refresh,
      'onEnter': onEnter,
      if (continueHistory) 'continueHistory': true,
    }),
  );

  Future<({List<PtiloRecommendationEntry> entries, int? nextOffset})>
  listRecommendationHistory(
    int accountId, {
    List<PtiloRecommendationType> types = const [],
    String? query,
    int offset = 0,
    bool applyRetention = false,
  }) async {
    final result = await recommendationHistory(
      accountId,
      applyRetention ? 'open' : 'list',
      {
        'types': types.map((type) => type.name).toList(growable: false),
        if (query != null) 'query': query,
        'offset': offset,
      },
    );
    return (
      entries: _maps(result['entries'])
          .map(
            (entry) => (
              batch: PtiloRecommendationBatch.fromJson(
                entry['batch']! as Map<String, Object?>,
              ),
              preview: _maps(entry['preview']),
            ),
          )
          .toList(growable: false),
      nextOffset: result['nextOffset'] as int?,
    );
  }

  Future<PtiloRecommendationPage> readRecommendationBatch(
    int accountId,
    String batchId, {
    int offset = 0,
    int limit = 60,
    bool hydrate = false,
  }) async => PtiloRecommendationPage.fromJson(
    await recommendationHistory(
      accountId,
      hydrate ? 'hydrate_visible' : 'detail',
      {'batchId': batchId, 'offset': offset, 'limit': limit},
    ),
  );
}
