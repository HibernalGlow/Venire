part of 'telegram_chat_list_pane.dart';

extension _TelegramChatListSearchExt on _TelegramChatListPaneState {
  Widget _buildSearchView(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
  ) {
    final query = widget.searchController.text.trim();
    final lower = query.toLowerCase();
    final matchedChats = query.isEmpty
        ? widget.chats
        : widget.chats.where((c) {
            return c.title.toLowerCase().contains(lower) ||
                (c.username?.toLowerCase().contains(lower) ?? false) ||
                (c.lastMessagePreview?.toLowerCase().contains(lower) ?? false);
          }).toList();
    final recentPeople = widget.chats
        .where((c) => c.kind == TelegramChatKind.user)
        .take(8)
        .toList();
    final showChatsSection =
        _searchTab == _SearchTab.all || _searchTab == _SearchTab.chats;
    final showMessagesSection =
        _searchTab == _SearchTab.all ||
        _searchTab == _SearchTab.messages ||
        _searchTab == _SearchTab.media;
    final displayedMessages = _searchTab == _SearchTab.media
        ? widget.messageResults.where((m) => m.isMediaWork).toList()
        : widget.messageResults;

    return ColoredBox(
      color: scheme.surfaceContainer,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 10, 12, 8),
            child: Material(
              color: scheme.surfaceContainerHigh,
              shape: VenireShapeTokens.pillShape,
              clipBehavior: Clip.antiAlias,
              child: SizedBox(
                height: 48,
                child: Row(
                  children: [
                    IconButton(
                      key: const ValueKey('telegram-search-back'),
                      tooltip: MaterialLocalizations.of(context)
                          .backButtonTooltip,
                      onPressed: _closeSearch,
                      icon: const Icon(Icons.arrow_back_rounded, size: 21),
                    ),
                    Expanded(
                      child: TextField(
                        key: const ValueKey('telegram-search-input'),
                        controller: widget.searchController,
                        textInputAction: TextInputAction.search,
                        onChanged: (_) => _updateState(() {}),
                        onSubmitted: (_) => widget.onSubmitSearch(),
                        decoration: InputDecoration(
                          hintText: widget.messagesMode
                              ? s.findMessages
                              : s.findChats,
                          border: InputBorder.none,
                          enabledBorder: InputBorder.none,
                          focusedBorder: InputBorder.none,
                          isDense: true,
                        ),
                      ),
                    ),
                    if (query.isNotEmpty)
                      IconButton(
                        tooltip: MaterialLocalizations.of(context)
                            .closeButtonTooltip,
                        onPressed: () {
                          widget.searchController.clear();
                          _updateState(() {});
                          widget.onSubmitSearch();
                        },
                        icon: const Icon(Icons.close_rounded, size: 20),
                      )
                    else
                      IconButton(
                        tooltip: s.search,
                        onPressed: widget.onSubmitSearch,
                        icon: const Icon(Icons.search_rounded, size: 20),
                      ),
                    if (widget.messagesMode &&
                        query.isNotEmpty &&
                        widget.onSaveSearchAsBubble != null)
                      IconButton.filledTonal(
                        key: const ValueKey('telegram-save-search-bubble'),
                        tooltip: s.saveSearchAsBubble,
                        onPressed: () =>
                            widget.onSaveSearchAsBubble!(query, null),
                        icon: const Icon(Icons.bookmark_add_outlined, size: 20),
                      ),
                  ],
                ),
              ),
            ),
          ),
          if (recentPeople.isNotEmpty)
            SizedBox(
              height: 82,
              child: ListView.separated(
                padding: const EdgeInsets.symmetric(horizontal: 14),
                scrollDirection: Axis.horizontal,
                itemCount: recentPeople.length,
                separatorBuilder: (_, _) => const SizedBox(width: 12),
                itemBuilder: (context, idx) {
                  final person = recentPeople[idx];
                  return InkWell(
                    borderRadius: BorderRadius.circular(14),
                    onTap: () => widget.onSelectChat(person),
                    child: SizedBox(
                      width: 64,
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          VenireExpressiveAvatar(
                            label: person.title,
                            kind: person.kind.toAvatarKind(),
                            size: 48,
                            seed: person.id,
                            online: person.online,
                            image: person.avatarBytes == null
                                ? null
                                : Image.memory(
                                    person.avatarBytes!,
                                    fit: BoxFit.cover,
                                  ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            person.title,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            textAlign: TextAlign.center,
                            style: textTheme.labelSmall?.copyWith(
                              color: scheme.onSurface,
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 4, 12, 10),
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  for (final (tab, label) in <(_SearchTab, String)>[
                    (_SearchTab.all, s.searchAllFilter),
                    (_SearchTab.chats, s.chats),
                    (
                      _SearchTab.messages,
                      displayedMessages.isNotEmpty
                          ? '${s.messages} ${displayedMessages.length}'
                          : s.messages,
                    ),
                    (_SearchTab.media, s.searchMediaFilter),
                  ]) ...[
                    _SearchFilterChip(
                      label: label,
                      selected: _searchTab == tab,
                      onTap: () {
                        _updateState(() => _searchTab = tab);
                        if (tab == _SearchTab.messages &&
                            !widget.messagesMode) {
                          widget.onSelectMode(true);
                        } else if (tab == _SearchTab.chats &&
                            widget.messagesMode) {
                          widget.onSelectMode(false);
                        }
                      },
                    ),
                    const SizedBox(width: 8),
                  ],
                ],
              ),
            ),
          ),
          Expanded(
            child: VenireContentSheet(
              backgroundColor: scheme.surfaceContainerLow,
              child: ListView(
                padding: const EdgeInsets.fromLTRB(12, 10, 12, 20),
                children: [
                  if (showChatsSection && matchedChats.isNotEmpty) ...[
                    _SectionHeading(label: s.chats),
                    for (int i = 0; i < matchedChats.length; i++)
                      _buildSearchChatRow(
                        context,
                        s,
                        scheme,
                        textTheme,
                        matchedChats[i],
                        position: VenireSegmentedListPosition.fromIndex(
                          i,
                          matchedChats.length,
                        ),
                      ),
                    const SizedBox(height: 12),
                  ],
                  if (showMessagesSection) ...[
                    if (displayedMessages.isNotEmpty) ...[
                      _SectionHeading(label: s.messages),
                      for (int i = 0; i < displayedMessages.length; i++)
                        _buildMessageResultRow(
                          context,
                          s,
                          scheme,
                          textTheme,
                          displayedMessages[i],
                          query: query,
                          position: VenireSegmentedListPosition.fromIndex(
                            i,
                            displayedMessages.length,
                          ),
                        ),
                    ] else if (!showChatsSection || matchedChats.isEmpty)
                      Padding(
                        padding: const EdgeInsets.only(top: 40),
                        child: _buildEmptyOrError(
                          context,
                          s,
                          emptyText: query.isNotEmpty
                              ? s.noResults
                              : s.findMessages,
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
  }

  Widget _buildSearchChatRow(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
    TelegramChatItem chat, {
    required VenireSegmentedListPosition position,
  }) {
    final displayTitle = chat.kind == TelegramChatKind.saved
        ? s.savedMessages
        : (chat.title.isEmpty ? s.chatIdFallback(chat.id) : chat.title);
    final subtitle = chat.username != null && chat.username!.isNotEmpty
        ? '@${chat.username}'
        : (chat.subtitle ?? chat.lastMessagePreview ?? '');
    return VenireSegmentedListTile(
      position: position,
      selected: widget.selectedChatId == chat.id,
      backgroundColor: scheme.surface,
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      onTap: widget.sending ? null : () => widget.onSelectChat(chat),
      child: Row(
        children: [
          VenireExpressiveAvatar(
            label: displayTitle,
            kind: chat.kind.toAvatarKind(),
            size: 40,
            seed: chat.id,
            online: chat.online,
            image: chat.avatarBytes == null
                ? null
                : Image.memory(chat.avatarBytes!, fit: BoxFit.cover),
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
                    Flexible(
                      child: Text(
                        displayTitle,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.titleSmall?.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                    if (chat.verified) ...[
                      const SizedBox(width: 4),
                      Icon(
                        Icons.verified_rounded,
                        size: 15,
                        color: scheme.primary,
                      ),
                    ],
                    if (_isMuted(chat)) ...[
                      const SizedBox(width: 4),
                      Icon(
                        Icons.notifications_off_outlined,
                        size: 14,
                        color: scheme.onSurfaceVariant,
                      ),
                    ],
                  ],
                ),
                if (subtitle.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(
                    subtitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: textTheme.bodySmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ],
            ),
          ),
          Icon(
            Icons.chevron_right_rounded,
            size: 18,
            color: scheme.onSurfaceVariant,
          ),
        ],
      ),
    );
  }

  Widget _buildMessageResultRow(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
    TelegramMessageItem msg, {
    required String query,
    required VenireSegmentedListPosition position,
  }) {
    final chatMap = {for (final c in widget.chats) c.id: c};
    final chat = chatMap[msg.chatId];
    final chatTitle = chat != null
        ? (chat.kind == TelegramChatKind.saved ? s.savedMessages : chat.title)
        : (msg.senderName?.isNotEmpty == true
              ? msg.senderName!
              : s.chatIdFallback(msg.chatId));
    final preview = msg.text.isNotEmpty
        ? msg.text
        : msg.video != null
        ? s.video
        : msg.image != null
        ? s.photo
        : s.media;
    return VenireSegmentedListTile(
      position: position,
      selected: widget.selectedChatId == msg.chatId,
      backgroundColor: scheme.surface,
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      onTap: widget.sending
          ? null
          : () => widget.onSelectChat(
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
            selected: widget.selectedChatId == msg.chatId,
            image: chat?.avatarBytes == null
                ? null
                : Image.memory(chat!.avatarBytes!, fit: BoxFit.cover),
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
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 2),
                _HighlightedSnippet(
                  text: preview,
                  query: query,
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
              onPressed: () => widget.onOpenMessageWork(msg, (tag) {
                widget.searchController.text = '#$tag';
                widget.onSubmitSearch();
              }),
            ),
        ],
      ),
    );
  }
}

class _FolderTabPill extends StatelessWidget {
  const _FolderTabPill({
    required this.label,
    required this.badgeCount,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final int badgeCount;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    return Material(
      color: selected ? scheme.secondaryContainer : Colors.transparent,
      shape: VenireShapeTokens.pillShape,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                label,
                style: textTheme.labelLarge?.copyWith(
                  color: selected
                      ? scheme.onSecondaryContainer
                      : scheme.onSurfaceVariant,
                  fontWeight: selected ? FontWeight.w600 : FontWeight.w500,
                ),
              ),
              if (badgeCount > 0) ...[
                const SizedBox(width: 6),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 6,
                    vertical: 1.5,
                  ),
                  decoration: ShapeDecoration(
                    color: selected
                        ? scheme.onSecondaryContainer
                        : scheme.primary,
                    shape: VenireShapeTokens.pillShape,
                  ),
                  child: Text(
                    badgeCount > 99 ? '99+' : '$badgeCount',
                    style: textTheme.labelSmall?.copyWith(
                      color: selected
                          ? scheme.secondaryContainer
                          : scheme.onPrimary,
                      fontWeight: FontWeight.w700,
                      fontSize: 10.5,
                      fontFeatures: const [FontFeature.tabularFigures()],
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _SearchFilterChip extends StatelessWidget {
  const _SearchFilterChip({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    return Material(
      color: selected ? scheme.primary : Colors.transparent,
      shape: RoundedSuperellipseBorder(
        borderRadius: BorderRadius.circular(999),
        side: selected
            ? BorderSide.none
            : BorderSide(color: scheme.outlineVariant),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 7),
          child: Text(
            label,
            style: textTheme.labelLarge?.copyWith(
              color: selected ? scheme.onPrimary : scheme.onSurface,
              fontWeight: selected ? FontWeight.w600 : FontWeight.w500,
            ),
          ),
        ),
      ),
    );
  }
}

class _SectionHeading extends StatelessWidget {
  const _SectionHeading({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.fromLTRB(8, 4, 8, 8),
      child: Text(
        label,
        style: textTheme.titleSmall?.copyWith(
          color: scheme.primary,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }
}

class _HighlightedSnippet extends StatelessWidget {
  const _HighlightedSnippet({
    required this.text,
    required this.query,
    this.style,
  });

  final String text;
  final String query;
  final TextStyle? style;

  @override
  Widget build(BuildContext context) {
    if (query.isEmpty) {
      return Text(
        text,
        maxLines: 2,
        overflow: TextOverflow.ellipsis,
        style: style,
      );
    }
    final scheme = Theme.of(context).colorScheme;
    final lowerText = text.toLowerCase();
    final lowerQuery = query.toLowerCase();
    final idx = lowerText.indexOf(lowerQuery);
    if (idx < 0) {
      return Text(
        text,
        maxLines: 2,
        overflow: TextOverflow.ellipsis,
        style: style,
      );
    }
    return Text.rich(
      TextSpan(
        style: style,
        children: [
          if (idx > 0) TextSpan(text: text.substring(0, idx)),
          WidgetSpan(
            alignment: PlaceholderAlignment.middle,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
              decoration: BoxDecoration(
                color: scheme.primaryContainer,
                borderRadius: BorderRadius.circular(6),
              ),
              child: Text(
                text.substring(idx, idx + query.length),
                style: style?.copyWith(
                  color: scheme.onPrimaryContainer,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ),
          if (idx + query.length < text.length)
            TextSpan(text: text.substring(idx + query.length)),
        ],
      ),
      maxLines: 2,
      overflow: TextOverflow.ellipsis,
    );
  }
}
