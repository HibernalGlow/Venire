import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:venire_design_system/venire_design_system.dart';
import 'package:venire_shapes/venire_shapes.dart';

import '../telegram_link_utils.dart';
import '../telegram_ui_models.dart';
import '../telegram_ui_strings.dart';

part 'telegram_conversation_widgets_part.dart';
part 'telegram_conversation_history_part.dart';

/// Builder for custom inline media preview inside a message bubble (e.g. host
/// image cache / spoiler / video poster renderer).
typedef TelegramMessageMediaBuilder = Widget? Function(
  BuildContext context,
  TelegramMessageItem item,
  VoidCallback openWork,
);

/// Custom body builder for Waterfall or Feed browsing modes over media works.
typedef TelegramMediaGalleryBuilder = Widget Function(
  BuildContext context,
  List<TelegramMessageItem> mediaItems,
  void Function(TelegramMessageItem item) openWork,
  void Function(String tag) searchTag,
);

/// Pingogram-replicated Material 3 Expressive conversation pane.
class TelegramConversationPane extends StatefulWidget {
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
    this.onToggleReaction,
    this.onBookmarkMessage,
    this.onDownloadDocument,
    this.onVoiceAction,
    this.onAttachAction,
    this.onOpenLink,
    this.onTapMention,
    this.typingIndicatorLabel,
    this.typingIndicatorAvatarLabel,
    this.showJumpToBottomOverride,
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
  final void Function(
    TelegramMessageItem item,
    ValueChanged<String> onSearchTag,
  )
  onOpenWork;
  final TelegramConversationViewMode viewMode;
  final ValueChanged<TelegramConversationViewMode>? onViewModeChanged;
  final Widget? topBarOverride;
  final TelegramMediaGalleryBuilder? waterfallBuilder;
  final TelegramMediaGalleryBuilder? feedBuilder;
  final VoidCallback? onBack;
  final TelegramMessageMediaBuilder? mediaBuilder;
  final void Function(TelegramMessageItem item, String emoji)? onToggleReaction;
  final ValueChanged<TelegramMessageItem>? onBookmarkMessage;
  final ValueChanged<TelegramMessageItem>? onDownloadDocument;
  final VoidCallback? onVoiceAction;
  final VoidCallback? onAttachAction;
  final ValueChanged<String>? onOpenLink;
  final ValueChanged<String>? onTapMention;
  final String? typingIndicatorLabel;
  final String? typingIndicatorAvatarLabel;
  final bool? showJumpToBottomOverride;
  final TelegramUiStrings? strings;

  @override
  State<TelegramConversationPane> createState() =>
      _TelegramConversationPaneState();
}

class _TelegramConversationPaneState extends State<TelegramConversationPane> {
  bool _pinnedDismissed = false;
  int _pinnedCursor = 0;
  bool _showEmojiBar = false;
  bool _showJumpToBottom = false;
  TelegramMessageItem? _replyingTo;
  final Map<int, List<TelegramMessageReaction>> _localReactions = {};
  final Set<int> _bookmarkedIds = {};

  @override
  void initState() {
    super.initState();
    widget.scrollController.addListener(_onScroll);
  }

