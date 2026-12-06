/// 云盘与直链视频服务类型（对齐 `vendor/Prisma/lib/core/models/cloud_media_link.dart`）。
enum PrismaCloudServiceType {
  googleDrive,
  mega,
  dropbox,
  pixeldrain,
  catbox,
  mediafire,
  bunkr,
  gofile,
  terabox,
  genericVideo,
  other,
}

/// 从创作者帖子正文/Embed 中提取的外部云盘或直链视频条目。
final class PrismaCloudMediaLink {
  const PrismaCloudMediaLink({
    required this.url,
    required this.service,
    required this.title,
    this.directStreamUrl,
    this.isFolder = false,
    this.isStreamable = false,
    this.detectedPassword,
  });

  final String url;
  final PrismaCloudServiceType service;
  final String title;
  final String? directStreamUrl;
  final bool isFolder;
  final bool isStreamable;
  final String? detectedPassword;
}

/// 创作者归档文本清洗与云盘/直链视频提取器。
/// 完整复刻 `vendor/Prisma/lib/core/utils/cloud_link_extractor.dart`。
abstract final class PrismaCloudLinkExtractor {
  static final _urlRegex = RegExp(
    r'''https?://[^\s<>"{}|\\^`\[\]]+''',
    caseSensitive: false,
  );

  static final _htmlLinkRegex = RegExp(
    r"""<a\s+[^>]*href=["']([^"']+)["'][^>]*>(.*?)</a>""",
    caseSensitive: false,
    dotAll: true,
  );

  static final _passwordRegex = RegExp(
    r'(?:pass(?:word)?|pw|пароль|пас)(?:[\s:=_-]+)([^\s,;<>"\n\r]{2,50})',
    caseSensitive: false,
  );

  static String? extractPassword(String? text) {
    if (text == null || text.trim().isEmpty) return null;
    final match = _passwordRegex.firstMatch(text);
    if (match != null && match.groupCount >= 1) {
      final pass = match.group(1)?.trim();
      if (pass != null &&
          pass.isNotEmpty &&
          !pass.startsWith('http') &&
          pass.toLowerCase() != 'none') {
        return pass;
      }
    }
    return null;
  }

  static List<PrismaCloudMediaLink> extractLinks({
    String? content,
    String? source,
    Map<String, dynamic>? embed,
  }) {
    final results = <PrismaCloudMediaLink>[];
    final seenUrls = <String>{};
    final detectedPass = extractPassword(content);

    void addLink(String rawUrl, {String? customTitle}) {
      final cleanUrl = _cleanUrl(rawUrl);
      if (cleanUrl == null || !seenUrls.add(cleanUrl)) return;
      final link = _classifyLink(
        cleanUrl,
        customTitle: customTitle,
        password: detectedPass,
      );
      if (link != null) {
        results.add(link);
      }
    }

    if (content != null && content.contains('<a ')) {
      for (final match in _htmlLinkRegex.allMatches(content)) {
        final href = match.group(1);
        final rawTitle = match.group(2);
        final cleanTitle = _stripHtml(rawTitle);
        if (href != null && href.isNotEmpty) {
          addLink(href, customTitle: cleanTitle.isNotEmpty ? cleanTitle : null);
        }
      }
    }

    if (content != null) {
      for (final match in _urlRegex.allMatches(content)) {
        final url = match.group(0);
        if (url != null) addLink(url);
      }
    }

    if (source != null && source.trim().isNotEmpty) {
      for (final match in _urlRegex.allMatches(source)) {
        final url = match.group(0);
        if (url != null) addLink(url);
      }
    }

    if (embed != null) {
      final embedUrl = embed['url']?.toString();
      if (embedUrl != null && embedUrl.isNotEmpty) {
        final title = embed['title']?.toString();
        addLink(embedUrl, customTitle: title);
      }
    }

    return results;
  }

