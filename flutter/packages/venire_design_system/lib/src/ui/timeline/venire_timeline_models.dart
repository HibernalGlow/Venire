import 'package:flutter/foundation.dart';

import 'venire_timeline_config.dart';

/// Pure presentation model for a secondary bucket (artist / source / mediaKind / series)
/// decoded from the Rust `venire_timeline_core` engine output.
@immutable
final class VenireTimelineSubGroupBucket<T> {
  const VenireTimelineSubGroupBucket({
    required this.groupKey,
    required this.subKey,
    required this.title,
    required this.items,
    this.avatarUrl,
  });

  /// Stable composite key (`$sectionKey::$subKey`) for Sliver/UI state.
  final String groupKey;
  final String subKey;
  final String title;
  final String? avatarUrl;
  final List<T> items;

  int get itemCount => items.length;
}

/// Pure presentation model for a single time-sliced section rendered as one
/// `SliverMainAxisGroup`. All bucketing, timezone math, sorting, and streaming
/// pagination live exclusively in the Rust `venire_timeline_core` engine.
@immutable
final class VenireTimelineSection<T> {
  const VenireTimelineSection({
    required this.bucketKey,
    required this.title,
    required this.items,
    required this.subGroups,
    this.anchorTime,
    this.isUndated = false,
    this.rawJson,
  });

  final String bucketKey;
  final String title;
  final DateTime? anchorTime;
  final bool isUndated;
  final List<T> items;
  final List<VenireTimelineSubGroupBucket<T>> subGroups;

  /// Original Rust wire payload retained for `timeline.append_page` round-trips.
  final Map<String, Object?>? rawJson;

  int get itemCount => items.length;
  int get subGroupCount => subGroups.length;

  /// Decodes the `sections` array returned by Rust `timeline.build` or
  /// `timeline.append_page`, resolving `itemIds` back to [T] and formatting
  /// localized section titles from `bucketKind`.
  static List<VenireTimelineSection<T>> decodeRustSections<T>(
    List<Object?> rawSections, {
    required Map<String, T> itemsById,
    VenireTimelineLabels labels = VenireTimelineLabels.fallback,
  }) {
    if (rawSections.isEmpty) return const [];
    final sections = <VenireTimelineSection<T>>[];

    for (final raw in rawSections) {
      if (raw is! Map) continue;
      final map = raw.map((k, v) => MapEntry('$k', v));
      final bucketKey = (map['bucketKey'] as String?) ?? '';
      if (bucketKey.isEmpty) continue;

      final rawIds = map['itemIds'] as List<Object?>? ?? const [];
      final resolvedItems = <T>[
        for (final id in rawIds)
          if (id is String && itemsById.containsKey(id)) itemsById[id]!,
      ];
      if (resolvedItems.isEmpty) continue;

      final rawSubGroups = map['subGroups'] as List<Object?>? ?? const [];
      final subGroups = <VenireTimelineSubGroupBucket<T>>[];
      for (final rawGroup in rawSubGroups) {
        if (rawGroup is! Map) continue;
        final gMap = rawGroup.map((k, v) => MapEntry('$k', v));
        final subKey = (gMap['subKey'] as String?) ?? '_unknown';
        final groupKey =
            (gMap['groupKey'] as String?) ?? '$bucketKey::$subKey';
        final rawLabel = (gMap['label'] as String?)?.trim() ?? '';
        final avatarUrl = (gMap['avatarUrl'] as String?)?.trim();
        final gIds = gMap['itemIds'] as List<Object?>? ?? const [];
        final gItems = <T>[
          for (final id in gIds)
            if (id is String && itemsById.containsKey(id)) itemsById[id]!,
        ];
        if (gItems.isEmpty) continue;
        subGroups.add(
          VenireTimelineSubGroupBucket<T>(
            groupKey: groupKey,
            subKey: subKey,
            title: rawLabel.isNotEmpty ? rawLabel : labels.unknownGroup,
            avatarUrl: avatarUrl != null && avatarUrl.isNotEmpty
                ? avatarUrl
                : null,
            items: List<T>.unmodifiable(gItems),
          ),
        );
      }

      final anchorMs = (map['anchorMs'] as num?)?.toInt();
      final bucketKind = map['bucketKind'];
      final title = _formatBucketKindTitle(
        bucketKind is Map ? bucketKind.map((k, v) => MapEntry('$k', v)) : null,
        fallbackKey: bucketKey,
        labels: labels,
      );

      sections.add(
        VenireTimelineSection<T>(
          bucketKey: bucketKey,
          title: title,
          anchorTime: anchorMs != null
              ? DateTime.fromMillisecondsSinceEpoch(anchorMs)
              : null,
          isUndated: map['isUndated'] == true,
          items: List<T>.unmodifiable(resolvedItems),
          subGroups: List<VenireTimelineSubGroupBucket<T>>.unmodifiable(
            subGroups,
          ),
          rawJson: map,
        ),
      );
    }

    return List<VenireTimelineSection<T>>.unmodifiable(sections);
  }

  static String _formatBucketKindTitle(
    Map<String, Object?>? kind, {
    required String fallbackKey,
    required VenireTimelineLabels labels,
  }) {
    if (kind == null) return fallbackKey;
    final type = kind['type'] as String?;
    return switch (type) {
      'today' => labels.today,
      'yesterday' => labels.yesterday,
      'thisWeek' => labels.thisWeek,
      'lastWeek' => labels.lastWeek,
      'thisMonth' => labels.thisMonth,
      'undated' => labels.unknownDate,
      'day' => labels.dayLabel(
        DateTime(
          (kind['year'] as num?)?.toInt() ?? 1970,
          (kind['month'] as num?)?.toInt() ?? 1,
          (kind['day'] as num?)?.toInt() ?? 1,
        ),
      ),
      'week' => labels.weekLabel(
        (kind['isoYear'] as num?)?.toInt() ?? 1970,
        (kind['isoWeek'] as num?)?.toInt() ?? 1,
      ),
      'month' => labels.monthLabel(
        (kind['year'] as num?)?.toInt() ?? 1970,
        (kind['month'] as num?)?.toInt() ?? 1,
      ),
      'quarter' => labels.quarterLabel(
        (kind['year'] as num?)?.toInt() ?? 1970,
        (kind['quarter'] as num?)?.toInt() ?? 1,
      ),
      'year' => labels.yearLabel((kind['year'] as num?)?.toInt() ?? 1970),
      'burst' => labels.burstLabel(
        DateTime.fromMillisecondsSinceEpoch(
          (kind['startMs'] as num?)?.toInt() ?? 0,
        ).toLocal(),
        DateTime.fromMillisecondsSinceEpoch(
          (kind['endMs'] as num?)?.toInt() ?? 0,
        ).toLocal(),
      ),
      _ => fallbackKey,
    };
  }
}
