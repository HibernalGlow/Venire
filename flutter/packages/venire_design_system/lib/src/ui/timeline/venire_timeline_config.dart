import 'dart:convert';

import 'package:flutter/foundation.dart';

/// Timestamp source used to bucket and order timeline sections.
enum VenireTimelineAxis {
  publishedAt,
  bookmarkedAt,
  ingestedAt,
}

/// Chronological ordering direction of timeline sections.
enum VenireTimelineOrder {
  descending,
  ascending,
}

/// Time-slice granularity used to partition items into timeline sections.
enum VenireTimelineGranularity {
  /// Today / Yesterday / This week / Last week / This month / Month / Year.
  smartRelative,
  day,
  week,
  month,
  quarter,
  year,

  /// Groups consecutive items separated by less than [VenireTimelineConfig.burstGapHours].
  burst,
}

/// Optional secondary grouping inside each time section.
enum VenireTimelineSubGroup {
  none,
  artist,
  source,
  mediaKind,
  series,
}

/// Sorting applied inside each time section (or inside each sub-group).
enum VenireTimelineIntraSort {
  preserveOrder,
  timeDesc,
  timeAsc,
  popularityDesc,
}

/// Visual presentation used for sub-groups inside a time section.
enum VenireTimelineSubGroupLayout {
  /// Reuses the host feed's active grid/masonry/stream sliver builder.
  inheritFeed,

  /// Renders each sub-group as a horizontal scrollable lane.
  horizontalSwimlane,
}

/// Built-in one-tap presets for common browsing workflows.
enum VenireTimelinePreset {
  off,
  dailyFollow,
  artistChronicle,
  monthlyHighlights,
}

/// Declares which timeline dimensions are meaningful for a specific feed scope.
///
/// For example, an artist profile page disallows [VenireTimelineSubGroup.artist]
/// because every item already belongs to the same artist.
@immutable
final class VenireTimelineScopeCapabilities {
  const VenireTimelineScopeCapabilities({
    this.allowedAxes = const {VenireTimelineAxis.publishedAt},
    this.allowedSubGroups = const {
      VenireTimelineSubGroup.none,
      VenireTimelineSubGroup.artist,
      VenireTimelineSubGroup.source,
      VenireTimelineSubGroup.mediaKind,
      VenireTimelineSubGroup.series,
    },
    this.isChronologicalSource = true,
    this.defaultPreset = VenireTimelinePreset.off,
  });

  final Set<VenireTimelineAxis> allowedAxes;
  final Set<VenireTimelineSubGroup> allowedSubGroups;
  final bool isChronologicalSource;
  final VenireTimelinePreset defaultPreset;

  static const VenireTimelineScopeCapabilities following =
      VenireTimelineScopeCapabilities(
        allowedAxes: {VenireTimelineAxis.publishedAt},
        allowedSubGroups: {
          VenireTimelineSubGroup.none,
          VenireTimelineSubGroup.artist,
          VenireTimelineSubGroup.source,
          VenireTimelineSubGroup.mediaKind,
        },
        isChronologicalSource: true,
        defaultPreset: VenireTimelinePreset.dailyFollow,
      );

  static const VenireTimelineScopeCapabilities artistProfile =
      VenireTimelineScopeCapabilities(
        allowedAxes: {VenireTimelineAxis.publishedAt},
        allowedSubGroups: {
          VenireTimelineSubGroup.none,
          VenireTimelineSubGroup.mediaKind,
          VenireTimelineSubGroup.series,
        },
        isChronologicalSource: true,
        defaultPreset: VenireTimelinePreset.artistChronicle,
      );

  static const VenireTimelineScopeCapabilities bookmarks =
      VenireTimelineScopeCapabilities(
        allowedAxes: {
          VenireTimelineAxis.publishedAt,
          VenireTimelineAxis.bookmarkedAt,
        },
        allowedSubGroups: {
          VenireTimelineSubGroup.none,
          VenireTimelineSubGroup.artist,
          VenireTimelineSubGroup.source,
          VenireTimelineSubGroup.mediaKind,
          VenireTimelineSubGroup.series,
        },
        isChronologicalSource: true,
        defaultPreset: VenireTimelinePreset.monthlyHighlights,
      );