  static String? _cleanUrl(String raw) {
    var url = raw.trim();
    while (url.isNotEmpty &&
        (url.endsWith(')') ||
            url.endsWith('.') ||
            url.endsWith(',') ||
            url.endsWith(';') ||
            url.endsWith('>'))) {
      url = url.substring(0, url.length - 1);
    }
    final parsed = Uri.tryParse(url);
    if (parsed == null ||
        !parsed.hasScheme ||
        !parsed.scheme.startsWith('http')) {
      return null;
    }
    return url;
  }

  static String _stripHtml(String? html) {
    if (html == null) return '';
    return html.replaceAll(RegExp(r'<[^>]*>'), '').trim();
  }

  static PrismaCloudMediaLink? _classifyLink(
    String url, {
    String? customTitle,
    String? password,
  }) {
    final uri = Uri.tryParse(url);
    if (uri == null) return null;
    final host = uri.host.toLowerCase();
    final path = uri.path.toLowerCase();

    if (host.contains('drive.google.com')) {
      final isFolder =
          path.contains('/folders/') || uri.queryParameters.containsKey('folder');
      String? directStreamUrl;
      final fileIdMatch = RegExp(
        r'/file/d/([a-zA-Z0-9_-]+)',
      ).firstMatch(uri.path);
      final idParam = fileIdMatch?.group(1) ?? uri.queryParameters['id'];
      if (idParam != null && !isFolder) {
        directStreamUrl =
            'https://drive.google.com/uc?export=download&id=$idParam';
      }
      return PrismaCloudMediaLink(
        url: url,
        service: PrismaCloudServiceType.googleDrive,
        title: customTitle ??
            (isFolder ? 'Google Drive Folder' : 'Google Drive File'),
        directStreamUrl: directStreamUrl,
        isFolder: isFolder,
        isStreamable: directStreamUrl != null,
        detectedPassword: password,
      );
    }

    if (host.contains('mega.nz') || host.contains('mega.co.nz')) {
      final isFolder =
          url.contains('/folder/') || url.contains('/#F!') || url.contains('#F!');
      return PrismaCloudMediaLink(
        url: url,
        service: PrismaCloudServiceType.mega,
        title: customTitle ??
            (isFolder ? 'MEGA Cloud Folder' : 'MEGA Video / Archive'),
        isFolder: isFolder,
        detectedPassword: password,
      );
    }

    if (host.contains('dropbox.com')) {
      final isFolder = path.contains('/sh/') || path.contains('/folder');
      var direct = url;
      if (direct.contains('?dl=0')) {
        direct = direct.replaceAll('?dl=0', '?raw=1');
      } else if (!direct.contains('?raw=1') && !isFolder) {
        direct = direct.contains('?') ? '$direct&raw=1' : '$direct?raw=1';
      }
      return PrismaCloudMediaLink(
        url: url,
        service: PrismaCloudServiceType.dropbox,
        title: customTitle ?? (isFolder ? 'Dropbox Folder' : 'Dropbox Media'),
        directStreamUrl: isFolder ? null : direct,
        isFolder: isFolder,
        isStreamable: !isFolder,
        detectedPassword: password,
      );
    }

    if (host.contains('pixeldrain.com')) {
      final fileMatch = RegExp(r'/u/([a-zA-Z0-9_-]+)').firstMatch(uri.path);
      final isList = path.contains('/l/');
      final fileId = fileMatch?.group(1);
      final direct =
          fileId != null ? 'https://pixeldrain.com/api/file/$fileId' : null;
      return PrismaCloudMediaLink(
        url: url,
        service: PrismaCloudServiceType.pixeldrain,
        title: customTitle ??
            (isList ? 'Pixeldrain Gallery/List' : 'Pixeldrain Video'),
        directStreamUrl: direct,
        isFolder: isList,
        isStreamable: direct != null,
        detectedPassword: password,
      );
    }

    if (host.contains('catbox.moe')) {
      final isVideo =
          path.endsWith('.mp4') ||
          path.endsWith('.webm') ||
          path.endsWith('.mov') ||
          path.endsWith('.m4v');
      return PrismaCloudMediaLink(
        url: url,
        service: PrismaCloudServiceType.catbox,
        title: customTitle ?? 'Catbox Upload',
        directStreamUrl: url,
        isStreamable: isVideo,
        detectedPassword: password,
      );
    }

    if (host.contains('mediafire.com')) {
      final isFolder = path.contains('/folder/') || path.contains('/?');
      return PrismaCloudMediaLink(
        url: url,
        service: PrismaCloudServiceType.mediafire,
        title: customTitle ??
            (isFolder ? 'MediaFire Folder' : 'MediaFire Download'),
        isFolder: isFolder,
        detectedPassword: password,
      );
    }

    if (host.contains('bunkr.')) {
      final isAlbum = path.contains('/a/') || path.contains('/v/');
      return PrismaCloudMediaLink(
        url: url,
        service: PrismaCloudServiceType.bunkr,
        title: customTitle ?? (isAlbum ? 'Bunkr Album' : 'Bunkr Media'),
        isFolder: isAlbum,
        detectedPassword: password,
      );
    }

    if (host.contains('gofile.io')) {
      return PrismaCloudMediaLink(
        url: url,
        service: PrismaCloudServiceType.gofile,
        title: customTitle ?? 'GoFile Folder / Archive',
        isFolder: true,
        detectedPassword: password,
      );
    }

    if (host.contains('terabox') ||
        host.contains('1024tera') ||
        host.contains('dubox')) {
      return PrismaCloudMediaLink(
        url: url,
        service: PrismaCloudServiceType.terabox,
        title: customTitle ?? 'TeraBox Cloud Share',
        isFolder: true,
        detectedPassword: password,
      );
    }

    if (path.endsWith('.mp4') ||
        path.endsWith('.webm') ||
        path.endsWith('.mov') ||
        path.endsWith('.m4v') ||
        path.endsWith('.mkv')) {
      final filename = uri.pathSegments.isNotEmpty
          ? uri.pathSegments.last
          : 'Video Stream';
      return PrismaCloudMediaLink(
        url: url,
        service: PrismaCloudServiceType.genericVideo,
        title: customTitle ?? filename,
        directStreamUrl: url,
        isStreamable: true,
        detectedPassword: password,
      );
    }

    return null;
  }

