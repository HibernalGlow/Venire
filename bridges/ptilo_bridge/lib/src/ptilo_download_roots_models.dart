import 'package:meta/meta.dart';

enum FreyaDownloadRootKind {
  fsPath('fs_path'),
  androidMediaStore('android_mediastore'),
  androidSafTree('android_saf_tree');

  const FreyaDownloadRootKind(this.wireValue);
  final String wireValue;

  static FreyaDownloadRootKind fromWire(String? raw) {
    return switch (raw?.trim().toLowerCase()) {
      'android_mediastore' => FreyaDownloadRootKind.androidMediaStore,
      'android_saf_tree' => FreyaDownloadRootKind.androidSafTree,
      _ => FreyaDownloadRootKind.fsPath,
    };
  }
}

enum FreyaDownloadDeliveryMode {
  directVisible('direct_visible'),
  privateWithOneWayPublish('private_with_one_way_publish');

  const FreyaDownloadDeliveryMode(this.wireValue);
  final String wireValue;

  static FreyaDownloadDeliveryMode fromWire(String? raw) {
    return switch (raw?.trim().toLowerCase()) {
      'private_with_one_way_publish' =>
        FreyaDownloadDeliveryMode.privateWithOneWayPublish,
      _ => FreyaDownloadDeliveryMode.directVisible,
    };
  }
}

@immutable
final class FreyaDownloadRootEntry {
  const FreyaDownloadRootEntry({
    required this.rootId,
    required this.label,
    required this.kind,
    required this.location,
    this.treeUri,
    this.isActive = false,
    this.fileCount = 0,
    this.permissionOk = true,
    this.lastSeenAtMs = 0,
  });

  final String rootId;
  final String label;
  final FreyaDownloadRootKind kind;
  final String location;
  final String? treeUri;
  final bool isActive;
  final int fileCount;
  final bool permissionOk;
  final int lastSeenAtMs;

  factory FreyaDownloadRootEntry.fromJson(Map<String, Object?> json) {
    return FreyaDownloadRootEntry(
      rootId: (json['rootId'] as String?) ?? '',
      label: (json['label'] as String?) ?? '',
      kind: FreyaDownloadRootKind.fromWire(json['kind'] as String?),
      location: (json['location'] as String?) ?? '',
      treeUri: json['treeUri'] as String?,
      isActive: json['isActive'] == true,
      fileCount: (json['fileCount'] as num?)?.toInt() ?? 0,
      permissionOk: json['permissionOk'] != false,
      lastSeenAtMs: (json['lastSeenAtMs'] as num?)?.toInt() ?? 0,
    );
  }
}

@immutable
final class FreyaMigrationCheckpoint {
  const FreyaMigrationCheckpoint({
    required this.sourceDir,
    required this.targetRootId,
    required this.targetDir,
    required this.completedKeys,
    required this.failedItems,
    required this.finished,
    required this.updatedAtMs,
  });

  final String sourceDir;
  final String targetRootId;
  final String targetDir;
  final List<String> completedKeys;
  final Map<String, String> failedItems;
  final bool finished;
  final int updatedAtMs;

  factory FreyaMigrationCheckpoint.fromJson(Map<String, Object?> json) {
    final completed = (json['completedKeys'] as List<Object?>? ?? const [])
        .whereType<String>()
        .toList(growable: false);
    final rawFailed = json['failedItems'];
    final failed = <String, String>{
      if (rawFailed is Map)
        for (final entry in rawFailed.entries)
          if (entry.key is String && entry.value is String)
            entry.key as String: entry.value as String,
    };
    return FreyaMigrationCheckpoint(
      sourceDir: (json['sourceDir'] as String?) ?? '',
      targetRootId: (json['targetRootId'] as String?) ?? '',
      targetDir: (json['targetDir'] as String?) ?? '',
      completedKeys: completed,
      failedItems: failed,
      finished: json['finished'] == true,
      updatedAtMs: (json['updatedAtMs'] as num?)?.toInt() ?? 0,
    );
  }
}

