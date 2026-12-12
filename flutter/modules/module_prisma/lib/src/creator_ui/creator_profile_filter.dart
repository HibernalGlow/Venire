import 'package:flutter/foundation.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

enum CreatorMediaFilter {
  all('全部'),
  images('仅图片'),
  video('含视频'),
  attachments('含附件'),
  multiPage('多图集'),
  text('文字帖');

  const CreatorMediaFilter(this.label);
  final String label;
}

enum CreatorRatioFilter {
  all('不限'),
  landscape('横图'),
  portrait('竖图'),
  square('方形');

  const CreatorRatioFilter(this.label);
  final String label;
}

enum CreatorTimeRangeFilter {
  all('不限'),
  h24('24h'),
  d7('1周'),
  m1('1月'),
  y1('1年');

  const CreatorTimeRangeFilter(this.label);
  final String label;
}

enum CreatorCollectionSort {
  defaultOrder('默认顺序'),
  newest('最新发布'),
  oldest('最早发布'),
  mostPages('页数最多'),
  mostAttachments('附件最多');

  const CreatorCollectionSort(this.label);
  final String label;
}

enum CreatorLayoutMode {
  masonry('瀑布流'),
  grid('网格'),
  stream('信息流');

  const CreatorLayoutMode(this.label);
  final String label;

  CreatorLayoutMode get next => switch (this) {
    masonry => grid,
    grid => stream,
    stream => masonry,
  };
}

@immutable
final class CreatorCollectionFilter {
  const CreatorCollectionFilter({
    this.query = '',
    this.tag,
    this.media = CreatorMediaFilter.all,
    this.ratio = CreatorRatioFilter.all,
    this.timeRange = CreatorTimeRangeFilter.all,
    this.sort = CreatorCollectionSort.defaultOrder,
  });

  static const empty = CreatorCollectionFilter();

  final String query;
  final String? tag;
  final CreatorMediaFilter media;
  final CreatorRatioFilter ratio;
  final CreatorTimeRangeFilter timeRange;
  final CreatorCollectionSort sort;

  bool get isActive => activeCount > 0;

  int get activeCount => [
    query.trim().isNotEmpty,
    tag != null && tag!.trim().isNotEmpty,
    media != CreatorMediaFilter.all,
    ratio != CreatorRatioFilter.all,
    timeRange != CreatorTimeRangeFilter.all,
    sort != CreatorCollectionSort.defaultOrder,
  ].where((v) => v).length;

  List<(String key, String label)> get summaryChips => [
    if (query.trim().isNotEmpty) ('query', '“${query.trim()}”'),
    if (tag != null && tag!.trim().isNotEmpty) ('tag', '#${tag!.trim()}'),
    if (media != CreatorMediaFilter.all) ('media', media.label),
    if (ratio != CreatorRatioFilter.all) ('ratio', ratio.label),
    if (timeRange != CreatorTimeRangeFilter.all) ('time', timeRange.label),
    if (sort != CreatorCollectionSort.defaultOrder) ('sort', sort.label),
  ];

  CreatorCollectionFilter copyWith({
    String? query,
    String? tag,
    bool clearTag = false,
    CreatorMediaFilter? media,
    CreatorRatioFilter? ratio,
    CreatorTimeRangeFilter? timeRange,
    CreatorCollectionSort? sort,
  }) {
    return CreatorCollectionFilter(
      query: query ?? this.query,
      tag: clearTag ? null : (tag ?? this.tag),
      media: media ?? this.media,
      ratio: ratio ?? this.ratio,
      timeRange: timeRange ?? this.timeRange,
      sort: sort ?? this.sort,
    );
  }