  static String cleanCommentary(String? rawHtml) {
    if (rawHtml == null || rawHtml.trim().isEmpty) return '';
    var text = rawHtml;

    text = text.replaceAllMapped(
      RegExp(
        r"""<a\s+[^>]*href=["']([^"']+)["'][^>]*>(.*?)</a>""",
        caseSensitive: false,
        dotAll: true,
      ),
      (match) {
        final href = match.group(1)?.trim() ?? '';
        final label =
            match.group(2)?.replaceAll(RegExp(r'<[^>]*>'), '').trim() ?? '';
        if (label.isEmpty || label == href || href.contains(label)) {
          return href;
        }
        return '$label ($href)';
      },
    );

    text = text
        .replaceAll(RegExp(r'<br\s*\/?>', caseSensitive: false), '\n')
        .replaceAll(RegExp(r'<\/p\s*>', caseSensitive: false), '\n\n')
        .replaceAll(RegExp(r'<\/div\s*>', caseSensitive: false), '\n')
        .replaceAll(RegExp(r'<li\s*>', caseSensitive: false), '• ')
        .replaceAll(RegExp(r'<\/li\s*>', caseSensitive: false), '\n');

    text = text.replaceAll(RegExp(r'<[^>]*>'), '');

    text = text
        .replaceAll('&nbsp;', ' ')
        .replaceAll('&amp;', '&')
        .replaceAll('&lt;', '<')
        .replaceAll('&gt;', '>')
        .replaceAll('&quot;', '"')
        .replaceAll('&#39;', "'")
        .replaceAll('&apos;', "'");

    text = text.replaceAll(RegExp(r'\n{3,}'), '\n\n');
    return text.trim();
  }
}
