/// Venire ↔ Ptilo 纯血 Kotlin 后端桥接 DTO（ADR-0011）。
/// 纯数据结构与 JSON 编解码，不包含任何后端业务规则。

final class PtiloBridgeError implements Exception {
  const PtiloBridgeError({
    required this.code,
    required this.message,
    this.retryable = false,
  });

  factory PtiloBridgeError.fromJson(Map<String, Object?> json) =>
      PtiloBridgeError(
        code: (json['code'] as String?) ?? 'UNKNOWN',
        message: (json['message'] as String?) ?? '',
        retryable: (json['retryable'] as bool?) ?? false,
      );

  final String code;
  final String message;
  final bool retryable;

  @override
  String toString() => 'PtiloBridgeError($code): $message';
}

final class PtiloBridgeResponse {
  const PtiloBridgeResponse({
    required this.id,
    required this.ok,
    this.result,
    this.error,
    this.backend = 'kotlin-cmp-core',
  });

  factory PtiloBridgeResponse.fromJson(Map<String, Object?> json) {
    final errMap = json['error'];
    return PtiloBridgeResponse(
      id: (json['id'] as String?) ?? '',
      ok: (json['ok'] as bool?) ?? false,
      result: json['result'],
      error: errMap is Map<String, Object?>
          ? PtiloBridgeError.fromJson(errMap)
          : null,
      backend: (json['backend'] as String?) ?? 'kotlin-cmp-core',
    );
  }

  final String id;
  final bool ok;
  final Object? result;
  final PtiloBridgeError? error;
  final String backend;
}

final class PtiloCapabilities {
  const PtiloCapabilities({
    required this.protocolVersion,
    required this.backendEngine,
    required this.supportedMethods,
    required this.mcpToolCount,
    required this.gestureTemplateCount,
  });

  factory PtiloCapabilities.fromJson(Map<String, Object?> json) {
    final rawMethods = json['supportedMethods'] as List<Object?>? ?? const [];
    return PtiloCapabilities(
      protocolVersion: (json['protocolVersion'] as String?) ?? '1.0',
      backendEngine: (json['backendEngine'] as String?) ?? 'ptilo-pure-kotlin-cmp',
      supportedMethods: rawMethods.whereType<String>().toList(growable: false),
      mcpToolCount: (json['mcpToolCount'] as num?)?.toInt() ?? 0,
      gestureTemplateCount: (json['gestureTemplateCount'] as num?)?.toInt() ?? 0,
    );
  }

  final String protocolVersion;
  final String backendEngine;
  final List<String> supportedMethods;
  final int mcpToolCount;
  final int gestureTemplateCount;
}

final class PtiloAccountSummary {
  const PtiloAccountSummary({
    required this.userId,
    required this.userName,
    required this.userAccount,
    this.isPremium = false,
    this.isActive = false,
    this.avatarUrl = '',
    this.source = 'pixiv',
  });

  factory PtiloAccountSummary.fromJson(Map<String, Object?> json) =>
      PtiloAccountSummary(
        userId: (json['userId'] as num?)?.toInt() ?? 0,
        userName: (json['userName'] as String?) ?? '',
        userAccount: (json['userAccount'] as String?) ?? '',
        isPremium: (json['isPremium'] as bool?) ?? false,
        isActive: (json['isActive'] as bool?) ?? false,
        avatarUrl: (json['avatarUrl'] as String?) ?? '',
        source: (json['source'] as String?) ?? 'pixiv',
      );

  final int userId;
  final String userName;
  final String userAccount;
  final bool isPremium;
  final bool isActive;
  final String avatarUrl;
  final String source;
}

final class PtiloKeepStatus {
  const PtiloKeepStatus({
    required this.artworkId,
    required this.kept,
    this.createdAt,
  });

  factory PtiloKeepStatus.fromJson(Map<String, Object?> json) => PtiloKeepStatus(
    artworkId: (json['artworkId'] as num?)?.toInt() ?? 0,
    kept: (json['kept'] as bool?) ?? false,
    createdAt: (json['createdAt'] as num?)?.toInt(),
  );

  final int artworkId;
  final bool kept;
  final int? createdAt;
}

final class PtiloWatchLaterItem {
  const PtiloWatchLaterItem({
    required this.workId,
    required this.workType,
    required this.title,
    required this.authorName,
    this.coverUrl = '',
    this.addedAt = 0,
  });

