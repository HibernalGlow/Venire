import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shapes/venire_shapes.dart';

import '../telegram_ui_models.dart';
import '../telegram_ui_strings.dart';

/// Pingogram-inspired M3 Expressive chat list & global message search pane.
///
/// Built from Venire shared primitives: [VenireContentSheet],
/// [VenireSegmentedListTile], [VenireExpressiveAvatar], [VenireSegmentedTabs],
/// [VenireAnimatedPill], [VenireSearchField], and [VenireBadge].
class TelegramChatListPane extends StatelessWidget {
  const TelegramChatListPane({
    super.key,
    required this.chats,
    required this.messageResults,
    required this.messagesMode,
    required this.activeFilter,
    required this.selectedChatId,
    required this.searchController,
    required this.searchQuery,
    required this.busy,
    required this.sending,
    required this.error,
    required this.showModeSwitcher,
    required this.onSelectMode,
    required this.onSelectFilter,
    required this.onSubmitSearch,
    required this.onRefresh,
    required this.onSelectChat,
    required this.onOpenMessageWork,
    this.siteTitle,
    this.onLogout,
    this.strings,
  });

  final List<TelegramChatItem> chats;
  final List<TelegramMessageItem> messageResults;
  final bool messagesMode;
  final TelegramChatFilter activeFilter;
  final int? selectedChatId;
  final TextEditingController searchController;
  final String searchQuery;
  final bool busy;
  final bool sending;
  final String? error;
  final bool showModeSwitcher;
  final ValueChanged<bool> onSelectMode;
  final ValueChanged<TelegramChatFilter> onSelectFilter;
  final VoidCallback onSubmitSearch;
  final VoidCallback onRefresh;
  final ValueChanged<TelegramChatItem> onSelectChat;
  final void Function(TelegramMessageItem item, ValueChanged<String> onSearchTag)
      onOpenMessageWork;
  final Widget? siteTitle;
  final VoidCallback? onLogout;
  final TelegramUiStrings? strings;

