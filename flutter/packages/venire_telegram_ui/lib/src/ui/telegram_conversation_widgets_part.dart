part of 'telegram_conversation_pane.dart';

/// Harmonized Pingogram online green (light `#15803D`, dark `#4ADE80`).
Color _pingogramOnlineGreen(ColorScheme scheme) =>
    scheme.brightness == Brightness.dark
    ? const Color(0xFF4ADE80)
    : const Color(0xFF15803D);

/// Floating Pingogram pinned message card with left vertical multi-pin bars.
class _PinnedMessageCard extends StatelessWidget {
  const _PinnedMessageCard({
    required this.title,
    required this.preview,
    required this.totalCount,
    required this.currentIndex,
    required this.onTap,
    required this.onDismiss,
  });

  final String title;
  final String preview;
  final int totalCount;
  final int currentIndex;
  final VoidCallback onTap;
  final VoidCallback onDismiss;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final segments = totalCount.clamp(1, 5);
    final activeIdx = currentIndex.clamp(0, segments - 1);

    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 10, 12, 2),
      child: Material(
        color: scheme.surfaceContainerLow,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: BorderSide(
            color: scheme.outlineVariant.withValues(alpha: 0.45),
          ),
        ),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
            child: Row(
              children: [
                Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    for (var i = 0; i < segments; i++) ...[
                      Container(
                        width: 3,
                        height: segments == 1 ? 26 : (26 / segments).clamp(6, 12),
                        decoration: BoxDecoration(
                          color: i == activeIdx
                              ? scheme.primary
                              : scheme.outlineVariant.withValues(alpha: 0.6),
                          borderRadius: BorderRadius.circular(999),
                        ),
                      ),
                      if (i + 1 < segments) const SizedBox(height: 2),
                    ],
                  ],
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        totalCount > 1
                            ? '$title · ${currentIndex + 1} / $totalCount'
                            : title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.labelMedium?.copyWith(
                          color: scheme.primary,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 1),
                      Text(
                        preview,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.bodySmall?.copyWith(
                          color: scheme.onSurface,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 4),
                SizedBox(
                  width: 30,
                  height: 30,
                  child: IconButton(
                    padding: EdgeInsets.zero,
                    iconSize: 17,
                    color: scheme.onSurfaceVariant,
                    onPressed: onDismiss,
                    icon: const Icon(Icons.close_rounded),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Centered Pingogram unread posts divider (`4 unread posts`).
class _UnreadPostsDivider extends StatelessWidget {
  const _UnreadPostsDivider({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 10),
      child: Row(
        children: [
          Expanded(
            child: Divider(
              color: scheme.outlineVariant.withValues(alpha: 0.5),
              thickness: 1,
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 10),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
              decoration: BoxDecoration(
                color: scheme.secondaryContainer.withValues(alpha: 0.72),
                borderRadius: BorderRadius.circular(999),
              ),
              child: Text(
                label,
                style: textTheme.labelSmall?.copyWith(
                  color: scheme.onSecondaryContainer,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ),
          Expanded(
            child: Divider(
              color: scheme.outlineVariant.withValues(alpha: 0.5),
              thickness: 1,
            ),
          ),
        ],
      ),
    );
  }
}

/// Pingogram link preview card inside a message bubble.
class _LinkPreviewCard extends StatelessWidget {
  const _LinkPreviewCard({
    required this.preview,
    required this.colors,
    this.appearance = const TelegramLinkAppearance(),
    this.onTap,
    this.onSecondaryTap,
  });

  final TelegramLinkPreview preview;
  final VenireMessageBubbleColors colors;
  final TelegramLinkAppearance appearance;
  final VoidCallback? onTap;
  final VoidCallback? onSecondaryTap;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    final accent = appearance.linkColor ?? colors.accent;
    final isCompact = appearance.previewStyle == TelegramLinkPreviewStyle.compact;

    final Widget body = isCompact
        ? Padding(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.link_rounded, size: 15, color: accent),
                const SizedBox(width: 6),
                Flexible(
                  child: Text(
                    preview.title.isNotEmpty ? preview.title : preview.siteName,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: textTheme.labelMedium?.copyWith(
                      color: colors.onContainer,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
                if (preview.siteName.isNotEmpty && preview.title.isNotEmpty) ...[
                  const SizedBox(width: 6),
                  Text(
                    preview.siteName,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: textTheme.labelSmall?.copyWith(color: accent),
                  ),
                ],
              ],
            ),
          )
        : IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Container(width: appearance.accentBarWidth, color: accent),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(10, 8, 10, 8),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        if (preview.siteName.isNotEmpty)
                          Text(
                            preview.siteName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: textTheme.labelSmall?.copyWith(
                              color: accent,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        Text(
                          preview.title,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: textTheme.labelLarge?.copyWith(
                            color: colors.onContainer,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        if (preview.description != null &&
                            preview.description!.isNotEmpty) ...[
                          const SizedBox(height: 2),
                          Text(
                            preview.description!,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: textTheme.bodySmall?.copyWith(
                              color: colors.secondaryContent,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              ],
            ),
          );

    return GestureDetector(
      onSecondaryTapUp:
          onSecondaryTap == null ? null : (_) => onSecondaryTap!(),
      child: Material(
        color: colors.blockContainer,
        borderRadius: BorderRadius.circular(isCompact ? 10 : 14),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          onLongPress: onSecondaryTap,
          child: body,
        ),
      ),
    );
  }
}

/// Pingogram document attachment row with circular doc icon and scalloped
/// download button (as seen in `channel-light.png`).
class _DocumentAttachmentRow extends StatelessWidget {
  const _DocumentAttachmentRow({
    required this.doc,
    required this.colors,
    this.onDownload,
  });

  final TelegramDocumentAttachment doc;
  final VenireMessageBubbleColors colors;
  final VoidCallback? onDownload;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final meta = [
      if (doc.sizeLabel != null && doc.sizeLabel!.isNotEmpty) doc.sizeLabel!,
      if (doc.mimeType != null && doc.mimeType!.isNotEmpty)
        doc.mimeType!.toUpperCase(),
    ].join(' · ');

    return Material(
      color: colors.blockContainer,
      borderRadius: BorderRadius.circular(16),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onDownload,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(10, 9, 10, 9),
          child: Row(
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  color: scheme.primary,
                  shape: BoxShape.circle,
                ),
                alignment: Alignment.center,
                child: Icon(
                  Icons.description_rounded,
                  size: 20,
                  color: scheme.onPrimary,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      doc.fileName,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.labelLarge?.copyWith(
                        color: colors.onContainer,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    if (meta.isNotEmpty)
                      Text(
                        meta,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.labelSmall?.copyWith(
                          color: colors.secondaryContent,
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              M3EShapeContainer(
                kind: M3EShapeKind.sunny,
                width: 36,
                height: 36,
                color: scheme.primaryContainer,
                child: Icon(
                  Icons.download_rounded,
                  size: 18,
                  color: scheme.onPrimaryContainer,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Overlapping Pingogram reaction pills shown tucked under a message bubble.
class _ReactionRow extends StatelessWidget {
  const _ReactionRow({
    required this.reactions,
    required this.outgoing,
    required this.onToggle,
  });

  final List<TelegramMessageReaction> reactions;
  final bool outgoing;
  final ValueChanged<String> onToggle;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    return Wrap(
      alignment: outgoing ? WrapAlignment.end : WrapAlignment.start,
      spacing: 6,
      runSpacing: 4,
      children: [
        for (final r in reactions)
          Material(
            color: r.chosen
                ? scheme.primaryContainer
                : scheme.surfaceContainerHigh,
            shape: StadiumBorder(
              side: BorderSide(
                color: r.chosen
                    ? scheme.primary.withValues(alpha: 0.75)
                    : scheme.surface,
                width: r.chosen ? 1.2 : 1.5,
              ),
            ),
            clipBehavior: Clip.antiAlias,
            child: InkWell(
              onTap: () => onToggle(r.emoji),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(r.emoji, style: const TextStyle(fontSize: 13)),
                    const SizedBox(width: 4),
                    Text(
                      '${r.count}',
                      style: textTheme.labelSmall?.copyWith(
                        color: r.chosen
                            ? scheme.onPrimaryContainer
                            : scheme.onSurfaceVariant,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
      ],
    );
  }
}

/// Pingogram bottom typing indicator (`GH` avatar + 3-dot pill + label).
class _TypingIndicatorRow extends StatelessWidget {
  const _TypingIndicatorRow({
    required this.label,
    required this.avatarLabel,
    required this.seed,
  });

  final String label;
  final String avatarLabel;
  final int seed;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.fromLTRB(4, 6, 4, 8),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          VenireExpressiveAvatar(
            label: avatarLabel,
            kind: VenireAvatarKind.person,
            size: 24,
            seed: seed,
          ),
          const SizedBox(width: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
            decoration: BoxDecoration(
              color: scheme.surfaceContainerHigh,
              borderRadius: BorderRadius.circular(14),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                for (var i = 0; i < 3; i++) ...[
                  Container(
                    width: 6,
                    height: 6,
                    decoration: BoxDecoration(
                      color: scheme.onSurfaceVariant.withValues(
                        alpha: i == 1 ? 0.85 : 0.45,
                      ),
                      shape: BoxShape.circle,
                    ),
                  ),
                  if (i < 2) const SizedBox(width: 3),
                ],
              ],
            ),
          ),
          const SizedBox(width: 8),
          Text(
            label,
            style: textTheme.labelMedium?.copyWith(
              color: scheme.onSurfaceVariant,
              fontWeight: FontWeight.w500,
            ),
          ),
        ],
      ),
    );
  }
}

/// Compact M3E quick emoji bar displayed above the composer on tap.
class _EmojiPickerBar extends StatelessWidget {
  const _EmojiPickerBar({required this.onSelected});

  final ValueChanged<String> onSelected;

  static const _quickEmojis = [
    '👍',
    '❤️',
    '🔥',
    '😂',
    '🎉',
    '👏',
    '🤔',
    '👀',
    '✨',
    '🙏',
    '😎',
    '🚀',
  ];

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 0, 12, 6),
      child: Material(
        color: scheme.surfaceContainerHigh,
        shape: VenireShapeTokens.pillShape,
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
          child: Row(
            children: [
              for (final emoji in _quickEmojis)
                InkWell(
                  borderRadius: BorderRadius.circular(999),
                  onTap: () => onSelected(emoji),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 4,
                    ),
                    child: Text(emoji, style: const TextStyle(fontSize: 20)),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
