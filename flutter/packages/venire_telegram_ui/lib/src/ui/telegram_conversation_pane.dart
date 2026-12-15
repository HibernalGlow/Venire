import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shapes/venire_shapes.dart';

import '../telegram_ui_models.dart';
import '../telegram_ui_strings.dart';

/// Builder for custom inline media preview inside a message bubble (e.g. host
/// image cache / spoiler / video poster renderer).
typedef TelegramMessageMediaBuilder = Widget? Function(
  BuildContext context,
  TelegramMessageItem item,
  VoidCallback openWork,
);

/// Pingogram-inspired M3 Expressive conversation pane.
///
/// Uses [VenireContentSheet], [VenireExpressiveAvatar], [VenireMessageBubble],
/// [VenireMessageQuoteBlock], [VenireDateDividerPill], and
/// [VenireFloatingComposer] from `venire_design_system`.
/// Custom body builder for Waterfall or Feed browsing modes over media works.
typedef TelegramMediaGalleryBuilder = Widget Function(
  BuildContext context,
  List<TelegramMessageItem> mediaItems,
  void Function(TelegramMessageItem item) openWork,
  void Function(String tag) searchTag,
);

class TelegramConversationPane extends StatelessWidget {
  const TelegramConversationPane({
    super.key,
    required this.chat,
    required this.messages,
    required this.wide,
    required this.searching,
    required this.searchController,
    required this.draftController,
    required this.scrollController,
    required this.busy,
    required this.sending,
    required this.hasOlder,
    required this.error,
    required this.sendError,
    required this.query,
    required this.onToggleSearch,
    required this.onSubmitSearch,
    required this.onRefresh,
    required this.onLoadOlder,
    required this.onSend,
    required this.onDraftChanged,
    required this.onOpenWork,
    this.viewMode = TelegramConversationViewMode.chat,
    this.onViewModeChanged,
    this.topBarOverride,
    this.waterfallBuilder,
    this.feedBuilder,
    this.onBack,
    this.mediaBuilder,
    this.strings,
  });

  final TelegramChatItem chat;
  final List<TelegramMessageItem> messages;
  final bool wide;
  final bool searching;
  final TextEditingController searchController;
  final TextEditingController draftController;
  final ScrollController scrollController;
  final bool busy;
  final bool sending;
  final bool hasOlder;
  final String? error;
  final String? sendError;
  final String query;
  final VoidCallback onToggleSearch;
  final VoidCallback onSubmitSearch;
  final VoidCallback onRefresh;
  final VoidCallback onLoadOlder;
  final VoidCallback onSend;
  final ValueChanged<String> onDraftChanged;
  final void Function(TelegramMessageItem item, ValueChanged<String> onSearchTag)
      onOpenWork;
  final TelegramConversationViewMode viewMode;
  final ValueChanged<TelegramConversationViewMode>? onViewModeChanged;
  final Widget? topBarOverride;
  final TelegramMediaGalleryBuilder? waterfallBuilder;
  final TelegramMediaGalleryBuilder? feedBuilder;
  final VoidCallback? onBack;
  final TelegramMessageMediaBuilder? mediaBuilder;
  final TelegramUiStrings? strings;

