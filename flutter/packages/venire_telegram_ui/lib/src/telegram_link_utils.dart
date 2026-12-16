/// Parsed target for a link or `@mention` tapped inside Telegram messages.
class TelegramLinkTarget {
  const TelegramLinkTarget({
    required this.raw,
    this.externalUrl,
    this.telegramUsername,
    this.telegramChatId,
    this.telegramMessageId,
  });

  final String raw;

  /// Normalized `http` or `https` URL suitable for opening in a browser.
  final String? externalUrl;

  /// Username extracted from Telegram web links, `tg` resolve URIs, or
  /// `@username` mentions (without leading `@`).
  final String? telegramUsername;

  /// Supergroup/channel ID (`-100<id>`) extracted from private `c/<id>/<msg>` links.
  final int? telegramChatId;

  /// Optional message ID extracted from Telegram message deep links.
  final int? telegramMessageId;

  bool get isTelegramInternal =>
      (telegramUsername != null && telegramUsername!.isNotEmpty) ||
      telegramChatId != null;
}

/// Utilities for normalizing URLs and resolving Telegram internal deep links.
abstract final class TelegramLinkParser {
  static const _tmeHost = 't.me';
  static const _telegramMeHost = 'telegram.me';
  static const _telegramDogHost = 'telegram.dog';

  static const _reservedTmePaths = <String>{
    'c',
    'joinchat',
    'addstickers',
    'addemoji',
    'addtheme',
    'addlist',
    'share',
    'proxy',
    'socks',
    'bg',
    'setlanguage',
    'iv',
    'login',
    'boost',
    'invoice',
    'nft',
    'giftcode',
  };

  static const _trailingChars = <String>{
    '.',
    ',',
    ';',
    ':',
    '!',
    '?',
    ']',
    '}',
    '>',
    '，',
    '。',
    '；',
    '！',
    '？',
    '）',
    '】',
    '》',
    '」',
    '’',
    '”',
    '\'',
    '"',
  };

  /// Trims trailing sentence punctuation from a matched URL token while
  /// keeping balanced parentheses (e.g. wiki links) intact.
  static String stripTrailingPunctuation(String token) {
    var result = token.trim();
    while (result.isNotEmpty) {
      final last = result[result.length - 1];
      if (_trailingChars.contains(last)) {
        result = result.substring(0, result.length - 1);
        continue;
      }
      if (last == ')') {
        final opens = '('.allMatches(result).length;
        final closes = ')'.allMatches(result).length;
        if (closes > opens) {
          result = result.substring(0, result.length - 1);
          continue;
        }
      }
      break;
    }
    return result;
  }

  /// Normalizes bare `www.` / `t.me/` / `telegram.me/` links to HTTPS.
  static String normalizeUrl(String raw) {
    final clean = stripTrailingPunctuation(raw);
    if (clean.isEmpty) return clean;
    final lower = clean.toLowerCase();
    if (lower.startsWith('http://') ||
        lower.startsWith('https://') ||
        lower.startsWith('tg://')) {
      return clean;
    }
    if (lower.startsWith('www.') ||
        lower.startsWith('$_tmeHost/') ||
        lower.startsWith('$_telegramMeHost/')) {
      return 'https://$clean';
    }
    return clean;
  }

  /// Builds a canonical `t.me` URI for a username and optional message ID.
  static String buildUsernameUrl(String username, {int? messageId}) {
    final segs = <String>[
      username,
      if (messageId != null) '$messageId',
    ];
    return Uri(scheme: 'https', host: _tmeHost, pathSegments: segs).toString();
  }

  /// Parses an inline link or `@username` mention into a [TelegramLinkTarget].
  static TelegramLinkTarget parse(String raw) {
    final trimmed = raw.trim();
    if (trimmed.isEmpty) return TelegramLinkTarget(raw: raw);

    // Direct @username mention.
    if (trimmed.startsWith('@') && trimmed.length > 2) {
      final user = stripTrailingPunctuation(trimmed.substring(1));
      if (RegExp(r'^[A-Za-z0-9_]{2,}$').hasMatch(user)) {
        return TelegramLinkTarget(
          raw: raw,
          externalUrl: buildUsernameUrl(user),
          telegramUsername: user,
        );
      }
    }

    final normalized = normalizeUrl(trimmed);
    final uri = Uri.tryParse(normalized);
    if (uri == null) return TelegramLinkTarget(raw: raw);

    final scheme = uri.scheme.toLowerCase();
    final host = uri.host.toLowerCase();

    // tg://resolve?domain=<user>&post=<msgId>
    if (scheme == 'tg' && host == 'resolve') {
      final domain = uri.queryParameters['domain']?.trim();
      final postId = int.tryParse(uri.queryParameters['post'] ?? '');
      if (domain != null && domain.isNotEmpty) {
        return TelegramLinkTarget(
          raw: raw,
          externalUrl: buildUsernameUrl(domain, messageId: postId),
          telegramUsername: domain,
          telegramMessageId: postId,
        );
      }
      return TelegramLinkTarget(raw: raw);
    }

    if (scheme != 'http' && scheme != 'https') {
      return TelegramLinkTarget(raw: raw);
    }

    // t.me / telegram.me / telegram.dog links
    if (host == _tmeHost ||
        host == 'www.$_tmeHost' ||
        host == _telegramMeHost ||
        host == 'www.$_telegramMeHost' ||
        host == _telegramDogHost) {
      final segs = uri.pathSegments.where((s) => s.isNotEmpty).toList();
      if (segs.isNotEmpty) {
        final first = segs.first;
        // Private supergroup/channel: c/<internalId>/<msgId>
        if (first.toLowerCase() == 'c' && segs.length >= 2) {
          final internalId = int.tryParse(segs[1]);
          final msgId = segs.length >= 3 ? int.tryParse(segs[2]) : null;
          if (internalId != null) {
            return TelegramLinkTarget(
              raw: raw,
              externalUrl: normalized,
              telegramChatId: int.tryParse('-100$internalId'),
              telegramMessageId: msgId,
            );
          }
        }
        // Public username/channel: <username>[/<msgId>]
        if (!first.startsWith('+') &&
            !_reservedTmePaths.contains(first.toLowerCase()) &&
            RegExp(r'^[A-Za-z0-9_]{2,}$').hasMatch(first)) {
          final msgId = segs.length >= 2 ? int.tryParse(segs[1]) : null;
          return TelegramLinkTarget(
            raw: raw,
            externalUrl: normalized,
            telegramUsername: first,
            telegramMessageId: msgId,
          );
        }
      }
    }

    return TelegramLinkTarget(raw: raw, externalUrl: normalized);
  }
}
