part of 'ptilo_core_client_dictionary_ext.dart';

@immutable
final class PtiloUnifiedBookmarkInspect {
  const PtiloUnifiedBookmarkInspect({
    required this.source,
    this.service,
    required this.workId,
    this.title,
    required this.isBookmarked,
    this.restrict,
    required this.stateSource,
    required this.remoteSyncSupported,
    required this.remoteTags,
    required this.translatedTags,
    required this.localTags,
  });

  final String source;
  final String? service;
  final String workId;
  final String? title;
  final bool isBookmarked;
  final String? restrict;
  final String stateSource;
  final bool remoteSyncSupported;
  final List<String> remoteTags;
  final List<PtiloTranslatedTagDisplay> translatedTags;
  final List<String> localTags;

  factory PtiloUnifiedBookmarkInspect.fromJson(Map<String, Object?> json) {
    String? opt(String k) {
      final v = _s(json[k]);
      return v.isEmpty ? null : v;
    }

    return PtiloUnifiedBookmarkInspect(
      source: _s(json['source']),
      service: opt('service'),
      workId: _s(json['workId']),
      title: opt('title'),
      isBookmarked: _b(json['isBookmarked']),
      restrict: opt('restrict'),
      stateSource: _s(json['stateSource']),
      remoteSyncSupported: _b(json['remoteSyncSupported']),
      remoteTags: _strList(json['remoteTags']),
      translatedTags: _mapList(json['translatedTags'])
          .map(PtiloTranslatedTagDisplay.fromJson)
          .toList(growable: false),
      localTags: _strList(json['localTags']),
    );
  }
}

@immutable
final class PtiloAgentDisplayTagWarning {
  const PtiloAgentDisplayTagWarning({
    required this.workId,
    required this.input,
    required this.status,
    required this.warning,
    required this.candidates,
  });

  final String workId;
  final String input;
  final String status;
  final String warning;
  final List<String> candidates;

  factory PtiloAgentDisplayTagWarning.fromJson(Map<String, Object?> json) =>
      PtiloAgentDisplayTagWarning(
        workId: _s(json['workId']),
        input: _s(json['input']),
        status: _s(json['status']),
        warning: _s(json['warning']),
        candidates: _strList(json['candidates']),
      );
}

@immutable
final class PtiloAgentPlanItem {
  const PtiloAgentPlanItem({
    required this.itemId,
    required this.planId,
    required this.seq,
    required this.sourceId,
    required this.service,
    required this.workId,
    required this.expectedRestrict,
    required this.requestedAdd,
    required this.requestedRemove,
    required this.resolvedAdd,
    required this.resolvedRemove,
    required this.resolutionStatus,
    required this.status,
    required this.beforeState,
    required this.afterState,
    required this.attempts,
    required this.errorMessage,
    required this.updatedAt,
  });

  final String itemId;
  final String planId;
  final int seq;
  final String sourceId;
  final String service;
  final String workId;
  final String expectedRestrict;
  final List<String> requestedAdd;
  final List<String> requestedRemove;
  final List<String> resolvedAdd;
  final List<String> resolvedRemove;
  final String resolutionStatus;
  final String status;
  final Map<String, Object?> beforeState;
  final Map<String, Object?> afterState;
  final int attempts;
  final String errorMessage;
  final int updatedAt;

  factory PtiloAgentPlanItem.fromJson(Map<String, Object?> json) =>
      PtiloAgentPlanItem(
        itemId: _s(json['itemId']),
        planId: _s(json['planId']),
        seq: _i(json['seq']),
        sourceId: _s(json['sourceId']),
        service: _s(json['service']),
        workId: _s(json['workId']),
        expectedRestrict: _s(json['expectedRestrict']),
        requestedAdd: _strList(json['requestedAdd']),
        requestedRemove: _strList(json['requestedRemove']),
        resolvedAdd: _strList(json['resolvedAdd']),
        resolvedRemove: _strList(json['resolvedRemove']),
        resolutionStatus: _s(json['resolutionStatus']),
        status: _s(json['status']),
        beforeState: _asMap(json['beforeState']),
        afterState: _asMap(json['afterState']),
        attempts: _i(json['attempts']),
        errorMessage: _s(json['errorMessage']),
        updatedAt: _i(json['updatedAt']),
      );
}

@immutable
final class PtiloAgentPlanSummary {
  const PtiloAgentPlanSummary({
    required this.planId,
    required this.planHash,
    required this.sourceId,
    required this.service,
    required this.targetScope,
    required this.tagResolutionMode,
    required this.status,
    required this.unresolvedCount,
    this.idempotencyKey,
    required this.createdAt,
    required this.expiresAt,
    this.appliedAt,
    required this.summary,
  });

