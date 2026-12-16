part of 'telegram_conversation_pane.dart';

/// Callback for tapping a link, including whether it came from a disguised
/// `text_url` entity whose visible label may differ from [url].
typedef TelegramLinkTapCallback = void Function(
  String url, {
  bool isTextUrl,
  String? label,
});

/// Renders Pingogram-grade inline rich text with full entity support (`text_url`,
/// `url`, `mention`, `hashtag`, `bold`, `italic`, `underline`, `strike`, `code`,
/// `pre`, `spoiler`, `blockquote`) plus regex fallback when [entities] is empty,
/// and customizable link appearance via [linkAppearance].
class TelegramRichText extends StatefulWidget {
  const TelegramRichText({
    super.key,
    required this.text,
    required this.style,
    required this.accentColor,
    required this.mentionBackground,
    this.entities = const <TelegramTextEntity>[],
    this.linkAppearance = const TelegramLinkAppearance(),
    this.onTapTag,
    this.onTapLink,
    this.onTapLinkDetailed,
    this.onSecondaryTapLink,
    this.onTapMention,
  });

  final String text;
  final TextStyle style;
  final Color accentColor;
  final Color mentionBackground;
  final List<TelegramTextEntity> entities;
  final TelegramLinkAppearance linkAppearance;
  final ValueChanged<String>? onTapTag;
  final ValueChanged<String>? onTapLink;
  final TelegramLinkTapCallback? onTapLinkDetailed;
  final ValueChanged<String>? onSecondaryTapLink;
  final ValueChanged<String>? onTapMention;

  static final _tokenPattern = RegExp(
    r'(https?:\/\/[^\s]+|tg:\/\/[^\s]+|(?<![A-Za-z0-9_@.\/-])(?:www\.|t\.me\/|telegram\.me\/)[^\s]+|(?<![A-Za-z0-9_])@[A-Za-z0-9_]{2,}|(?<![A-Za-z0-9_])#[A-Za-z0-9_\u4e00-\u9fff]+)',
    caseSensitive: false,
  );

  @override
  State<TelegramRichText> createState() => _TelegramRichTextState();
}

class _TelegramRichTextState extends State<TelegramRichText> {
  bool _spoilersRevealed = false;

  void _triggerLink(String url, {bool isTextUrl = false, String? label}) {
    if (widget.onTapLinkDetailed != null) {
      widget.onTapLinkDetailed!(url, isTextUrl: isTextUrl, label: label);
    } else {
      widget.onTapLink?.call(url);
    }
  }

