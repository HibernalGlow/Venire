import 'package:flutter/material.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shapes/venire_shapes.dart';

import '../telegram_ui_models.dart';
import '../telegram_ui_strings.dart';

part 'telegram_chat_list_search_part.dart';

enum _SearchTab { all, chats, messages, media }

/// Pingogram-replicated Material 3 Expressive chat list & global search pane.
///
/// Replicates Pingogram's two-row expressive header on `surfaceContainer`,
/// floating folder-tab pill bar inside `VenireContentSheet`, segmented pinned
/// group, vibrant harmonized avatars, rich preview cues (typing, drafts, media
/// icons, verified/scam/secret badges, read ticks, mention & unread badges),
/// and expandable Pingogram global search view.
class TelegramChatListPane extends StatefulWidget {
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
    this.initialSearchOpen = false,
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
  final void Function(
    TelegramMessageItem item,
    ValueChanged<String> onSearchTag,
  )
  onOpenMessageWork;
  final bool initialSearchOpen;
  final Widget? siteTitle;
  final VoidCallback? onLogout;
  final TelegramUiStrings? strings;

  @override
  State<TelegramChatListPane> createState() => _TelegramChatListPaneState();
}

class _TelegramChatListPaneState extends State<TelegramChatListPane> {
  late bool _searchOpen =
      widget.initialSearchOpen || widget.searchQuery.isNotEmpty;
  bool _mentionsOnly = false;
  _SearchTab _searchTab = _SearchTab.all;
  final Set<int> _localPinnedIds = <int>{};
  final Set<int> _localMutedIds = <int>{};
  final Set<int> _localReadIds = <int>{};

  void _updateState(VoidCallback fn) => setState(fn);

