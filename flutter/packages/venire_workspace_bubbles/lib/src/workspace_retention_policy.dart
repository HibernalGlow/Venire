import 'dart:math' as math;

import 'bubble_controller.dart';

/// 1:1 对齐 Ptilo `WorkspaceRetentionPolicy.kt` 的工作区内存快照与休眠回收策略。
const int defaultWorkspaceBaseBytes = 2 * 1024 * 1024;
const int defaultMaxRetainedCacheBytes = 64 * 1024 * 1024;
const double defaultHighMemoryRatio = 0.80;
const int defaultHighMemoryLiveCount = 3;
const double defaultCriticalMemoryRatio = 0.90;
const int defaultCriticalMemoryLiveCount = 1;

final class WorkspaceMemorySnapshot {
  const WorkspaceMemorySnapshot({
    required this.usedBytes,
    required this.maxBytes,
  });

  final int usedBytes;
  final int maxBytes;

  double get usageRatio =>
      maxBytes > 0 ? (usedBytes / maxBytes).clamp(0.0, 1.0) : 0.0;
}

final class WorkspaceResourceUsage {
  const WorkspaceResourceUsage({
    this.estimatedBytes = defaultWorkspaceBaseBytes,
    this.itemCount = 0,
    this.isLoading = false,
  });

  final int estimatedBytes;
  final int itemCount;
  final bool isLoading;
}

final class WorkspaceRetentionConfig {
  const WorkspaceRetentionConfig({
    this.maxLiveWorkspaces = WorkspaceBubbleController.lruActiveLimit,
    this.maxRetainedCacheBytes = defaultMaxRetainedCacheBytes,
    this.highMemoryUsageRatio = defaultHighMemoryRatio,
    this.highMemoryTargetLiveCount = defaultHighMemoryLiveCount,
    this.criticalMemoryUsageRatio = defaultCriticalMemoryRatio,
    this.criticalMemoryTargetLiveCount = defaultCriticalMemoryLiveCount,
  });

  final int maxLiveWorkspaces;
  final int maxRetainedCacheBytes;
  final double highMemoryUsageRatio;
  final int highMemoryTargetLiveCount;
  final double criticalMemoryUsageRatio;
  final int criticalMemoryTargetLiveCount;
}

int estimateArtistWorkspaceBytes({
  required int worksCount,
  required int bookmarksCount,
  required int artworkTabsCount,
}) {
  final safeWorks = math.max(0, worksCount);
  final safeBookmarks = math.max(0, bookmarksCount);
  final safeTabs = math.max(0, artworkTabsCount);
  return defaultWorkspaceBaseBytes +
      (safeWorks + safeBookmarks) * 48 * 1024 +
      safeTabs * 512 * 1024;
}

int estimateNovelWorkspaceBytes({
  required int textChars,
  required int imageCount,
}) {
  final safeChars = math.max(0, textChars);
  final safeImages = math.max(0, imageCount);
  return defaultWorkspaceBaseBytes + safeChars * 6 + safeImages * 256 * 1024;
}

int estimateSpecialPanelBytes({
  required int itemCount,
  required bool hasDetailOpen,
}) {
  final safeItems = math.max(0, itemCount);
  final detailBytes = hasDetailOpen ? 512 * 1024 : 0;
  return defaultWorkspaceBaseBytes + safeItems * 48 * 1024 + detailBytes;
}

/// 1:1 移植自 `WorkspaceRetentionPolicy.kt` 的 `computeDormantWorkspaceIds`：
/// 1. 仅在超出实时存活上限、估算缓存预算超限或堆内存压力较高时触发回收；
/// 2. 当前受保护工作区永不被回收；
/// 3. 非危急内存压力下优先回收空闲（未在后台加载）且最久未用的工作区；
/// 4. 已休眠工作区保持休眠，直到显式切回唤醒。
Set<String> computeDormantWorkspaceIds({
  required List<WorkspaceBubbleItem> workspaces,
  required String? protectedWorkspaceId,
  required Map<String, WorkspaceResourceUsage> usageById,
  required WorkspaceMemorySnapshot? memorySnapshot,
  WorkspaceRetentionConfig config = const WorkspaceRetentionConfig(),
}) {
  if (workspaces.isEmpty) return <String>{};

  final dormantIds = <String>{
    for (final ws in workspaces)
      if (ws.dormant) ws.workspaceId,
  };

  final live = workspaces.where((ws) => !ws.dormant).toList();
  if (live.length <= 1) return dormantIds;

  final ratio = memorySnapshot?.usageRatio ?? 0.0;
  final isCriticalMemory =
      memorySnapshot != null && ratio >= config.criticalMemoryUsageRatio;
  final isHighMemory =
      memorySnapshot != null && ratio >= config.highMemoryUsageRatio;
  final targetLiveCount = math.max(
    1,
    isCriticalMemory
        ? config.criticalMemoryTargetLiveCount
        : isHighMemory
            ? config.highMemoryTargetLiveCount
            : config.maxLiveWorkspaces,
  );

  int workspaceBytes(WorkspaceBubbleItem ws) =>
      usageById[ws.workspaceId]?.estimatedBytes ?? defaultWorkspaceBaseBytes;

  var totalBytes = live.fold<int>(0, (sum, ws) => sum + workspaceBytes(ws));
  final needsCountTrim = live.length > targetLiveCount;
  final needsBudgetTrim = totalBytes > config.maxRetainedCacheBytes;
  if (!needsCountTrim && !needsBudgetTrim) {
    return dormantIds;
  }

  final candidates = live
      .where((ws) => ws.workspaceId != protectedWorkspaceId)
      .toList();
  candidates.sort((a, b) {
    if (!isCriticalMemory) {
      final aLoading =
          (usageById[a.workspaceId]?.isLoading ?? false) || a.backgroundLoading;
      final bLoading =
          (usageById[b.workspaceId]?.isLoading ?? false) || b.backgroundLoading;
      if (aLoading != bLoading) {
        return aLoading ? 1 : -1;
      }
    }
    return a.lastUsedAt.compareTo(b.lastUsedAt);
  });

  for (final candidate in candidates) {
    final overCount = live.length > targetLiveCount;
    final overBudget =
        totalBytes > config.maxRetainedCacheBytes && live.length > 1;
    if (!overCount && !overBudget) break;
    live.remove(candidate);
    totalBytes -= workspaceBytes(candidate);
    dormantIds.add(candidate.workspaceId);
  }

  return dormantIds;
}
