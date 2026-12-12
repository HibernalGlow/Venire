import 'package:flutter_test/flutter_test.dart';
import 'package:module_prisma/src/creator_ui/creator_profile_filter.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

MediaWork _work({
  required String id,
  String title = '',
  List<String> tags = const [],
  double aspectRatio = 0.8,
  int pageCount = 1,
  MediaWorkKind kind = MediaWorkKind.imageGallery,
  DateTime? publishedAt,
  String description = '',
  List<CreatorPostAttachment> attachments = const [],
}) {
  return MediaWork(
    id: id,
    sourceId: 'pawchive',
    sourceDisplayName: 'Pawchive',
    category: ContentSourceCategory.creatorArchive,
    kind: kind,
    title: title,
    artistId: '1',
    artistName: 'Anna Anon',
    tags: tags,
    aspectRatio: aspectRatio,
    pageCount: pageCount,
    publishedAt: publishedAt,
    description: description,
    attachments: attachments,
  );
}

final _now = DateTime(2026, 12, 12, 12);

final _works = [
  _work(
    id: 'landscape',
    title: 'Wide sunset',
    tags: const ['scenery'],
    aspectRatio: 1.6,
    pageCount: 4,
    publishedAt: DateTime(2026, 12, 11),
  ),
  _work(
    id: 'portrait',
    title: 'Portrait study',
    tags: const ['character'],
    aspectRatio: 0.7,
    pageCount: 2,
    publishedAt: DateTime(2026, 11, 20),
  ),
  _work(
    id: 'video',
    title: 'Timelapse video',
    tags: const ['timelapse'],
    aspectRatio: 1.4,
    kind: MediaWorkKind.audioVideo,
    publishedAt: DateTime(2026, 12, 10),
    attachments: const [
      CreatorPostAttachment(
        name: 'clip.mp4',
        url: 'pawchive://media/clip.mp4',
        kind: 'video',
      ),
    ],
  ),
  _work(
    id: 'archive',
    title: 'Brush pack archive',
    tags: const ['psd'],
    aspectRatio: 1.0,
    publishedAt: DateTime(2025, 1, 4),
    attachments: const [
      CreatorPostAttachment(
        name: 'brushes.zip',
        url: 'pawchive://media/brushes.zip',
        kind: 'archive',
      ),
    ],
  ),
];

List<String> _ids(List<MediaWork> items) => items.map((w) => w.id).toList();