  static const VenireTimelineScopeCapabilities search =
      VenireTimelineScopeCapabilities(
        allowedAxes: {VenireTimelineAxis.publishedAt},
        allowedSubGroups: {
          VenireTimelineSubGroup.none,
          VenireTimelineSubGroup.artist,
          VenireTimelineSubGroup.source,
          VenireTimelineSubGroup.mediaKind,
        },
        isChronologicalSource: false,
        defaultPreset: VenireTimelinePreset.off,
      );

  static const VenireTimelineScopeCapabilities ranking =
      VenireTimelineScopeCapabilities(
        allowedAxes: {VenireTimelineAxis.publishedAt},
        allowedSubGroups: {
          VenireTimelineSubGroup.none,
          VenireTimelineSubGroup.artist,
          VenireTimelineSubGroup.mediaKind,
        },
        isChronologicalSource: false,
        defaultPreset: VenireTimelinePreset.off,
      );
}

/// Domain-agnostic timeline grouping configuration persisted per feed scope.
@immutable
final class VenireTimelineConfig {
  const VenireTimelineConfig({
    this.enabled = false,
    this.axis = VenireTimelineAxis.publishedAt,
    this.order = VenireTimelineOrder.descending,
    this.granularity = VenireTimelineGranularity.smartRelative,
    this.subGroup = VenireTimelineSubGroup.none,
    this.intraSort = VenireTimelineIntraSort.preserveOrder,
    this.subGroupLayout = VenireTimelineSubGroupLayout.inheritFeed,
    this.collapseAfter,
    this.burstGapHours = 12,
  }) : assert(collapseAfter == null || collapseAfter > 0),
       assert(burstGapHours > 0);

  static const VenireTimelineConfig disabled = VenireTimelineConfig();

  final bool enabled;
  final VenireTimelineAxis axis;
  final VenireTimelineOrder order;
  final VenireTimelineGranularity granularity;
  final VenireTimelineSubGroup subGroup;
  final VenireTimelineIntraSort intraSort;
  final VenireTimelineSubGroupLayout subGroupLayout;

  /// When non-null and [subGroup] is active, caps visible items per sub-group
  /// until the user taps the expand control.
  final int? collapseAfter;

  /// Minimum gap in hours that starts a new cluster when
  /// [granularity] is [VenireTimelineGranularity.burst].
  final int burstGapHours;

  factory VenireTimelineConfig.fromPreset(VenireTimelinePreset preset) {
    return switch (preset) {
      VenireTimelinePreset.off => disabled,
      VenireTimelinePreset.dailyFollow => const VenireTimelineConfig(
        enabled: true,
        axis: VenireTimelineAxis.publishedAt,
        order: VenireTimelineOrder.descending,
        granularity: VenireTimelineGranularity.smartRelative,
        subGroup: VenireTimelineSubGroup.artist,
        intraSort: VenireTimelineIntraSort.preserveOrder,
        subGroupLayout: VenireTimelineSubGroupLayout.inheritFeed,
        collapseAfter: 4,
      ),
      VenireTimelinePreset.artistChronicle => const VenireTimelineConfig(
        enabled: true,
        axis: VenireTimelineAxis.publishedAt,
        order: VenireTimelineOrder.descending,
        granularity: VenireTimelineGranularity.month,
        subGroup: VenireTimelineSubGroup.none,
        intraSort: VenireTimelineIntraSort.timeDesc,
        subGroupLayout: VenireTimelineSubGroupLayout.inheritFeed,
      ),
      VenireTimelinePreset.monthlyHighlights => const VenireTimelineConfig(
        enabled: true,
        axis: VenireTimelineAxis.publishedAt,
        order: VenireTimelineOrder.descending,
        granularity: VenireTimelineGranularity.month,
        subGroup: VenireTimelineSubGroup.none,
        intraSort: VenireTimelineIntraSort.popularityDesc,
        subGroupLayout: VenireTimelineSubGroupLayout.inheritFeed,
      ),
    };
  }

  /// Returns the matching preset when this config equals one of the built-ins.
  VenireTimelinePreset? get matchedPreset {
    if (!enabled) return VenireTimelinePreset.off;
    for (final preset in VenireTimelinePreset.values) {
      if (preset == VenireTimelinePreset.off) continue;
      if (this == VenireTimelineConfig.fromPreset(preset)) return preset;
    }
    return null;
  }