  CreatorCollectionFilter clearDimension(String key) => switch (key) {
    'query' => copyWith(query: ''),
    'tag' => copyWith(clearTag: true),
    'media' => copyWith(media: CreatorMediaFilter.all),
    'ratio' => copyWith(ratio: CreatorRatioFilter.all),
    'time' => copyWith(timeRange: CreatorTimeRangeFilter.all),
    'sort' => copyWith(sort: CreatorCollectionSort.defaultOrder),
    _ => this,
  };

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is CreatorCollectionFilter &&
          query == other.query &&
          tag == other.tag &&
          media == other.media &&
          ratio == other.ratio &&
          timeRange == other.timeRange &&
          sort == other.sort;

  @override
  int get hashCode => Object.hash(query, tag, media, ratio, timeRange, sort);
}

bool isCreatorWorkVideo(MediaWork w) =>
    w.kind == MediaWorkKind.audioVideo ||
    w.attachments.any((a) => a.kind == 'video');

int creatorWorkAttachmentCount(MediaWork w) =>
    w.attachments.where((a) => a.kind != 'photo' && a.kind != 'gif').length;

bool isCreatorWorkTextPost(MediaWork w) =>
    w.previewUrl.isEmpty &&
    w.originalUrl.isEmpty &&
    w.description.trim().isNotEmpty;

/// 聚合作者档案标签与已加载作品中的标签，按频次降序。
List<({String tag, int count})> buildCreatorTagFacets({
  List<SourceCreatorTag> profileTags = const [],
  List<MediaWork> works = const [],
}) {
  final counts = <String, ({String display, int count})>{};
  for (final t in profileTags) {
    final name = t.tag.trim();
    if (name.isEmpty) continue;
    final key = name.toLowerCase();
    final prev = counts[key];
    final nextCount = t.postCount > 0 ? t.postCount : 1;
    if (prev == null || nextCount > prev.count) {
      counts[key] = (display: name, count: nextCount);
    }
  }
  if (counts.isEmpty) {
    for (final w in works) {
      for (final raw in w.tags) {
        final name = raw.trim();
        if (name.isEmpty) continue;
        final key = name.toLowerCase();
        final prev = counts[key];
        counts[key] = (display: prev?.display ?? name, count: (prev?.count ?? 0) + 1);
      }
    }
  } else {
    // 若已加载作品中出现档案标签未覆盖的新标签，补充进来。
    for (final w in works) {
      for (final raw in w.tags) {
        final name = raw.trim();
        if (name.isEmpty) continue;
        final key = name.toLowerCase();
        counts.putIfAbsent(key, () => (display: name, count: 1));
      }
    }
  }
  final list = [
    for (final e in counts.values) (tag: e.display, count: e.count),
  ]..sort((a, b) => b.count.compareTo(a.count));
  return list;
}

/// 在已加载的创作者作品集合内执行筛选与排序。
List<MediaWork> applyCreatorCollectionFilter(
  List<MediaWork> items,
  CreatorCollectionFilter filter, {
  DateTime? now,
}) {
  if (items.isEmpty || !filter.isActive) return items;
  final current = now ?? DateTime.now();
  final cutoff = switch (filter.timeRange) {
    CreatorTimeRangeFilter.all => null,
    CreatorTimeRangeFilter.h24 => current.subtract(const Duration(hours: 24)),
    CreatorTimeRangeFilter.d7 => current.subtract(const Duration(days: 7)),
    CreatorTimeRangeFilter.m1 => current.subtract(const Duration(days: 30)),
    CreatorTimeRangeFilter.y1 => current.subtract(const Duration(days: 365)),
  };
  final targetTag = filter.tag?.trim().toLowerCase();
  final queryTerms = _parseQueryTerms(filter.query);

  final filtered = <MediaWork>[];
  for (final w in items) {
    if (targetTag != null && targetTag.isNotEmpty) {
      final hasTag = w.tags.any((t) => t.trim().toLowerCase() == targetTag);
      if (!hasTag) continue;
    }

    if (!_matchesMedia(w, filter.media)) continue;
    if (!_matchesRatio(w, filter.ratio)) continue;

    if (cutoff != null) {
      final pub = w.publishedAt;
      if (pub == null || pub.isBefore(cutoff)) continue;
    }

    if (queryTerms.isNotEmpty && !_matchesQuery(w, queryTerms)) continue;

    filtered.add(w);
  }

  switch (filter.sort) {
    case CreatorCollectionSort.defaultOrder:
      break;
    case CreatorCollectionSort.newest:
      filtered.sort((a, b) {
        final da = a.publishedAt?.millisecondsSinceEpoch ?? 0;
        final db = b.publishedAt?.millisecondsSinceEpoch ?? 0;
        return db.compareTo(da);
      });
    case CreatorCollectionSort.oldest:
      filtered.sort((a, b) {
        final da = a.publishedAt?.millisecondsSinceEpoch ?? 0;
        final db = b.publishedAt?.millisecondsSinceEpoch ?? 0;
        return da.compareTo(db);
      });
    case CreatorCollectionSort.mostPages:
      filtered.sort((a, b) => b.pageCount.compareTo(a.pageCount));
    case CreatorCollectionSort.mostAttachments:
      filtered.sort(
        (a, b) => creatorWorkAttachmentCount(b).compareTo(
          creatorWorkAttachmentCount(a),
        ),
      );
  }

  return filtered;
}