  @override
  Widget build(BuildContext context) {
    final s = strings ?? TelegramUiStrings.of(context);
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    final filteredChats = messagesMode
        ? const <TelegramChatItem>[]
        : chats.where((c) => _matchesFilter(c, activeFilter)).toList();
    final pinnedChats = filteredChats
        .where((c) => c.pinned || c.kind == TelegramChatKind.saved)
        .toList();
    final regularChats = filteredChats
        .where((c) => !c.pinned && c.kind != TelegramChatKind.saved)
        .toList();
    final totalUnread = chats.fold<int>(0, (sum, c) => sum + c.unreadCount);

    return ColoredBox(
      color: scheme.surfaceContainer,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _buildHeader(context, s, scheme, textTheme, totalUnread),
          Expanded(
            child: VenireContentSheet(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _buildControls(context, s, scheme),
                  Expanded(
                    child: messagesMode
                        ? _buildMessageResults(context, s, scheme, textTheme)
                        : _buildChatList(
                            context,
                            s,
                            scheme,
                            textTheme,
                            pinnedChats,
                            regularChats,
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

  Widget _buildHeader(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
    int totalUnread,
  ) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 10, 12, 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            children: [
              Expanded(
                child: siteTitle != null
                    ? DefaultTextStyle.merge(
                        style: textTheme.headlineMedium?.copyWith(
                          fontWeight: FontWeight.w700,
                          letterSpacing: -0.3,
                        ),
                        child: siteTitle!,
                      )
                    : Text(
                        messagesMode ? s.messages : s.chats,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.headlineMedium?.copyWith(
                          fontWeight: FontWeight.w700,
                          letterSpacing: -0.3,
                        ),
                      ),
              ),
              IconButton.filledTonal(
                tooltip: s.refresh,
                onPressed: onRefresh,
                style: IconButton.styleFrom(
                  backgroundColor: scheme.secondaryContainer.withValues(
                    alpha: 0.72,
                  ),
                  foregroundColor: scheme.onSecondaryContainer,
                  shape: const CircleBorder(),
                ),
                icon: const Icon(Icons.refresh_rounded, size: 20),
              ),
              if (onLogout != null) ...[
                const SizedBox(width: 6),
                IconButton.filledTonal(
                  tooltip: s.logout,
                  onPressed: sending ? null : onLogout,
                  style: IconButton.styleFrom(
                    backgroundColor: scheme.secondaryContainer.withValues(
                      alpha: 0.72,
                    ),
                    foregroundColor: scheme.onSecondaryContainer,
                    shape: const CircleBorder(),
                  ),
                  icon: const Icon(Icons.logout_rounded, size: 20),
                ),
              ],
            ],
          ),
          if (!messagesMode && chats.isNotEmpty) ...[
            const SizedBox(height: 2),
            Text(
              s.unreadSummary(chats.length, totalUnread),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: textTheme.bodySmall?.copyWith(
                color: totalUnread > 0 ? scheme.primary : scheme.onSurfaceVariant,
                fontWeight: totalUnread > 0 ? FontWeight.w600 : FontWeight.w500,
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildControls(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
  ) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 12, 12, 6),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (showModeSwitcher) ...[
            VenireSegmentedTabs<bool>(
              expand: true,
              compact: true,
              selected: messagesMode,
              onSelected: onSelectMode,
              items: [
                VenireSegmentItem(
                  value: false,
                  label: s.chats,
                  icon: Icons.chat_bubble_outline_rounded,
                ),
                VenireSegmentItem(
                  value: true,
                  label: s.messages,
                  icon: Icons.manage_search_rounded,
                ),
              ],
            ),
            const SizedBox(height: 8),
          ],
          VenireSearchField(
            controller: searchController,
            onSubmit: onSubmitSearch,
            submitLabel: s.search,
            hintText: messagesMode ? s.findMessages : s.findChats,
          ),
          if (!messagesMode && chats.length > 2) ...[
            const SizedBox(height: 8),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  for (final entry in <(TelegramChatFilter, String)>[
                    (TelegramChatFilter.all, s.allChats),
                    (TelegramChatFilter.direct, s.directChats),
                    (TelegramChatFilter.groups, s.groupChats),
                    (TelegramChatFilter.channels, s.channels),
                  ]) ...[
                    VenireAnimatedPill(
                      label: entry.$2,
                      selected: activeFilter == entry.$1,
                      minHeight: 34,
                      onTap: () => onSelectFilter(entry.$1),
                    ),
                    const SizedBox(width: 6),
                  ],
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildChatList(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
    List<TelegramChatItem> pinned,
    List<TelegramChatItem> regular,
  ) {
    if (pinned.isEmpty && regular.isEmpty) {
      return _buildEmptyOrError(
        context,
        s,
        emptyText: searchQuery.isNotEmpty ? s.noResults : s.noChats,
      );
    }

    return ListView(
      padding: const EdgeInsets.fromLTRB(8, 4, 8, 16),
      children: [
        if (pinned.isNotEmpty) ...[
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 6, 12, 6),
            child: Text(
              s.pinned,
              style: textTheme.titleSmall?.copyWith(
                color: scheme.primary,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
          for (int i = 0; i < pinned.length; i++)
            _buildChatRow(
              context,
              s,
              scheme,
              textTheme,
              pinned[i],
              position: VenireSegmentedListPosition.fromIndex(i, pinned.length),
              isPinnedGroup: true,
            ),
          if (regular.isNotEmpty) const SizedBox(height: 8),
        ],
        for (int i = 0; i < regular.length; i++)
          _buildChatRow(
            context,
            s,
            scheme,
            textTheme,
            regular[i],
            position: VenireSegmentedListPosition.single,
            isPinnedGroup: false,
          ),
      ],
    );
  }

  Widget _buildChatRow(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
    TelegramChatItem chat, {
    required VenireSegmentedListPosition position,
    required bool isPinnedGroup,
  }) {
    final selected = selectedChatId == chat.id;
    final displayTitle = chat.kind == TelegramChatKind.saved
        ? s.savedMessages
        : (chat.title.isEmpty ? s.chatIdFallback(chat.id) : chat.title);
    final kindLabel = switch (chat.kind) {
      TelegramChatKind.saved => chat.title.isNotEmpty ? chat.title : s.savedMessages,
      TelegramChatKind.user => s.userKind,
      TelegramChatKind.group => s.groupKind,
      TelegramChatKind.channel => s.channelKind,
      TelegramChatKind.forum => s.forumKind,
    };
    final subtitleText = chat.lastMessagePreview?.isNotEmpty == true
        ? chat.lastMessagePreview!
        : chat.kind == TelegramChatKind.saved
        ? kindLabel
        : (chat.username != null && chat.username!.isNotEmpty
              ? '$kindLabel · @${chat.username}'
              : kindLabel);
    final hasUnread = chat.unreadCount > 0;
    final titleColor = selected ? scheme.onSecondaryContainer : scheme.onSurface;
    final subColor = selected
        ? scheme.onSecondaryContainer.withValues(alpha: 0.78)
        : scheme.onSurfaceVariant;

    return VenireSegmentedListTile(
      position: position,
      selected: selected,
      backgroundColor: isPinnedGroup ? scheme.surfaceContainer : scheme.surface,
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      margin: isPinnedGroup ? null : const EdgeInsets.only(bottom: 2),
      onTap: sending ? null : () => onSelectChat(chat),
      child: Row(
        children: [
          VenireExpressiveAvatar(
            label: displayTitle,
            kind: chat.kind.toAvatarKind(),
            seed: chat.id,
            selected: selected,
            online: chat.online,
            icon: chat.kind == TelegramChatKind.saved
                ? Icons.bookmark_rounded
                : null,
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Row(
                  children: [
                    if (chat.kind == TelegramChatKind.channel) ...[
                      Icon(Icons.campaign_rounded, size: 15, color: subColor),
                      const SizedBox(width: 4),
                    ] else if (chat.kind == TelegramChatKind.group ||
                        chat.kind == TelegramChatKind.forum) ...[
                      Icon(Icons.groups_rounded, size: 15, color: subColor),
                      const SizedBox(width: 4),
                    ],
                    Expanded(
                      child: Text(
                        displayTitle,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.titleMedium?.copyWith(
                          color: titleColor,
                          fontWeight: hasUnread || selected
                              ? FontWeight.w700
                              : FontWeight.w600,
                        ),
                      ),
                    ),
                    if (chat.lastMessageTimeLabel != null) ...[
                      const SizedBox(width: 8),
                      Text(
                        chat.lastMessageTimeLabel!,
                        style: textTheme.labelSmall?.copyWith(
                          color: hasUnread && !selected
                              ? scheme.primary
                              : subColor,
                          fontWeight: hasUnread ? FontWeight.w700 : null,
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 3),
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        subtitleText,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.bodyMedium?.copyWith(color: subColor),
                      ),
                    ),
                    if (chat.unreadMentionCount > 0) ...[
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 6,
                          vertical: 2,
                        ),
                        decoration: ShapeDecoration(
                          color: selected
                              ? scheme.onSecondaryContainer
                              : scheme.primary,
                          shape: VenireShapeTokens.pillShape,
                        ),
                        child: Text(
                          '@',
                          style: textTheme.labelSmall?.copyWith(
                            color: selected
                                ? scheme.secondaryContainer
                                : scheme.onPrimary,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ],
                    if (hasUnread) ...[
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 7,
                          vertical: 2,
                        ),
                        decoration: ShapeDecoration(
                          color: chat.muted
                              ? scheme.surfaceContainerHighest
                              : (selected
                                    ? scheme.onSecondaryContainer
                                    : scheme.primary),
                          shape: VenireShapeTokens.pillShape,
                        ),
                        child: Text(
                          chat.unreadCount > 999
                              ? '999+'
                              : '${chat.unreadCount}',
                          style: textTheme.labelSmall?.copyWith(
                            color: chat.muted
                                ? scheme.onSurfaceVariant
                                : (selected
                                      ? scheme.secondaryContainer
                                      : scheme.onPrimary),
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ] else if (chat.pinned ||
                        chat.kind == TelegramChatKind.saved) ...[
                      const SizedBox(width: 6),
                      Icon(Icons.push_pin_outlined, size: 15, color: subColor),
                    ],
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMessageResults(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
  ) {
    if (messageResults.isEmpty) {
      return _buildEmptyOrError(
        context,
        s,
        emptyText: searchQuery.isNotEmpty ? s.noResults : s.findMessages,
      );
    }

    final chatMap = {for (final c in chats) c.id: c};
    return ListView.builder(
      padding: const EdgeInsets.fromLTRB(8, 6, 8, 16),
      itemCount: messageResults.length,
      itemBuilder: (context, index) {
        final msg = messageResults[index];
        final chat = chatMap[msg.chatId];
        final chatTitle = chat == null
            ? s.chatIdFallback(msg.chatId)
            : (chat.kind == TelegramChatKind.saved
                  ? s.savedMessages
                  : chat.title);
        final preview = msg.text.isNotEmpty
            ? msg.text
            : msg.video != null
            ? s.video
            : msg.image != null
            ? s.photo
            : s.media;
        final pos = VenireSegmentedListPosition.fromIndex(
          index,
          messageResults.length,
        );
        return VenireSegmentedListTile(
          position: pos,
          selected: selectedChatId == msg.chatId,
          onTap: sending
              ? null
              : () => onSelectChat(
                  chat ??
                      TelegramChatItem(
                        id: msg.chatId,
                        title: chatTitle,
                        kind: TelegramChatKind.group,
                      ),
                ),
          child: Row(
            children: [
              VenireExpressiveAvatar(
                label: chatTitle,
                kind: chat?.kind.toAvatarKind() ?? VenireAvatarKind.group,
                size: 40,
                seed: msg.chatId,
                selected: selectedChatId == msg.chatId,
                icon: chat?.kind == TelegramChatKind.saved
                    ? Icons.bookmark_rounded
                    : null,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      chatTitle,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      preview,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: textTheme.bodyMedium?.copyWith(
                        color: scheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
              if (msg.isMediaWork)
                IconButton(
                  tooltip: s.details,
                  icon: const Icon(Icons.info_outline_rounded),
                  onPressed: () => onOpenMessageWork(msg, (tag) {
                    searchController.text = '#$tag';
                    onSubmitSearch();
                  }),
                ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildEmptyOrError(
    BuildContext context,
    TelegramUiStrings s, {
    required String emptyText,
  }) {
    if (busy) {
      return const Center(child: CircularProgressIndicator());
    }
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
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: Theme.of(context).colorScheme.error,
                ),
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
          emptyText,
          textAlign: TextAlign.center,
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
            color: Theme.of(context).colorScheme.onSurfaceVariant,
          ),
        ),
      ),
    );
  }

  bool _matchesFilter(TelegramChatItem c, TelegramChatFilter filter) =>
      switch (filter) {
        TelegramChatFilter.all => true,
        TelegramChatFilter.direct =>
          c.kind == TelegramChatKind.user || c.kind == TelegramChatKind.saved,
        TelegramChatFilter.groups =>
          c.kind == TelegramChatKind.group || c.kind == TelegramChatKind.forum,
        TelegramChatFilter.channels => c.kind == TelegramChatKind.channel,
      };
}
