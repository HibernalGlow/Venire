/// 跨站本地画单分组（Curation Folders）强类型桥接模型。
final class PtiloCurationGroup {
  const PtiloCurationGroup({
    required this.groupKey,
    required this.name,
    this.sortOrder = 0,
    this.folderCount = 0,
    this.createdAt = 0,
    this.updatedAt = 0,
  });

  final String groupKey;
  final String name;
  final int sortOrder;
  final int folderCount;
  final int createdAt;
  final int updatedAt;

  factory PtiloCurationGroup.fromJson(Map<String, Object?> json) {
    return PtiloCurationGroup(
      groupKey: '${json['groupKey'] ?? ''}'.trim(),
      name: '${json['name'] ?? ''}'.trim(),
      sortOrder: (json['sortOrder'] as num?)?.toInt() ?? 0,
      folderCount: (json['folderCount'] as num?)?.toInt() ?? 0,
      createdAt: (json['createdAt'] as num?)?.toInt() ?? 0,
      updatedAt: (json['updatedAt'] as num?)?.toInt() ?? 0,
    );
  }
}

final class PtiloCurationFolder {
  const PtiloCurationFolder({
    required this.id,
    required this.name,
    this.description = '',
    this.groupKey = '',
    this.sortOrder = 0,
    this.isPinned = false,
    this.coverSourceId,
    this.coverWorkId,
    this.coverUrl,
    this.coverLocalPath,
    this.effectiveCoverUrl,
    this.itemCount = 0,
    this.createdAt = 0,
    this.updatedAt = 0,
  });

  final String id;
  final String name;
  final String description;
  final String groupKey;
  final int sortOrder;
  final bool isPinned;
  final String? coverSourceId;
  final String? coverWorkId;
  final String? coverUrl;
  final String? coverLocalPath;
  final String? effectiveCoverUrl;
  final int itemCount;
  final int createdAt;
  final int updatedAt;

  factory PtiloCurationFolder.fromJson(Map<String, Object?> json) {
    String? optStr(String key) {
      final raw = json[key];
      if (raw is! String) return null;
      final trimmed = raw.trim();
      return trimmed.isEmpty ? null : trimmed;
    }

    return PtiloCurationFolder(
      id: '${json['id'] ?? ''}'.trim(),
      name: '${json['name'] ?? ''}'.trim(),
      description: '${json['description'] ?? ''}'.trim(),
      groupKey: '${json['groupKey'] ?? ''}'.trim(),
      sortOrder: (json['sortOrder'] as num?)?.toInt() ?? 0,
      isPinned: json['isPinned'] == true,
      coverSourceId: optStr('coverSourceId'),
      coverWorkId: optStr('coverWorkId'),
      coverUrl: optStr('coverUrl'),
      coverLocalPath: optStr('coverLocalPath'),
      effectiveCoverUrl: optStr('effectiveCoverUrl'),
      itemCount: (json['itemCount'] as num?)?.toInt() ?? 0,
      createdAt: (json['createdAt'] as num?)?.toInt() ?? 0,
      updatedAt: (json['updatedAt'] as num?)?.toInt() ?? 0,
    );
  }
}

final class PtiloCurationItem {
  const PtiloCurationItem({
    required this.workId,
    this.folderId = '',
    this.sourceId = 'pixiv',
    this.workType = 'illust',
    this.title = '',
    this.authorName = '',
    this.coverUrl = '',
    this.note = '',
    this.position = 0,
    this.addedAt = 0,
  });

  final String folderId;
  final String sourceId;
  final String workId;
  final String workType;
  final String title;
  final String authorName;
  final String coverUrl;
  final String note;
  final int position;
  final int addedAt;

  String get compositeKey => '$sourceId:$workId';

  Map<String, Object?> toJson() => {
    'sourceId': sourceId,
    'workId': workId,
    'workType': workType,
    if (title.isNotEmpty) 'title': title,
    if (authorName.isNotEmpty) 'authorName': authorName,
    if (coverUrl.isNotEmpty) 'coverUrl': coverUrl,
    if (note.isNotEmpty) 'note': note,
  };

  factory PtiloCurationItem.fromJson(Map<String, Object?> json) {
    return PtiloCurationItem(
      folderId: '${json['folderId'] ?? ''}'.trim(),
      sourceId: '${json['sourceId'] ?? 'pixiv'}'.trim(),
      workId: '${json['workId'] ?? ''}'.trim(),
      workType: '${json['workType'] ?? 'illust'}'.trim(),
      title: '${json['title'] ?? ''}'.trim(),
      authorName: '${json['authorName'] ?? ''}'.trim(),
      coverUrl: '${json['coverUrl'] ?? ''}'.trim(),
      note: '${json['note'] ?? ''}'.trim(),
      position: (json['position'] as num?)?.toInt() ?? 0,
      addedAt: (json['addedAt'] as num?)?.toInt() ?? 0,
    );
  }
}

final class PtiloCurationBatchResult {
  const PtiloCurationBatchResult({
    this.added = 0,
    this.skipped = 0,
    this.removed = 0,
    this.moved = 0,
    this.deduped = 0,
    this.total = 0,
  });

  final int added;
  final int skipped;
  final int removed;
  final int moved;
  final int deduped;
  final int total;
}
