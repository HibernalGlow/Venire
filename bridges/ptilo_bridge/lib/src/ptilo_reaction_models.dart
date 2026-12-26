import 'package:flutter/foundation.dart';

enum PtiloReactionSubject {
  artwork('artwork'),
  artist('artist');

  const PtiloReactionSubject(this.wireValue);
  final String wireValue;

  static PtiloReactionSubject fromWire(String? raw) {
    final normalized = (raw ?? '').trim().toLowerCase();
    return normalized == 'artist' || normalized == 'user'
        ? PtiloReactionSubject.artist
        : PtiloReactionSubject.artwork;
  }
}

@immutable
final class PtiloReactionEmoji {
  const PtiloReactionEmoji({
    required this.emojiId,
    required this.glyph,
    this.imageRef = '',
    required this.label,
    this.groupKey = 'other',
    this.builtin = false,
    this.sortOrder = 0,
    this.equivalentTag,
    this.updatedAt = 0,
    this.deletedAt,
  });

  final String emojiId;
  final String glyph;
  final String imageRef;
  final String label;
  final String groupKey;
  final bool builtin;
  final int sortOrder;
  final String? equivalentTag;
  final int updatedAt;
  final int? deletedAt;

  bool get isDeleted => deletedAt != null;

  PtiloReactionEmoji copyWith({
    String? glyph,
    String? imageRef,
    String? label,
    String? groupKey,
    int? sortOrder,
    String? equivalentTag,
    bool clearEquivalentTag = false,
    int? updatedAt,
    int? deletedAt,
  }) => PtiloReactionEmoji(
    emojiId: emojiId,
    glyph: glyph ?? this.glyph,
    imageRef: imageRef ?? this.imageRef,
    label: label ?? this.label,
    groupKey: groupKey ?? this.groupKey,
    builtin: builtin,
    sortOrder: sortOrder ?? this.sortOrder,
    equivalentTag: clearEquivalentTag
        ? null
        : (equivalentTag ?? this.equivalentTag),
    updatedAt: updatedAt ?? this.updatedAt,
    deletedAt: deletedAt ?? this.deletedAt,
  );

  factory PtiloReactionEmoji.fromJson(Map<String, Object?> json) {
    final rawTag = json['equivalentTag']?.toString().trim();
    return PtiloReactionEmoji(
      emojiId: '${json['emojiId'] ?? ''}'.trim(),
      glyph: '${json['glyph'] ?? ''}'.trim(),
      imageRef: '${json['imageRef'] ?? ''}'.trim(),
      label: '${json['label'] ?? ''}'.trim(),
      groupKey: '${json['groupKey'] ?? 'other'}'.trim(),
      builtin: json['builtin'] == true,
      sortOrder: (json['sortOrder'] as num?)?.toInt() ?? 0,
      equivalentTag: (rawTag == null || rawTag.isEmpty) ? null : rawTag,
      updatedAt: (json['updatedAt'] as num?)?.toInt() ?? 0,
      deletedAt: (json['deletedAt'] as num?)?.toInt(),
    );
  }

  Map<String, Object?> toJson() => {
    'emojiId': emojiId,
    'glyph': glyph,
    'imageRef': imageRef,
    'label': label,
    'groupKey': groupKey,
    'builtin': builtin,
    'sortOrder': sortOrder,
    'equivalentTag': equivalentTag,
    'updatedAt': updatedAt,
    'deletedAt': deletedAt,
  };

  static const List<PtiloReactionEmoji> builtinDefaults = [
    PtiloReactionEmoji(
      emojiId: 'heart',
      glyph: '❤️',
      label: '喜欢',
      groupKey: 'favorite',
      builtin: true,
      sortOrder: 0,
    ),
    PtiloReactionEmoji(
      emojiId: 'fire',
      glyph: '🔥',
      label: '强烈',
      groupKey: 'favorite',
      builtin: true,
      sortOrder: 1,
    ),
    PtiloReactionEmoji(
      emojiId: 'style',
      glyph: '🎨',
      label: '画风',
      groupKey: 'style',
      builtin: true,
      sortOrder: 2,
    ),
    PtiloReactionEmoji(
      emojiId: 'comp',
      glyph: '✨',
      label: '构图',
      groupKey: 'composition',
      builtin: true,
      sortOrder: 3,
    ),
    PtiloReactionEmoji(
      emojiId: 'color',
      glyph: '🌸',
      label: '色彩',
      groupKey: 'color',
      builtin: true,
      sortOrder: 4,
    ),
    PtiloReactionEmoji(
      emojiId: 'pin',
      glyph: '📌',
      label: '重看',
      groupKey: 'use',
      builtin: true,
      sortOrder: 5,
    ),
    PtiloReactionEmoji(
      emojiId: 'laugh',
      glyph: '😂',
      label: '好笑',
      groupKey: 'mood',
      builtin: true,
      sortOrder: 6,
    ),
    PtiloReactionEmoji(
      emojiId: 'touch',
      glyph: '😢',
      label: '触动',
      groupKey: 'mood',
      builtin: true,
      sortOrder: 7,
    ),
    PtiloReactionEmoji(
      emojiId: 'dark',
      glyph: '🖤',
      label: '暗黑',
      groupKey: 'color',
      builtin: true,
      sortOrder: 8,
    ),
    PtiloReactionEmoji(
      emojiId: 'world',
      glyph: '🧠',
      label: '设定',
      groupKey: 'other',
      builtin: true,
      sortOrder: 9,
    ),
    PtiloReactionEmoji(
      emojiId: 'story',
      glyph: '📖',
      label: '剧情',
      groupKey: 'other',
      builtin: true,
      sortOrder: 10,
    ),
    PtiloReactionEmoji(
      emojiId: 'later',
      glyph: '⏳',
      label: '待定',
      groupKey: 'use',
      builtin: true,
      sortOrder: 11,
    ),
  ];