  @override
  Widget build(BuildContext context) {
    final s = strings ?? TelegramUiStrings.of(context);
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final showComposer =
        !searching && viewMode == TelegramConversationViewMode.chat;

    return ColoredBox(
      color: scheme.surfaceContainer,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          topBarOverride ?? _buildTopBar(context, s, scheme, textTheme),
          Expanded(
            child: VenireContentSheet(
              child: Stack(
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      if (searching)
                        Padding(
                          padding: const EdgeInsets.fromLTRB(12, 12, 12, 6),
                          child: VenireSearchField(
                            controller: searchController,
                            onSubmit: onSubmitSearch,
                            hintText: s.findInChat,
                            submitLabel: s.search,
                          ),
                        ),
                      Expanded(
                        child: switch (viewMode) {
                          TelegramConversationViewMode.chat =>
                            _buildHistory(context, s, scheme, textTheme),
                          TelegramConversationViewMode.waterfall =>
                            _buildGalleryMode(
                              context,
                              s,
                              scheme,
                              textTheme,
                              waterfall: true,
                            ),
                          TelegramConversationViewMode.feed =>
                            _buildGalleryMode(
                              context,
                              s,
                              scheme,
                              textTheme,
                              waterfall: false,
                            ),
                        },
                      ),
                    ],
                  ),
                  if (showComposer)
                    Positioned(
                      left: 0,
                      right: 0,
                      bottom: 0,
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          if (sendError != null)
                            Padding(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 16,
                                vertical: 4,
                              ),
                              child: Material(
                                color: scheme.errorContainer,
                                shape: VenireShapeTokens.pillShape,
                                child: Padding(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 12,
                                    vertical: 6,
                                  ),
                                  child: Text(
                                    sendError!,
                                    style: textTheme.labelMedium?.copyWith(
                                      color: scheme.onErrorContainer,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          VenireFloatingComposer(
                            fieldKey: const ValueKey('telegram-compose'),
                            controller: draftController,
                            hintText: s.composeHint,
                            sendTooltip: s.send,
                            enabled: !sending,
                            busy: sending,
                            onChanged: onDraftChanged,
                            onSend: busy || sending ? null : onSend,
                          ),
                        ],
                      ),
                    ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTopBar(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
  ) {
    final displayTitle = chat.kind == TelegramChatKind.saved
        ? s.savedMessages
        : (chat.title.isEmpty ? s.chatIdFallback(chat.id) : chat.title);
    final subtitle = chat.subtitle?.isNotEmpty == true
        ? chat.subtitle!
        : switch (chat.kind) {
            TelegramChatKind.saved =>
              chat.title.isNotEmpty ? chat.title : s.savedMessages,
            TelegramChatKind.user =>
              chat.username != null ? '@${chat.username}' : s.userKind,
            TelegramChatKind.group => s.groupKind,
            TelegramChatKind.channel => s.channelKind,
            TelegramChatKind.forum => s.forumKind,
          };

    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
      child: Row(
        children: [
          if (!wide && onBack != null) ...[
            IconButton.filledTonal(
              tooltip: MaterialLocalizations.of(context).backButtonTooltip,
              onPressed: sending ? null : onBack,
              style: IconButton.styleFrom(
                backgroundColor: scheme.secondaryContainer.withValues(
                  alpha: 0.72,
                ),
                foregroundColor: scheme.onSecondaryContainer,
                shape: const CircleBorder(),
              ),
              icon: const BackButtonIcon(),
            ),
            const SizedBox(width: 8),
          ],
          VenireExpressiveAvatar(
            label: displayTitle,
            kind: chat.kind.toAvatarKind(),
            size: 40,
            seed: chat.id,
            icon: chat.kind == TelegramChatKind.saved
                ? Icons.bookmark_rounded
                : null,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  displayTitle,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                Text(
                  subtitle,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: textTheme.bodySmall?.copyWith(
                    color: scheme.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          ),
          if (onViewModeChanged != null) ...[
            _buildModeCycleButton(context, s, scheme),
            const SizedBox(width: 6),
          ],
          IconButton.filledTonal(
            tooltip: searching
                ? MaterialLocalizations.of(context).closeButtonTooltip
                : s.findInChat,
            onPressed: sending ? null : onToggleSearch,
            style: IconButton.styleFrom(
              backgroundColor: scheme.secondaryContainer.withValues(alpha: 0.72),
              foregroundColor: scheme.onSecondaryContainer,
              shape: const CircleBorder(),
            ),
            icon: Icon(
              searching ? Icons.close_rounded : Icons.search_rounded,
              size: 20,
            ),
          ),
          const SizedBox(width: 6),
          IconButton.filledTonal(
            key: const ValueKey('telegram-thread-refresh'),
            tooltip: s.refresh,
            onPressed: sending ? null : onRefresh,
            style: IconButton.styleFrom(
              backgroundColor: scheme.secondaryContainer.withValues(alpha: 0.72),
              foregroundColor: scheme.onSecondaryContainer,
              shape: const CircleBorder(),
            ),
            icon: const Icon(Icons.refresh_rounded, size: 20),
          ),
        ],
      ),
    );
  }

  Widget _buildHistory(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
  ) {
    if (messages.isEmpty) {
      if (busy) return const Center(child: CircularProgressIndicator());
      if (error != null) {
        return Center(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  error!,
                  textAlign: TextAlign.center,
                  style: textTheme.bodyMedium?.copyWith(color: scheme.error),
                ),
                const SizedBox(height: 12),
                FilledButton.tonal(onPressed: onRefresh, child: Text(s.retry)),
              ],
            ),
          ),
        );
      }
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Text(
            query.isEmpty ? s.noMessages : s.noResults,
            style: textTheme.bodyMedium?.copyWith(
              color: scheme.onSurfaceVariant,
            ),
          ),
        ),
      );
    }

    return ListView.builder(
      controller: scrollController,
      reverse: true,
      padding: EdgeInsets.fromLTRB(12, 12, 12, searching ? 16 : 80),
      itemCount: messages.length + (hasOlder ? 1 : 0),
      itemBuilder: (context, index) {
        if (index >= messages.length) {
          if (busy) {
            return const Padding(
              padding: EdgeInsets.symmetric(vertical: 12),
              child: LinearProgressIndicator(),
            );
          }
          return Padding(
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (error != null)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 6),
                      child: Text(
                        error!,
                        style: textTheme.bodySmall?.copyWith(color: scheme.error),
                      ),
                    ),
                  FilledButton.tonal(
                    onPressed: sending ? null : onLoadOlder,
                    child: Text(error == null ? s.olderMessages : s.retry),
                  ),
                ],
              ),
            ),
          );
        }

        final item = messages[index];
        // Note: reverse: true -> index 0 is newest (bottom), index + 1 is older (above).
        final newer = index > 0 ? messages[index - 1] : null;
        final older = index + 1 < messages.length ? messages[index + 1] : null;

        final sameDayAsOlder = older != null && _sameDay(item.sentAtMs, older.sentAtMs);
        final sameSenderAsOlder =
            sameDayAsOlder && _sameSender(item, older);
        final sameSenderAsNewer =
            newer != null &&
            _sameDay(item.sentAtMs, newer.sentAtMs) &&
            _sameSender(item, newer);

        final position = switch ((sameSenderAsOlder, sameSenderAsNewer)) {
          (false, false) => VenireMessageBubblePosition.solo,
          (false, true) => VenireMessageBubblePosition.first,
          (true, true) => VenireMessageBubblePosition.middle,
          (true, false) => VenireMessageBubblePosition.last,
        };

        final isGroupIncoming =
            !item.outgoing &&
            (chat.kind == TelegramChatKind.group ||
                chat.kind == TelegramChatKind.forum);
        final senderSeed = isGroupIncoming
            ? (item.senderId ?? item.senderName?.hashCode ?? item.id)
            : null;
        final bubbleColors = VenireMessageBubbleColors.resolve(
          scheme,
          outgoing: item.outgoing,
          senderHueSeed: senderSeed,
        );
        final senderLabel = _senderLabel(s, item);
        final showSenderHeader =
            isGroupIncoming &&
            (position == VenireMessageBubblePosition.solo ||
                position == VenireMessageBubblePosition.first);
        final showGroupAvatar =
            isGroupIncoming &&
            (position == VenireMessageBubblePosition.solo ||
                position == VenireMessageBubblePosition.last);

        void openWork() {
          if (!item.isMediaWork) return;
          onOpenWork(item, (tag) {
            searchController.text = '#$tag';
            onSubmitSearch();
          });
        }

        final mediaWidget = item.isMediaWork
            ? mediaBuilder?.call(context, item, openWork)
            : null;

        final bubble = VenireMessageBubble(
          outgoing: item.outgoing,
          position: position,
          colors: bubbleColors,
          maxWidth: wide ? 540 : 340,
          onTap: item.isMediaWork ? openWork : null,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              if (item.forwardedFromName != null &&
                  item.forwardedFromName!.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(bottom: 4),
                  child: Text(
                    s.forwardedPrefix(item.forwardedFromName!),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: textTheme.labelMedium?.copyWith(
                      color: bubbleColors.secondaryContent,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              if (item.replyToId != null)
                Padding(
                  padding: const EdgeInsets.only(bottom: 6),
                  child: VenireMessageQuoteBlock(
                    title: s.replyPrefix(item.replyToId!),
                    backgroundColor: bubbleColors.blockContainer,
                    titleColor: bubbleColors.accent,
                    subtitleColor: bubbleColors.secondaryContent,
                    icon: Icons.format_quote_rounded,
                  ),
                ),
              if (mediaWidget != null) ...[
                ClipRRect(
                  borderRadius: BorderRadius.circular(VenireShapeTokens.medium),
                  child: mediaWidget,
                ),
                if (item.text.isNotEmpty) const SizedBox(height: 8),
              ],
              if (item.text.isNotEmpty)
                SelectableText(
                  item.text,
                  style: textTheme.bodyLarge?.copyWith(
                    color: bubbleColors.onContainer,
                  ),
                )
              else if (!item.isMediaWork)
                SelectableText(
                  s.media,
                  style: textTheme.bodyLarge?.copyWith(
                    color: bubbleColors.secondaryContent,
                  ),
                ),
              const SizedBox(height: 4),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (item.views != null && item.views! > 0) ...[
                    Icon(
                      Icons.visibility_outlined,
                      size: 13,
                      color: bubbleColors.secondaryContent,
                    ),
                    const SizedBox(width: 3),
                    Text(
                      '${item.views}',
                      style: textTheme.labelSmall?.copyWith(
                        color: bubbleColors.secondaryContent,
                      ),
                    ),
                    const SizedBox(width: 8),
                  ],
                  Text(
                    _formatTime(context, item.sentAtMs),
                    style: textTheme.labelSmall?.copyWith(
                      color: bubbleColors.secondaryContent,
                    ),
                  ),
                  if (item.outgoing) ...[
                    const SizedBox(width: 4),
                    Icon(
                      Icons.done_all_rounded,
                      size: 14,
                      color: bubbleColors.accent,
                    ),
                  ],
                  if (item.isMediaWork) ...[
                    const SizedBox(width: 4),
                    SizedBox(
                      width: 24,
                      height: 24,
                      child: IconButton(
                        key: ValueKey('telegram-details-${item.id}'),
                        padding: EdgeInsets.zero,
                        constraints: const BoxConstraints(),
                        tooltip: s.details,
                        onPressed: openWork,
                        icon: Icon(
                          Icons.info_outline_rounded,
                          size: 16,
                          color: bubbleColors.accent,
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ],
          ),
        );

        final rowBody = Column(
          crossAxisAlignment: item.outgoing
              ? CrossAxisAlignment.end
              : CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            if (!sameDayAsOlder)
              VenireDateDividerPill(label: _formatDay(context, item.sentAtMs)),
            if (showSenderHeader)
              Padding(
                padding: EdgeInsets.only(
                  left: isGroupIncoming ? 38 : 6,
                  bottom: 3,
                  top: 4,
                ),
                child: Text(
                  senderLabel,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: textTheme.labelMedium?.copyWith(
                    color: bubbleColors.accent,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            Row(
              mainAxisAlignment: item.outgoing
                  ? MainAxisAlignment.end
                  : MainAxisAlignment.start,
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                if (isGroupIncoming) ...[
                  if (showGroupAvatar)
                    VenireExpressiveAvatar(
                      label: senderLabel,
                      kind: VenireAvatarKind.person,
                      size: 28,
                      seed: senderSeed ?? item.id,
                    )
                  else
                    const SizedBox(width: 28),
                  const SizedBox(width: 8),
                ],
                Flexible(child: bubble),
              ],
            ),
          ],
        );

        return Padding(
          key: ValueKey(item.id),
          padding: EdgeInsets.only(
            bottom: sameSenderAsNewer ? 4 : 10,
          ),
          child: rowBody,
        );
      },
    );
  }

  bool _sameSender(TelegramMessageItem a, TelegramMessageItem b) {
    if (a.outgoing != b.outgoing) return false;
    if (a.senderId != null && b.senderId != null) return a.senderId == b.senderId;
    return a.senderName == b.senderName;
  }

  bool _sameDay(int aMs, int bMs) {
    final a = DateTime.fromMillisecondsSinceEpoch(aMs).toLocal();
    final b = DateTime.fromMillisecondsSinceEpoch(bMs).toLocal();
    return a.year == b.year && a.month == b.month && a.day == b.day;
  }

  String _senderLabel(TelegramUiStrings s, TelegramMessageItem item) {
    if (item.senderName != null && item.senderName!.isNotEmpty) {
      return item.senderName!;
    }
    if (item.senderId != null) return s.senderIdFallback(item.senderId!);
    return chat.title;
  }

  String _formatDay(BuildContext context, int ms) {
    final dt = DateTime.fromMillisecondsSinceEpoch(ms).toLocal();
    return MaterialLocalizations.of(context).formatMediumDate(dt);
  }

  Widget _buildModeCycleButton(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
  ) {
    final (icon, label) = switch (viewMode) {
      TelegramConversationViewMode.chat => (
        Icons.chat_bubble_outline_rounded,
        s.chatMode,
      ),
      TelegramConversationViewMode.waterfall => (
        Icons.dashboard_rounded,
        s.waterfallMode,
      ),
      TelegramConversationViewMode.feed => (
        Icons.view_agenda_rounded,
        s.feedMode,
      ),
    };
    final nextMode = TelegramConversationViewMode.values[
        (viewMode.index + 1) % TelegramConversationViewMode.values.length];
    return Tooltip(
      message: label,
      child: FilledButton.tonalIcon(
        key: const ValueKey('telegram-view-mode-toggle'),
        onPressed: sending ? null : () => onViewModeChanged?.call(nextMode),
        style: FilledButton.styleFrom(
          backgroundColor: scheme.secondaryContainer.withValues(alpha: 0.72),
          foregroundColor: scheme.onSecondaryContainer,
          shape: VenireShapeTokens.pillShape,
          visualDensity: VisualDensity.compact,
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        ),
        icon: Icon(icon, size: 17),
        label: Text(label, maxLines: 1),
      ),
    );
  }

  Widget _buildGalleryMode(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme, {
    required bool waterfall,
  }) {
    final mediaItems = messages.where((m) => m.isMediaWork).toList();
    void openWork(TelegramMessageItem item) {
      if (!item.isMediaWork) return;
      onOpenWork(item, (tag) {
        searchController.text = '#$tag';
        onSubmitSearch();
      });
    }

    void searchTag(String tag) {
      searchController.text = '#$tag';
      onSubmitSearch();
    }

    if (mediaItems.isEmpty) {
      if (busy) return const Center(child: CircularProgressIndicator());
      if (error != null) {
        return Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(error!, style: textTheme.bodyMedium?.copyWith(color: scheme.error)),
              const SizedBox(height: 12),
              FilledButton.tonal(onPressed: onRefresh, child: Text(s.retry)),
            ],
          ),
        );
      }
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                s.noMediaWorks,
                style: textTheme.bodyMedium?.copyWith(color: scheme.onSurfaceVariant),
              ),
              if (hasOlder) ...[
                const SizedBox(height: 12),
                FilledButton.tonal(
                  onPressed: sending ? null : onLoadOlder,
                  child: Text(s.olderMessages),
                ),
              ],
            ],
          ),
        ),
      );
    }

    final custom = waterfall ? waterfallBuilder : feedBuilder;
    if (custom != null) {
      return custom(context, mediaItems, openWork, searchTag);
    }

    if (waterfall) {
      return CustomScrollView(
        key: const ValueKey('telegram-waterfall-scroll'),
        slivers: [
          SliverPadding(
            padding: const EdgeInsets.all(12),
            sliver: VenireSliverMasonryGrid<TelegramMessageItem>.adaptive(
              items: mediaItems,
              mainAxisSpacing: 10,
              crossAxisSpacing: 10,
              itemBuilder: (context, item, _) => _buildDefaultWaterfallTile(
                context,
                s,
                scheme,
                textTheme,
                item,
                openWork,
              ),
            ),
          ),
          if (hasOlder)
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(12, 4, 12, 24),
              sliver: SliverToBoxAdapter(
                child: Center(
                  child: FilledButton.tonal(
                    onPressed: busy || sending ? null : onLoadOlder,
                    child: Text(s.olderMessages),
                  ),
                ),
              ),
            ),
        ],
      );
    }

    return ListView.separated(
      key: const ValueKey('telegram-feed-scroll'),
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
      itemCount: mediaItems.length + (hasOlder ? 1 : 0),
      separatorBuilder: (_, _) => const SizedBox(height: 14),
      itemBuilder: (context, index) {
        if (index >= mediaItems.length) {
          return Center(
            child: FilledButton.tonal(
              onPressed: busy || sending ? null : onLoadOlder,
              child: Text(s.olderMessages),
            ),
          );
        }
        return Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 760),
            child: _buildDefaultFeedCard(
              context,
              s,
              scheme,
              textTheme,
              mediaItems[index],
              openWork,
              searchTag,
            ),
          ),
        );
      },
    );
  }

  Widget _buildDefaultWaterfallTile(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
    TelegramMessageItem item,
    void Function(TelegramMessageItem item) openWork,
  ) {
    final media = mediaBuilder?.call(context, item, () => openWork(item));
    final caption = item.text.trim();
    return Material(
      key: ValueKey('telegram-waterfall-card-${item.id}'),
      color: scheme.surfaceContainerHigh,
      shape: VenireShapeTokens.all(VenireShapeTokens.large),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => openWork(item),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            if (media != null) media,
            Padding(
              padding: const EdgeInsets.fromLTRB(10, 8, 10, 10),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (caption.isNotEmpty)
                    Text(
                      caption.split('\n').first,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.labelLarge?.copyWith(
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          _senderLabel(s, item),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: textTheme.labelSmall?.copyWith(
                            color: scheme.onSurfaceVariant,
                          ),
                        ),
                      ),
                      Text(
                        _formatTime(context, item.sentAtMs),
                        style: textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildDefaultFeedCard(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
    TelegramMessageItem item,
    void Function(TelegramMessageItem item) openWork,
    void Function(String tag) searchTag,
  ) {
    final media = mediaBuilder?.call(context, item, () => openWork(item));
    final sender = _senderLabel(s, item);
    return Material(
      key: ValueKey('telegram-feed-card-${item.id}'),
      color: scheme.surfaceContainerLow,
      shape: VenireShapeTokens.all(VenireShapeTokens.large),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 12, 10, 10),
            child: Row(
              children: [
                VenireExpressiveAvatar(
                  label: sender,
                  kind: chat.kind.toAvatarKind(),
                  size: 36,
                  seed: item.senderId ?? item.id,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        sender,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.titleSmall?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      Text(
                        '${_formatDay(context, item.sentAtMs)} · ${_formatTime(context, item.sentAtMs)}',
                        style: textTheme.labelSmall?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  tooltip: s.details,
                  onPressed: () => openWork(item),
                  icon: const Icon(Icons.open_in_new_rounded, size: 18),
                ),
              ],
            ),
          ),
          if (media != null)
            InkWell(
              onTap: () => openWork(item),
              child: media,
            ),
          if (item.text.isNotEmpty || item.tags.isNotEmpty)
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 10, 14, 14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (item.text.isNotEmpty)
                    SelectableText(item.text, style: textTheme.bodyMedium),
                  if (item.tags.isNotEmpty) ...[
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        for (final tag in item.tags)
                          ActionChip(
                            label: Text('#$tag'),
                            visualDensity: VisualDensity.compact,
                            onPressed: () => searchTag(tag),
                          ),
                      ],
                    ),
                  ],
                ],
              ),
            ),
        ],
      ),
    );
  }

  String _formatTime(BuildContext context, int ms) {
    final dt = DateTime.fromMillisecondsSinceEpoch(ms).toLocal();
    return MaterialLocalizations.of(context).formatTimeOfDay(
      TimeOfDay.fromDateTime(dt),
    );
  }
}
