/// 1:1 对齐原版 `PtiloSearchSmartRouter.kt`（提交 `3580f1310`）：
/// 智能识别 Pixiv 作品 URL / 纯数字 ID、画师主页 URL / `uid:xxx`、小说 URL / `novel:xxx`。
enum PtiloSearchSmartRouteKind { artwork, artist, novel }

final class PtiloSearchSmartRoute {
  const PtiloSearchSmartRoute({required this.kind, required this.id});

  final PtiloSearchSmartRouteKind kind;
  final String id;

  static final _artworkUrlRe = RegExp(
    r'pixiv\.net/(?:[a-z]{2}/)?artworks/(\d+)',
    caseSensitive: false,
  );
  static final _legacyIllustUrlRe = RegExp(
    r'illust_id=(\d+)',
    caseSensitive: false,
  );
  static final _artistUrlRe = RegExp(
    r'pixiv\.net/(?:[a-z]{2}/)?users/(\d+)',
    caseSensitive: false,
  );
  static final _novelUrlRe = RegExp(
    r'pixiv\.net/novel/show\.php\?[^#]*id=(\d+)',
    caseSensitive: false,
  );
  static final _prefixedArtworkRe = RegExp(
    r'^(?:illust|artwork|id)[:：\s#]+(\d+)$',
    caseSensitive: false,
  );
  static final _prefixedArtistRe = RegExp(
    r'^(?:uid|user|artist)[:：\s#]+(\d+)$',
    caseSensitive: false,
  );
  static final _prefixedNovelRe = RegExp(
    r'^(?:novel|n)[:：\s#]+(\d+)$',
    caseSensitive: false,
  );
  static final _pureDigitsRe = RegExp(r'^(\d{5,12})$');

  static PtiloSearchSmartRoute? parse(String rawInput) {
    final q = rawInput.trim();
    if (q.isEmpty) return null;

    final novelUrl = _novelUrlRe.firstMatch(q);
    if (novelUrl != null) {
      return PtiloSearchSmartRoute(
        kind: PtiloSearchSmartRouteKind.novel,
        id: novelUrl.group(1)!,
      );
    }
    final artUrl = _artworkUrlRe.firstMatch(q) ?? _legacyIllustUrlRe.firstMatch(q);
    if (artUrl != null) {
      return PtiloSearchSmartRoute(
        kind: PtiloSearchSmartRouteKind.artwork,
        id: artUrl.group(1)!,
      );
    }
    final userUrl = _artistUrlRe.firstMatch(q);
    if (userUrl != null) {
      return PtiloSearchSmartRoute(
        kind: PtiloSearchSmartRouteKind.artist,
        id: userUrl.group(1)!,
      );
    }
    final preNovel = _prefixedNovelRe.firstMatch(q);
    if (preNovel != null) {
      return PtiloSearchSmartRoute(
        kind: PtiloSearchSmartRouteKind.novel,
        id: preNovel.group(1)!,
      );
    }
    final preArtist = _prefixedArtistRe.firstMatch(q);
    if (preArtist != null) {
      return PtiloSearchSmartRoute(
        kind: PtiloSearchSmartRouteKind.artist,
        id: preArtist.group(1)!,
      );
    }
    final preArt = _prefixedArtworkRe.firstMatch(q) ?? _pureDigitsRe.firstMatch(q);
    if (preArt != null) {
      return PtiloSearchSmartRoute(
        kind: PtiloSearchSmartRouteKind.artwork,
        id: preArt.group(1)!,
      );
    }
    return null;
  }
}