  @override
  void didUpdateWidget(covariant TelegramChatListPane oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.messagesMode && !oldWidget.messagesMode) {
      _searchTab = _SearchTab.messages;
    }
  }

  bool _isPinned(TelegramChatItem c) =>
      c.pinned ||
      c.kind == TelegramChatKind.saved ||
      _localPinnedIds.contains(c.id);

  bool _isMuted(TelegramChatItem c) => c.muted || _localMutedIds.contains(c.id);

  int _effectiveUnread(TelegramChatItem c) =>
      _localReadIds.contains(c.id) ? 0 : c.unreadCount;

  void _openSearch() {
    setState(() {
      _searchOpen = true;
      _searchTab = widget.messagesMode ? _SearchTab.messages : _SearchTab.all;
    });
  }

  void _closeSearch() {
    widget.searchController.clear();
    setState(() {
      _searchOpen = false;
      _searchTab = _SearchTab.all;
    });
    if (widget.messagesMode) {
      widget.onSelectMode(false);
    } else if (widget.searchQuery.isNotEmpty) {
      widget.onSubmitSearch();
    }
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.strings ?? TelegramUiStrings.of(context);
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;

    if (_searchOpen || widget.messagesMode) {
      return _buildSearchView(context, s, scheme, textTheme);
    }

    final baseChats = _mentionsOnly
        ? widget.chats.where((c) => c.unreadMentionCount > 0).toList()
        : widget.chats;
    final filteredChats = baseChats
        .where((c) => _matchesFilter(c, widget.activeFilter))
        .toList();
    final pinnedChats = filteredChats.where(_isPinned).toList();
    final regularChats = filteredChats.where((c) => !_isPinned(c)).toList();

    final unreadChatCount = widget.chats
        .where((c) => _effectiveUnread(c) > 0 && !_isMuted(c))
        .fold<int>(0, (sum, c) => sum + _effectiveUnread(c));
    final mentionChatCount = widget.chats
        .where((c) => c.unreadMentionCount > 0)
        .fold<int>(0, (sum, c) => sum + c.unreadMentionCount);

    return ColoredBox(
      color: scheme.surfaceContainer,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _buildHeader(
            context,
            s,
            scheme,
            textTheme,
            unreadCount: unreadChatCount,
            mentionCount: mentionChatCount,
          ),
          Expanded(
            child: VenireContentSheet(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (widget.chats.length > 2)
                    _buildFloatingFolderBar(context, s, scheme, textTheme),
                  Expanded(
                    child: _buildChatList(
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
    TextTheme textTheme, {
    required int unreadCount,
    required int mentionCount,
  }) {
    final actionBg = scheme.secondaryContainer.withValues(alpha: 0.72);
    final actionFg = scheme.onSecondaryContainer;

    final actionButtons = <Widget>[
      if (mentionCount > 0 || _mentionsOnly) ...[
        Badge(
          isLabelVisible: mentionCount > 0,
          backgroundColor: scheme.primary,
          textColor: scheme.onPrimary,
          label: Text(
            mentionCount > 99 ? '99+' : '$mentionCount',
            style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700),
          ),
          child: IconButton.filledTonal(
            key: const ValueKey('telegram-mentions-filter'),
            tooltip: s.mentionsAndReplies,
            onPressed: () => setState(() => _mentionsOnly = !_mentionsOnly),
            style: IconButton.styleFrom(
              backgroundColor: _mentionsOnly ? scheme.primary : actionBg,
              foregroundColor: _mentionsOnly ? scheme.onPrimary : actionFg,
              shape: const CircleBorder(),
            ),
            icon: const Icon(Icons.alternate_email_rounded, size: 20),
          ),
        ),
        const SizedBox(width: 6),
      ],
      IconButton.filledTonal(
        key: const ValueKey('telegram-open-search'),
        tooltip: s.search,
        onPressed: _openSearch,
        style: IconButton.styleFrom(
          backgroundColor: actionBg,
          foregroundColor: actionFg,
          shape: const CircleBorder(),
        ),
        icon: const Icon(Icons.search_rounded, size: 20),
      ),
      const SizedBox(width: 6),
      IconButton.filledTonal(
        key: const ValueKey('telegram-chats-refresh'),
        tooltip: s.refresh,
        onPressed: widget.onRefresh,
        style: IconButton.styleFrom(
          backgroundColor: actionBg,
          foregroundColor: actionFg,
          shape: const CircleBorder(),
        ),
        icon: const Icon(Icons.refresh_rounded, size: 20),
      ),
      if (widget.onLogout != null) ...[
        const SizedBox(width: 6),
        Tooltip(
          message: s.logout,
          child: Material(
            color: scheme.primary,
            shape: VenireShapeTokens.all(VenireShapeTokens.medium),
            clipBehavior: Clip.antiAlias,
            child: InkWell(
              key: const ValueKey('telegram-logout-button'),
              onTap: widget.sending ? null : widget.onLogout,
              child: SizedBox(
                width: 40,
                height: 40,
                child: Center(
                  child: Icon(
                    Icons.logout_rounded,
                    size: 19,
                    color: scheme.onPrimary,
                  ),
                ),
              ),
            ),
          ),
        ),
      ],
    ];

    final summaryLine = widget.chats.isEmpty
        ? null
        : (unreadCount > 0 || mentionCount > 0)
        ? Text.rich(
            TextSpan(
              children: [
                if (unreadCount > 0)
                  TextSpan(
                    text: '$unreadCount unread',
                    style: textTheme.bodyMedium?.copyWith(
                      color: scheme.primary,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                if (unreadCount > 0 && mentionCount > 0)
                  TextSpan(
                    text: ' · ',
                    style: textTheme.bodyMedium?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                if (mentionCount > 0)
                  TextSpan(
                    text: s.formatMentions(mentionCount),
                    style: textTheme.bodyMedium?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
              ],
            ),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          )
        : Text(
            s.unreadSummary(widget.chats.length, 0),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: textTheme.bodyMedium?.copyWith(
              color: scheme.onSurfaceVariant,
            ),
          );

    if (widget.siteTitle == null) {
      return Padding(
        padding: const EdgeInsets.fromLTRB(16, 12, 12, 10),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    _mentionsOnly ? s.mentionsAndReplies : s.chats,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: textTheme.headlineMedium?.copyWith(
                      fontWeight: FontWeight.w600,
                      letterSpacing: -0.5,
                      height: 1.1,
                    ),
                  ),
                  if (summaryLine != null) ...[
                    const SizedBox(height: 3),
                    summaryLine,
                  ],
                ],
              ),
            ),
            const SizedBox(width: 8),
            Row(mainAxisSize: MainAxisSize.min, children: actionButtons),
          ],
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 8, 12, 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            children: [
              Expanded(
                child: DefaultTextStyle.merge(
                  style: textTheme.titleLarge?.copyWith(
                    fontWeight: FontWeight.w600,
                  ),
                  child: widget.siteTitle!,
                ),
              ),
              ...actionButtons,
            ],
          ),
          const SizedBox(height: 6),
          Text(
            _mentionsOnly ? s.mentionsAndReplies : s.chats,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: textTheme.displaySmall?.copyWith(
              fontWeight: FontWeight.w500,
              letterSpacing: -0.6,
              height: 1.08,
            ),
          ),
          if (summaryLine != null) ...[
            const SizedBox(height: 4),
            summaryLine,
          ],
        ],
      ),
    );
  }

  Widget _buildFloatingFolderBar(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
  ) {
    int countUnreadFor(TelegramChatFilter filter) => widget.chats
        .where((c) => _matchesFilter(c, filter) && _effectiveUnread(c) > 0)
        .length;

    final entries = <(TelegramChatFilter, String)>[
      (TelegramChatFilter.all, s.allChats),
      (TelegramChatFilter.direct, s.directChats),
      (TelegramChatFilter.groups, s.groupChats),
      (TelegramChatFilter.channels, s.channels),
    ];

    return Padding(
      padding: const EdgeInsets.fromLTRB(10, 10, 10, 4),
      child: Material(
        color: scheme.surfaceContainerHigh.withValues(alpha: 0.72),
        shape: VenireShapeTokens.pillShape,
        clipBehavior: Clip.antiAlias,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 5),
          child: Row(
            children: [
              Expanded(
                child: SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      for (final (filter, label) in entries) ...[
                        _FolderTabPill(
                          label: label,
                          badgeCount: countUnreadFor(filter),
                          selected: widget.activeFilter == filter,
                          onTap: () => widget.onSelectFilter(filter),
                        ),
                        const SizedBox(width: 4),
                      ],
                    ],
                  ),
                ),
              ),
              if (widget.showModeSwitcher) ...[
                const SizedBox(width: 4),
                Tooltip(
                  message: s.messages,
                  child: Material(
                    color: Colors.transparent,
                    shape: RoundedSuperellipseBorder(
                      borderRadius: BorderRadius.circular(12),
                      side: BorderSide(color: scheme.outlineVariant, width: 1),
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: InkWell(
                      onTap: () => widget.onSelectMode(true),
                      child: SizedBox(
                        width: 36,
                        height: 36,
                        child: Icon(
                          Icons.tune_rounded,
                          size: 18,
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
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
        emptyText: widget.searchQuery.isNotEmpty ? s.noResults : s.noChats,
      );
    }

    return ListView(
      padding: const EdgeInsets.fromLTRB(8, 2, 8, 16),
      children: [
        if (pinned.isNotEmpty) ...[
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 8, 12, 6),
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
          if (regular.isNotEmpty) const SizedBox(height: 6),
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
    final selected = widget.selectedChatId == chat.id;
    final displayTitle = chat.kind == TelegramChatKind.saved
        ? s.savedMessages
        : (chat.title.isEmpty ? s.chatIdFallback(chat.id) : chat.title);
    final kindLabel = switch (chat.kind) {
      TelegramChatKind.saved =>
        chat.title.isNotEmpty ? chat.title : s.savedMessages,
      TelegramChatKind.user => s.userKind,
      TelegramChatKind.group => s.groupKind,
      TelegramChatKind.channel => s.channelKind,
      TelegramChatKind.forum => s.forumKind,
    };
    final unread = _effectiveUnread(chat);
    final muted = _isMuted(chat);
    final hasUnread = unread > 0;
    final titleColor = selected
        ? scheme.onSecondaryContainer
        : scheme.onSurface;
    final subColor = selected
        ? scheme.onSecondaryContainer.withValues(alpha: 0.78)
        : scheme.onSurfaceVariant;
    final accentColor = selected ? scheme.onSecondaryContainer : scheme.primary;

    return VenireSegmentedListTile(
      position: position,
      selected: selected,
      backgroundColor: isPinnedGroup ? scheme.surfaceContainer : scheme.surface,
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      margin: isPinnedGroup ? null : const EdgeInsets.only(bottom: 2),
      onTap: widget.sending ? null : () => widget.onSelectChat(chat),
      onLongPress: () => _showChatRowMenu(context, s, chat),
      child: Row(
        children: [
          VenireExpressiveAvatar(
            label: displayTitle,
            kind: chat.kind.toAvatarKind(),
            seed: chat.id,
            selected: selected,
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
                    Expanded(
                      child: Row(
                        children: [
                          if (chat.secret) ...[
                            Icon(
                              Icons.lock_outline_rounded,
                              size: 15,
                              color: accentColor,
                            ),
                            const SizedBox(width: 4),
                          ] else if (chat.kind == TelegramChatKind.channel) ...[
                            Icon(
                              Icons.campaign_outlined,
                              size: 16,
                              color: subColor,
                            ),
                            const SizedBox(width: 4),
                          ] else if (chat.kind == TelegramChatKind.group ||
                              chat.kind == TelegramChatKind.forum) ...[
                            Icon(
                              Icons.groups_outlined,
                              size: 16,
                              color: subColor,
                            ),
                            const SizedBox(width: 4),
                          ],
                          Flexible(
                            child: Text(
                              displayTitle,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: textTheme.titleMedium?.copyWith(
                                color: titleColor,
                                fontWeight: hasUnread || selected
                                    ? FontWeight.w600
                                    : FontWeight.w500,
                              ),
                            ),
                          ),
                          if (chat.verified) ...[
                            const SizedBox(width: 4),
                            Icon(
                              Icons.verified_rounded,
                              size: 16,
                              color: accentColor,
                            ),
                          ],
                          if (chat.scam) ...[
                            const SizedBox(width: 6),
                            Text(
                              s.scamBadge,
                              style: textTheme.labelSmall?.copyWith(
                                color: scheme.error,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                    if (chat.lastMessageFailed) ...[
                      const SizedBox(width: 6),
                      Icon(
                        Icons.error_outline_rounded,
                        size: 16,
                        color: scheme.error,
                      ),
                    ] else if (chat.lastMessageOutgoing) ...[
                      const SizedBox(width: 6),
                      Icon(
                        chat.lastMessageRead
                            ? Icons.done_all_rounded
                            : Icons.done_rounded,
                        size: 15,
                        color: accentColor,
                      ),
                    ],
                    if (chat.lastMessageTimeLabel != null) ...[
                      const SizedBox(width: 4),
                      Text(
                        chat.lastMessageTimeLabel!,
                        style: textTheme.labelSmall?.copyWith(
                          color: hasUnread && !muted && !selected
                              ? scheme.primary
                              : subColor,
                          fontWeight: hasUnread ? FontWeight.w600 : null,
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 3),
                Row(
                  children: [
                    Expanded(
                      child: _buildPreviewLine(
                        s,
                        scheme,
                        textTheme,
                        chat,
                        kindLabel: kindLabel,
                        subColor: subColor,
                        accentColor: accentColor,
                      ),
                    ),
                    if (chat.unreadMentionCount > 0) ...[
                      const SizedBox(width: 6),
                      Container(
                        width: 22,
                        height: 22,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          color: selected
                              ? scheme.onSecondaryContainer
                              : scheme.primary,
                          shape: BoxShape.circle,
                        ),
                        child: Text(
                          '@',
                          style: textTheme.labelSmall?.copyWith(
                            color: selected
                                ? scheme.secondaryContainer
                                : scheme.onPrimary,
                            fontWeight: FontWeight.w700,
                            height: 1,
                          ),
                        ),
                      ),
                    ],
                    if (hasUnread) ...[
                      const SizedBox(width: 6),
                      Container(
                        constraints: const BoxConstraints(minWidth: 22),
                        padding: const EdgeInsets.symmetric(
                          horizontal: 7,
                          vertical: 2.5,
                        ),
                        alignment: Alignment.center,
                        decoration: ShapeDecoration(
                          color: muted
                              ? (selected
                                    ? scheme.onSecondaryContainer
                                    : scheme.surfaceContainerHighest)
                              : (selected
                                    ? scheme.onSecondaryContainer
                                    : scheme.primary),
                          shape: VenireShapeTokens.pillShape,
                        ),
                        child: Text(
                          unread > 999 ? '999+' : '$unread',
                          style: textTheme.labelSmall?.copyWith(
                            color: muted
                                ? (selected
                                      ? scheme.secondaryContainer
                                      : scheme.onSurfaceVariant)
                                : (selected
                                      ? scheme.secondaryContainer
                                      : scheme.onPrimary),
                            fontWeight: FontWeight.w700,
                            fontFeatures: const [FontFeature.tabularFigures()],
                          ),
                        ),
                      ),
                    ] else if (_isPinned(chat)) ...[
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

  Widget _buildPreviewLine(
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
    TelegramChatItem chat, {
    required String kindLabel,
    required Color subColor,
    required Color accentColor,
  }) {
    if (chat.typing) {
      return Text(
        chat.typingLabel ?? s.typingLabel,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: textTheme.bodyMedium?.copyWith(
          color: accentColor,
          fontWeight: FontWeight.w500,
        ),
      );
    }
    if (chat.draftText != null && chat.draftText!.isNotEmpty) {
      return Text.rich(
        TextSpan(
          children: [
            TextSpan(
              text: '${s.draftPrefix} ',
              style: textTheme.bodyMedium?.copyWith(
                color: scheme.error,
                fontWeight: FontWeight.w600,
              ),
            ),
            TextSpan(
              text: chat.draftText!,
              style: textTheme.bodyMedium?.copyWith(color: subColor),
            ),
          ],
        ),
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
      );
    }

    final previewText = chat.lastMessagePreview?.isNotEmpty == true
        ? chat.lastMessagePreview!
        : chat.kind == TelegramChatKind.saved
        ? kindLabel
        : (chat.username != null && chat.username!.isNotEmpty
              ? '$kindLabel · @${chat.username}'
              : kindLabel);

    final mediaIcon = switch (chat.lastMessageMediaKind) {
      TelegramPreviewMediaKind.photo => Icons.image_outlined,
      TelegramPreviewMediaKind.video => Icons.videocam_outlined,
      TelegramPreviewMediaKind.file => Icons.description_outlined,
      TelegramPreviewMediaKind.link => Icons.link_rounded,
      TelegramPreviewMediaKind.voice => Icons.mic_none_rounded,
      null => null,
    };

    return Row(
      children: [
        if (mediaIcon != null) ...[
          Icon(mediaIcon, size: 15, color: subColor),
          const SizedBox(width: 4),
        ],
        Expanded(
          child: chat.lastMessageOutgoing
              ? Text.rich(
                  TextSpan(
                    children: [
                      TextSpan(
                        text: '${s.youPrefix} ',
                        style: textTheme.bodyMedium?.copyWith(
                          color: scheme.onSurface,
                        ),
                      ),
                      TextSpan(
                        text: previewText,
                        style: textTheme.bodyMedium?.copyWith(
                          color: chat.lastMessageFailed
                              ? scheme.error
                              : subColor,
                        ),
                      ),
                    ],
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                )
              : Text(
                  previewText,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: textTheme.bodyMedium?.copyWith(
                    color: chat.lastMessageFailed ? scheme.error : subColor,
                  ),
                ),
        ),
      ],
    );
  }

  Future<void> _showChatRowMenu(
    BuildContext context,
    TelegramUiStrings s,
    TelegramChatItem chat,
  ) async {
    final pinned = _isPinned(chat);
    final muted = _isMuted(chat);
    final unread = _effectiveUnread(chat);
    await showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(12, 0, 12, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (unread > 0)
                ListTile(
                  leading: const Icon(Icons.done_all_rounded),
                  title: Text(s.markReadAction),
                  onTap: () {
                    setState(() => _localReadIds.add(chat.id));
                    Navigator.of(ctx).pop();
                  },
                ),
              ListTile(
                leading: Icon(
                  pinned ? Icons.push_pin_rounded : Icons.push_pin_outlined,
                ),
                title: Text(pinned ? s.unpinAction : s.pinAction),
                onTap: () {
                  setState(() {
                    if (_localPinnedIds.contains(chat.id)) {
                      _localPinnedIds.remove(chat.id);
                    } else {
                      _localPinnedIds.add(chat.id);
                    }
                  });
                  Navigator.of(ctx).pop();
                },
              ),
              ListTile(
                leading: Icon(
                  muted
                      ? Icons.notifications_active_outlined
                      : Icons.notifications_off_outlined,
                ),
                title: Text(muted ? s.unmuteAction : s.muteAction),
                onTap: () {
                  setState(() {
                    if (_localMutedIds.contains(chat.id)) {
                      _localMutedIds.remove(chat.id);
                    } else {
                      _localMutedIds.add(chat.id);
                    }
                  });
                  Navigator.of(ctx).pop();
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildEmptyOrError(
    BuildContext context,
    TelegramUiStrings s, {
    required String emptyText,
  }) {
    if (widget.busy) {
      return const Center(child: CircularProgressIndicator());
    }
    if (widget.error != null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                widget.error!,
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.bodyMedium
                    ?.copyWith(color: Theme.of(context).colorScheme.error),
              ),
              const SizedBox(height: 12),
              FilledButton.tonal(
                onPressed: widget.onRefresh,
                child: Text(s.retry),
              ),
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
          style: Theme.of(context).textTheme.bodyMedium
              ?.copyWith(color: Theme.of(context).colorScheme.onSurfaceVariant),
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
