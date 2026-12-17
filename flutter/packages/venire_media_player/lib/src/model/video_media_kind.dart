/// Pure-Dart media classification, disguised extensions, and custom format validation.
library;

/// Canonical media category assigned to a filename or entry name.
enum RossiMediaKind { image, animatedImage, video, documentPage }

/// Static image extensions (lowercase, without leading dot).
const Set<String> imageExtensions = <String>{
  'jpg',
  'jpeg',
  'png',
  'webp',
  'bmp',
  'tif',
  'tiff',
  'avif',
  'jxl',
  'heic',
  'heif',
};

/// Animated image extensions eligible for animated-video playback.
const Set<String> animatedImageExtensions = <String>{'gif', 'apng'};

/// Supported video file extensions (lowercase, without leading dot).
///
/// NOTE: `vendor/rossi/rust/wulfperl/src/page_order.rs` parses this exact
/// `videoExtensions` set to enforce cross-language parity with `VIDEO_EXTENSIONS`.
/// Streaming-only playlist suffixes live in [streamingVideoExtensions].
const Set<String> videoExtensions = <String>{
  '3g2',
  '3gp',
  'avi',
  'flv',
  'm4v',
  'mkv',
  'mov',
  'mp4',
  'mpeg',
  'mpg',
  'nov',
  'ogg',
  'ogv',
  'webm',
  'wmv',
};

/// Streaming playlist extensions recognized as online video without altering
/// local archive page-order extension tables in [videoExtensions].
const Set<String> streamingVideoExtensions = <String>{'m3u8'};

/// Guesses a MIME content type for an extension without leading dot.
String mimeTypeForExtension(String ext) => switch (ext) {
  'mp4' || 'm4v' || 'nov' => 'video/mp4',
  'mkv' => 'video/x-matroska',
  'webm' => 'video/webm',
  'mov' => 'video/quicktime',
  'avi' => 'video/x-msvideo',
  'wmv' => 'video/x-ms-wmv',
  'flv' => 'video/x-flv',
  'ogv' || 'ogg' => 'video/ogg',
  'mpg' || 'mpeg' => 'video/mpeg',
  '3gp' || '3g2' => 'video/3gpp',
  'm3u8' => 'application/vnd.apple.mpegurl',
  'ts' => 'video/mp2t',
  'm4s' => 'video/iso.segment',
  'gif' => 'image/gif',
  'apng' => 'image/apng',
  'webp' || 'wbp' => 'image/webp',
  'png' => 'image/png',
  'jpg' || 'jpeg' => 'image/jpeg',
  _ => 'application/octet-stream',
};

/// Disguised extensions mapped to their actual payload extension.
const Map<String, String> disguisedExtensions = <String, String>{
  'nov': 'mp4',
  'wbp': 'webp',
};

/// Process-wide registry of user-configured extra video extensions.
class VideoAliasRegistry {
  VideoAliasRegistry._();

  static final VideoAliasRegistry instance = VideoAliasRegistry._();

  List<String> _extra = const <String>[];

  List<String> get extraVideoExtensions => _extra;

  void update(List<String> extra) {
    _extra = extra
        .map((e) => e.trim().toLowerCase())
        .where(
          (e) => e.isNotEmpty && e.length <= MediaKindOverrides._maxAliasLength,
        )
        .toList(growable: false);
  }
}

/// Optional per-call overrides layered over [VideoAliasRegistry].
class MediaKindOverrides {
  const MediaKindOverrides({this.extraVideoExtensions = const <String>[]});

  static const MediaKindOverrides none = MediaKindOverrides();

  final List<String> extraVideoExtensions;

  Set<String> effective() => <String>{
    ...extraVideoExtensions.map((e) => e.trim().toLowerCase()),
    ...VideoAliasRegistry.instance.extraVideoExtensions,
  }..removeWhere((e) => e.isEmpty);

  List<String> get invalidEntries {
    final problems = <String>[];
    if (extraVideoExtensions.length > _maxAliasCount) {
      problems.add('Extra video extensions cannot exceed $_maxAliasCount entries');
    }
    for (final raw in extraVideoExtensions.toSet()) {
      final ext = raw.trim().toLowerCase();
      if (ext.isEmpty) {
        problems.add('Contains empty extension');
        continue;
      }
      if (ext.length > _maxAliasLength) {
        problems.add('$ext exceeds $_maxAliasLength characters');
      }
      if (imageExtensions.contains(ext) ||
          animatedImageExtensions.contains(ext)) {
        problems.add('$ext is already an image extension');
      }
    }
    return problems;
  }

