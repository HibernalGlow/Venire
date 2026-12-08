import 'package:meta/meta.dart';

/// Media category for a shared Freya downloaded asset.
enum SharedMediaKind {
  image,
  animation,
  video,
  archive,
  document,
  audio;

  bool get isVideo => this == SharedMediaKind.video;
  bool get isAnimated =>
      this == SharedMediaKind.animation || this == SharedMediaKind.video;

  static SharedMediaKind fromExtension(String ext) {
    final normalized = ext.trim().replaceFirst(RegExp(r'^\.+'), '').toLowerCase();
    return switch (normalized) {
      'gif' || 'apng' => SharedMediaKind.animation,
      'mp4' || 'webm' || 'mov' || 'mkv' || 'm4v' || 'avi' => SharedMediaKind.video,
      'zip' || 'cbz' || 'cbr' || '7z' || 'rar' || 'tar' => SharedMediaKind.archive,
      'txt' || 'epub' || 'pdf' || 'md' || 'html' => SharedMediaKind.document,
      'mp3' || 'wav' || 'flac' || 'ogg' || 'm4a' || 'aac' => SharedMediaKind.audio,
      _ => SharedMediaKind.image,
    };
  }

  static SharedMediaKind parseLabel(String? raw, {String fallbackExtension = ''}) {
    switch (raw?.trim().toLowerCase()) {
      case 'image':
      case 'illust':
      case 'photo':
        return SharedMediaKind.image;
      case 'animation':
      case 'ugoira':
      case 'gif':
      case 'animated':
        return SharedMediaKind.animation;
      case 'video':
      case 'movie':
      case 'mp4':
      case 'webm':
        return SharedMediaKind.video;
      case 'archive':
      case 'zip':
        return SharedMediaKind.archive;
      case 'document':
      case 'novel':
      case 'text':
        return SharedMediaKind.document;
      case 'audio':
        return SharedMediaKind.audio;
      default:
        return fromExtension(fallbackExtension);
    }
  }
}

/// Canonical asset descriptor stored inside `.freya/shared/metadata/downloads/<source>/<workId>.json`.
@immutable
class SharedDownloadAsset {
  const SharedDownloadAsset({
    required this.source,
    required this.workId,
    required this.slot,
    required this.variant,
    required this.kind,
    required this.format,
    required this.path,
    required this.sizeBytes,
    this.updatedAtMs = 0,
    this.sourceUrl,
  });

  final String source;
  final String workId;
  final String slot;
  final String variant;
  final SharedMediaKind kind;
  final String format;
  final String path;
  final int sizeBytes;
  final int updatedAtMs;
  final String? sourceUrl;

  Map<String, Object?> toJson() => {
    'slot': slot,
    'variant': variant,
    'kind': kind.name,
    'format': format,
    'path': path,
    'sizeBytes': sizeBytes,
    'updatedAtMs': updatedAtMs,
    if (sourceUrl != null && sourceUrl!.isNotEmpty) 'sourceUrl': sourceUrl,
  };

  static SharedDownloadAsset? fromJson(
    Map<String, Object?> json, {
    required String source,
    required String workId,
  }) {
    final slot = (json['slot'] as String?)?.trim() ?? '';
    final path = (json['path'] as String?)?.trim() ?? '';
    if (slot.isEmpty || path.isEmpty) return null;
    final format = (json['format'] as String?)?.trim().toLowerCase() ?? 'bin';
    final variant = (json['variant'] as String?)?.trim();
    return SharedDownloadAsset(
      source: source,
      workId: workId,
      slot: slot,
      variant: (variant == null || variant.isEmpty) ? format : variant,
      kind: SharedMediaKind.parseLabel(
        json['kind'] as String?,
        fallbackExtension: format,
      ),
      format: format,
      path: path,
      sizeBytes: (json['sizeBytes'] as num?)?.toInt() ?? 0,
      updatedAtMs: (json['updatedAtMs'] as num?)?.toInt() ?? 0,
      sourceUrl: (json['sourceUrl'] as String?)?.trim(),
    );
  }
}