@immutable
final class FreyaDownloadRootsSnapshot {
  const FreyaDownloadRootsSnapshot({
    required this.version,
    required this.deliveryMode,
    required this.androidUnifiedDownloads,
    required this.roots,
    this.defaultVisibleRoot,
    this.legacyDownloadsDir,
    this.androidMediaStoreTargets = const {},
    this.migrationCheckpoint,
  });

  final int version;
  final FreyaDownloadDeliveryMode deliveryMode;
  final bool androidUnifiedDownloads;
  final List<FreyaDownloadRootEntry> roots;
  final String? defaultVisibleRoot;
  final String? legacyDownloadsDir;
  final Map<String, String> androidMediaStoreTargets;
  final FreyaMigrationCheckpoint? migrationCheckpoint;

  FreyaDownloadRootEntry? get activeRoot {
    for (final root in roots) {
      if (root.isActive) return root;
    }
    return null;
  }

  factory FreyaDownloadRootsSnapshot.fromJson(Map<String, Object?> data) {
    final registry = (data['registry'] as Map?)?.cast<String, Object?>() ?? const {};
    final rawRoots = registry['roots'] as List<Object?>? ?? const [];
    final rawTargets = data['androidMediaStoreTargets'];
    final targets = <String, String>{
      if (rawTargets is Map)
        for (final e in rawTargets.entries)
          if (e.key is String && e.value is String)
            e.key as String: e.value as String,
    };
    final rawCp = data['migrationCheckpoint'];
    return FreyaDownloadRootsSnapshot(
      version: (registry['version'] as num?)?.toInt() ?? 1,
      deliveryMode: FreyaDownloadDeliveryMode.fromWire(
        registry['deliveryMode'] as String?,
      ),
      androidUnifiedDownloads: registry['androidUnifiedDownloads'] == true,
      roots: [
        for (final item in rawRoots.whereType<Map>())
          FreyaDownloadRootEntry.fromJson(item.cast<String, Object?>()),
      ],
      defaultVisibleRoot: data['defaultVisibleRoot'] as String?,
      legacyDownloadsDir: data['legacyDownloadsDir'] as String?,
      androidMediaStoreTargets: targets,
      migrationCheckpoint: rawCp is Map
          ? FreyaMigrationCheckpoint.fromJson(rawCp.cast<String, Object?>())
          : null,
    );
  }
}

@immutable
final class FreyaMigrationPlanItem {
  const FreyaMigrationPlanItem({
    required this.itemKey,
    required this.source,
    required this.workId,
    required this.assetKey,
    required this.srcPath,
    required this.dstPath,
    required this.relativePath,
    required this.sizeBytes,
    required this.conflict,
  });

  final String itemKey;
  final String source;
  final String workId;
  final String assetKey;
  final String srcPath;
  final String dstPath;
  final String relativePath;
  final int sizeBytes;
  final bool conflict;

  factory FreyaMigrationPlanItem.fromJson(Map<String, Object?> json) {
    return FreyaMigrationPlanItem(
      itemKey: (json['itemKey'] as String?) ?? '',
      source: (json['source'] as String?) ?? '',
      workId: (json['workId'] as String?) ?? '',
      assetKey: (json['assetKey'] as String?) ?? '',
      srcPath: (json['srcPath'] as String?) ?? '',
      dstPath: (json['dstPath'] as String?) ?? '',
      relativePath: (json['relativePath'] as String?) ?? '',
      sizeBytes: (json['sizeBytes'] as num?)?.toInt() ?? 0,
      conflict: json['conflict'] == true,
    );
  }
}

@immutable
final class FreyaMigrationPlan {
  const FreyaMigrationPlan({
    required this.sourceDir,
    required this.targetRootId,
    required this.targetDir,
    required this.fileCount,
    required this.totalBytes,
    required this.skippedMissingCount,
    required this.conflictCount,
    required this.items,
  });