  Widget _buildStyledLinkWidget(
    BuildContext context, {
    required String label,
    required String url,
    required TextStyle baseStyle,
    required bool isTextUrl,
  }) {
    final linkColor = widget.linkAppearance.linkColor ?? widget.accentColor;
    final hasTap =
        widget.onTapLinkDetailed != null || widget.onTapLink != null;
    final hasSecondary = widget.onSecondaryTapLink != null;

    final Widget visual = switch (widget.linkAppearance.linkStyle) {
      TelegramLinkDisplayStyle.underline => Text(
        label,
        style: baseStyle.copyWith(
          color: linkColor,
          decoration: TextDecoration.underline,
          decorationColor: linkColor.withValues(alpha: 0.72),
        ),
      ),
      TelegramLinkDisplayStyle.bold => Text(
        label,
        style: baseStyle.copyWith(
          color: linkColor,
          fontWeight: FontWeight.w600,
        ),
      ),
      TelegramLinkDisplayStyle.subtle => Text(
        label,
        style: baseStyle.copyWith(
          color: linkColor,
          decoration: TextDecoration.underline,
          decorationStyle: TextDecorationStyle.dotted,
          decorationColor: linkColor.withValues(alpha: 0.65),
        ),
      ),
      TelegramLinkDisplayStyle.pill => Container(
        margin: const EdgeInsets.symmetric(horizontal: 1),
        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 1),
        decoration: BoxDecoration(
          color: linkColor.withValues(alpha: 0.14),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.link_rounded, size: 13, color: linkColor),
            const SizedBox(width: 3),
            Flexible(
              child: Text(
                label,
                style: baseStyle.copyWith(
                  color: linkColor,
                  fontWeight: FontWeight.w600,
                  height: 1.25,
                ),
              ),
            ),
          ],
        ),
      ),
    };

    if (!hasTap && !hasSecondary) return visual;
    return MouseRegion(
      cursor: SystemMouseCursors.click,
      child: GestureDetector(
        onTap: hasTap
            ? () => _triggerLink(url, isTextUrl: isTextUrl, label: label)
            : null,
        onLongPress: hasSecondary ? () => widget.onSecondaryTapLink!(url) : null,
        onSecondaryTapUp:
            hasSecondary ? (_) => widget.onSecondaryTapLink!(url) : null,
        child: visual,
      ),
    );
  }

  Widget _buildMentionWidget(String token, TextStyle baseStyle) {
    final username = token.startsWith('@') ? token.substring(1) : token;
    final VoidCallback? mentionTap = widget.onTapMention != null
        ? () => widget.onTapMention!(username)
        : ((widget.onTapLinkDetailed != null || widget.onTapLink != null)
              ? () => _triggerLink(TelegramLinkParser.buildUsernameUrl(username))
              : null);
    final pill = Container(
      margin: const EdgeInsets.symmetric(horizontal: 1),
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
      decoration: BoxDecoration(
        color: widget.mentionBackground,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Text(
        token,
        style: baseStyle.copyWith(
          color: widget.accentColor,
          fontWeight: FontWeight.w600,
          height: 1.25,
        ),
      ),
    );
    if (mentionTap == null) return pill;
    return MouseRegion(
      cursor: SystemMouseCursors.click,
      child: GestureDetector(onTap: mentionTap, child: pill),
    );
  }

  Widget _buildHashtagWidget(String token, TextStyle baseStyle) {
    final tag = token.startsWith('#') ? token.substring(1) : token;
    final tagText = Text(
      token,
      style: baseStyle.copyWith(
        color: widget.accentColor,
        fontWeight: FontWeight.w600,
      ),
    );
    if (widget.onTapTag == null) return tagText;
    return MouseRegion(
      cursor: SystemMouseCursors.click,
      child: GestureDetector(
        onTap: () => widget.onTapTag!(tag),
        child: tagText,
      ),
    );
  }

  List<InlineSpan> _buildRegexSpans(BuildContext context, String text) {
    final matches = TelegramRichText._tokenPattern.allMatches(text);
    if (matches.isEmpty) return <InlineSpan>[TextSpan(text: text)];

    final spans = <InlineSpan>[];
    var cursor = 0;
    for (final m in matches) {
      if (m.start > cursor) {
        spans.add(TextSpan(text: text.substring(cursor, m.start)));
      }
      final token = m.group(0)!;
      if (token.startsWith('@')) {
        spans.add(
          WidgetSpan(
            alignment: PlaceholderAlignment.middle,
            child: _buildMentionWidget(token, widget.style),
          ),
        );
      } else if (token.startsWith('#')) {
        spans.add(
          WidgetSpan(
            alignment: PlaceholderAlignment.baseline,
            baseline: TextBaseline.alphabetic,
            child: _buildHashtagWidget(token, widget.style),
          ),
        );
      } else {
        final cleanUrl = TelegramLinkParser.stripTrailingPunctuation(token);
        final trailing = token.substring(cleanUrl.length);
        final normalized = TelegramLinkParser.normalizeUrl(cleanUrl);
        final align =
            widget.linkAppearance.linkStyle == TelegramLinkDisplayStyle.pill
                ? PlaceholderAlignment.middle
                : PlaceholderAlignment.baseline;
        spans.add(
          WidgetSpan(
            alignment: align,
            baseline: align == PlaceholderAlignment.baseline
                ? TextBaseline.alphabetic
                : null,
            child: _buildStyledLinkWidget(
              context,
              label: cleanUrl,
              url: normalized,
              baseStyle: widget.style,
              isTextUrl: false,
            ),
          ),
        );
        if (trailing.isNotEmpty) {
          spans.add(TextSpan(text: trailing));
        }
      }
      cursor = m.end;
    }
    if (cursor < text.length) {
      spans.add(TextSpan(text: text.substring(cursor)));
    }
    return spans;
  }

  List<InlineSpan> _buildEntitySpans(BuildContext context) {
    final text = widget.text;
    final len = text.length;
    final valid = <({int start, int end, TelegramTextEntity entity})>[];
    final points = <int>{0, len};
    for (final e in widget.entities) {
      final start = e.offset.clamp(0, len);
      final end = (e.offset + e.length).clamp(start, len);
      if (end > start) {
        valid.add((start: start, end: end, entity: e));
        points.add(start);
        points.add(end);
      }
    }
    if (valid.isEmpty) return _buildRegexSpans(context, text);

    final sorted = points.toList()..sort();
    final scheme = Theme.of(context).colorScheme;
    final spans = <InlineSpan>[];

    for (var i = 0; i + 1 < sorted.length; i++) {
      final start = sorted[i];
      final end = sorted[i + 1];
      if (end <= start) continue;
      final segment = text.substring(start, end);
      final active = [
        for (final r in valid)
          if (r.start <= start && end <= r.end) r.entity,
      ];
      if (active.isEmpty) {
        spans.addAll(_buildRegexSpans(context, segment));
        continue;
      }

      final isHiddenSpoiler =
          !_spoilersRevealed &&
          active.any((e) => e.kind == TelegramTextEntityKind.spoiler);
      if (isHiddenSpoiler) {
        spans.add(
          WidgetSpan(
            alignment: PlaceholderAlignment.middle,
            child: MouseRegion(
              cursor: SystemMouseCursors.click,
              child: GestureDetector(
                onTap: () => setState(() => _spoilersRevealed = true),
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 4,
                    vertical: 1,
                  ),
                  decoration: BoxDecoration(
                    color: scheme.onSurfaceVariant.withValues(alpha: 0.35),
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: Text(
                    segment,
                    style: widget.style.copyWith(color: Colors.transparent),
                  ),
                ),
              ),
            ),
          ),
        );
        continue;
      }

      var segStyle = widget.style;
      final decorations = <TextDecoration>[];
      TelegramTextEntity? linkEntity;
      TelegramTextEntity? mentionEntity;
      TelegramTextEntity? hashtagEntity;

      for (final e in active) {
        switch (e.kind) {
          case TelegramTextEntityKind.bold:
            segStyle = segStyle.copyWith(fontWeight: FontWeight.w700);
          case TelegramTextEntityKind.italic:
            segStyle = segStyle.copyWith(fontStyle: FontStyle.italic);
          case TelegramTextEntityKind.underline:
            decorations.add(TextDecoration.underline);
          case TelegramTextEntityKind.strike:
            decorations.add(TextDecoration.lineThrough);
          case TelegramTextEntityKind.code || TelegramTextEntityKind.pre:
            segStyle = segStyle.copyWith(
              fontFamily: 'monospace',
              backgroundColor: widget.mentionBackground,
            );
          case TelegramTextEntityKind.blockquote:
            segStyle = segStyle.copyWith(
              fontStyle: FontStyle.italic,
              color: scheme.onSurfaceVariant,
            );
          case TelegramTextEntityKind.url ||
              TelegramTextEntityKind.textUrl ||
              TelegramTextEntityKind.email ||
              TelegramTextEntityKind.phone:
            linkEntity = e;
          case TelegramTextEntityKind.mention ||
              TelegramTextEntityKind.mentionName:
            mentionEntity = e;
          case TelegramTextEntityKind.hashtag:
            hashtagEntity = e;
          case TelegramTextEntityKind.cashtag ||
              TelegramTextEntityKind.botCommand:
            segStyle = segStyle.copyWith(color: widget.accentColor);
          case TelegramTextEntityKind.spoiler:
            break;
        }
      }
      if (decorations.isNotEmpty) {
        segStyle = segStyle.copyWith(
          decoration: TextDecoration.combine(decorations),
        );
      }

      if (linkEntity != null) {
        final rawUrl = switch (linkEntity.kind) {
          TelegramTextEntityKind.textUrl => linkEntity.url ?? segment,
          TelegramTextEntityKind.email => 'mailto:$segment',
          TelegramTextEntityKind.phone =>
            'tel:${segment.replaceAll(RegExp(r'[^0-9+]'), '')}',
          _ => TelegramLinkParser.normalizeUrl(segment),
        };
        final align =
            widget.linkAppearance.linkStyle == TelegramLinkDisplayStyle.pill
                ? PlaceholderAlignment.middle
                : PlaceholderAlignment.baseline;
        spans.add(
          WidgetSpan(
            alignment: align,
            baseline: align == PlaceholderAlignment.baseline
                ? TextBaseline.alphabetic
                : null,
            child: _buildStyledLinkWidget(
              context,
              label: segment,
              url: rawUrl,
              baseStyle: segStyle,
              isTextUrl: linkEntity.kind == TelegramTextEntityKind.textUrl,
            ),
          ),
        );
      } else if (mentionEntity != null) {
        spans.add(
          WidgetSpan(
            alignment: PlaceholderAlignment.middle,
            child: _buildMentionWidget(segment, segStyle),
          ),
        );
      } else if (hashtagEntity != null) {
        spans.add(
          WidgetSpan(
            alignment: PlaceholderAlignment.baseline,
            baseline: TextBaseline.alphabetic,
            child: _buildHashtagWidget(segment, segStyle),
          ),
        );
      } else {
        spans.add(TextSpan(text: segment, style: segStyle));
      }
    }
    return spans;
  }

  @override
  Widget build(BuildContext context) {
    if (widget.entities.isEmpty &&
        !TelegramRichText._tokenPattern.hasMatch(widget.text)) {
      return SelectableText(widget.text, style: widget.style);
    }
    final spans = widget.entities.isNotEmpty
        ? _buildEntitySpans(context)
        : _buildRegexSpans(context, widget.text);
    return Text.rich(TextSpan(style: widget.style, children: spans));
  }
}