bool _matchesMedia(MediaWork w, CreatorMediaFilter media) {
  return switch (media) {
    CreatorMediaFilter.all => true,
    CreatorMediaFilter.images =>
      !isCreatorWorkVideo(w) && !isCreatorWorkTextPost(w),
    CreatorMediaFilter.video => isCreatorWorkVideo(w),
    CreatorMediaFilter.attachments => creatorWorkAttachmentCount(w) > 0,
    CreatorMediaFilter.multiPage => w.pageCount > 1,
    CreatorMediaFilter.text => isCreatorWorkTextPost(w),
  };
}

bool _matchesRatio(MediaWork w, CreatorRatioFilter ratio) {
  if (ratio == CreatorRatioFilter.all) return true;
  final ar = w.aspectRatio;
  if (ar <= 0) return false;
  return switch (ratio) {
    CreatorRatioFilter.all => true,
    CreatorRatioFilter.landscape => ar > 1.05,
    CreatorRatioFilter.portrait => ar < 0.95,
    CreatorRatioFilter.square => ar >= 0.95 && ar <= 1.05,
  };
}

/// 解析空格分隔检索词，支持 `-排除词` 与 `OR` 组（`A OR B`）。
List<List<({bool negate, String term})>> _parseQueryTerms(String raw) {
  final trimmed = raw.trim();
  if (trimmed.isEmpty) return const [];
  final groups = trimmed.split(RegExp(r'\s+OR\s+', caseSensitive: false));
  final parsed = <List<({bool negate, String term})>>[];
  for (final group in groups) {
    final tokens = group
        .split(RegExp(r'\s+'))
        .map((t) => t.trim())
        .where((t) => t.isNotEmpty)
        .toList();
    if (tokens.isEmpty) continue;
    parsed.add([
      for (final tok in tokens)
        if (tok.startsWith('-') && tok.length > 1)
          (negate: true, term: tok.substring(1).toLowerCase())
        else
          (negate: false, term: tok.toLowerCase()),
    ]);
  }
  return parsed;
}

bool _matchesQuery(
  MediaWork w,
  List<List<({bool negate, String term})>> orGroups,
) {
  final haystack = StringBuffer()
    ..write(w.title.toLowerCase())
    ..write(' ')
    ..write((w.translatedTitle ?? '').toLowerCase())
    ..write(' ')
    ..write(w.description.toLowerCase())
    ..write(' ')
    ..write(w.tags.map((t) => t.toLowerCase()).join(' '))
    ..write(' ')
    ..write(w.attachments.map((a) => a.name.toLowerCase()).join(' '));
  final text = haystack.toString();
  for (final group in orGroups) {
    var ok = true;
    for (final token in group) {
      final contains = text.contains(token.term);
      if (token.negate ? contains : !contains) {
        ok = false;
        break;
      }
    }
    if (ok) return true;
  }
  return false;
}