  @override
  bool operator ==(Object other) =>
      other is PtiloReactionEmoji &&
      emojiId == other.emojiId &&
      glyph == other.glyph &&
      imageRef == other.imageRef &&
      label == other.label &&
      groupKey == other.groupKey &&
      builtin == other.builtin &&
      sortOrder == other.sortOrder &&
      equivalentTag == other.equivalentTag &&
      deletedAt == other.deletedAt;

  @override
  int get hashCode => Object.hash(
    emojiId,
    glyph,
    imageRef,
    label,
    groupKey,
    builtin,
    sortOrder,
    equivalentTag,
    deletedAt,
  );
}

@immutable
final class PtiloReactionState {
  const PtiloReactionState({
    required this.subject,
    required this.subjectKey,
    this.emojiIds = const [],
    this.rating,
    this.isKept = false,
    this.explicitKeep = false,
  });

  final PtiloReactionSubject subject;
  final String subjectKey;
  final List<String> emojiIds;
  final double? rating;
  final bool isKept;
  final bool explicitKeep;

  factory PtiloReactionState.fromJson(Map<String, Object?> json) =>
      PtiloReactionState(
        subject: PtiloReactionSubject.fromWire(json['subjectType']?.toString()),
        subjectKey: '${json['subjectKey'] ?? ''}'.trim(),
        emojiIds: [
          if (json['emojiIds'] case final List list)
            for (final item in list)
              if ('${item ?? ''}'.trim().isNotEmpty) '$item'.trim(),
        ],
        rating: (json['rating'] as num?)?.toDouble(),
        isKept: json['isKept'] == true,
        explicitKeep: json['explicitKeep'] == true,
      );
}

@immutable
final class PtiloReactionMutationResult {
  const PtiloReactionMutationResult({
    required this.subject,
    required this.subjectKey,
    this.emojiId,
    this.active,
    this.emojiIds = const [],
    this.rating,
    this.isKept = false,
    this.explicitKeep = false,
    this.autoEnteredKeep = false,
    this.autoExitedKeep = false,
    this.undoToken,
  });

  final PtiloReactionSubject subject;
  final String subjectKey;
  final String? emojiId;
  final bool? active;
  final List<String> emojiIds;
  final double? rating;
  final bool isKept;
  final bool explicitKeep;
  final bool autoEnteredKeep;
  final bool autoExitedKeep;
  final String? undoToken;

  factory PtiloReactionMutationResult.fromJson(Map<String, Object?> json) {
    final token = json['undoToken']?.toString().trim();
    final eid = json['emojiId']?.toString().trim();
    return PtiloReactionMutationResult(
      subject: PtiloReactionSubject.fromWire(json['subjectType']?.toString()),
      subjectKey: '${json['subjectKey'] ?? ''}'.trim(),
      emojiId: (eid == null || eid.isEmpty) ? null : eid,
      active: json['active'] is bool ? json['active'] as bool : null,
      emojiIds: [
        if (json['emojiIds'] case final List list)
          for (final item in list)
            if ('${item ?? ''}'.trim().isNotEmpty) '$item'.trim(),
      ],
      rating: (json['rating'] as num?)?.toDouble(),
      isKept: json['isKept'] == true,
      explicitKeep: json['explicitKeep'] == true,
      autoEnteredKeep: json['autoEnteredKeep'] == true,
      autoExitedKeep: json['autoExitedKeep'] == true,
      undoToken: (token == null || token.isEmpty) ? null : token,
    );
  }
}

@immutable
final class PtiloReactionBatchResult {
  const PtiloReactionBatchResult({
    required this.subject,
    this.updatedCount = 0,
    this.items = const [],
    this.undoToken,
    this.artistKey,
    this.appliedEmojiIds = const [],
  });

  final PtiloReactionSubject subject;
  final int updatedCount;
  final List<PtiloReactionState> items;
  final String? undoToken;
  final String? artistKey;
  final List<String> appliedEmojiIds;