/// Pingogram `OpenLinkDialog` & `PressedLinkMenu` helpers on conversation pane.
extension _TelegramLinkInteractionsExt on _TelegramConversationPaneState {
  void _handleLinkTap(
    BuildContext context,
    TelegramUiStrings s,
    String rawUrl, {
    bool isTextUrl = false,
    String? label,
  }) {
    final target = TelegramLinkParser.parse(rawUrl);
    if (target.isTelegramInternal) {
      widget.onOpenLink?.call(rawUrl);
      return;
    }
    final normalized = target.externalUrl ?? rawUrl;
    final needsConfirm =
        widget.linkAppearance.confirmExternalLinks ||
        (isTextUrl &&
            label != null &&
            label.trim().toLowerCase() != normalized.trim().toLowerCase());
    if (!needsConfirm) {
      widget.onOpenLink?.call(normalized);
      return;
    }
    _showOpenLinkDialog(context, s, normalized);
  }

  Future<void> _showOpenLinkDialog(
    BuildContext context,
    TelegramUiStrings s,
    String url,
  ) async {
    await showDialog<void>(
      context: context,
      builder: (dCtx) => AlertDialog(
        title: Text(s.openLinkTitle),
        content: ConstrainedBox(
          constraints: const BoxConstraints(maxHeight: 220),
          child: SingleChildScrollView(child: SelectableText(url)),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dCtx).pop(),
            child: Text(s.closeAction),
          ),
          TextButton(
            onPressed: () {
              Clipboard.setData(ClipboardData(text: url));
              Navigator.of(dCtx).pop();
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text(s.copiedNotice),
                  duration: const Duration(seconds: 2),
                ),
              );
            },
            child: Text(s.copyLinkAction),
          ),
          FilledButton(
            onPressed: () {
              Navigator.of(dCtx).pop();
              widget.onOpenLink?.call(url);
            },
            child: Text(s.openLinkAction),
          ),
        ],
      ),
    );
  }

  Future<void> _showLinkActionSheet(
    BuildContext context,
    TelegramUiStrings s,
    String url,
  ) async {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    await showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      backgroundColor: scheme.surfaceContainerLow,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(12, 0, 12, 8),
                child: Text(
                  url,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: textTheme.labelLarge?.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
              ),
              ListTile(
                leading: const Icon(Icons.open_in_new_rounded),
                title: Text(s.openLinkAction),
                onTap: () {
                  Navigator.of(ctx).pop();
                  widget.onOpenLink?.call(url);
                },
              ),
              ListTile(
                leading: const Icon(Icons.copy_rounded),
                title: Text(s.copyLinkAction),
                onTap: () {
                  Navigator.of(ctx).pop();
                  Clipboard.setData(ClipboardData(text: url));
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text(s.copiedNotice),
                      duration: const Duration(seconds: 2),
                    ),
                  );
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}