  final String planId;
  final String planHash;
  final String sourceId;
  final String service;
  final String targetScope;
  final String tagResolutionMode;
  final String status;
  final int unresolvedCount;
  final String? idempotencyKey;
  final int createdAt;
  final int expiresAt;
  final int? appliedAt;
  final Map<String, Object?> summary;

  factory PtiloAgentPlanSummary.fromJson(Map<String, Object?> json) {
    final idem = _s(json['idempotencyKey']);
    return PtiloAgentPlanSummary(
      planId: _s(json['planId']),
      planHash: _s(json['planHash']),
      sourceId: _s(json['sourceId'] ?? json['source']),
      service: _s(json['service']),
      targetScope: _s(json['targetScope']),
      tagResolutionMode: _s(json['tagResolutionMode']),
      status: _s(json['status']),
      unresolvedCount: _i(json['unresolvedCount']),
      idempotencyKey: idem.isEmpty ? null : idem,
      createdAt: _i(json['createdAt']),
      expiresAt: _i(json['expiresAt']),
      appliedAt: (json['appliedAt'] as num?)?.toInt(),
      summary: _asMap(json['summary']),
    );
  }
}

@immutable
final class PtiloAgentPlanResult {
  const PtiloAgentPlanResult({
    required this.planId,
    required this.planHash,
    required this.source,
    required this.service,
    required this.targetScope,
    required this.tagResolutionMode,
    required this.status,
    required this.unresolvedCount,
    required this.expiresAt,
    required this.displayTagWarnings,
    required this.items,
  });

  final String planId;
  final String planHash;
  final String source;
  final String service;
  final String targetScope;
  final String tagResolutionMode;
  final String status;
  final int unresolvedCount;
  final int expiresAt;
  final List<PtiloAgentDisplayTagWarning> displayTagWarnings;
  final List<PtiloAgentPlanItem> items;

  bool get isBlocked => unresolvedCount > 0 || status == 'BLOCKED_UNRESOLVED';

  factory PtiloAgentPlanResult.fromJson(Map<String, Object?> json) =>
      PtiloAgentPlanResult(
        planId: _s(json['planId']),
        planHash: _s(json['planHash']),
        source: _s(json['source'] ?? json['sourceId']),
        service: _s(json['service']),
        targetScope: _s(json['targetScope']),
        tagResolutionMode: _s(json['tagResolutionMode']),
        status: _s(json['status']),
        unresolvedCount: _i(json['unresolvedCount']),
        expiresAt: _i(json['expiresAt']),
        displayTagWarnings: _mapList(json['displayTagWarnings'])
            .map(PtiloAgentDisplayTagWarning.fromJson)
            .toList(growable: false),
        items: _mapList(json['items'])
            .map(PtiloAgentPlanItem.fromJson)
            .toList(growable: false),
      );
}

@immutable
final class PtiloAgentPlanDetail {
  const PtiloAgentPlanDetail({required this.plan, required this.items});

  final PtiloAgentPlanSummary plan;
  final List<PtiloAgentPlanItem> items;

  factory PtiloAgentPlanDetail.fromJson(Map<String, Object?> json) =>
      PtiloAgentPlanDetail(
        plan: PtiloAgentPlanSummary.fromJson(_asMap(json['plan'])),
        items: _mapList(json['items'])
            .map(PtiloAgentPlanItem.fromJson)
            .toList(growable: false),
      );
}

@immutable
final class PtiloAgentApplyReport {
  const PtiloAgentApplyReport({
    required this.planId,
    required this.planHash,
    required this.status,
    required this.idempotentReplay,
    required this.succeededCount,
    required this.skippedIdempotentCount,
    required this.failedCount,
    required this.items,
  });

  final String planId;
  final String planHash;
  final String status;
  final bool idempotentReplay;
  final int succeededCount;
  final int skippedIdempotentCount;
  final int failedCount;
  final List<Map<String, Object?>> items;

  factory PtiloAgentApplyReport.fromJson(Map<String, Object?> json) =>
      PtiloAgentApplyReport(
        planId: _s(json['planId']),
        planHash: _s(json['planHash']),
        status: _s(json['status']),
        idempotentReplay: _b(json['idempotentReplay']),
        succeededCount: _i(json['succeededCount']),
        skippedIdempotentCount: _i(json['skippedIdempotentCount']),
        failedCount: _i(json['failedCount']),
        items: _mapList(json['items']),
      );
}

@immutable
final class PtiloAgentRollbackReport {
  const PtiloAgentRollbackReport({
    required this.planId,
    required this.status,
    required this.rolledBackCount,
    required this.failedCount,
  });

  final String planId;
  final String status;
  final int rolledBackCount;
  final int failedCount;

  factory PtiloAgentRollbackReport.fromJson(Map<String, Object?> json) =>
      PtiloAgentRollbackReport(
        planId: _s(json['planId']),
        status: _s(json['status']),
        rolledBackCount: _i(json['rolledBackCount']),
        failedCount: _i(json['failedCount']),
      );
}