  factory PtiloReactionBatchResult.fromJson(Map<String, Object?> json) {
    final subject = PtiloReactionSubject.fromWire(
      json['subjectType']?.toString(),
    );
    final token = json['undoToken']?.toString().trim();
    final artist = json['artistKey']?.toString().trim();
    return PtiloReactionBatchResult(
      subject: subject,
      updatedCount: (json['updatedCount'] as num?)?.toInt() ?? 0,
      items: [
        if (json['items'] case final List list)
          for (final entry in list.whereType<Map>())
            PtiloReactionState.fromJson({
              'subjectType': subject.wireValue,
              ...Map<String, Object?>.from(entry),
            }),
      ],
      undoToken: (token == null || token.isEmpty) ? null : token,
      artistKey: (artist == null || artist.isEmpty) ? null : artist,
      appliedEmojiIds: [
        if (json['appliedEmojiIds'] case final List list)
          for (final item in list)
            if ('${item ?? ''}'.trim().isNotEmpty) '$item'.trim(),
      ],
    );
  }
}

@immutable
final class PtiloSavedReactionView {
  const PtiloSavedReactionView({
    required this.viewId,
    required this.name,
    required this.filterJson,
    this.sortOrder = 0,
    this.createdAt = 0,
    this.updatedAt = 0,
    this.deletedAt,
  });

  final String viewId;
  final String name;
  final String filterJson;
  final int sortOrder;
  final int createdAt;
  final int updatedAt;
  final int? deletedAt;

  factory PtiloSavedReactionView.fromJson(Map<String, Object?> json) =>
      PtiloSavedReactionView(
        viewId: '${json['viewId'] ?? ''}'.trim(),
        name: '${json['name'] ?? ''}'.trim(),
        filterJson: '${json['filterJson'] ?? '{}'}',
        sortOrder: (json['sortOrder'] as num?)?.toInt() ?? 0,
        createdAt: (json['createdAt'] as num?)?.toInt() ?? 0,
        updatedAt: (json['updatedAt'] as num?)?.toInt() ?? 0,
        deletedAt: (json['deletedAt'] as num?)?.toInt(),
      );

  Map<String, Object?> toJson() => {
    'viewId': viewId,
    'name': name,
    'filterJson': filterJson,
    'sortOrder': sortOrder,
    'createdAt': createdAt,
    'updatedAt': updatedAt,
    'deletedAt': deletedAt,
  };
}

@immutable
final class PtiloKeepVaultItem {
  const PtiloKeepVaultItem({
    required this.subjectKey,
    required this.sourceId,
    required this.nativeId,
    this.explicitKeep = false,
    this.emojiIds = const [],
    this.rating,
    this.createdAt = 0,
  });

  final String subjectKey;
  final String sourceId;
  final String nativeId;
  final bool explicitKeep;
  final List<String> emojiIds;
  final double? rating;
  final int createdAt;

  factory PtiloKeepVaultItem.fromJson(Map<String, Object?> json) =>
      PtiloKeepVaultItem(
        subjectKey: '${json['subjectKey'] ?? ''}'.trim(),
        sourceId: '${json['sourceId'] ?? 'pixiv'}'.trim(),
        nativeId: '${json['nativeId'] ?? ''}'.trim(),
        explicitKeep: json['explicitKeep'] == true,
        emojiIds: [
          if (json['emojiIds'] case final List list)
            for (final item in list)
              if ('${item ?? ''}'.trim().isNotEmpty) '$item'.trim(),
        ],
        rating: (json['rating'] as num?)?.toDouble(),
        createdAt: (json['createdAt'] as num?)?.toInt() ?? 0,
      );
}

@immutable
final class PtiloKeepVaultSummary {
  const PtiloKeepVaultSummary({
    this.accountId = 0,
    this.totalKept = 0,
    this.plainKeepCount = 0,
    this.reactedKeepCount = 0,
    this.ratedKeepCount = 0,
    this.emojiCounts = const {},
    this.items = const [],
  });

  final int accountId;
  final int totalKept;
  final int plainKeepCount;
  final int reactedKeepCount;
  final int ratedKeepCount;
  final Map<String, int> emojiCounts;
  final List<PtiloKeepVaultItem> items;

  factory PtiloKeepVaultSummary.fromJson(Map<String, Object?> json) {
    final counts = <String, int>{};
    if (json['emojiCounts'] case final Map rawCounts) {
      for (final entry in rawCounts.entries) {
        final v = entry.value;
        if (v is num) {
          counts['${entry.key}'] = v.toInt();
        }
      }
    }
    return PtiloKeepVaultSummary(
      accountId: (json['accountId'] as num?)?.toInt() ?? 0,
      totalKept: (json['totalKept'] as num?)?.toInt() ?? 0,
      plainKeepCount: (json['plainKeepCount'] as num?)?.toInt() ?? 0,
      reactedKeepCount: (json['reactedKeepCount'] as num?)?.toInt() ?? 0,
      ratedKeepCount: (json['ratedKeepCount'] as num?)?.toInt() ?? 0,
      emojiCounts: counts,
      items: [
        if (json['items'] case final List list)
          for (final entry in list.whereType<Map>())
            PtiloKeepVaultItem.fromJson(Map<String, Object?>.from(entry)),
      ],
    );
  }
}