  factory PtiloWatchLaterItem.fromJson(Map<String, Object?> json) =>
      PtiloWatchLaterItem(
        workId: (json['workId'] as num?)?.toInt() ?? 0,
        workType: (json['workType'] as String?) ?? 'illust',
        title: (json['title'] as String?) ?? '',
        authorName: (json['authorName'] as String?) ?? '',
        coverUrl: (json['coverUrl'] as String?) ?? '',
        addedAt: (json['addedAt'] as num?)?.toInt() ?? 0,
      );

  final int workId;
  final String workType;
  final String title;
  final String authorName;
  final String coverUrl;
  final int addedAt;
}

final class PtiloAllowTagRule {
  const PtiloAllowTagRule({
    this.sourceId = 'pixiv',
    required this.tagName,
    this.filterMode = 0,
    this.enabled = true,
    this.createdAt = 0,
  });

  factory PtiloAllowTagRule.fromJson(Map<String, Object?> json) =>
      PtiloAllowTagRule(
        sourceId: (json['sourceId'] as String?) ?? 'pixiv',
        tagName: (json['tagName'] as String?) ?? '',
        filterMode: (json['filterMode'] as num?)?.toInt() ?? 0,
        enabled: (json['enabled'] as bool?) ?? true,
        createdAt: (json['createdAt'] as num?)?.toInt() ?? 0,
      );

  final String sourceId;
  final String tagName;
  /// `0` = 精确文本（忽略大小写），`1` = 正则匹配。
  final int filterMode;
  final bool enabled;
  final int createdAt;

  bool get isRegex => filterMode == 1;

  Map<String, Object?> toJson() => {
    'sourceId': sourceId,
    'tagName': tagName,
    'filterMode': filterMode,
    'enabled': enabled,
    'createdAt': createdAt,
  };
}

final class PtiloTagConflictHit {
  const PtiloTagConflictHit({
    required this.incomingTag,
    required this.incomingAllow,
    this.incomingFilterMode = 0,
    required this.existingTag,
    required this.existingAllow,
    this.existingFilterMode = 0,
    required this.level,
    required this.sameList,
    required this.recommendedLeftKeep,
  });

  factory PtiloTagConflictHit.fromJson(Map<String, Object?> json) {
    final incoming =
        (json['incoming'] as Map?)?.cast<String, Object?>() ?? const {};
    final existing =
        (json['existing'] as Map?)?.cast<String, Object?>() ?? const {};
    return PtiloTagConflictHit(
      incomingTag: (incoming['tagName'] as String?) ?? '',
      incomingAllow: (incoming['isAllow'] as bool?) ?? false,
      incomingFilterMode: (incoming['filterMode'] as num?)?.toInt() ?? 0,
      existingTag: (existing['tagName'] as String?) ?? '',
      existingAllow: (existing['isAllow'] as bool?) ?? false,
      existingFilterMode: (existing['filterMode'] as num?)?.toInt() ?? 0,
      level: (json['level'] as String?) ?? 'shared_topic',
      sameList: (json['sameList'] as bool?) ?? false,
      recommendedLeftKeep:
          (json['recommendedLeftKeep'] as String?) ?? 'existing',
    );
  }

  final String incomingTag;
  final bool incomingAllow;
  final int incomingFilterMode;
  final String existingTag;
  final bool existingAllow;
  final int existingFilterMode;
  final String level;
  final bool sameList;
  final String recommendedLeftKeep;

  bool get isDirectConflict => level == 'hits_each_other';
  bool get incomingIsRegex => incomingFilterMode == 1;
  bool get existingIsRegex => existingFilterMode == 1;
}

final class PtiloMuteSnapshot {
  const PtiloMuteSnapshot({
    this.tags = const [],
    this.allowTags = const [],
    this.userIds = const [],
    this.workIds = const [],
  });

  final List<String> tags;
  final List<PtiloAllowTagRule> allowTags;
  final List<int> userIds;
  final List<int> workIds;
}

final class PtiloLocalPoolSummary {
  const PtiloLocalPoolSummary({
    required this.poolId,
    required this.name,
    required this.sourceId,
    required this.seedQuery,
    this.status = 'IDLE',
    this.maxPagesPerRun = 20,
    this.maxArtworks = 5000,
    this.artworkCount = 0,
  });

  factory PtiloLocalPoolSummary.fromJson(Map<String, Object?> json) =>
      PtiloLocalPoolSummary(
        poolId: (json['poolId'] as String?) ?? '',
        name: (json['name'] as String?) ?? '',
        sourceId: (json['sourceId'] as String?) ?? 'danbooru',
        seedQuery: (json['seedQuery'] as String?) ?? '',
        status: (json['status'] as String?) ?? 'IDLE',
        maxPagesPerRun: (json['maxPagesPerRun'] as num?)?.toInt() ?? 20,
        maxArtworks: (json['maxArtworks'] as num?)?.toInt() ?? 5000,
        artworkCount: (json['artworkCount'] as num?)?.toInt() ?? 0,
      );

