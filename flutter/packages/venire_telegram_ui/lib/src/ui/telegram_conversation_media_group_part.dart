part of 'telegram_conversation_pane.dart';

extension _TelegramConversationMediaGroupExt on _TelegramConversationPaneState {
  Widget? _buildMediaGroupCarousels(
    BuildContext context,
    TelegramMessageItem group,
    VoidCallback openWork,
  ) {
    final mediaBuilder = widget.mediaBuilder;
    if (mediaBuilder == null) return null;

    final images = group.effectiveMediaItems
        // Telegram video messages may also carry a photo attachment for their
        // thumbnail. The presence of video is authoritative for sectioning.
        .where((item) => item.video == null && item.image != null)
        .toList(growable: false);
    final videos = group.effectiveMediaItems
        .where((item) => item.video != null)
        .toList(growable: false);
    if (images.isEmpty && videos.isEmpty) return null;

    final strings = TelegramUiStrings.of(context);
    final sections = <Widget>[
      if (images.isNotEmpty)
        _buildMediaCarouselSection(
          context,
          title: strings.photo,
          mediaType: 'image',
          items: images,
          group: group,
          mediaBuilder: mediaBuilder,
          openWork: openWork,
        ),
      if (videos.isNotEmpty)
        _buildMediaCarouselSection(
          context,
          title: strings.video,
          mediaType: 'video',
          items: videos,
          group: group,
          mediaBuilder: mediaBuilder,
          openWork: openWork,
        ),
    ];
    return Column(
      key: ValueKey('telegram-media-group-${group.id}'),
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (var index = 0; index < sections.length; index++) ...[
          if (index > 0) const SizedBox(height: 8),
          sections[index],
        ],
      ],
    );
  }

  Widget _buildMediaCarouselSection(
    BuildContext context, {
    required String title,
    required String mediaType,
    required List<TelegramMessageItem> items,
    required TelegramMessageItem group,
    required TelegramMessageMediaBuilder mediaBuilder,
    required VoidCallback openWork,
  }) {
    final scheme = Theme.of(context).colorScheme;
    return Column(
      key: ValueKey('telegram-media-$mediaType-carousel-section'),
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(4, 4, 4, 6),
          child: Row(
            children: [
              Expanded(
                child: Text(
                  title,
                  style: Theme.of(context).textTheme.labelMedium?.copyWith(
                    color: scheme.onSurfaceVariant,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              Text(
                '${items.length}',
                style: Theme.of(context).textTheme.labelSmall
                    ?.copyWith(color: scheme.onSurfaceVariant),
              ),
            ],
          ),
        ),
        SizedBox(
          key: ValueKey('telegram-media-$mediaType-carousel'),
          height: 196,
          child: CenteredMediaCarousel(
            key: ValueKey('telegram-media-${group.id}-$mediaType-carousel'),
            mediaKey: '${group.chatId}:${group.id}:$mediaType',
            pageCount: items.length,
            showThumbnailStrip: false,
            onPageTap: (_) => openWork(),
            pageBuilder: (context, index, active) => Padding(
              padding: const EdgeInsets.symmetric(horizontal: 2, vertical: 4),
              child:
                  mediaBuilder(context, items[index], openWork) ??
                  const SizedBox.shrink(),
            ),
          ),
        ),
      ],
    );
  }
}