  /// Clamps unsupported axes or sub-groups for the target feed scope.
  VenireTimelineConfig normalizeFor(
    VenireTimelineScopeCapabilities capabilities,
  ) {
    final safeAxis = capabilities.allowedAxes.contains(axis)
        ? axis
        : (capabilities.allowedAxes.isNotEmpty
              ? capabilities.allowedAxes.first
              : VenireTimelineAxis.publishedAt);
    final safeSubGroup = capabilities.allowedSubGroups.contains(subGroup)
        ? subGroup
        : VenireTimelineSubGroup.none;
    final safeSubGroupLayout = safeSubGroup == VenireTimelineSubGroup.none
        ? VenireTimelineSubGroupLayout.inheritFeed
        : subGroupLayout;
    final safeCollapseAfter = safeSubGroup == VenireTimelineSubGroup.none
        ? null
        : collapseAfter;
    return VenireTimelineConfig(
      enabled: enabled,
      axis: safeAxis,
      order: order,
      granularity: granularity,
      subGroup: safeSubGroup,
      intraSort: intraSort,
      subGroupLayout: safeSubGroupLayout,
      collapseAfter: safeCollapseAfter,
      burstGapHours: burstGapHours,
    );
  }

  VenireTimelineConfig copyWith({
    bool? enabled,
    VenireTimelineAxis? axis,
    VenireTimelineOrder? order,
    VenireTimelineGranularity? granularity,
    VenireTimelineSubGroup? subGroup,
    VenireTimelineIntraSort? intraSort,
    VenireTimelineSubGroupLayout? subGroupLayout,
    int? collapseAfter,
    bool clearCollapseAfter = false,
    int? burstGapHours,
  }) {
    return VenireTimelineConfig(
      enabled: enabled ?? this.enabled,
      axis: axis ?? this.axis,
      order: order ?? this.order,
      granularity: granularity ?? this.granularity,
      subGroup: subGroup ?? this.subGroup,
      intraSort: intraSort ?? this.intraSort,
      subGroupLayout: subGroupLayout ?? this.subGroupLayout,
      collapseAfter: clearCollapseAfter
          ? null
          : (collapseAfter ?? this.collapseAfter),
      burstGapHours: burstGapHours ?? this.burstGapHours,
    );
  }

  Map<String, Object?> toJson() => {
    'enabled': enabled,
    'axis': axis.name,
    'order': order.name,
    'granularity': granularity.name,
    'subGroup': subGroup.name,
    'intraSort': intraSort.name,
    'subGroupLayout': subGroupLayout.name,
    'collapseAfter': collapseAfter,
    'burstGapHours': burstGapHours,
  };

  factory VenireTimelineConfig.fromJson(Map<String, Object?> json) {
    final rawCollapse = json['collapseAfter'];
    final parsedCollapse = rawCollapse is num && rawCollapse.toInt() > 0
        ? rawCollapse.toInt()
        : null;
    final rawBurst = json['burstGapHours'];
    final parsedBurst = rawBurst is num && rawBurst.toInt() > 0
        ? rawBurst.toInt().clamp(1, 24 * 30)
        : 12;

    return VenireTimelineConfig(
      enabled: json['enabled'] == true,
      axis: _enumByName(
        VenireTimelineAxis.values,
        json['axis'],
        VenireTimelineAxis.publishedAt,
      ),
      order: _enumByName(
        VenireTimelineOrder.values,
        json['order'],
        VenireTimelineOrder.descending,
      ),
      granularity: _enumByName(
        VenireTimelineGranularity.values,
        json['granularity'],
        VenireTimelineGranularity.smartRelative,
      ),
      subGroup: _enumByName(
        VenireTimelineSubGroup.values,
        json['subGroup'],
        VenireTimelineSubGroup.none,
      ),
      intraSort: _enumByName(
        VenireTimelineIntraSort.values,
        json['intraSort'],
        VenireTimelineIntraSort.preserveOrder,
      ),
      subGroupLayout: _enumByName(
        VenireTimelineSubGroupLayout.values,
        json['subGroupLayout'],
        VenireTimelineSubGroupLayout.inheritFeed,
      ),
      collapseAfter: parsedCollapse,
      burstGapHours: parsedBurst,
    );
  }

  String encodeJsonString() => jsonEncode(toJson());