  static const int _maxAliasCount = 128;
  static const int _maxAliasLength = 16;
}

final RegExp _opaqueMediaUriPattern = RegExp(
  r'^(?:blob|data|mediastream|skd):',
  caseSensitive: false,
);

final RegExp _schemeAuthorityUriPattern = RegExp(
  r'^[a-zA-Z][a-zA-Z0-9+.-]{1,15}://',
);

/// Extracts the lowercase extension after the last path separator, or `null`.
///
/// Strips query strings and fragments when [name] is a URI with a scheme so
/// URLs like `https://cdn.example/clip.mp4?poster=thumb.jpg#t=5` resolve `mp4`.
String? extensionLower(String name) {
  final trimmed = name.trim();
  if (_opaqueMediaUriPattern.hasMatch(trimmed)) return null;
  var target = trimmed;
  if (_schemeAuthorityUriPattern.hasMatch(trimmed)) {
    final uri = Uri.tryParse(trimmed);
    target = uri?.path ?? trimmed.split('?').first.split('#').first;
  }
  final dot = target.lastIndexOf('.');
  if (dot < 0) return null;
  final lastSep = target.lastIndexOf(RegExp(r'[/\\]'));
  if (dot < lastSep) return null;
  final ext = target.substring(dot + 1).toLowerCase();
  return ext.isEmpty ? null : ext;
}

bool isVideoName(
  String name, [
  MediaKindOverrides overrides = MediaKindOverrides.none,
]) => mediaKindOf(name, overrides) == RossiMediaKind.video;

bool isImageName(
  String name, [
  MediaKindOverrides overrides = MediaKindOverrides.none,
]) {
  final ext = extensionLower(name);
  if (ext == null) return false;
  final resolved = disguisedExtensions[ext] ?? ext;
  if (overrides.effective().contains(resolved)) return false;
  if (streamingVideoExtensions.contains(resolved)) return false;
  return imageExtensions.contains(resolved);
}

RossiMediaKind? mediaKindOf(
  String name, [
  MediaKindOverrides overrides = MediaKindOverrides.none,
]) {
  final ext = extensionLower(name);
  if (ext == null) return null;
  final resolved = disguisedExtensions[ext] ?? ext;
  if (animatedImageExtensions.contains(resolved) || resolved == 'webp') {
    return resolved == 'gif' || resolved == 'apng'
        ? RossiMediaKind.animatedImage
        : RossiMediaKind.image;
  }
  if (imageExtensions.contains(resolved)) return RossiMediaKind.image;
  if (videoExtensions.contains(resolved) ||
      streamingVideoExtensions.contains(resolved)) {
    return RossiMediaKind.video;
  }
  if (overrides.effective().contains(resolved)) {
    return RossiMediaKind.video;
  }
  return null;
}

const int maxMediaFormatEntries = 128;
const int maxMediaFormatSuffixLength = 16;

final RegExp _mediaFormatPattern = RegExp(r'^[a-z0-9][a-z0-9+_-]{0,15}$');

/// Normalizes a media extension entry (trims whitespace, leading dots, lowercases).
String normalizeMediaFormat(String raw) =>
    raw.trim().replaceFirst(RegExp(r'^\.+'), '').toLowerCase();

/// Validates image and video format tables and rejects overlapping extensions.
List<String> mediaFormatTableProblems({
  required List<String> image,
  required List<String> video,
  String imageLabel = '图片档',
  String videoLabel = '视频档',
}) {
  final problems = <String>[];

  void check(String label, List<String> entries) {
    if (entries.length > maxMediaFormatEntries) {
      problems.add('$label最多 $maxMediaFormatEntries 条');
    }
    for (final raw in entries.toSet()) {
      final ext = normalizeMediaFormat(raw);
      if (ext.isEmpty) {
        problems.add('$label存在空后缀');
        continue;
      }
      if (ext.length > maxMediaFormatSuffixLength ||
          !_mediaFormatPattern.hasMatch(ext)) {
        problems.add(
          '$label的 $ext 不合规：只能是 a-z0-9 开头，可含 + _ -，最长 $maxMediaFormatSuffixLength 个字符',
        );
      }
    }
  }

  check(imageLabel, image);
  check(videoLabel, video);

  final overlap = image
      .map(normalizeMediaFormat)
      .toSet()
      .intersection(video.map(normalizeMediaFormat).toSet());
  if (overlap.isNotEmpty) {
    problems.add('同一个后缀不能既是图片又是视频：${overlap.join('、')}');
  }
  return problems;
}
