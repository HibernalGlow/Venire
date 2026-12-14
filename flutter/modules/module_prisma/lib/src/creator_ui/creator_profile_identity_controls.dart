import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_source_contracts/venire_source_contracts.dart';

final RegExp _numericIdRegex = RegExp(r'^\d+$');
final RegExp _pixivUserUrlRegex = RegExp(
  r'https?://(?:www\.)?pixiv\.net/(?:[a-z]{2}/)?users/(\d+)|'
  r'https?://(?:www\.)?pixiv\.net/member(?:_illust)?\.php\?(?:[^#\s]*&)?id=(\d+)|'
  r'https?://(?:www\.)?fanbox\.cc/@?(\d+)|'
  r'https?://(?:[^/\s]+\.)?pixiv\.net/fanbox/creator/(\d+)',
  caseSensitive: false,
);
final RegExp _httpUrlRegex = RegExp(
  r'https?://[^\s<>"\)\]]+',
  caseSensitive: false,
);

String? _extractPixivUidFromText(String text) {
  final match = _pixivUserUrlRegex.firstMatch(text);
  if (match == null) return null;
  for (var i = 1; i <= match.groupCount; i++) {
    final g = match.group(i);
    if (g != null && _numericIdRegex.hasMatch(g)) return g;
  }
  return null;
}

/// 解析当前创作者在 Pixiv 上的数字 UID；未解析到时返回 null（交由宿主执行 Pixiv 画师搜索兜底）。
String? resolveCreatorPixivUserId({
  required CreatorRef creator,
  CreatorProfile? profile,
  String? explicitPixivUserId,
}) {
  final explicit = explicitPixivUserId?.trim() ?? '';
  if (_numericIdRegex.hasMatch(explicit)) return explicit;

  final service = creator.service.trim().toLowerCase();
  final creatorId = creator.creatorId.trim();
  if ((service == 'fanbox' || service == 'pixiv') &&
      _numericIdRegex.hasMatch(creatorId)) {
    return creatorId;
  }

  if (profile != null) {
    for (final link in profile.links) {
      final linkService = link.service.trim().toLowerCase();
      final linkId = link.id.trim();
      if ((linkService == 'fanbox' || linkService == 'pixiv') &&
          _numericIdRegex.hasMatch(linkId)) {
        return linkId;
      }
    }
    final fromUrl = _extractPixivUidFromText(profile.url);
    if (fromUrl != null) return fromUrl;

    for (final ann in profile.announcements) {
      final fromAnn = _extractPixivUidFromText(ann.content);
      if (fromAnn != null) return fromAnn;
    }
  }
  return null;
}

/// 从创作者资料、关联账号与公告中提取标准化的简介/URL/别名元数据，便于宿主统一入库。
({String bio, List<String> urls, List<String> aliases})
extractCreatorReportMetadata({
  required CreatorRef creator,
  required CreatorProfile profile,
}) {
  final seenUrls = <String>{};
  final urls = <String>[];
  void addUrl(String raw) {
    final clean = raw.trim().replaceAll(RegExp(r'[.,;!?)\]]+$'), '');
    if (clean.isNotEmpty && seenUrls.add(clean)) {
      urls.add(clean);
    }
  }

  if (profile.url.trim().isNotEmpty) {
    addUrl(profile.url);
  }
  final resolvedPid = resolveCreatorPixivUserId(
    creator: creator,
    profile: profile,
  );
  if (resolvedPid != null) {
    addUrl('https://www.pixiv.net/users/$resolvedPid');
  }
  for (final link in profile.links) {
    final svc = link.service.trim().toLowerCase();
    final lid = link.id.trim();
    if (svc == 'fanbox' && _numericIdRegex.hasMatch(lid)) {
      addUrl('https://www.pixiv.net/users/$lid');
      if (link.publicId.trim().isNotEmpty) {
        addUrl('https://${link.publicId.trim()}.fanbox.cc');
      }
    } else if (svc == 'patreon' && lid.isNotEmpty) {
      addUrl('https://www.patreon.com/user?u=$lid');
    } else if (svc == 'fantia' && lid.isNotEmpty) {
      addUrl('https://fantia.jp/fanclubs/$lid');
    } else if (svc == 'boosty' && lid.isNotEmpty) {
      addUrl('https://boosty.to/$lid');
    } else if (svc == 'gumroad' && lid.isNotEmpty) {
      addUrl('https://$lid.gumroad.com');
    } else if (svc == 'subscribestar' && lid.isNotEmpty) {
      addUrl('https://www.subscribestar.com/$lid');
    } else if (svc == 'dlsite' && lid.isNotEmpty) {
      addUrl(
        'https://www.dlsite.com/home/circle/profile/=/maker_id/$lid.html',
      );
    }
    final target = creatorLinkTargetUrl(
      link: link,
      profileUrl: profile.url,
    );
    if (target != null) addUrl(target);
  }

  final bioParts = <String>[];
  for (final ann in profile.announcements) {
    final text = ann.content.trim();
    if (text.isEmpty) continue;
    if (bioParts.length < 3) bioParts.add(text);
    for (final m in _httpUrlRegex.allMatches(text)) {
      final candidate = m.group(0);
      if (candidate != null) addUrl(candidate);
    }
  }

  final seenAliases = <String>{};
  final aliases = <String>[];
  void addAlias(String raw) {
    final clean = raw.trim();
    if (clean.isNotEmpty && seenAliases.add(clean)) {
      aliases.add(clean);
    }
  }

  addAlias(profile.name);
  addAlias(profile.displayName);
  for (final link in profile.links) {
    addAlias(link.name);
  }

  return (bio: bioParts.join('\n\n'), urls: urls, aliases: aliases);
}