  static VenireTimelineConfig decodeJsonString(
    String? raw, {
    VenireTimelineConfig fallback = disabled,
  }) {
    if (raw == null || raw.trim().isEmpty) return fallback;
    try {
      final decoded = jsonDecode(raw);
      if (decoded is Map<String, Object?>) {
        return VenireTimelineConfig.fromJson(decoded);
      }
      if (decoded is Map) {
        return VenireTimelineConfig.fromJson(
          decoded.map((k, v) => MapEntry('$k', v)),
        );
      }
    } catch (_) {
      // Ignore malformed stored values and fall back cleanly.
    }
    return fallback;
  }

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is VenireTimelineConfig &&
          other.enabled == enabled &&
          other.axis == axis &&
          other.order == order &&
          other.granularity == granularity &&
          other.subGroup == subGroup &&
          other.intraSort == intraSort &&
          other.subGroupLayout == subGroupLayout &&
          other.collapseAfter == collapseAfter &&
          other.burstGapHours == burstGapHours;

  @override
  int get hashCode => Object.hash(
    enabled,
    axis,
    order,
    granularity,
    subGroup,
    intraSort,
    subGroupLayout,
    collapseAfter,
    burstGapHours,
  );
}

T _enumByName<T extends Enum>(List<T> values, Object? raw, T fallback) {
  if (raw is String) {
    for (final value in values) {
      if (value.name == raw) return value;
    }
  }
  return fallback;
}

/// Injectable localized labels for timeline headers and controls.
///
/// Defaults to English per `venire_design_system` localization rules; host
/// modules inject localized strings from their slang tables.
@immutable
final class VenireTimelineLabels {
  const VenireTimelineLabels({
    this.today = 'Today',
    this.yesterday = 'Yesterday',
    this.thisWeek = 'This week',
    this.lastWeek = 'Last week',
    this.thisMonth = 'This month',
    this.unknownDate = 'Undated',
    this.unknownGroup = 'Other',
    this.expandMore = '+{count} more',
    this.collapse = 'Collapse',
    this.selectSection = 'Select section',
    this.nonChronologicalNotice = 'Grouped from {count} loaded items',
    this.itemCount = '{count} items',
    this.groupCount = '{count} groups',
    this.formatDay,
    this.formatWeek,
    this.formatMonth,
    this.formatQuarter,
    this.formatYear,
    this.formatBurst,
  });

  static const VenireTimelineLabels fallback = VenireTimelineLabels();

  final String today;
  final String yesterday;
  final String thisWeek;
  final String lastWeek;
  final String thisMonth;
  final String unknownDate;
  final String unknownGroup;
  final String expandMore;
  final String collapse;
  final String selectSection;
  final String nonChronologicalNotice;
  final String itemCount;
  final String groupCount;

  final String Function(DateTime localDate)? formatDay;
  final String Function(int isoYear, int isoWeek)? formatWeek;
  final String Function(int year, int month)? formatMonth;
  final String Function(int year, int quarter)? formatQuarter;
  final String Function(int year)? formatYear;
  final String Function(DateTime startLocal, DateTime endLocal)? formatBurst;

  String dayLabel(DateTime localDate) =>
      formatDay?.call(localDate) ??
      '${localDate.year}-${_twoDigits(localDate.month)}-${_twoDigits(localDate.day)}';

  String weekLabel(int isoYear, int isoWeek) =>
      formatWeek?.call(isoYear, isoWeek) ??
      '$isoYear · W${_twoDigits(isoWeek)}';

  String monthLabel(int year, int month) =>
      formatMonth?.call(year, month) ?? '$year-${_twoDigits(month)}';

  String quarterLabel(int year, int quarter) =>
      formatQuarter?.call(year, quarter) ?? '$year Q$quarter';

  String yearLabel(int year) => formatYear?.call(year) ?? '$year';

  String burstLabel(DateTime startLocal, DateTime endLocal) {
    if (formatBurst != null) return formatBurst!(startLocal, endLocal);
    final startDay = dayLabel(startLocal);
    final endDay = dayLabel(endLocal);
    return startDay == endDay ? startDay : '$startDay – $endDay';
  }

  String formatCount(String template, int count) =>
      template.replaceAll('{count}', '$count');

  static String _twoDigits(int value) => value.toString().padLeft(2, '0');
}
