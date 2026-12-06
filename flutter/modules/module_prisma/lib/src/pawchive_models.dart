import 'package:venire_source_contracts/venire_source_contracts.dart';

/// Pawchive 域名、媒体类型识别与 URL 规范化工具。
/// 严格对齐 `vendor/Prisma/lib/sources/artist/pawchive_provider.dart`。
abstract final class PawchiveEndpoints {
  /// API / Web / 头像 / Banner / Referer 主域名。
  static const String defaultBaseUrl = 'https://pawchive.pw';

  /// 缩略图 CDN 域名（仅支持 photo / gif）。
  static const String thumbnailHost = 'https://img.pawchive.pw';

  /// 原文件下载与流媒体默认域名。
  static const String fileHost = 'https://file.pawchive.pw';

  static String resolveBaseUrl(SourceSiteCredentials? credentials) {
    final custom = credentials?.customBaseUrl.trim() ?? '';
    if (custom.isNotEmpty) {
      return custom.replaceAll(RegExp(r'/+$'), '');
    }
    return defaultBaseUrl;
  }

  static String creatorAvatarUrl(
    String service,
    String artistId, {
    String baseUrl = defaultBaseUrl,
  }) => '$baseUrl/icons/$service/$artistId';

  static String creatorBannerUrl(
    String service,
    String artistId, {
    String baseUrl = defaultBaseUrl,
  }) => '$baseUrl/banners/$service/$artistId';

  static String creatorProfileUrl(
    String service,
    String artistId, {
    String baseUrl = defaultBaseUrl,
  }) => '$baseUrl/$service/user/$artistId';

  static String postSourceUrl(
    String service,
    String artistId,
    String postId, {
    String baseUrl = defaultBaseUrl,
  }) => '$baseUrl/$service/user/$artistId/post/$postId';

  static String normalizeThumbnailPath(String path) {
    if (path.isEmpty) return '';
    final clean = path.split('?').first.split('#').first.trim();
    final filename = clean.split('/').last;
    if (filename.length >= 4) {
      final p1 = filename.substring(0, 2);
      final p2 = filename.substring(2, 4);
      return '/$p1/$p2/$filename';
    }
    return clean.startsWith('/') ? clean : '/$clean';
  }

  static String thumbnailUrl(String path) {
    if (path.isEmpty) return '';
    final normalized = normalizeThumbnailPath(path);
    return '$thumbnailHost/thumbnail/data$normalized';
  }

  static String fileDownloadUrl(
    String path,
    String fileName, [
    String server = '',
  ]) {
    if (path.isEmpty) return '';
    final trimmed = path.startsWith('/') ? path : '/$path';
    final host = server.isNotEmpty && server.startsWith('http')
        ? server.replaceAll(RegExp(r'/+$'), '')
        : fileHost;
    final base = '$host/data$trimmed';
    if (fileName.isEmpty) return base;
    return '$base?f=${Uri.encodeComponent(fileName)}';
  }
}

/// Pawchive 媒体类型识别与通用解析工具。
abstract final class PawchiveMediaClassifier {
  static const Set<String> videoExtensions = {
    '.webm',
    '.mp4',
    '.mov',
    '.mkv',
    '.avi',
    '.flv',
    '.wmv',
    '.m4v',
    '.ts',
  };

  static const Set<String> audioExtensions = {
    '.mp3',
    '.m4a',
    '.wav',
    '.ogg',
    '.flac',
    '.aac',
    '.opus',
    '.wma',
  };

  static const Set<String> archiveExtensions = {
    '.zip',
    '.rar',
    '.7z',
    '.tar',
    '.gz',
    '.pdf',
    '.txt',
  };

  static const Set<String> photoExtensions = {
    '.png',
    '.jpg',
    '.jpeg',
    '.webp',
    '.avif',
    '.bmp',
    '.heic',
    '.tiff',
  };

  static String extractExtension(String value) {
    if (value.isEmpty) return '';
    final clean = value.split('?').first.split('#').first.trim();
    final dot = clean.lastIndexOf('.');
    if (dot != -1 && dot < clean.length - 1) {
      final ext = clean.substring(dot).toLowerCase();
      if (ext.length <= 6) return ext;
    }
    return '';
  }

  static String classifyFileType(String value) {
    final ext = extractExtension(value);
    if (videoExtensions.contains(ext)) return 'video';
    if (audioExtensions.contains(ext)) return 'audio';
    if (ext == '.gif') return 'gif';
    if (ext == '.swf') return 'swf';
    if (archiveExtensions.contains(ext)) return 'archive';
    if (photoExtensions.contains(ext)) return 'photo';
    return 'unknown';
  }

  static String classifyFileTypeFor(String path, String fileName) {
    final extName = extractExtension(fileName);
    final extPath = extractExtension(path);
    final ext = extName.isNotEmpty ? extName : extPath;
    return classifyFileType(ext);
  }

  static bool isPhotoOrGif(String path, [String fileName = '']) {
    final type = classifyFileTypeFor(path, fileName);
    return type == 'photo' || type == 'gif';
  }

  static CreatorArchiveService parseService(String rawService) {
    final normalized = rawService.trim().toLowerCase();
    for (final value in CreatorArchiveService.values) {
      if (value.name.toLowerCase() == normalized) {
        return value;
      }
    }
    return CreatorArchiveService.all;
  }

  static DateTime? parseDate(dynamic value) {
    if (value == null) return null;
    if (value is num) {
      final raw = value.toInt();
      if (raw > 9999999999) {
        return DateTime.fromMillisecondsSinceEpoch(raw, isUtc: true);
      }
      return DateTime.fromMillisecondsSinceEpoch(raw * 1000, isUtc: true);
    }
    return DateTime.tryParse(value.toString());
  }
}

/// Pawchive 创作者排序策略（对齐 `ArtistSortOrder`）。
enum PawchiveCreatorSortOrder {
  popularityDesc,
  postsAsc,
  postsDesc,
  recentPosts,
  oldestPosts,
  nameAsc,
}

/// Pawchive 站点健康检查快照。
final class PawchiveHealthStatus {
  const PawchiveHealthStatus({
    required this.online,
    required this.pingMs,
    required this.apiVersion,
    this.errorMessage,
  });

  final bool online;
  final int pingMs;
  final String apiVersion;
  final String? errorMessage;
}