void main() {
  test('inactive filter keeps the full collection order', () {
    expect(
      _ids(applyCreatorCollectionFilter(_works, CreatorCollectionFilter.empty)),
      _ids(_works),
    );
  });

  test('media filter separates video, images, attachments and multi-page', () {
    expect(
      _ids(
        applyCreatorCollectionFilter(
          _works,
          const CreatorCollectionFilter(media: CreatorMediaFilter.video),
        ),
      ),
      ['video'],
    );
    expect(
      _ids(
        applyCreatorCollectionFilter(
          _works,
          const CreatorCollectionFilter(media: CreatorMediaFilter.images),
        ),
      ),
      ['landscape', 'portrait', 'archive'],
    );
    expect(
      _ids(
        applyCreatorCollectionFilter(
          _works,
          const CreatorCollectionFilter(media: CreatorMediaFilter.attachments),
        ),
      ),
      ['video', 'archive'],
    );
    expect(
      _ids(
        applyCreatorCollectionFilter(
          _works,
          const CreatorCollectionFilter(media: CreatorMediaFilter.multiPage),
        ),
      ),
      ['landscape', 'portrait'],
    );
  });

  test('ratio filter only matches works with a known aspect ratio', () {
    expect(
      _ids(
        applyCreatorCollectionFilter(
          _works,
          const CreatorCollectionFilter(ratio: CreatorRatioFilter.landscape),
        ),
      ),
      ['landscape', 'video'],
    );
    expect(
      _ids(
        applyCreatorCollectionFilter(
          _works,
          const CreatorCollectionFilter(ratio: CreatorRatioFilter.portrait),
        ),
      ),
      ['portrait'],
    );
    expect(
      _ids(
        applyCreatorCollectionFilter(
          _works,
          const CreatorCollectionFilter(ratio: CreatorRatioFilter.square),
        ),
      ),
      ['archive'],
    );
  });

  test('time range filter drops old works and undated works', () {
    expect(
      _ids(
        applyCreatorCollectionFilter(
          _works,
          const CreatorCollectionFilter(timeRange: CreatorTimeRangeFilter.d7),
          now: _now,
        ),
      ),
      ['landscape', 'video'],
    );
    expect(
      _ids(
        applyCreatorCollectionFilter(
          _works,
          const CreatorCollectionFilter(timeRange: CreatorTimeRangeFilter.m1),
          now: _now,
        ),
      ),
      ['landscape', 'portrait', 'video'],
    );
  });

  test('tag and query filters match tags, titles, descriptions and files', () {
    expect(
      _ids(
        applyCreatorCollectionFilter(
          _works,
          const CreatorCollectionFilter(tag: 'timelapse'),
        ),
      ),
      ['video'],
    );
    expect(
      _ids(
        applyCreatorCollectionFilter(
          _works,
          const CreatorCollectionFilter(query: 'brush'),
        ),
      ),
      ['archive'],
    );
    expect(
      _ids(
        applyCreatorCollectionFilter(
          _works,
          const CreatorCollectionFilter(query: 'clip.mp4'),
        ),
      ),
      ['video'],
    );
  });

  test('query supports OR groups and -exclude terms', () {
    final orMatches = applyCreatorCollectionFilter(
      _works,
      const CreatorCollectionFilter(query: 'sunset OR portrait'),
    );
    expect(_ids(orMatches), ['landscape', 'portrait']);

    final excluded = applyCreatorCollectionFilter(
      _works,
      const CreatorCollectionFilter(query: 'study -portrait'),
    );
    expect(excluded, isEmpty);

    final negative = applyCreatorCollectionFilter(
      _works,
      const CreatorCollectionFilter(query: '-portrait'),
    );
    expect(_ids(negative), ['landscape', 'video', 'archive']);
  });

  test('sort orders by publish date, page count and attachments', () {
    expect(
      _ids(
        applyCreatorCollectionFilter(
          _works,
          const CreatorCollectionFilter(sort: CreatorCollectionSort.newest),
        ),
      ),
      ['landscape', 'video', 'portrait', 'archive'],
    );
    expect(
      _ids(
        applyCreatorCollectionFilter(
          _works,
          const CreatorCollectionFilter(sort: CreatorCollectionSort.oldest),
        ),
      ),
      ['archive', 'portrait', 'video', 'landscape'],
    );
    final byPages = applyCreatorCollectionFilter(
      _works,
      const CreatorCollectionFilter(sort: CreatorCollectionSort.mostPages),
    );
    expect(byPages.first.id, 'landscape');
    for (var i = 1; i < byPages.length; i++) {
      expect(
        byPages[i - 1].pageCount >= byPages[i].pageCount,
        isTrue,
        reason: '页数应按降序排列',
      );
    }
  });

  test('summary chips and clearDimension stay in sync with activeCount', () {
    const filter = CreatorCollectionFilter(
      query: 'sunset',
      tag: 'scenery',
      media: CreatorMediaFilter.video,
      ratio: CreatorRatioFilter.landscape,
      timeRange: CreatorTimeRangeFilter.d7,
      sort: CreatorCollectionSort.newest,
    );
    expect(filter.activeCount, 6);
    expect(filter.summaryChips.map((c) => c.$1), [
      'query',
      'tag',
      'media',
      'ratio',
      'time',
      'sort',
    ]);
    for (final (key, _) in filter.summaryChips) {
      expect(filter.clearDimension(key).activeCount, 5, reason: key);
    }
  });

  test('tag facets merge profile tags with works and sort by frequency', () {
    final facets = buildCreatorTagFacets(
      profileTags: const [
        SourceCreatorTag(tag: 'original', postCount: 120),
        SourceCreatorTag(tag: 'character', postCount: 9),
      ],
      works: _works,
    );
    expect(facets.first, (tag: 'original', count: 120));
    expect(facets.map((f) => f.tag), containsAll(['character', 'scenery']));
    expect(
      facets.firstWhere((f) => f.tag == 'character').count,
      9,
      reason: 'profile count 优先于已加载作品计数',
    );
  });
}