  @override
  void didUpdateWidget(covariant TelegramConversationPane oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.scrollController != widget.scrollController) {
      oldWidget.scrollController.removeListener(_onScroll);
      widget.scrollController.addListener(_onScroll);
    }
    if (oldWidget.chat.id != widget.chat.id) {
      _pinnedDismissed = false;
      _pinnedCursor = 0;
      _showEmojiBar = false;
      _replyingTo = null;
      _localReactions.clear();
    }
  }

  @override
  void dispose() {
    widget.scrollController.removeListener(_onScroll);
    super.dispose();
  }

  void _onScroll() {
    if (!widget.scrollController.hasClients) return;
    final show = widget.scrollController.offset > 220;
    if (show != _showJumpToBottom) {
      setState(() => _showJumpToBottom = show);
    }
  }

  List<TelegramMessageReaction> _reactionsFor(TelegramMessageItem item) =>
      _localReactions[item.id] ?? item.reactions;

  void _toggleReaction(TelegramMessageItem item, String emoji) {
    if (widget.onToggleReaction != null) {
      widget.onToggleReaction!(item, emoji);
      return;
    }
    final current = List<TelegramMessageReaction>.from(_reactionsFor(item));
    final idx = current.indexWhere((r) => r.emoji == emoji);
    if (idx >= 0) {
      final r = current[idx];
      final nextCount = r.chosen ? r.count - 1 : r.count + 1;
      if (nextCount <= 0) {
        current.removeAt(idx);
      } else {
        current[idx] = TelegramMessageReaction(
          emoji: r.emoji,
          count: nextCount,
          chosen: !r.chosen,
        );
      }
    } else {
      current.add(
        TelegramMessageReaction(emoji: emoji, count: 1, chosen: true),
      );
    }
    setState(() => _localReactions[item.id] = current);
  }

  void _insertEmoji(String emoji) {
    final text = widget.draftController.text;
    final sel = widget.draftController.selection;
    final start = sel.isValid ? sel.start : text.length;
    final end = sel.isValid ? sel.end : text.length;
    final updated = text.replaceRange(start, end, emoji);
    widget.draftController.value = TextEditingValue(
      text: updated,
      selection: TextSelection.collapsed(offset: start + emoji.length),
    );
    widget.onDraftChanged(updated);
  }

  void _handleSend() {
    if (widget.busy || widget.sending) return;
    setState(() {
      _replyingTo = null;
      _showEmojiBar = false;
    });
    widget.onSend();
  }

  Future<void> _showMessageActions(
    BuildContext context,
    TelegramUiStrings s,
    TelegramMessageItem item,
    VoidCallback openWork,
  ) async {
    final scheme = Theme.of(context).colorScheme;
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
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                children: [
                  for (final emoji in const ['👍', '❤️', '🔥', '😂', '🎉'])
                    InkWell(
                      borderRadius: BorderRadius.circular(999),
                      onTap: () {
                        Navigator.of(ctx).pop();
                        _toggleReaction(item, emoji);
                      },
                      child: Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: scheme.surfaceContainerHigh,
                          shape: BoxShape.circle,
                        ),
                        child: Text(
                          emoji,
                          style: const TextStyle(fontSize: 22),
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(height: 12),
              ListTile(
                leading: const Icon(Icons.reply_rounded),
                title: Text(s.replyAction),
                onTap: () {
                  Navigator.of(ctx).pop();
                  setState(() => _replyingTo = item);
                },
              ),
              if (item.text.isNotEmpty)
                ListTile(
                  leading: const Icon(Icons.copy_rounded),
                  title: Text(s.copyTextAction),
                  onTap: () {
                    Navigator.of(ctx).pop();
                    Clipboard.setData(ClipboardData(text: item.text));
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text(s.copiedNotice),
                        duration: const Duration(seconds: 2),
                      ),
                    );
                  },
                ),
              ListTile(
                leading: Icon(
                  _bookmarkedIds.contains(item.id)
                      ? Icons.bookmark_rounded
                      : Icons.bookmark_border_rounded,
                ),
                title: Text(s.bookmarkAction),
                onTap: () {
                  Navigator.of(ctx).pop();
                  if (widget.onBookmarkMessage != null) {
                    widget.onBookmarkMessage!(item);
                  } else {
                    setState(() {
                      if (!_bookmarkedIds.add(item.id)) {
                        _bookmarkedIds.remove(item.id);
                      }
                    });
                  }
                },
              ),
              if (item.isMediaWork)
                ListTile(
                  leading: const Icon(Icons.info_outline_rounded),
                  title: Text(s.details),
                  onTap: () {
                    Navigator.of(ctx).pop();
                    openWork();
                  },
                ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.strings ?? TelegramUiStrings.of(context);
    final scheme = Theme.of(context).colorScheme;
    final textTheme = Theme.of(context).textTheme;
    final showComposer =
        !widget.searching &&
        widget.viewMode == TelegramConversationViewMode.chat;

    final pinnedItems = widget.messages.where((m) => m.pinned).toList();
    final hasPinnedBar =
        !_pinnedDismissed &&
        !widget.searching &&
        widget.viewMode == TelegramConversationViewMode.chat &&
        (pinnedItems.isNotEmpty ||
            (widget.chat.pinnedMessagePreview?.isNotEmpty == true));

    final pinnedTotal = pinnedItems.isNotEmpty
        ? pinnedItems.length
        : (widget.chat.pinnedMessageCount > 0
              ? widget.chat.pinnedMessageCount
              : 1);
    final pinnedIndex = pinnedItems.isNotEmpty
        ? (_pinnedCursor % pinnedItems.length)
        : widget.chat.pinnedMessageIndex;
    final pinnedPreview = pinnedItems.isNotEmpty
        ? pinnedItems[pinnedIndex].text
        : (widget.chat.pinnedMessagePreview ?? '');

    final showJump =
        (widget.showJumpToBottomOverride ?? _showJumpToBottom) &&
        widget.viewMode == TelegramConversationViewMode.chat &&
        !widget.searching;

    return ColoredBox(
      color: scheme.surfaceContainer,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          widget.topBarOverride ?? _buildTopBar(context, s, scheme, textTheme),
          Expanded(
            child: VenireContentSheet(
              child: Stack(
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      if (widget.searching)
                        Padding(
                          padding: const EdgeInsets.fromLTRB(12, 12, 12, 6),
                          child: VenireSearchField(
                            controller: widget.searchController,
                            onSubmit: widget.onSubmitSearch,
                            hintText: s.findInChat,
                            submitLabel: s.search,
                          ),
                        ),
                      if (hasPinnedBar)
                        _PinnedMessageCard(
                          title: s.pinnedBarTitle,
                          preview: pinnedPreview,
                          totalCount: pinnedTotal,
                          currentIndex: pinnedIndex,
                          onTap: () {
                            if (pinnedItems.length > 1) {
                              setState(() => _pinnedCursor++);
                            }
                          },
                          onDismiss: () =>
                              setState(() => _pinnedDismissed = true),
                        ),
                      Expanded(
                        child: switch (widget.viewMode) {
                          TelegramConversationViewMode.chat => _buildHistory(
                            context,
                            s,
                            scheme,
                            textTheme,
                          ),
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
                  if (showJump)
                    Positioned(
                      right: 16,
                      bottom: showComposer ? 84 : 18,
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          if (widget.chat.unreadMentionCount > 0) ...[
                            Badge(
                              label: Text('${widget.chat.unreadMentionCount}'),
                              backgroundColor: scheme.primary,
                              textColor: scheme.onPrimary,
                              child: IconButton.filledTonal(
                                tooltip: s.mentionsAndReplies,
                                onPressed: () {},
                                style: IconButton.styleFrom(
                                  backgroundColor: scheme.surfaceContainerHigh,
                                  foregroundColor: scheme.onSurface,
                                  shape: const CircleBorder(),
                                ),
                                icon: const Icon(
                                  Icons.alternate_email_rounded,
                                  size: 20,
                                ),
                              ),
                            ),
                            const SizedBox(height: 8),
                          ],
                          IconButton.filledTonal(
                            tooltip: s.jumpToBottom,
                            onPressed: () {
                              if (widget.scrollController.hasClients) {
                                widget.scrollController.animateTo(
                                  0,
                                  duration: const Duration(milliseconds: 260),
                                  curve: Curves.easeOutCubic,
                                );
                              }
                            },
                            style: IconButton.styleFrom(
                              backgroundColor: scheme.surfaceContainerHigh,
                              foregroundColor: scheme.onSurface,
                              shape: const CircleBorder(),
                            ),
                            icon: const Icon(
                              Icons.keyboard_arrow_down_rounded,
                              size: 22,
                            ),
                          ),
                        ],
                      ),
                    ),
                  if (showComposer)
                    Positioned(
                      left: 0,
                      right: 0,
                      bottom: 0,
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          if (widget.sendError != null)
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
                                    widget.sendError!,
                                    style: textTheme.labelMedium?.copyWith(
                                      color: scheme.onErrorContainer,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          if (_showEmojiBar)
                            _EmojiPickerBar(onSelected: _insertEmoji),
                          VenireFloatingComposer(
                            fieldKey: const ValueKey('telegram-compose'),
                            controller: widget.draftController,
                            hintText: s.composeHint,
                            sendTooltip: s.send,
                            enabled: !widget.sending,
                            busy: widget.sending,
                            onChanged: widget.onDraftChanged,
                            onSend: widget.busy || widget.sending
                                ? null
                                : _handleSend,
                            leading: IconButton(
                              tooltip: s.emojiTooltip,
                              onPressed: widget.sending
                                  ? null
                                  : () => setState(
                                      () => _showEmojiBar = !_showEmojiBar,
                                    ),
                              icon: Icon(
                                _showEmojiBar
                                    ? Icons.keyboard_rounded
                                    : Icons.sentiment_satisfied_alt_rounded,
                                size: 22,
                                color: _showEmojiBar
                                    ? scheme.primary
                                    : scheme.onSurfaceVariant,
                              ),
                            ),
                            trailing: IconButton(
                              tooltip: s.attachTooltip,
                              onPressed: widget.sending
                                  ? null
                                  : (widget.onAttachAction ?? () {}),
                              icon: Icon(
                                Icons.add_circle_outline_rounded,
                                size: 22,
                                color: scheme.onSurfaceVariant,
                              ),
                            ),
                            emptyActionIcon: Icons.mic_none_rounded,
                            emptyActionTooltip: s.voiceTooltip,
                            onEmptyAction: widget.onVoiceAction ?? () {},
                            topBanner: _replyingTo == null
                                ? null
                                : _buildReplyBanner(
                                    context,
                                    s,
                                    scheme,
                                    textTheme,
                                    _replyingTo!,
                                  ),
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

  Widget _buildReplyBanner(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
    TelegramMessageItem target,
  ) {
    final sender = _senderLabel(s, target);
    return Material(
      color: scheme.surfaceContainerHigh,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 8, 8, 8),
        child: Row(
          children: [
            Icon(Icons.reply_rounded, size: 18, color: scheme.primary),
            const SizedBox(width: 8),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    s.formatReplyingTo(sender),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: textTheme.labelMedium?.copyWith(
                      color: scheme.primary,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Text(
                    target.text.isNotEmpty ? target.text : s.media,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: textTheme.bodySmall?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
            IconButton(
              padding: EdgeInsets.zero,
              constraints: const BoxConstraints(minWidth: 28, minHeight: 28),
              iconSize: 18,
              onPressed: () => setState(() => _replyingTo = null),
              icon: const Icon(Icons.close_rounded),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTopBar(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
    TextTheme textTheme,
  ) {
    final chat = widget.chat;
    final displayTitle = chat.kind == TelegramChatKind.saved
        ? s.savedMessages
        : (chat.title.isEmpty ? s.chatIdFallback(chat.id) : chat.title);
    final rawSubtitle = chat.subtitle?.isNotEmpty == true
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
          if (!widget.wide && widget.onBack != null) ...[
            IconButton.filledTonal(
              tooltip: MaterialLocalizations.of(context).backButtonTooltip,
              onPressed: widget.sending ? null : widget.onBack,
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
            online: chat.online,
            image: chat.avatarBytes == null
                ? null
                : Image.memory(chat.avatarBytes!, fit: BoxFit.cover),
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
                Row(
                  children: [
                    if (chat.secret) ...[
                      Icon(
                        Icons.lock_rounded,
                        size: 15,
                        color: _pingogramOnlineGreen(scheme),
                      ),
                      const SizedBox(width: 4),
                    ],
                    Flexible(
                      child: Text(
                        displayTitle,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    if (chat.verified) ...[
                      const SizedBox(width: 4),
                      Icon(
                        Icons.verified_rounded,
                        size: 16,
                        color: scheme.primary,
                      ),
                    ],
                  ],
                ),
                _buildSubtitleLine(rawSubtitle, scheme, textTheme),
              ],
            ),
          ),
          if (widget.wide) ...[
            if (widget.onViewModeChanged != null) ...[
              _buildModeCycleButton(context, s, scheme),
              const SizedBox(width: 6),
            ],
            IconButton.filledTonal(
              tooltip: widget.searching
                  ? MaterialLocalizations.of(context).closeButtonTooltip
                  : s.findInChat,
              onPressed: widget.sending ? null : widget.onToggleSearch,
              style: IconButton.styleFrom(
                backgroundColor: scheme.secondaryContainer.withValues(
                  alpha: 0.72,
                ),
                foregroundColor: scheme.onSecondaryContainer,
                shape: const CircleBorder(),
              ),
              icon: Icon(
                widget.searching ? Icons.close_rounded : Icons.search_rounded,
                size: 20,
              ),
            ),
            const SizedBox(width: 6),
            IconButton.filledTonal(
              key: const ValueKey('telegram-thread-refresh'),
              tooltip: s.refresh,
              onPressed: widget.sending ? null : widget.onRefresh,
              style: IconButton.styleFrom(
                backgroundColor: scheme.secondaryContainer.withValues(
                  alpha: 0.72,
                ),
                foregroundColor: scheme.onSecondaryContainer,
                shape: const CircleBorder(),
              ),
              icon: const Icon(Icons.refresh_rounded, size: 20),
            ),
          ] else if (widget.searching) ...[
            IconButton.filledTonal(
              tooltip: MaterialLocalizations.of(context).closeButtonTooltip,
              onPressed: widget.sending ? null : widget.onToggleSearch,
              style: IconButton.styleFrom(
                backgroundColor: scheme.secondaryContainer.withValues(
                  alpha: 0.72,
                ),
                foregroundColor: scheme.onSecondaryContainer,
                shape: const CircleBorder(),
              ),
              icon: const Icon(Icons.close_rounded, size: 20),
            ),
          ] else ...[
            _buildNarrowMoreMenu(context, s, scheme),
          ],
        ],
      ),
    );
  }

  Widget _buildSubtitleLine(
    String rawSubtitle,
    ColorScheme scheme,
    TextTheme textTheme,
  ) {
    final baseStyle = textTheme.bodySmall?.copyWith(
      color: scheme.onSurfaceVariant,
    );
    final green = _pingogramOnlineGreen(scheme);
    if (rawSubtitle.contains('·') &&
        rawSubtitle.toLowerCase().contains('online')) {
      final parts = rawSubtitle.split('·');
      return Text.rich(
        TextSpan(
          style: baseStyle,
          children: [
            TextSpan(text: '${parts.first.trim()} · '),
            TextSpan(
              text: parts.sublist(1).join('·').trim(),
              style: baseStyle?.copyWith(
                color: green,
                fontWeight: FontWeight.w600,
              ),
            ),
          ],
        ),
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
      );
    }
    if (widget.chat.online && rawSubtitle.toLowerCase() == 'online') {
      return Text(
        rawSubtitle,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: baseStyle?.copyWith(color: green, fontWeight: FontWeight.w600),
      );
    }
    return Text(
      rawSubtitle,
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      style: baseStyle,
    );
  }

  Widget _buildNarrowMoreMenu(
    BuildContext context,
    TelegramUiStrings s,
    ColorScheme scheme,
  ) {
    return PopupMenuButton<String>(
      tooltip: s.moreOptions,
      enabled: !widget.sending,
      onSelected: (value) {
        switch (value) {
          case 'search':
            widget.onToggleSearch();
          case 'refresh':
            widget.onRefresh();
          case 'mode':
            final nextMode =
                TelegramConversationViewMode.values[(widget.viewMode.index +
                        1) %
                    TelegramConversationViewMode.values.length];
            widget.onViewModeChanged?.call(nextMode);
        }
      },
      itemBuilder: (_) => [
        PopupMenuItem(
          value: 'search',
          child: Row(
            children: [
              const Icon(Icons.search_rounded, size: 18),
              const SizedBox(width: 10),
              Text(s.findInChat),
            ],
          ),
        ),
        PopupMenuItem(
          value: 'refresh',
          child: Row(
            children: [
              const Icon(Icons.refresh_rounded, size: 18),
              const SizedBox(width: 10),
              Text(s.refresh),
            ],
          ),
        ),
        if (widget.onViewModeChanged != null)
          PopupMenuItem(
            value: 'mode',
            child: Row(
              children: [
                const Icon(Icons.dashboard_rounded, size: 18),
                const SizedBox(width: 10),
                Text(switch (widget.viewMode) {
                  TelegramConversationViewMode.chat => s.waterfallMode,
                  TelegramConversationViewMode.waterfall => s.feedMode,
                  TelegramConversationViewMode.feed => s.chatMode,
                }),
              ],
            ),
          ),
      ],
      child: Container(
        width: 40,
        height: 40,
        decoration: BoxDecoration(
          color: scheme.secondaryContainer.withValues(alpha: 0.72),
          shape: BoxShape.circle,
        ),
        alignment: Alignment.center,
        child: Icon(
          Icons.more_vert_rounded,
          size: 20,
          color: scheme.onSecondaryContainer,
        ),
      ),
    );
  }
}