  final String sourceDir;
  final String targetRootId;
  final String targetDir;
  final int fileCount;
  final int totalBytes;
  final int skippedMissingCount;
  final int conflictCount;
  final List<FreyaMigrationPlanItem> items;

  factory FreyaMigrationPlan.fromJson(Map<String, Object?> json) {
    final rawItems = json['items'] as List<Object?>? ?? const [];
    return FreyaMigrationPlan(
      sourceDir: (json['sourceDir'] as String?) ?? '',
      targetRootId: (json['targetRootId'] as String?) ?? '',
      targetDir: (json['targetDir'] as String?) ?? '',
      fileCount: (json['fileCount'] as num?)?.toInt() ?? 0,
      totalBytes: (json['totalBytes'] as num?)?.toInt() ?? 0,
      skippedMissingCount: (json['skippedMissingCount'] as num?)?.toInt() ?? 0,
      conflictCount: (json['conflictCount'] as num?)?.toInt() ?? 0,
      items: [
        for (final item in rawItems.whereType<Map>())
          FreyaMigrationPlanItem.fromJson(item.cast<String, Object?>()),
      ],
    );
  }
}

@immutable
final class FreyaMigrationReport {
  const FreyaMigrationReport({
    required this.planFileCount,
    required this.migratedCount,
    required this.resumedSkippedCount,
    required this.deletedSourceCount,
    required this.failedCount,
    required this.bytesCopied,
    required this.failedItems,
    required this.completed,
  });

  final int planFileCount;
  final int migratedCount;
  final int resumedSkippedCount;
  final int deletedSourceCount;
  final int failedCount;
  final int bytesCopied;
  final Map<String, String> failedItems;
  final bool completed;

  factory FreyaMigrationReport.fromJson(Map<String, Object?> json) {
    final rawFailed = json['failedItems'];
    final failed = <String, String>{
      if (rawFailed is Map)
        for (final e in rawFailed.entries)
          if (e.key is String && e.value is String)
            e.key as String: e.value as String,
    };
    return FreyaMigrationReport(
      planFileCount: (json['planFileCount'] as num?)?.toInt() ?? 0,
      migratedCount: (json['migratedCount'] as num?)?.toInt() ?? 0,
      resumedSkippedCount: (json['resumedSkippedCount'] as num?)?.toInt() ?? 0,
      deletedSourceCount: (json['deletedSourceCount'] as num?)?.toInt() ?? 0,
      failedCount: (json['failedCount'] as num?)?.toInt() ?? 0,
      bytesCopied: (json['bytesCopied'] as num?)?.toInt() ?? 0,
      failedItems: failed,
      completed: json['completed'] == true,
    );
  }
}

@immutable
final class FreyaNomediaEntry {
  const FreyaNomediaEntry({
    required this.path,
    required this.role,
    required this.locked,
    required this.hasNomedia,
    required this.desiredHidden,
  });

  final String path;
  final String role;
  final bool locked;
  final bool hasNomedia;
  final bool desiredHidden;

  factory FreyaNomediaEntry.fromJson(Map<String, Object?> json) {
    return FreyaNomediaEntry(
      path: (json['path'] as String?) ?? '',
      role: (json['role'] as String?) ?? 'custom',
      locked: json['locked'] == true,
      hasNomedia: json['hasNomedia'] == true,
      desiredHidden: json['desiredHidden'] == true,
    );
  }
}

@immutable
final class FreyaNomediaMutationResult {
  const FreyaNomediaMutationResult({
    required this.path,
    required this.role,
    required this.hidden,
    required this.changed,
    required this.needsMediaRescan,
  });

  final String path;
  final String role;
  final bool hidden;
  final bool changed;
  final bool needsMediaRescan;

  factory FreyaNomediaMutationResult.fromJson(Map<String, Object?> json) {
    return FreyaNomediaMutationResult(
      path: (json['path'] as String?) ?? '',
      role: (json['role'] as String?) ?? 'custom',
      hidden: json['hidden'] == true,
      changed: json['changed'] == true,
      needsMediaRescan: json['needsMediaRescan'] == true,
    );
  }
}