  final String poolId;
  final String name;
  final String sourceId;
  final String seedQuery;
  final String status;
  final int maxPagesPerRun;
  final int maxArtworks;
  final int artworkCount;
}

final class PtiloGestureTemplate {
  const PtiloGestureTemplate({
    required this.id,
    required this.displayName,
    required this.symbol,
    this.isBuiltIn = true,
  });

  factory PtiloGestureTemplate.fromJson(Map<String, Object?> json) =>
      PtiloGestureTemplate(
        id: (json['id'] as String?) ?? '',
        displayName: (json['displayName'] as String?) ?? '',
        symbol: (json['symbol'] as String?) ?? '',
        isBuiltIn: (json['isBuiltIn'] as bool?) ?? true,
      );

  final String id;
  final String displayName;
  final String symbol;
  final bool isBuiltIn;
}

final class PtiloGestureRecognition {
  const PtiloGestureRecognition({
    required this.matched,
    this.templateId,
    this.displayName,
    this.symbol,
    this.score = 0.0,
    this.channel,
    this.rejectionReason,
    this.directionChain = const [],
    this.outcome,
    this.bindingActionId,
    this.bindingLabel,
    this.bestScore = 0.0,
  });

  factory PtiloGestureRecognition.fromJson(Map<String, Object?> json) {
    final recMap = json['recognition'];
    final bindingMap = json['binding'];
    final outcome = json['outcome'] as String?;
    if (recMap is Map) {
      final rec = recMap.cast<String, Object?>();
      final status = (rec['status'] as String?) ?? '';
      final isMatched = status == 'matched' || (rec['matched'] as bool?) == true;
      final binding = bindingMap is Map ? bindingMap.cast<String, Object?>() : null;
      return PtiloGestureRecognition(
        matched: isMatched,
        templateId: (rec['templateId'] ?? rec['bestCandidateId']) as String?,
        displayName: rec['displayName'] as String?,
        symbol: rec['symbol'] as String?,
        score: (rec['score'] as num?)?.toDouble() ??
            (rec['bestScore'] as num?)?.toDouble() ??
            0.0,
        channel: rec['channel'] as String?,
        rejectionReason: (rec['reason'] ?? rec['rejectionReason']) as String?,
        directionChain: (rec['directionChain'] as List<Object?>? ?? const [])
            .map((e) => '$e')
            .toList(growable: false),
        outcome: outcome,
        bindingActionId: binding?['actionId'] as String?,
        bindingLabel: binding?['label'] as String?,
        bestScore: (rec['bestScore'] as num?)?.toDouble() ??
            (rec['score'] as num?)?.toDouble() ??
            0.0,
      );
    }
    return PtiloGestureRecognition(
      matched: (json['matched'] as bool?) ?? false,
      templateId: json['templateId'] as String?,
      displayName: json['displayName'] as String?,
      symbol: json['symbol'] as String?,
      score: (json['score'] as num?)?.toDouble() ?? 0.0,
      channel: json['channel'] as String?,
      rejectionReason: (json['rejectionReason'] ?? json['reason']) as String?,
      directionChain: (json['directionChain'] as List<Object?>? ?? const [])
          .whereType<String>()
          .toList(growable: false),
      outcome: outcome,
      bestScore: (json['bestScore'] as num?)?.toDouble() ??
          (json['score'] as num?)?.toDouble() ??
          0.0,
    );
  }

  final bool matched;
  final String? templateId;
  final String? displayName;
  final String? symbol;
  final double score;
  final String? channel;
  final String? rejectionReason;
  final List<String> directionChain;
  final String? outcome;
  final String? bindingActionId;
  final String? bindingLabel;
  final double bestScore;
}

final class PtiloDownloadTaskSummary {
  const PtiloDownloadTaskSummary({
    required this.taskId,
    required this.title,
    required this.workId,
    required this.status,
    required this.outputPath,
    this.progress = 0.0,
    this.totalBytes = 0,
    this.downloadedBytes = 0,
    this.sourceId = 'pixiv',
    this.sourceDisplayName = '',
    this.nativeId = '',
    this.mediaUrl = '',
    this.errorMessage,
    this.downloadedBy = '',
    this.tags = const [],
    this.createdAt = 0,
    this.updatedAt = 0,
  });