String? creatorLinkTargetUrl({
  required SourceCreatorLink link,
  String? profileUrl,
}) {
  final svc = link.service.trim().toLowerCase();
  final lid = link.id.trim();
  if (svc.isEmpty || lid.isEmpty) return null;
  if (svc == 'fanbox' && _numericIdRegex.hasMatch(lid)) {
    return 'https://www.pixiv.net/users/$lid';
  }
  final parsed = Uri.tryParse(profileUrl?.trim() ?? '');
  if (parsed != null && parsed.hasScheme && parsed.host.isNotEmpty) {
    return '${parsed.scheme}://${parsed.host}/$svc/user/$lid';
  }
  return null;
}

Widget buildCreatorPixivActionButton(
  BuildContext context, {
  required String? pixivUserId,
  required VoidCallback onPressed,
}) {
  final scheme = Theme.of(context).colorScheme;
  final hasUid = pixivUserId != null && _numericIdRegex.hasMatch(pixivUserId);
  final fg = hasUid
      ? scheme.onPrimaryContainer
      : scheme.onSurfaceVariant.withValues(alpha: 0.58);
  return IconButton.filledTonal(
    key: const ValueKey('creator_profile_header_pixiv_btn'),
    tooltip: hasUid ? '跳转 Pixiv (UID: $pixivUserId)' : '在 Pixiv 搜索该画师',
    style: IconButton.styleFrom(
      backgroundColor: hasUid
          ? scheme.primaryContainer
          : scheme.surfaceContainerHighest.withValues(alpha: 0.55),
      foregroundColor: fg,
    ),
    onPressed: onPressed,
    icon: GlyphIcon(
      hasUid ? AppGlyphs.pixiv : AppGlyphs.pixivSearch,
      size: 18,
      color: fg,
    ),
  );
}

Widget? buildCreatorLinksFooter(
  BuildContext context, {
  required CreatorRef creator,
  required CreatorProfile? profile,
  required String Function(String service) serviceLabel,
  void Function(String url)? onTapUrl,
  void Function(String? pixivUserId)? onOpenPixiv,
}) {
  final links = profile?.links ?? const <SourceCreatorLink>[];
  if (links.isEmpty) return null;
  return Wrap(
    spacing: 6,
    runSpacing: 6,
    children: [
      for (final link in links)
        _buildSingleCreatorLinkChip(
          context,
          profile: profile!,
          link: link,
          serviceLabel: serviceLabel,
          onTapUrl: onTapUrl,
          onOpenPixiv: onOpenPixiv,
        ),
    ],
  );
}

Widget _buildSingleCreatorLinkChip(
  BuildContext context, {
  required CreatorProfile profile,
  required SourceCreatorLink link,
  required String Function(String service) serviceLabel,
  void Function(String url)? onTapUrl,
  void Function(String? pixivUserId)? onOpenPixiv,
}) {
  final svc = link.service.trim().toLowerCase();
  final lid = link.id.trim();
  VoidCallback? onTap;
  if ((svc == 'fanbox' || svc == 'pixiv') &&
      _numericIdRegex.hasMatch(lid) &&
      onOpenPixiv != null) {
    onTap = () => onOpenPixiv(lid);
  } else {
    final target = creatorLinkTargetUrl(link: link, profileUrl: profile.url);
    if (target != null && onTapUrl != null) {
      onTap = () => onTapUrl(target);
    }
  }
  final badge = VenireBadge(
    label: '${serviceLabel(link.service)} · ${link.name} (${link.id})',
    icon: svc == 'fanbox' || svc == 'pixiv'
        ? Icons.palette_rounded
        : Icons.link_rounded,
    tone: VenireTone.secondary,
  );
  if (onTap == null) return badge;
  return InkWell(
    key: ValueKey('creator_profile_link_${svc}_$lid'),
    borderRadius: BorderRadius.circular(999),
    onTap: onTap,
    child: badge,
  );
}