  final String taskId;
  final String title;
  final int workId;
  final String status;
  final String outputPath;
  final double progress;
  final int totalBytes;
  final int downloadedBytes;
  final String sourceId;
  final String sourceDisplayName;
  final String nativeId;
  final String mediaUrl;
  final String? errorMessage;
  final String downloadedBy;
  final List<String> tags;
  final int createdAt;
  final int updatedAt;

  bool get isExternal => sourceId.isNotEmpty && sourceId != 'pixiv';
  bool get isFromRossi =>
      downloadedBy.trim().toLowerCase() == 'rossi' ||
      tags.any((t) => t.toLowerCase().contains('rossi'));

  PtiloDownloadTaskSummary copyWith({
    String? title,
    String? status,
    double? progress,
    String? outputPath,
    int? totalBytes,
    int? downloadedBytes,
    String? sourceId,
    String? sourceDisplayName,
    String? nativeId,
    String? mediaUrl,
    String? errorMessage,
    bool clearError = false,
    String? downloadedBy,
    List<String>? tags,
    int? createdAt,
    int? updatedAt,
  }) => PtiloDownloadTaskSummary(
    taskId: taskId,
    title: title ?? this.title,
    workId: workId,
    status: status ?? this.status,
    outputPath: outputPath ?? this.outputPath,
    progress: progress ?? this.progress,
    totalBytes: totalBytes ?? this.totalBytes,
    downloadedBytes: downloadedBytes ?? this.downloadedBytes,
    sourceId: sourceId ?? this.sourceId,
    sourceDisplayName: sourceDisplayName ?? this.sourceDisplayName,
    nativeId: nativeId ?? this.nativeId,
    mediaUrl: mediaUrl ?? this.mediaUrl,
    errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
    downloadedBy: downloadedBy ?? this.downloadedBy,
    tags: tags ?? this.tags,
    createdAt: createdAt ?? this.createdAt,
    updatedAt: updatedAt ?? this.updatedAt,
  );
}

final class PtiloDownloadHistoryItem {
  const PtiloDownloadHistoryItem({
    required this.taskId,
    required this.canonicalKey,
    required this.sourceId,
    this.sourceDisplayName = '',
    this.nativeId = '',
    this.workId = 0,
    required this.title,
    this.mediaUrl = '',
    this.mediaReferer,
    this.destFilePath = '',
    this.lastState = 'COMPLETED',
    this.status = 'completed',
    this.downloadedBytes = 0,
    this.totalBytes = 0,
    this.errorMessage,
    this.downloadCount = 1,
    this.firstDownloadedAt = 0,
    this.lastDownloadedAt = 0,
    this.clearedFromQueueAt,
    this.fileExists = false,
  });

  final String taskId;
  final String canonicalKey;
  final String sourceId;
  final String sourceDisplayName;
  final String nativeId;
  final int workId;
  final String title;
  final String mediaUrl;
  final String? mediaReferer;
  final String destFilePath;
  final String lastState;
  final String status;
  final int downloadedBytes;
  final int totalBytes;
  final String? errorMessage;
  final int downloadCount;
  final int firstDownloadedAt;
  final int lastDownloadedAt;
  final int? clearedFromQueueAt;
  final bool fileExists;

  String get outputPath => destFilePath;

  bool get isExternal => sourceId.isNotEmpty && sourceId != 'pixiv';

  bool get canRedownload {
    if (nativeId.startsWith('novel-merge:')) return false;
    if (sourceId == 'telegram') return nativeId.contains(':');
    if (sourceId == 'pixiv') {
      return nativeId.startsWith('novel:') || workId > 0 || mediaUrl.isNotEmpty;
    }
    return mediaUrl.trim().isNotEmpty || nativeId.trim().isNotEmpty;
  }

  PtiloDownloadTaskSummary toTaskSummary() => PtiloDownloadTaskSummary(
    taskId: taskId,
    title: title,
    workId: workId,
    status: status,
    outputPath: destFilePath,
    progress: status == 'completed' ? 1.0 : 0.0,
    totalBytes: totalBytes,
    downloadedBytes: downloadedBytes,
    sourceId: sourceId,
    sourceDisplayName: sourceDisplayName,
    nativeId: nativeId,
    mediaUrl: mediaUrl,
    errorMessage: errorMessage,
    createdAt: firstDownloadedAt,
    updatedAt: lastDownloadedAt,
  );
}

final class PtiloDownloadHistoryPage {
  const PtiloDownloadHistoryPage({
    required this.items,
    required this.totalCount,
    required this.existingCount,
    required this.missingCount,
  });

  final List<PtiloDownloadHistoryItem> items;
  final int totalCount;
  final int existingCount;
  final int missingCount;
}
